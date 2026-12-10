import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  analyzeDependencyGraph,
  analyzeReleaseReadiness,
  analyzeSingleIssue,
  analyzeSpecDrift,
  DEFAULT_POLICY,
  normalizePolicy,
} from '../src/analyzer.js';
import {
  buildEscalationCommentAdf,
  buildReadinessReportAdf,
  validateAdfDocument,
} from '../src/adf.js';
import {
  createInitialDemoState,
  createMockAtlassianClient,
  DEMO_NOW_ISO,
} from '../src/demo-data.js';
import { createMemoryKvs, createStorageService } from '../src/storage-core.js';
import { createRovoActions, MCP_TOOL_CATALOG } from '../src/rovo-core.js';
import { startSimulatorServer } from '../simulator/server.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

test('Tarjan SCC detects circular dependency deadlocks and ignores completed cycles', () => {
  const issues = [
    { key: 'A-1', summary: 'One', status: 'In Progress', priority: 'Highest', blocks: ['A-2'] },
    { key: 'A-2', summary: 'Two', status: 'In Progress', priority: 'High', blocks: ['A-3'] },
    { key: 'A-3', summary: 'Three', status: 'Blocked', priority: 'Medium', blocks: ['A-1', 'A-4'] },
    { key: 'A-4', summary: 'Four', status: 'To Do', priority: 'Low', blocks: [] },
    // Completed cycle should NOT block the release
    { key: 'D-1', summary: 'Done 1', status: 'Done', statusCategory: 'Done', priority: 'High', blocks: ['D-2'] },
    { key: 'D-2', summary: 'Done 2', status: 'Done', statusCategory: 'Done', priority: 'High', blocks: ['D-1'] },
  ];

  const graph = analyzeDependencyGraph(issues);
  assert.equal(graph.cycles.length, 1);
  assert.deepEqual(graph.cycles[0].nodes, ['A-1', 'A-2', 'A-3']);
  assert.equal(graph.cycles[0].chainLabel, 'A-1 -> A-2 -> A-3 -> A-1');
  assert.equal(graph.cycles[0].severity, 'CRITICAL');
  assert.equal(graph.blastRadius['A-1'], 3); // blocks A-2, A-3, A-4
  assert.equal(graph.criticalPathDepth, 4); // A-1 -> A-2 -> A-3 -> A-4
});

test('Dependency graph parses raw Jira REST API v3 issuelinks (blocks and is blocked by)', () => {
  const issues = [
    {
      key: 'ENG-1',
      summary: 'Schema migration',
      status: 'In Progress',
      priority: 'High',
      issueLinks: [
        { type: { name: 'Blocks', outward: 'blocks', inward: 'is blocked by' }, outwardIssue: { key: 'ENG-2' } },
      ],
    },
    {
      key: 'ENG-2',
      summary: 'API rollout',
      status: 'To Do',
      priority: 'High',
      issueLinks: [
        { type: { name: 'Blocks', outward: 'blocks', inward: 'is blocked by' }, inwardIssue: { key: 'ENG-1' } },
        { type: { name: 'Blocks', outward: 'blocks', inward: 'is blocked by' }, outwardIssue: { key: 'ENG-3' } },
      ],
    },
    {
      key: 'ENG-3',
      summary: 'Canary verify',
      status: 'To Do',
      priority: 'Medium',
      issueLinks: [],
    },
  ];

  const graph = analyzeDependencyGraph(issues);
  assert.equal(graph.cycles.length, 0);
  assert.deepEqual(graph.criticalPath, ['ENG-1', 'ENG-2', 'ENG-3']);
  assert.equal(graph.blastRadius['ENG-1'], 2);
});

test('Teamwork Graph spec-drift audit flags missing specs, stale specs, and missing rollback plans', () => {
  const issues = [
    {
      key: 'SG-1',
      summary: 'P0 missing spec',
      status: 'In Progress',
      priority: 'Highest',
      updatedAt: '2026-12-17T00:00:00.000Z',
      linkedConfluencePageIds: [],
    },
    {
      key: 'SG-2',
      summary: 'High with stale spec & no rollback',
      status: 'In Progress',
      priority: 'High',
      updatedAt: '2026-12-17T00:00:00.000Z',
      linkedConfluencePageIds: ['1001'],
    },
    {
      key: 'SG-3',
      summary: 'Healthy ticket',
      status: 'In Progress',
      priority: 'High',
      updatedAt: '2026-12-16T00:00:00.000Z',
      linkedConfluencePageIds: ['1002'],
    },
  ];
  const pages = [
    { id: '1001', title: 'Old Architecture Spec', updatedAt: '2026-12-01T00:00:00.000Z', hasRollbackPlan: false },
    { id: '1002', title: 'Fresh Spec + Rollback', updatedAt: '2026-12-15T00:00:00.000Z', hasRollbackPlan: true },
  ];

  const drift = analyzeSpecDrift(issues, pages, { nowIso: DEMO_NOW_ISO });
  assert.equal(drift.missingSpecCount, 1);
  assert.equal(drift.staleSpecCount, 1);
  assert.equal(drift.missingRollbackCount, 1);
  assert.equal(drift.totalDriftFindings, 3);
});

