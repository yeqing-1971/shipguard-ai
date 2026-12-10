/**
 * ShipGuard AI — Deterministic Release Readiness, Dependency Cycle & Spec-Drift Engine
 *
 * Pure ES module with zero external dependencies so it runs identically inside:
 *   1. Atlassian Forge serverless Node.js 24 functions
 *   2. Rovo Agent & rovo:mcp tool handlers
 *   3. Local interactive simulator & automated `node --test` suites
 */

export const DEFAULT_POLICY = Object.freeze({
  staleDays: 4,
  specDriftDays: 7,
  busFactorThresholdPct: 45,
  goScoreThreshold: 80,
  conditionalScoreThreshold: 55,
  requireRollbackForHighPriority: true,
  defaultConfluenceSpaceKey: 'ENG',
});

const DONE_STATUS_CATEGORIES = new Set(['done', 'closed', 'resolved', 'released', 'completed']);
const CRITICAL_PRIORITIES = new Set(['highest', 'blocker', 'critical', 'p0']);
const HIGH_PRIORITIES = new Set(['high', 'p1', ...CRITICAL_PRIORITIES]);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function normalizePolicy(overrides = {}) {
  const merged = { ...DEFAULT_POLICY };
  if (overrides && typeof overrides === 'object') {
    if (Number.isFinite(Number(overrides.staleDays)) && Number(overrides.staleDays) >= 1) {
      merged.staleDays = Math.round(Number(overrides.staleDays));
    }
    if (Number.isFinite(Number(overrides.specDriftDays)) && Number(overrides.specDriftDays) >= 1) {
      merged.specDriftDays = Math.round(Number(overrides.specDriftDays));
    }
    if (
      Number.isFinite(Number(overrides.busFactorThresholdPct)) &&
      Number(overrides.busFactorThresholdPct) >= 20 &&
      Number(overrides.busFactorThresholdPct) <= 100
    ) {
      merged.busFactorThresholdPct = Math.round(Number(overrides.busFactorThresholdPct));
    }
    if (
      Number.isFinite(Number(overrides.goScoreThreshold)) &&
      Number(overrides.goScoreThreshold) >= 50 &&
      Number(overrides.goScoreThreshold) <= 100
    ) {
      merged.goScoreThreshold = Math.round(Number(overrides.goScoreThreshold));
    }
    if (
      Number.isFinite(Number(overrides.conditionalScoreThreshold)) &&
      Number(overrides.conditionalScoreThreshold) >= 20 &&
      Number(overrides.conditionalScoreThreshold) < merged.goScoreThreshold
    ) {
      merged.conditionalScoreThreshold = Math.round(Number(overrides.conditionalScoreThreshold));
    }
    if (typeof overrides.requireRollbackForHighPriority === 'boolean') {
      merged.requireRollbackForHighPriority = overrides.requireRollbackForHighPriority;
    }
    if (typeof overrides.defaultConfluenceSpaceKey === 'string' && overrides.defaultConfluenceSpaceKey.trim()) {
      merged.defaultConfluenceSpaceKey = overrides.defaultConfluenceSpaceKey.trim().toUpperCase();
    }
  }
  return merged;
}

export function isIssueDone(issue) {
  const category = String(issue?.statusCategory || '').toLowerCase().trim();
  const status = String(issue?.status || '').toLowerCase().trim();
  return DONE_STATUS_CATEGORIES.has(category) || DONE_STATUS_CATEGORIES.has(status);
}

export function isCriticalPriority(priority) {
  return CRITICAL_PRIORITIES.has(String(priority || '').toLowerCase().trim());
}

export function isHighOrCriticalPriority(priority) {
  return HIGH_PRIORITIES.has(String(priority || '').toLowerCase().trim());
}

export function daysBetween(isoEarlier, isoLater) {
  const t1 = Date.parse(isoEarlier);
  const t2 = Date.parse(isoLater);
  if (!Number.isFinite(t1) || !Number.isFinite(t2)) return 0;
  return Math.max(0, Number(((t2 - t1) / MS_PER_DAY).toFixed(1)));
}

