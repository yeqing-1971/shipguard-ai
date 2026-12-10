/**
 * ShipGuard AI — Realistic Multi-Release Demo Datasets & In-Memory Atlassian Mock Client
 *
 * Powers both automated integration tests and the zero-dependency local Simulator.
 * Fixed reference timestamp keeps deterministic outputs repeatable across demos & tests.
 */

export const DEMO_NOW_ISO = '2026-12-18T16:00:00.000Z';

export function createInitialDemoState() {
  return {
    nowIso: DEMO_NOW_ISO,
    spaces: [
      { id: '900101', key: 'ENG', name: 'Engineering Architecture & Releases' },
      { id: '900102', key: 'SEC', name: 'Security & Compliance Sign-Off' },
    ],
    confluencePages: [
      {
        id: '55101',
        spaceId: '900101',
        spaceKey: 'ENG',
        title: 'Payments Core v4.2 — Ledger Idempotency & Retry Spec',
        updatedAt: '2026-12-01T10:00:00.000Z', // Drifted 14 days behind PAY-104!
        hasRollbackPlan: false,
        url: 'https://demo.atlassian.net/wiki/spaces/ENG/pages/55101',
        source: 'teamwork-graph',
      },
      {
        id: '55102',
        spaceId: '900101',
        spaceKey: 'ENG',
        title: 'Webhook Signing Key Rotation Runbook',
        updatedAt: '2026-12-15T09:00:00.000Z',
        hasRollbackPlan: true,
        url: 'https://demo.atlassian.net/wiki/spaces/ENG/pages/55102',
        source: 'teamwork-graph',
      },
      {
        id: '55103',
        spaceId: '900101',
        spaceKey: 'ENG',
        title: 'Settlement Batch Migration — Schema Cutover Guide',
        updatedAt: '2026-11-28T14:30:00.000Z', // Drifted 18 days behind PAY-109!
        hasRollbackPlan: false,
        url: 'https://demo.atlassian.net/wiki/spaces/ENG/pages/55103',
        source: 'teamwork-graph',
      },
      {
        id: '55201',
        spaceId: '900101',
        spaceKey: 'ENG',
        title: 'Identity SDK v2.1 — OAuth PKCE Architecture & Rollback',
        updatedAt: '2026-12-17T18:00:00.000Z',
        hasRollbackPlan: true,
        url: 'https://demo.atlassian.net/wiki/spaces/ENG/pages/55201',
        source: 'teamwork-graph',
      },
    ],
    projects: {
      PAY: {
        key: 'PAY',
        name: 'Payments Core Platform',
        defaultFixVersion: 'v4.2',
        fixVersions: ['v4.2'],
        issues: [
          {
            key: 'PAY-101',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Dual-write ledger journal entries for ISO-20022 settlement',
            status: 'Done',
            statusCategory: 'Done',
            priority: 'High',
            assignee: { accountId: 'u-elena', displayName: 'Elena Vance' },
            updatedAt: '2026-12-14T11:00:00.000Z',
            labels: ['payments', 'iso-20022'],
            blocks: [],
            linkedConfluencePageIds: ['55101'],
          },
          {
            key: 'PAY-102',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Provision zero-downtime key vault rotation webhook signer',
            status: 'Done',
            statusCategory: 'Done',
            priority: 'High',
            assignee: { accountId: 'u-marcus', displayName: 'Marcus Chen' },
            updatedAt: '2026-12-15T12:00:00.000Z',
            labels: ['security'],
            blocks: [],
            linkedConfluencePageIds: ['55102'],
          },
          {
            key: 'PAY-103',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Add idempotency replay protection tests for Stripe & Adyen',
            status: 'Done',
            statusCategory: 'Done',
            priority: 'Medium',
            assignee: { accountId: 'u-priya', displayName: 'Priya Nair' },
            updatedAt: '2026-12-16T08:00:00.000Z',
            labels: ['qa'],
            blocks: [],
            linkedConfluencePageIds: ['55101'],
          },
          {
            key: 'PAY-104',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Enforce strict idempotency token TTL on charge retries',
            status: 'In Progress',
            statusCategory: 'In Progress',
            priority: 'Highest',
            assignee: { accountId: 'u-elena', displayName: 'Elena Vance' },
            updatedAt: '2026-12-12T09:00:00.000Z', // 6.3d stale + P0 + in 3-node cycle!
            labels: ['p0-release-blocker', 'ledger'],
            blocks: ['PAY-109', 'PAY-115'],
            linkedConfluencePageIds: ['55101'],
          },
          {
            key: 'PAY-109',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Migrate settlement batch worker to v4 partition schema',
            status: 'In Progress',
            statusCategory: 'In Progress',
            priority: 'High',
            assignee: { accountId: 'u-elena', displayName: 'Elena Vance' },
            updatedAt: '2026-12-11T15:00:00.000Z', // 7d stale + in cycle + drifted spec
            labels: ['database-migration'],
            blocks: ['PAY-112', 'PAY-116'],
            linkedConfluencePageIds: ['55103'],
          },
          {
            key: 'PAY-112',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Validate idempotency replay cursor against new batch partitions',
            status: 'Blocked',
            statusCategory: 'In Progress',
            priority: 'Highest',
            assignee: { accountId: 'u-elena', displayName: 'Elena Vance' },
            updatedAt: '2026-12-13T10:00:00.000Z', // 5.2d stale + closes cycle PAY-104 -> PAY-109 -> PAY-112 -> PAY-104
            labels: ['verification'],
            blocks: ['PAY-104', 'PAY-118'],
            linkedConfluencePageIds: [], // Missing Confluence spec on P0!
          },
          {
            key: 'PAY-115',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Run chaos failover test on EU-West settlement region',
            status: 'To Do',
            statusCategory: 'To Do',
            priority: 'High',
            assignee: null, // Unassigned high-priority issue!
            updatedAt: '2026-12-17T14:00:00.000Z',
            labels: ['resilience'],
            blocks: ['PAY-119'],
            linkedConfluencePageIds: [], // Missing spec
          },
          {
            key: 'PAY-116',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Backfill historical fee reconciliation ledger rows',
            status: 'In Review',
            statusCategory: 'In Progress',
            priority: 'Medium',
            assignee: { accountId: 'u-elena', displayName: 'Elena Vance' },
            updatedAt: '2026-12-17T11:00:00.000Z',
            labels: ['reconciliation'],
            blocks: ['PAY-118'],
            linkedConfluencePageIds: ['55103'],
          },
          {
            key: 'PAY-118',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Production canary rollout & telemetry dashboard verification',
            status: 'To Do',
            statusCategory: 'To Do',
            priority: 'High',
            assignee: { accountId: 'u-marcus', displayName: 'Marcus Chen' },
            updatedAt: '2026-12-17T16:00:00.000Z',
            labels: ['release-canary'],
            blocks: ['PAY-119'],
            linkedConfluencePageIds: ['55102'],
          },
          {
            key: 'PAY-119',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Final compliance cutover & external merchant announcement',
            status: 'To Do',
            statusCategory: 'To Do',
            priority: 'Medium',
            assignee: { accountId: 'u-elena', displayName: 'Elena Vance' },
            updatedAt: '2026-12-18T09:00:00.000Z',
            labels: ['launch'],
            blocks: [],
            linkedConfluencePageIds: ['55102'],
          },
          {
            key: 'PAY-120',
            projectKey: 'PAY',
            fixVersion: 'v4.2',
            summary: 'Emit structured OpenTelemetry spans for webhook dispatch',
            status: 'Done',
            statusCategory: 'Done',
            priority: 'Low',
            assignee: { accountId: 'u-priya', displayName: 'Priya Nair' },
            updatedAt: '2026-12-16T17:00:00.000Z',
            labels: ['observability'],
            blocks: [],
            linkedConfluencePageIds: ['55102'],
          },
        ],
      },
      AUTH: {
        key: 'AUTH',
        name: 'Identity & SSO SDK',
        defaultFixVersion: 'v2.1',
        fixVersions: ['v2.1'],
        issues: [
          {
            key: 'AUTH-201',
            projectKey: 'AUTH',
            fixVersion: 'v2.1',
            summary: 'Upgrade OAuth 2.1 PKCE verifier entropy checks',
            status: 'Done',
            statusCategory: 'Done',
            priority: 'High',
            assignee: { accountId: 'u-sam', displayName: 'Samira Al-Mansoor' },
            updatedAt: '2026-12-16T10:00:00.000Z',
            labels: ['security'],
            blocks: ['AUTH-204'],
            linkedConfluencePageIds: ['55201'],
          },
          {
            key: 'AUTH-202',
            projectKey: 'AUTH',
            fixVersion: 'v2.1',
            summary: 'Rotate JWKS cache TTL jitter to prevent thundering herd',
            status: 'Done',
            statusCategory: 'Done',
            priority: 'Medium',
            assignee: { accountId: 'u-devon', displayName: 'Devon Park' },
            updatedAt: '2026-12-17T11:00:00.000Z',
            labels: ['reliability'],
            blocks: [],
            linkedConfluencePageIds: ['55201'],
          },
          {
            key: 'AUTH-203',
            projectKey: 'AUTH',
            fixVersion: 'v2.1',
            summary: 'Verify SOC-2 audit event schema parity across tenants',
            status: 'Done',
            statusCategory: 'Done',
            priority: 'High',
            assignee: { accountId: 'u-sam', displayName: 'Samira Al-Mansoor' },
            updatedAt: '2026-12-17T15:00:00.000Z',
            labels: ['compliance'],
            blocks: [],
            linkedConfluencePageIds: ['55201'],
          },
          {
            key: 'AUTH-204',
            projectKey: 'AUTH',
            fixVersion: 'v2.1',
            summary: 'Publish SDK v2.1 changelog & npm provenance attestation',
            status: 'In Review',
            statusCategory: 'In Progress',
            priority: 'Medium',
            assignee: { accountId: 'u-devon', displayName: 'Devon Park' },
            updatedAt: '2026-12-18T12:00:00.000Z',
            labels: ['release-notes'],
            blocks: [],
            linkedConfluencePageIds: ['55201'],
          },
        ],
      },
    },
    comments: [],
    publishedPages: [],
  };
}