test('Full release audit scores PAY v4.2 as NO_GO and AUTH v2.1 as GO deterministically', async () => {
  const client = createMockAtlassianClient(createInitialDemoState());

  const payCtx = await client.fetchReleaseContext({ projectKey: 'PAY', fixVersion: 'v4.2' });
  const payAudit = analyzeReleaseReadiness(payCtx);

  assert.equal(payAudit.decision, 'NO_GO');
  assert.ok(payAudit.confidenceScore < 55, `Expected low confidence score, got ${payAudit.confidenceScore}`);
  assert.equal(payAudit.metrics.cycleCount, 1);
  assert.equal(payAudit.graph.cycles[0].chainLabel, 'PAY-104 -> PAY-109 -> PAY-112 -> PAY-104');
  assert.equal(payAudit.metrics.staleBlockerCount, 3);
  assert.equal(payAudit.metrics.unassignedHighRiskCount, 1);
  assert.ok(payAudit.busFactorRisks.length >= 1, 'Expected bus-factor warning on Elena Vance');
  assert.ok(payAudit.remediations.length >= 5);

  // Single issue panel radar check on PAY-104
  const radar = analyzeSingleIssue('PAY-104', payAudit);
  assert.equal(radar.riskLevel, 'CRITICAL');
  assert.equal(radar.inCycle, true);
  assert.ok(radar.downstreamBlockedCount >= 5);

  const authCtx = await client.fetchReleaseContext({ projectKey: 'AUTH', fixVersion: 'v2.1' });
  const authAudit = analyzeReleaseReadiness(authCtx);
  assert.equal(authAudit.decision, 'GO');
  assert.equal(authAudit.confidenceScore, 100);
  assert.equal(authAudit.metrics.cycleCount, 0);
  assert.equal(authAudit.metrics.specDriftCount, 0);
});

test('ADF v1 builders produce valid Confluence report and Jira escalation comment payloads', async () => {
  const client = createMockAtlassianClient(createInitialDemoState());
  const payCtx = await client.fetchReleaseContext({ projectKey: 'PAY', fixVersion: 'v4.2' });
  const audit = analyzeReleaseReadiness(payCtx);

  const reportAdf = buildReadinessReportAdf(audit);
  const reportValidation = validateAdfDocument(reportAdf);
  assert.equal(reportValidation.valid, true, reportValidation.errors.join('; '));
  assert.ok(reportAdf.content.some((n) => n.type === 'panel'));
  assert.ok(reportAdf.content.some((n) => n.type === 'table'));
  assert.ok(reportAdf.content.some((n) => n.type === 'taskList'));
  // Ensure JSON stringification round-trips cleanly for Confluence v2 `atlas_doc_format`
  assert.equal(JSON.parse(JSON.stringify(reportAdf)).version, 1);

  const commentAdf = buildEscalationCommentAdf(audit.staleBlockers[0], audit);
  assert.equal(validateAdfDocument(commentAdf).valid, true);
});

test('Forge KVS storage service persists policies, audit snapshots, and escalation logs', async () => {
  const storage = createStorageService(createMemoryKvs());
  const def = await storage.getPolicy('PAY');
  assert.equal(def.staleDays, DEFAULT_POLICY.staleDays);

  const saved = await storage.savePolicy('PAY', { staleDays: 2, goScoreThreshold: 85 });
  assert.equal(saved.staleDays, 2);
  assert.equal(saved.goScoreThreshold, 85);
  assert.equal((await storage.getPolicy('PAY')).staleDays, 2);

  const normalized = normalizePolicy({ staleDays: -5, conditionalScoreThreshold: 99, goScoreThreshold: 80 });
  assert.equal(normalized.staleDays, DEFAULT_POLICY.staleDays);
  assert.equal(normalized.conditionalScoreThreshold, DEFAULT_POLICY.conditionalScoreThreshold);
});

test('All 5 Rovo Agent & rovo:mcp actions execute cleanly including dry-run vs live escalation & Confluence publish', async () => {
  const atlassian = createMockAtlassianClient(createInitialDemoState());
  const storage = createStorageService(createMemoryKvs());
  const rovo = createRovoActions({ atlassian, storage });

  const analyzed = await rovo.analyzeReleaseReadiness({ projectKey: 'PAY', fixVersion: 'v4.2' });
  assert.equal(analyzed.decision, 'NO_GO');

  const cycles = await rovo.detectDependencyCycles({ projectKey: 'PAY', fixVersion: 'v4.2' });
  assert.equal(cycles.cycleCount, 1);

  const drift = await rovo.auditSpecDrift({ projectKey: 'PAY', fixVersion: 'v4.2' });
  assert.ok(drift.specDrift.totalDriftFindings >= 4);

  // Dry-run escalation should NOT mutate Jira
  const dryRun = await rovo.escalateStaleBlockers({ projectKey: 'PAY', fixVersion: 'v4.2', dryRun: true });
  assert.equal(dryRun.mode, 'DRY_RUN');
  assert.equal(dryRun.candidateCount, 3);
  assert.equal(atlassian.state.comments.length, 0);

  // Live escalation should label + comment and lift score
  const liveEsc = await rovo.escalateStaleBlockers({ projectKey: 'PAY', fixVersion: 'v4.2', dryRun: false });
  assert.equal(liveEsc.mode, 'EXECUTED');
  assert.equal(liveEsc.escalatedCount, 3);
  assert.equal(atlassian.state.comments.length, 3);
  assert.ok(liveEsc.updatedConfidenceScore > liveEsc.previousConfidenceScore);

  // Confluence ADF v1 publish
  const published = await rovo.publishReadinessReport({
    projectKey: 'PAY',
    fixVersion: 'v4.2',
    spaceKey: 'ENG',
  });
  assert.equal(published.confluencePage.representation, 'atlas_doc_format');
  assert.equal(published.confluencePage.spaceKey, 'ENG');
  assert.equal(atlassian.state.publishedPages.length, 1);

  const history = await storage.getAuditHistory('PAY');
  assert.ok(history.length >= 3);
});

