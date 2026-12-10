/**
 * ShipGuard AI — Core Rovo Agent & `rovo:mcp` Tool Handlers
 *
 * Implements all 5 Forge `action` modules declared in `manifest.yml` and exposed via both
 * `rovo:agent` (ShipGuard Release Guardian) and `rovo:mcp` (ShipGuard MCP).
 */

import { analyzeReleaseReadiness, analyzeSingleIssue } from './analyzer.js';
import { buildEscalationCommentAdf, buildReadinessReportAdf, validateAdfDocument } from './adf.js';

export const MCP_TOOL_CATALOG = Object.freeze([
  {
    key: 'analyze-release-readiness',
    name: 'Analyze release readiness',
    actionVerb: 'GET',
    description:
      'Computes a deterministic 0-100 Release Confidence Score, GO/CONDITIONAL_GO/NO_GO gate decision, dependency cycles, stale blockers, Teamwork Graph spec drift, bus-factor risks, and ranked remediation actions.',
    inputs: {
      projectKey: { type: 'string', required: true },
      fixVersion: { type: 'string', required: false },
      staleDays: { type: 'number', required: false },
    },
  },
  {
    key: 'detect-dependency-cycles',
    name: 'Detect dependency cycles',
    actionVerb: 'GET',
    description:
      'Runs Tarjan strongly connected components analysis on Jira Blocks links to uncover circular deadlocks, critical path chains, and highest blast-radius bottlenecks.',
    inputs: {
      projectKey: { type: 'string', required: true },
      fixVersion: { type: 'string', required: false },
    },
  },
  {
    key: 'audit-spec-drift',
    name: 'Audit spec drift',
    actionVerb: 'GET',
    description:
      'Queries Atlassian Teamwork Graph and Confluence metadata to detect stale or missing design specs and missing rollback plans.',
    inputs: {
      projectKey: { type: 'string', required: true },
      fixVersion: { type: 'string', required: false },
      driftDays: { type: 'number', required: false },
    },
  },
  {
    key: 'escalate-stale-blockers',
    name: 'Escalate stale blockers',
    actionVerb: 'UPDATE',
    description:
      'Applies shipguard-escalated label and posts a structured ADF remediation comment to stale/critical Jira blockers (supports dryRun preview).',
    inputs: {
      projectKey: { type: 'string', required: true },
      fixVersion: { type: 'string', required: false },
      dryRun: { type: 'boolean', required: false },
    },
  },
  {
    key: 'publish-readiness-report',
    name: 'Publish readiness report',
    actionVerb: 'CREATE',
    description:
      'Generates an executive Atlassian Document Format (ADF) Release Readiness Sign-Off Report and publishes it to Confluence via REST API v2.',
    inputs: {
      projectKey: { type: 'string', required: true },
      fixVersion: { type: 'string', required: false },
      spaceKey: { type: 'string', required: false },
    },
  },
]);

function extractPayload(payload = {}) {
  // Forge Rovo actions may pass inputs directly on `payload` or nested under `payload.inputs`
  if (payload && typeof payload === 'object' && payload.inputs && typeof payload.inputs === 'object') {
    return { ...payload, ...payload.inputs };
  }
  return payload || {};
}