/**
 * Extracts directed blocking edges: edge A -> B means "A blocks B" (B cannot ship until A finishes).
 * Handles both normalized `{ blocks: ['KEY-2'] }` arrays and raw Jira REST v3 `issuelinks`.
 */
export function buildDependencyGraph(issues = []) {
  const issueMap = new Map();
  const adjacency = new Map();
  const reverseAdjacency = new Map();

  for (const issue of issues) {
    if (!issue?.key) continue;
    issueMap.set(issue.key, issue);
    adjacency.set(issue.key, new Set());
    reverseAdjacency.set(issue.key, new Set());
  }

  const addEdge = (blockerKey, blockedKey) => {
    if (!blockerKey || !blockedKey || blockerKey === blockedKey) return;
    if (!issueMap.has(blockerKey) || !issueMap.has(blockedKey)) return;
    adjacency.get(blockerKey).add(blockedKey);
    reverseAdjacency.get(blockedKey).add(blockerKey);
  };

  for (const issue of issues) {
    if (!issue?.key) continue;
    // Normalized representation
    if (Array.isArray(issue.blocks)) {
      for (const target of issue.blocks) addEdge(issue.key, target);
    }
    if (Array.isArray(issue.blockedBy)) {
      for (const source of issue.blockedBy) addEdge(source, issue.key);
    }
    // Raw Jira REST v3 issuelinks representation
    if (Array.isArray(issue.issueLinks)) {
      for (const link of issue.issueLinks) {
        const typeName = String(link?.type?.name || '').toLowerCase();
        const outwardName = String(link?.type?.outward || '').toLowerCase();
        const inwardName = String(link?.type?.inward || '').toLowerCase();
        const isBlockType =
          typeName.includes('block') ||
          typeName.includes('depend') ||
          outwardName.includes('block') ||
          inwardName.includes('block');
        if (!isBlockType) continue;

        if (link.outwardIssue?.key) {
          if (outwardName.includes('is blocked by') || outwardName.includes('depends on')) {
            addEdge(link.outwardIssue.key, issue.key);
          } else {
            addEdge(issue.key, link.outwardIssue.key);
          }
        }
        if (link.inwardIssue?.key) {
          // Jira reads inward links as: `issue [inward] inwardIssue` (e.g. ENG-2 "is blocked by" ENG-1)
          if (inwardName.includes('is blocked by') || inwardName.includes('depends on')) {
            addEdge(link.inwardIssue.key, issue.key);
          } else {
            addEdge(issue.key, link.inwardIssue.key);
          }
        }
      }
    }
  }

  const edges = [];
  for (const [from, targets] of adjacency.entries()) {
    for (const to of targets) {
      edges.push({
        from,
        to,
        active: !isIssueDone(issueMap.get(from)) && !isIssueDone(issueMap.get(to)),
      });
    }
  }

  return { issueMap, adjacency, reverseAdjacency, edges };
}

/**
 * Tarjan's Strongly Connected Components (SCC) algorithm on open issues' blocking graph,
 * plus exact closed cycle chain extraction and DAG critical path + downstream blast radius.
 */