/**
 * In-memory Atlassian API adapter implementing the exact same interface as `src/atlassian-client.js`.
 */
export function createMockAtlassianClient(initialState = createInitialDemoState()) {
  const state = structuredClone(initialState);

  return {
    state,

    async listReleases() {
      return Object.values(state.projects).map((p) => ({
        projectKey: p.key,
        projectName: p.name,
        defaultFixVersion: p.defaultFixVersion,
        fixVersions: p.fixVersions,
        issueCount: p.issues.length,
      }));
    },

    async fetchReleaseContext({ projectKey, fixVersion }) {
      const normalizedKey = String(projectKey || 'PAY').toUpperCase();
      const project = state.projects[normalizedKey] || Object.values(state.projects)[0];
      const targetVersion = fixVersion || project.defaultFixVersion;
      const issues = project.issues.filter(
        (i) => !targetVersion || targetVersion === 'ALL' || i.fixVersion === targetVersion
      );

      const referencedPageIds = new Set();
      for (const issue of issues) {
        for (const pid of issue.linkedConfluencePageIds || []) {
          referencedPageIds.add(String(pid));
        }
      }

      const confluencePages = state.confluencePages.filter((p) => referencedPageIds.has(String(p.id)));
      return {
        projectKey: project.key,
        projectName: project.name,
        fixVersion: targetVersion,
        issues: structuredClone(issues),
        confluencePages: structuredClone(confluencePages),
        nowIso: state.nowIso,
        teamworkGraphMeta: {
          enabled: true,
          source: 'teamwork-graph',
          traversedEdges: issues.reduce((acc, i) => acc + (i.linkedConfluencePageIds?.length || 0), 0),
          linkedPagesDiscovered: confluencePages.length,
        },
      };
    },

    async escalateIssue({ issueKey, label = 'shipguard-escalated', commentAdf }) {
      const key = String(issueKey).toUpperCase();
      for (const project of Object.values(state.projects)) {
        const found = project.issues.find((i) => i.key === key);
        if (found) {
          if (!Array.isArray(found.labels)) found.labels = [];
          if (!found.labels.includes(label)) found.labels.push(label);
          const comment = {
            id: `CMT-${state.comments.length + 1}`,
            issueKey: key,
            createdAt: new Date().toISOString(),
            body: commentAdf,
          };
          state.comments.push(comment);
          return {
            issueKey: key,
            labelAdded: label,
            commentId: comment.id,
            status: 'ESCALATED',
          };
        }
      }
      throw new Error(`Issue ${key} not found`);
    },

    async createConfluencePage({ spaceKey, title, adfDocument }) {
      const normalizedSpace = String(spaceKey || 'ENG').toUpperCase();
      const space =
        state.spaces.find((s) => s.key === normalizedSpace) || state.spaces[0];
      const id = String(70000 + state.publishedPages.length + 1);
      const page = {
        id,
        spaceId: space.id,
        spaceKey: space.key,
        title,
        status: 'current',
        representation: 'atlas_doc_format',
        createdAt: new Date().toISOString(),
        url: `https://demo.atlassian.net/wiki/spaces/${space.key}/pages/${id}`,
        body: {
          representation: 'atlas_doc_format',
          value: JSON.stringify(adfDocument),
        },
        adfDocument,
      };
      state.publishedPages.unshift(page);
      return page;
    },

    async breakCycleLink({ fromKey, toKey }) {
      for (const project of Object.values(state.projects)) {
        const issue = project.issues.find((i) => i.key === fromKey);
        if (issue && Array.isArray(issue.blocks)) {
          issue.blocks = issue.blocks.filter((k) => k !== toKey);
          return { removed: true, fromKey, toKey };
        }
      }
      return { removed: false, fromKey, toKey };
    },
  };
}