test('manifest.yml satisfies Forge 2026 rovo:mcp, app.rovo, and Runs-on-Atlassian constraints', async () => {
  const manifest = await readFile(path.join(ROOT_DIR, 'manifest.yml'), 'utf8');

  // Verify required modules
  for (const requiredToken of [
    'name: nodejs24.x',
    'jira:projectPage:',
    'jira:issuePanel:',
    'rovo:agent:',
    'rovo:mcp:',
    'action:',
    'function:',
    'render: native',
    'storage:app',
    'read:graph:issue:jira',
    'read:graph:page:confluence',
    'write:page:confluence',
  ]) {
    assert.ok(manifest.includes(requiredToken), `manifest.yml missing required token: ${requiredToken}`);
  }

  // Zero external egress ("Runs on Atlassian" compliance)
  assert.equal(manifest.includes('external:'), false, 'manifest.yml must not declare external egress permissions');

  // Check app.rovo discovery metadata length constraints
  const tagMatch = manifest.match(/^\s+tag:\s+(.+)$/m);
  const descMatch = manifest.match(/^\s+description:\s+(.+)$/m);
  const mcpNameMatch = manifest.match(/rovo:mcp:[\s\S]*?name:\s+(.+)$/m);
  assert.ok(tagMatch && tagMatch[1].trim().length <= 8, 'app.rovo.tag must be <= 8 chars');
  assert.ok(descMatch && descMatch[1].trim().length <= 100, 'app.rovo.description must be <= 100 chars');
  assert.ok(mcpNameMatch && mcpNameMatch[1].trim().length <= 30, 'rovo:mcp name must be <= 30 chars');

  // Ensure all 5 MCP tools in catalog appear in manifest.yml
  for (const tool of MCP_TOOL_CATALOG) {
    assert.ok(manifest.includes(`- key: ${tool.key}`), `manifest.yml missing action key ${tool.key}`);
  }
});

test('Local Simulator HTTP server responds HTTP 200 across all UI & API endpoints cleanly', async () => {
  const { server, baseUrl } = await startSimulatorServer({ port: 0 });
  try {
    const getChecks = [
      '/',
      '/api/health',
      '/api/releases',
      '/api/mcp/tools',
      '/api/audit?projectKey=PAY&fixVersion=v4.2',
      '/api/issue/PAY-104?projectKey=PAY&fixVersion=v4.2',
      '/api/history?projectKey=PAY',
      '/api/policy?projectKey=PAY',
    ];

    for (const endpoint of getChecks) {
      const res = await fetch(`${baseUrl}${endpoint}`);
      assert.equal(res.status, 200, `Expected HTTP 200 for GET ${endpoint}, got ${res.status}`);
    }

    const postChecks = [
      ['/api/policy', { projectKey: 'PAY', policy: { staleDays: 3 } }],
      ['/api/rovo/chat', { prompt: 'Detect dependency cycles', projectKey: 'PAY', fixVersion: 'v4.2' }],
      ['/api/rovo/action/audit-spec-drift', { projectKey: 'PAY', fixVersion: 'v4.2' }],
      ['/api/actions/escalate', { projectKey: 'PAY', fixVersion: 'v4.2', dryRun: true }],
      ['/api/actions/escalate', { projectKey: 'PAY', fixVersion: 'v4.2', dryRun: false }],
      ['/api/actions/break-cycle', { projectKey: 'PAY', fixVersion: 'v4.2', fromKey: 'PAY-112', toKey: 'PAY-104' }],
      ['/api/actions/publish-report', { projectKey: 'PAY', fixVersion: 'v4.2', spaceKey: 'ENG' }],
      ['/api/reset', {}],
    ];

    for (const [endpoint, body] of postChecks) {
      const res = await fetch(`${baseUrl}${endpoint}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      assert.equal(res.status, 200, `Expected HTTP 200 for POST ${endpoint}, got ${res.status}`);
      const json = await res.json();
      assert.ok(json && typeof json === 'object');
    }
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