export function analyzeDependencyGraph(issues = []) {
  const { issueMap, adjacency, reverseAdjacency, edges } = buildDependencyGraph(issues);

  // Restrict cycle & critical-path search to unfinished issues (completed tickets cannot deadlock a release)
  const openKeys = [...issueMap.keys()].filter((k) => !isIssueDone(issueMap.get(k))).sort();
  const openSet = new Set(openKeys);

  let index = 0;
  const indices = new Map();
  const lowlink = new Map();
  const onStack = new Set();
  const stack = [];
  const sccs = [];

  function strongConnect(v) {
    indices.set(v, index);
    lowlink.set(v, index);
    index += 1;
    stack.push(v);
    onStack.add(v);

    const neighbors = [...(adjacency.get(v) || [])].filter((n) => openSet.has(n)).sort();
    for (const w of neighbors) {
      if (!indices.has(w)) {
        strongConnect(w);
        lowlink.set(v, Math.min(lowlink.get(v), lowlink.get(w)));
      } else if (onStack.has(w)) {
        lowlink.set(v, Math.min(lowlink.get(v), indices.get(w)));
      }
    }

    if (lowlink.get(v) === indices.get(v)) {
      const component = [];
      let w;
      do {
        w = stack.pop();
        onStack.delete(w);
        component.push(w);
      } while (w !== v);
      sccs.push(component);
    }
  }

  for (const key of openKeys) {
    if (!indices.has(key)) strongConnect(key);
  }

  // Extract concrete ordered cycle chains for every SCC with size >= 2
  const cycles = [];
  const cycleNodeSet = new Set();
  for (const component of sccs) {
    if (component.length < 2) continue;
    const compSet = new Set(component);
    component.forEach((k) => cycleNodeSet.add(k));
    const ordered = extractOrderedCycle(component.slice().sort()[0], compSet, adjacency);
    cycles.push({
      id: `CYCLE-${cycles.length + 1}`,
      nodes: ordered.slice(0, -1),
      chain: ordered,
      chainLabel: ordered.join(' -> '),
      size: component.length,
      severity: component.some((k) => isHighOrCriticalPriority(issueMap.get(k)?.priority))
        ? 'CRITICAL'
        : 'HIGH',
    });
  }

  // Compute transitive downstream blast radius for every open issue (how many open tickets it blocks)
  const blastRadius = {};
  for (const key of openKeys) {
    const visited = new Set();
    const queue = [...(adjacency.get(key) || [])].filter((n) => openSet.has(n));
    while (queue.length > 0) {
      const next = queue.shift();
      if (next === key || visited.has(next)) continue;
      visited.add(next);
      for (const child of adjacency.get(next) || []) {
        if (openSet.has(child) && !visited.has(child) && child !== key) {
          queue.push(child);
        }
      }
    }
    blastRadius[key] = visited.size;
  }

  // Compute longest simple blocking chain (critical path) across open issues
  // Uses memoized DFS avoiding cycles via active path set
  let criticalPath = [];
  for (const start of openKeys) {
    const path = findLongestSimplePath(start, adjacency, openSet, new Set([start]));
    if (path.length > criticalPath.length) {
      criticalPath = path;
    }
  }

  // Rank top bottlenecks by downstream blast radius
  const bottlenecks = openKeys
    .filter((k) => blastRadius[k] > 0)
    .map((k) => {
      const issue = issueMap.get(k);
      return {
        key: k,
        summary: issue.summary,
        status: issue.status,
        priority: issue.priority,
        assignee: issue.assignee?.displayName || 'Unassigned',
        blocksDirectCount: [...(adjacency.get(k) || [])].filter((n) => openSet.has(n)).length,
        downstreamBlockedCount: blastRadius[k],
        inCycle: cycleNodeSet.has(k),
      };
    })
    .sort((a, b) => {
      if (b.downstreamBlockedCount !== a.downstreamBlockedCount) {
        return b.downstreamBlockedCount - a.downstreamBlockedCount;
      }
      return Number(b.inCycle) - Number(a.inCycle);
    });

  return {
    nodeCount: openKeys.length,
    edgeCount: edges.filter((e) => e.active).length,
    totalEdges: edges.length,
    cycles,
    cycleNodes: [...cycleNodeSet].sort(),
    criticalPath,
    criticalPathDepth: criticalPath.length,
    blastRadius,
    bottlenecks,
    edges,
    adjacency: Object.fromEntries(
      [...adjacency.entries()].map(([k, set]) => [k, [...set].sort()])
    ),
    reverseAdjacency: Object.fromEntries(
      [...reverseAdjacency.entries()].map(([k, set]) => [k, [...set].sort()])
    ),
  };
}