export function createRovoActions({ atlassian, storage }) {
  async function runAudit(rawPayload, policyOverrides = {}) {
    const input = extractPayload(rawPayload);
    const projectKey = String(input.projectKey || 'PAY').trim().toUpperCase();
    const fixVersion = input.fixVersion ? String(input.fixVersion).trim() : undefined;

    const savedPolicy = await storage.getPolicy(projectKey);
    const mergedPolicy = {
      ...savedPolicy,
      ...policyOverrides,
    };
    if (input.staleDays !== undefined && input.staleDays !== null && input.staleDays !== '') {
      mergedPolicy.staleDays = Number(input.staleDays);
    }
    if (input.driftDays !== undefined && input.driftDays !== null && input.driftDays !== '') {
      mergedPolicy.specDriftDays = Number(input.driftDays);
    }

    const releaseContext = await atlassian.fetchReleaseContext({ projectKey, fixVersion });
    const audit = analyzeReleaseReadiness({
      ...releaseContext,
      policy: mergedPolicy,
    });
    return audit;
  }

  return {
    async analyzeReleaseReadiness(payload) {
      const audit = await runAudit(payload);
      await storage.saveAuditSnapshot(audit, { trigger: 'rovo-analyze' });
      return {
        action: 'analyze-release-readiness',
        decision: audit.decision,
        confidenceScore: audit.confidenceScore,
        projectKey: audit.projectKey,
        projectName: audit.projectName,
        fixVersion: audit.fixVersion,
        hardStopReasons: audit.hardStopReasons,
        metrics: audit.metrics,
        penalties: audit.penalties,
        topRemediations: audit.remediations.slice(0, 5),
        summary: `Release ${audit.projectKey} (${audit.fixVersion}) verdict is ${audit.decision} with Confidence Score ${audit.confidenceScore}/100 (${audit.metrics.cycleCount} cycle(s), ${audit.metrics.staleBlockerCount} stale blocker(s), ${audit.metrics.specDriftCount} spec-drift finding(s)).`,
        audit,
      };
    },

    async detectDependencyCycles(payload) {
      const audit = await runAudit(payload);
      return {
        action: 'detect-dependency-cycles',
        projectKey: audit.projectKey,
        fixVersion: audit.fixVersion,
        cycleCount: audit.graph.cycles.length,
        cycles: audit.graph.cycles,
        criticalPath: audit.graph.criticalPath,
        criticalPathDepth: audit.graph.criticalPathDepth,
        topBottlenecks: audit.graph.bottlenecks.slice(0, 5),
        summary:
          audit.graph.cycles.length > 0
            ? `CRITICAL: Detected ${audit.graph.cycles.length} circular dependency deadlock(s): ${audit.graph.cycles.map((c) => c.chainLabel).join('; ')}. Critical path depth is ${audit.graph.criticalPathDepth}.`
            : `No circular dependencies detected. Longest blocking chain has depth ${audit.graph.criticalPathDepth}.`,
      };
    },

    async auditSpecDrift(payload) {
      const audit = await runAudit(payload);
      return {
        action: 'audit-spec-drift',
        projectKey: audit.projectKey,
        fixVersion: audit.fixVersion,
        teamworkGraph: audit.teamworkGraphMeta,
        specDrift: audit.specDrift,
        summary:
          audit.specDrift.totalDriftFindings > 0
            ? `Found ${audit.specDrift.totalDriftFindings} spec-drift finding(s) via ${audit.teamworkGraphMeta.source}: ${audit.specDrift.staleSpecCount} stale spec(s), ${audit.specDrift.missingSpecCount} missing spec(s), ${audit.specDrift.missingRollbackCount} missing rollback plan(s).`
            : `All open high-priority Jira tickets in ${audit.projectKey} (${audit.fixVersion}) have aligned Confluence specs and rollback plans.`,
      };
    },

    async escalateStaleBlockers(payload) {
      const input = extractPayload(payload);
      const dryRun = input.dryRun === undefined ? true : Boolean(input.dryRun);
      const audit = await runAudit(input);

      const candidates = audit.staleBlockers.filter((b) => !b.alreadyEscalated);
      if (dryRun) {
        return {
          action: 'escalate-stale-blockers',
          mode: 'DRY_RUN',
          projectKey: audit.projectKey,
          fixVersion: audit.fixVersion,
          candidateCount: candidates.length,
          candidates: candidates.map((b) => ({
            issueKey: b.key,
            summary: b.summary,
            assignee: b.assignee,
            inactiveDays: b.inactiveDays,
            downstreamBlocked: b.downstreamBlocked,
            inCycle: b.inCycle,
            plannedLabel: 'shipguard-escalated',
            plannedCommentPreview: buildEscalationCommentAdf(b, audit),
          })),
          summary:
            candidates.length > 0
              ? `Dry run identified ${candidates.length} stale blocker(s) ready for escalation (${candidates.map((c) => c.key).join(', ')}). Re-run with dryRun=false to apply labels and ADF comments.`
              : `No un-escalated stale blockers found in ${audit.projectKey} (${audit.fixVersion}).`,
        };
      }

      const escalated = [];
      for (const blocker of candidates) {
        const commentAdf = buildEscalationCommentAdf(blocker, audit);
        const result = await atlassian.escalateIssue({
          issueKey: blocker.key,
          label: 'shipguard-escalated',
          commentAdf,
        });
        escalated.push(result);
        await storage.recordEscalation(audit.projectKey, {
          issueKey: blocker.key,
          fixVersion: audit.fixVersion,
          commentId: result.commentId,
          reason: blocker.reason,
        });
      }

      // Re-run audit after mutation so caller sees updated score immediately
      const refreshedAudit = await runAudit(input);
      await storage.saveAuditSnapshot(refreshedAudit, { trigger: 'rovo-escalate' });

      return {
        action: 'escalate-stale-blockers',
        mode: 'EXECUTED',
        projectKey: audit.projectKey,
        fixVersion: audit.fixVersion,
        escalatedCount: escalated.length,
        escalated,
        previousConfidenceScore: audit.confidenceScore,
        updatedConfidenceScore: refreshedAudit.confidenceScore,
        summary:
          escalated.length > 0
            ? `Escalated ${escalated.length} stale blocker(s) (${escalated.map((e) => e.issueKey).join(', ')}). Release Confidence Score moved from ${audit.confidenceScore} to ${refreshedAudit.confidenceScore}.`
            : `No un-escalated stale blockers required action.`,
      };
    },

    async publishReadinessReport(payload) {
      const input = extractPayload(payload);
      const audit = await runAudit(input);
      const adfDocument = buildReadinessReportAdf(audit);
      const validation = validateAdfDocument(adfDocument);
      if (!validation.valid) {
        throw new Error(`Generated invalid ADF document: ${validation.errors.join('; ')}`);
      }

      const spaceKey = input.spaceKey || audit.policy.defaultConfluenceSpaceKey || 'ENG';
      const dateStamp = audit.generatedAt.slice(0, 10);
      const title = `Release Readiness Report: ${audit.projectName} ${audit.fixVersion} [${audit.decision} • ${audit.confidenceScore}/100] (${dateStamp})`;

      const createdPage = await atlassian.createConfluencePage({
        spaceKey,
        title,
        adfDocument,
      });

      await storage.saveAuditSnapshot(audit, {
        trigger: 'confluence-publish',
        confluencePageUrl: createdPage.url,
      });

      return {
        action: 'publish-readiness-report',
        projectKey: audit.projectKey,
        fixVersion: audit.fixVersion,
        decision: audit.decision,
        confidenceScore: audit.confidenceScore,
        confluencePage: createdPage,
        adfDocument,
        summary: `Published Confluence ADF Release Readiness Report "${createdPage.title}" in space ${createdPage.spaceKey} (${createdPage.url}).`,
      };
    },

    async getIssueRadar({ projectKey, fixVersion, issueKey }) {
      const audit = await runAudit({ projectKey, fixVersion });
      return analyzeSingleIssue(issueKey, audit);
    },

    /**
     * Deterministic intent router used by the local Simulator's Rovo Chat console to demonstrate
     * real multi-tool Rovo Agent + MCP execution live without requiring external LLM API keys.
     */
    async handleRovoChatPrompt({ prompt, projectKey = 'PAY', fixVersion }) {
      const text = String(prompt || '').toLowerCase();
      let invokedTool = 'analyze-release-readiness';
      let args = { projectKey, fixVersion };
      let toolResult;

      if (text.includes('publish') || text.includes('confluence') || text.includes('sign-off') || text.includes('report')) {
        invokedTool = 'publish-readiness-report';
        const spaceMatch = String(prompt || '').match(/\bspace\s+([A-Z]{2,8})\b/i);
        args = { projectKey, fixVersion, spaceKey: spaceMatch ? spaceMatch[1].toUpperCase() : undefined };
        toolResult = await this.publishReadinessReport(args);
      } else if (text.includes('escalate') || text.includes('nudge') || text.includes('notify')) {
        invokedTool = 'escalate-stale-blockers';
        const isLive = text.includes('execute') || text.includes('live') || text.includes('apply') || text.includes('now');
        args = { projectKey, fixVersion, dryRun: !isLive };
        toolResult = await this.escalateStaleBlockers(args);
      } else if (text.includes('cycle') || text.includes('deadlock') || text.includes('critical path') || text.includes('dependency')) {
        invokedTool = 'detect-dependency-cycles';
        toolResult = await this.detectDependencyCycles(args);
      } else if (text.includes('drift') || text.includes('spec') || text.includes('rollback') || text.includes('teamwork')) {
        invokedTool = 'audit-spec-drift';
        toolResult = await this.auditSpecDrift(args);
      } else {
        invokedTool = 'analyze-release-readiness';
        toolResult = await this.analyzeReleaseReadiness(args);
      }

      return {
        agentName: 'ShipGuard Release Guardian',
        mcpServer: 'shipguard-mcp',
        mcpToolInvocation: {
          tool: `shipgrd__${invokedTool}`,
          actionKey: invokedTool,
          arguments: args,
        },
        reply: toolResult.summary,
        data: toolResult,
      };
    },
  };
}