function extractOrderedCycle(startKey, compSet, adjacency) {
  const path = [startKey];
  const visited = new Set([startKey]);
  let current = startKey;

  for (let step = 0; step <= compSet.size + 1; step += 1) {
    const neighbors = [...(adjacency.get(current) || [])].filter((n) => compSet.has(n)).sort();
    if (neighbors.includes(startKey) && path.length >= 2) {
      return [...path, startKey];
    }
    const next = neighbors.find((n) => !visited.has(n));
    if (!next) {
      // Fallback: shortest BFS path back to startKey
      const backPath = shortestPathInComponent(current, startKey, compSet, adjacency);
      return backPath ? [...path, ...backPath.slice(1)] : [...path, startKey];
    }
    path.push(next);
    visited.add(next);
    current = next;
  }
  return [...path, startKey];
}

function shortestPathInComponent(from, to, compSet, adjacency) {
  const queue = [[from]];
  const seen = new Set([from]);
  while (queue.length > 0) {
    const path = queue.shift();
    const last = path[path.length - 1];
    for (const next of adjacency.get(last) || []) {
      if (!compSet.has(next)) continue;
      if (next === to) return [...path, to];
      if (!seen.has(next)) {
        seen.add(next);
        queue.push([...path, next]);
      }
    }
  }
  return null;
}

function findLongestSimplePath(node, adjacency, openSet, pathSet) {
  let best = [node];
  const neighbors = [...(adjacency.get(node) || [])].filter((n) => openSet.has(n)).sort();
  for (const next of neighbors) {
    if (pathSet.has(next)) continue;
    pathSet.add(next);
    const candidate = [node, ...findLongestSimplePath(next, adjacency, openSet, pathSet)];
    pathSet.delete(next);
    if (candidate.length > best.length) {
      best = candidate;
    }
  }
  return best;
}

/**
 * Audits Teamwork Graph + Confluence links for Spec-to-Ticket Drift & missing rollback plans.
 */
export function analyzeSpecDrift(issues = [], confluencePages = [], options = {}) {
  const nowIso = options.nowIso || new Date().toISOString();
  const policy = normalizePolicy(options.policy);

  const pageMap = new Map();
  for (const page of confluencePages) {
    if (page?.id) pageMap.set(String(page.id), page);
  }

  const findings = [];
  let linkedCount = 0;
  let staleSpecCount = 0;
  let missingSpecCount = 0;
  let missingRollbackCount = 0;

  for (const issue of issues) {
    if (isIssueDone(issue)) continue;
    const highRisk = isHighOrCriticalPriority(issue.priority);
    const linkedPageIds = Array.isArray(issue.linkedConfluencePageIds)
      ? issue.linkedConfluencePageIds.map(String)
      : [];
    const linkedPages = linkedPageIds.map((id) => pageMap.get(id)).filter(Boolean);

    if (linkedPages.length === 0) {
      if (highRisk) {
        missingSpecCount += 1;
        findings.push({
          issueKey: issue.key,
          issueSummary: issue.summary,
          priority: issue.priority,
          driftType: 'MISSING_SPEC',
          severity: isCriticalPriority(issue.priority) ? 'CRITICAL' : 'HIGH',
          driftDays: null,
          pageId: null,
          pageTitle: null,
          source: issue.graphContextSource || 'teamwork-graph',
          recommendation: `Link a Confluence design spec or release runbook to ${issue.key} via Teamwork Graph before shipping.`,
        });
      }
      continue;
    }

    linkedCount += 1;
    let hasRollbackPlan = false;

    for (const page of linkedPages) {
      if (page.hasRollbackPlan) hasRollbackPlan = true;
      const issueUpdatedMs = Date.parse(issue.updatedAt || '');
      const pageUpdatedMs = Date.parse(page.updatedAt || '');
      if (Number.isFinite(issueUpdatedMs) && Number.isFinite(pageUpdatedMs) && issueUpdatedMs > pageUpdatedMs) {
        const deltaDays = daysBetween(page.updatedAt, issue.updatedAt);
        if (deltaDays >= policy.specDriftDays) {
          staleSpecCount += 1;
          findings.push({
            issueKey: issue.key,
            issueSummary: issue.summary,
            priority: issue.priority,
            driftType: 'STALE_SPEC',
            severity: highRisk ? 'HIGH' : 'MEDIUM',
            driftDays: deltaDays,
            pageId: page.id,
            pageTitle: page.title,
            pageUpdatedAt: page.updatedAt,
            issueUpdatedAt: issue.updatedAt,
            source: page.source || 'teamwork-graph',
            recommendation: `Update Confluence page "${page.title}" — ${issue.key} changed ${deltaDays} days after the spec was last edited.`,
          });
        }
      }
    }

    if (policy.requireRollbackForHighPriority && highRisk && !hasRollbackPlan) {
      missingRollbackCount += 1;
      const primaryPage = linkedPages[0];
      findings.push({
        issueKey: issue.key,
        issueSummary: issue.summary,
        priority: issue.priority,
        driftType: 'MISSING_ROLLBACK_PLAN',
        severity: isCriticalPriority(issue.priority) ? 'CRITICAL' : 'HIGH',
        driftDays: daysBetween(primaryPage.updatedAt, nowIso),
        pageId: primaryPage.id,
        pageTitle: primaryPage.title,
        source: primaryPage.source || 'teamwork-graph',
        recommendation: `Add an explicit Rollback Procedure section to "${primaryPage.title}" for high-priority ticket ${issue.key}.`,
      });
    }
  }

  findings.sort((a, b) => severityWeight(b.severity) - severityWeight(a.severity));

  return {
    evaluatedOpenIssues: issues.filter((i) => !isIssueDone(i)).length,
    linkedIssueCount: linkedCount,
    staleSpecCount,
    missingSpecCount,
    missingRollbackCount,
    totalDriftFindings: findings.length,
    findings,
  };
}

function severityWeight(sev) {
  switch (sev) {
    case 'CRITICAL':
      return 4;
    case 'HIGH':
      return 3;
    case 'MEDIUM':
      return 2;
    default:
      return 1;
  }
}

/**
 * Full deterministic Release Readiness Audit combining:
 *   - Completion & Scope Pressure
 *   - P0 / Critical Blockers
 *   - Tarjan Dependency Cycles & Critical Path Depth
 *   - Stale Blockers
 *   - Teamwork Graph Spec-to-Ticket Drift & Missing Rollback Plans
 *   - Unassigned Critical Work & Single-Assignee Bus Factor
 */
export function analyzeReleaseReadiness(input = {}) {
  const {
    projectKey = 'UNKNOWN',
    projectName = projectKey,
    fixVersion = 'Current Release',
    issues = [],
    confluencePages = [],
    teamworkGraphMeta = { enabled: true, source: 'teamwork-graph', traversedEdges: 0 },
    nowIso = new Date().toISOString(),
    policy: policyOverrides = {},
  } = input;

  const policy = normalizePolicy(policyOverrides);
  const totalIssues = issues.length;
  const doneIssues = issues.filter(isIssueDone);
  const openIssues = issues.filter((i) => !isIssueDone(i));
  const completionPct = totalIssues === 0 ? 100 : Math.round((doneIssues.length / totalIssues) * 100);

  const graph = analyzeDependencyGraph(issues);
  const specDrift = analyzeSpecDrift(issues, confluencePages, { nowIso, policy });

  // Open critical / P0 issues
  const openCriticalIssues = openIssues.filter((i) => isCriticalPriority(i.priority));

  // Stale blockers: open issues untouched >= staleDays that are High/Critical OR blocking others
  const staleBlockers = openIssues
    .map((issue) => {
      const inactiveDays = daysBetween(issue.updatedAt, nowIso);
      const downstreamBlocked = graph.blastRadius[issue.key] || 0;
      const inCycle = graph.cycleNodes.includes(issue.key);
      const isBlocking = downstreamBlocked > 0 || inCycle;
      const highRisk = isHighOrCriticalPriority(issue.priority);
      const alreadyEscalated = Array.isArray(issue.labels) && issue.labels.includes('shipguard-escalated');
      return {
        key: issue.key,
        summary: issue.summary,
        status: issue.status,
        priority: issue.priority,
        assignee: issue.assignee?.displayName || 'Unassigned',
        assigneeAccountId: issue.assignee?.accountId || null,
        inactiveDays,
        downstreamBlocked,
        inCycle,
        alreadyEscalated,
        qualifies: inactiveDays >= policy.staleDays && (highRisk || isBlocking),
        reason: buildStaleReason(inactiveDays, downstreamBlocked, inCycle, issue.priority),
      };
    })
    .filter((item) => item.qualifies)
    .sort((a, b) => {
      const scoreA = a.inactiveDays * 2 + a.downstreamBlocked * 5 + (a.inCycle ? 15 : 0);
      const scoreB = b.inactiveDays * 2 + b.downstreamBlocked * 5 + (b.inCycle ? 15 : 0);
      return scoreB - scoreA;
    });

  // Unassigned high-priority issues
  const unassignedHighRisk = openIssues
    .filter((i) => !i.assignee?.displayName && isHighOrCriticalPriority(i.priority))
    .map((i) => ({
      key: i.key,
      summary: i.summary,
      priority: i.priority,
      status: i.status,
    }));

  // Bus-factor concentration among assigned open work
  const assigneeCounts = new Map();
  for (const issue of openIssues) {
    const owner = issue.assignee?.displayName;
    if (!owner) continue;
    assigneeCounts.set(owner, (assigneeCounts.get(owner) || 0) + 1);
  }
  const busFactorRisks = [];
  if (openIssues.length >= 4) {
    for (const [owner, count] of assigneeCounts.entries()) {
      const sharePct = Math.round((count / openIssues.length) * 100);
      if (sharePct >= policy.busFactorThresholdPct) {
        busFactorRisks.push({
          owner,
          openIssueCount: count,
          sharePct,
          severity: sharePct >= 60 ? 'HIGH' : 'MEDIUM',
          recommendation: `Rebalance workload: ${owner} holds ${sharePct}% (${count}/${openIssues.length}) of open release work.`,
        });
      }
    }
  }
  busFactorRisks.sort((a, b) => b.sharePct - a.sharePct);

  // Deterministic Score Calculation (100 base - bounded category penalties)
  const penalties = {
    dependencyCycles: Math.min(30, graph.cycles.length * 18),
    criticalOpenBlockers: Math.min(25, openCriticalIssues.length * 9),
    staleBlockers: Math.min(20, staleBlockers.filter((s) => !s.alreadyEscalated).length * 6 + staleBlockers.filter((s) => s.alreadyEscalated).length * 2),
    specDrift: Math.min(18, specDrift.missingSpecCount * 6 + specDrift.missingRollbackCount * 5 + specDrift.staleSpecCount * 4),
    ownershipAndBusFactor: Math.min(12, unassignedHighRisk.length * 5 + busFactorRisks.length * 4),
    criticalPathDepth: graph.criticalPathDepth >= 4 ? Math.min(10, (graph.criticalPathDepth - 3) * 4) : 0,
    incompleteScope: completionPct < 70 && totalIssues > 0 ? Math.min(10, Math.round((70 - completionPct) / 7)) : 0,
  };

  const totalPenalty = Object.values(penalties).reduce((acc, v) => acc + v, 0);
  const confidenceScore = Math.max(0, Math.min(100, 100 - totalPenalty));

  // Gate Decision Logic (hard-fails on circular dependency deadlocks or unmitigated critical blockers)
  let decision = 'GO';
  const hardStopReasons = [];
  if (graph.cycles.length > 0) {
    hardStopReasons.push(`${graph.cycles.length} circular dependency deadlock(s) detected`);
  }
  if (openCriticalIssues.length > 0) {
    hardStopReasons.push(`${openCriticalIssues.length} unresolved Critical/P0 issue(s) remain open`);
  }
  if (confidenceScore < policy.conditionalScoreThreshold || hardStopReasons.length > 0) {
    decision = 'NO_GO';
  } else if (confidenceScore < policy.goScoreThreshold) {
    decision = 'CONDITIONAL_GO';
  }

  // Ranked Actionable Remediation Plan with projected score lift
  const remediations = buildRemediationPlan({
    graph,
    openCriticalIssues,
    staleBlockers,
    specDrift,
    unassignedHighRisk,
    busFactorRisks,
  });

  return {
    generatedAt: nowIso,
    projectKey,
    projectName,
    fixVersion,
    policy,
    decision,
    confidenceScore,
    hardStopReasons,
    metrics: {
      totalIssues,
      doneIssues: doneIssues.length,
      openIssues: openIssues.length,
      completionPct,
      criticalOpenCount: openCriticalIssues.length,
      cycleCount: graph.cycles.length,
      staleBlockerCount: staleBlockers.length,
      specDriftCount: specDrift.totalDriftFindings,
      unassignedHighRiskCount: unassignedHighRisk.length,
      criticalPathDepth: graph.criticalPathDepth,
    },
    penalties,
    graph,
    openCriticalIssues: openCriticalIssues.map((i) => ({
      key: i.key,
      summary: i.summary,
      status: i.status,
      priority: i.priority,
      assignee: i.assignee?.displayName || 'Unassigned',
      downstreamBlocked: graph.blastRadius[i.key] || 0,
    })),
    staleBlockers,
    specDrift,
    unassignedHighRisk,
    busFactorRisks,
    remediations,
    teamworkGraphMeta,
  };
}

function buildStaleReason(inactiveDays, downstreamBlocked, inCycle, priority) {
  const parts = [`No update for ${inactiveDays}d`];
  if (inCycle) parts.push('inside circular dependency deadlock');
  if (downstreamBlocked > 0) parts.push(`blocks ${downstreamBlocked} downstream issue(s)`);
  if (isHighOrCriticalPriority(priority)) parts.push(`priority ${priority}`);
  return parts.join('; ');
}

function buildRemediationPlan({
  graph,
  openCriticalIssues,
  staleBlockers,
  specDrift,
  unassignedHighRisk,
  busFactorRisks,
}) {
  const plan = [];

  for (const cycle of graph.cycles) {
    plan.push({
      id: `REM-${plan.length + 1}`,
      priority: 'P0',
      category: 'DEPENDENCY_CYCLE',
      title: `Break circular dependency ${cycle.chainLabel}`,
      affectedKeys: cycle.nodes,
      estimatedScoreLift: 18,
      actionableHint: `Decouple the weakest link in ${cycle.chainLabel} (e.g., introduce a feature flag or mocked contract interface).`,
    });
  }

  for (const crit of openCriticalIssues) {
    plan.push({
      id: `REM-${plan.length + 1}`,
      priority: 'P0',
      category: 'CRITICAL_BLOCKER',
      title: `Resolve Critical blocker ${crit.key}: ${crit.summary}`,
      affectedKeys: [crit.key],
      estimatedScoreLift: 9,
      actionableHint:
        crit.downstreamBlocked > 0
          ? `Unblocks ${crit.downstreamBlocked} downstream ticket(s). Assign war-room pairing with ${crit.assignee}.`
          : `Complete verification and transition ${crit.key} to Done.`,
    });
  }

  for (const stale of staleBlockers.slice(0, 4)) {
    if (stale.alreadyEscalated) continue;
    plan.push({
      id: `REM-${plan.length + 1}`,
      priority: 'P1',
      category: 'STALE_BLOCKER',
      title: `Escalate stale blocker ${stale.key} (${stale.inactiveDays}d inactive)`,
      affectedKeys: [stale.key],
      estimatedScoreLift: 6,
      actionableHint: `Run ShipGuard Escalate to tag ${stale.key} and notify ${stale.assignee}.`,
    });
  }

  for (const drift of specDrift.findings.slice(0, 4)) {
    plan.push({
      id: `REM-${plan.length + 1}`,
      priority: drift.severity === 'CRITICAL' ? 'P0' : 'P1',
      category: 'SPEC_DRIFT',
      title: `${drift.driftType.replaceAll('_', ' ')} on ${drift.issueKey}`,
      affectedKeys: [drift.issueKey],
      estimatedScoreLift: drift.driftType === 'MISSING_SPEC' ? 6 : 5,
      actionableHint: drift.recommendation,
    });
  }

  for (const unassigned of unassignedHighRisk) {
    plan.push({
      id: `REM-${plan.length + 1}`,
      priority: 'P1',
      category: 'UNASSIGNED_RISK',
      title: `Assign owner to ${unassigned.priority} issue ${unassigned.key}`,
      affectedKeys: [unassigned.key],
      estimatedScoreLift: 5,
      actionableHint: `No engineer owns ${unassigned.key} (${unassigned.summary}). Assign immediately.`,
    });
  }

  for (const bf of busFactorRisks) {
    plan.push({
      id: `REM-${plan.length + 1}`,
      priority: 'P2',
      category: 'BUS_FACTOR',
      title: `Reduce bus-factor concentration on ${bf.owner} (${bf.sharePct}%)`,
      affectedKeys: [],
      estimatedScoreLift: 4,
      actionableHint: bf.recommendation,
    });
  }

  return plan.sort((a, b) => b.estimatedScoreLift - a.estimatedScoreLift);
}

/**
 * Single-issue risk & context radar powering the `jira:issuePanel` module.
 */
export function analyzeSingleIssue(issueKey, releaseAudit) {
  const key = String(issueKey || '').toUpperCase();
  const { graph, specDrift, staleBlockers } = releaseAudit;

  const directBlocks = graph.adjacency[key] || [];
  const blockedBy = graph.reverseAdjacency[key] || [];
  const downstreamBlockedCount = graph.blastRadius[key] || 0;
  const cycles = graph.cycles.filter((c) => c.nodes.includes(key));
  const onCriticalPath = graph.criticalPath.includes(key);
  const staleEntry = staleBlockers.find((s) => s.key === key) || null;
  const driftFindings = specDrift.findings.filter((f) => f.issueKey === key);

  let riskLevel = 'LOW';
  const riskFactors = [];
  if (cycles.length > 0) {
    riskLevel = 'CRITICAL';
    riskFactors.push(`Participates in circular deadlock: ${cycles.map((c) => c.chainLabel).join('; ')}`);
  }
  if (downstreamBlockedCount >= 2) {
    riskLevel = riskLevel === 'CRITICAL' ? 'CRITICAL' : 'HIGH';
    riskFactors.push(`Blocks ${downstreamBlockedCount} downstream work item(s)`);
  }
  if (staleEntry) {
    riskLevel = riskLevel === 'CRITICAL' ? 'CRITICAL' : 'HIGH';
    riskFactors.push(`Stale blocker (${staleEntry.inactiveDays}d since last update)`);
  }
  if (driftFindings.length > 0) {
    if (riskLevel === 'LOW') riskLevel = 'MEDIUM';
    riskFactors.push(`${driftFindings.length} Teamwork Graph spec-drift finding(s)`);
  }
  if (onCriticalPath) {
    riskFactors.push(`On release critical path (${graph.criticalPath.join(' -> ')})`);
  }

  return {
    issueKey: key,
    releaseDecision: releaseAudit.decision,
    releaseConfidenceScore: releaseAudit.confidenceScore,
    riskLevel,
    riskFactors,
    directBlocks,
    blockedBy,
    downstreamBlockedCount,
    inCycle: cycles.length > 0,
    cycles,
    onCriticalPath,
    staleEntry,
    driftFindings,
  };
}
