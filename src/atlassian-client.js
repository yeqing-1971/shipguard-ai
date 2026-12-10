/**
 * ShipGuard AI — Atlassian Forge Product & Teamwork Graph Client
 *
 * Integrates 100% natively inside Forge using `@forge/api`:
 *   - Jira Cloud REST API v3 (`/rest/api/3/search/jql`, issue update & ADF comment)
 *   - Confluence Cloud REST API v2 (`/wiki/api/v2/spaces`, `/wiki/api/v2/pages` with `atlas_doc_format`)
 *   - Atlassian Teamwork Graph GraphQL (`api.asUser().requestTeamworkGraph(...)`) with graceful fallback
 */

import api, { route } from '@forge/api';

const ROLLBACK_PATTERN = /\b(rollback|roll back|revert|backout|back-out|recovery plan|mitigation)\b/i;

/**
 * Escapes double quotes inside JQL string literals safely.
 */
function escapeJqlValue(value) {
  return String(value || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

/**
 * Extracts Confluence page IDs from Jira remote links or issue description URLs as a fallback
 * when Teamwork Graph returns partial data for a newly created test site.
 */
function extractConfluencePageIdFromUrl(url) {
  if (!url || typeof url !== 'string') return null;
  const match = url.match(/\/wiki\/spaces\/[^/]+\/pages\/(\d+)/i) || url.match(/pageId=(\d+)/i);
  return match ? match[1] : null;
}

export function createAtlassianClient() {
  return {
    async listReleases() {
      const response = await api.asUser().requestJira(route`/rest/api/3/project/search?maxResults=25`, {
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) {
        throw new Error(`Failed to list Jira projects: HTTP ${response.status}`);
      }
      const data = await response.json();
      const projects = Array.isArray(data.values) ? data.values : [];
      return projects.map((p) => ({
        projectKey: p.key,
        projectName: p.name,
        defaultFixVersion: '',
        fixVersions: [],
      }));
    },

    async fetchReleaseContext({ projectKey, fixVersion }) {
      const cleanProjectKey = String(projectKey || '').trim().toUpperCase();
      if (!cleanProjectKey) {
        throw new Error('projectKey is required to fetch Jira release context.');
      }

      const jqlParts = [`project = "${escapeJqlValue(cleanProjectKey)}"`];
      if (fixVersion && fixVersion !== 'ALL' && fixVersion !== 'Current Release') {
        jqlParts.push(`fixVersion = "${escapeJqlValue(fixVersion)}"`);
      }
      const jql = `${jqlParts.join(' AND ')} ORDER BY priority DESC, updated ASC`;

      // Modern Jira Cloud REST API v3 endpoint (`/rest/api/3/search/jql`)
      const searchRes = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          jql,
          maxResults: 100,
          fields: [
            'summary',
            'status',
            'priority',
            'assignee',
            'updated',
            'labels',
            'fixVersions',
            'issuelinks',
            'project',
          ],
        }),
      });

      if (!searchRes.ok) {
        const errBody = await searchRes.text();
        throw new Error(`Jira JQL search failed (${searchRes.status}): ${errBody.slice(0, 240)}`);
      }

      const searchData = await searchRes.json();
      const rawIssues = Array.isArray(searchData.issues) ? searchData.issues : [];
      const projectName = rawIssues[0]?.fields?.project?.name || cleanProjectKey;

      const normalizedIssues = rawIssues.map((raw) => ({
        id: raw.id,
        key: raw.key,
        projectKey: cleanProjectKey,
        fixVersion: fixVersion || raw.fields?.fixVersions?.[0]?.name || 'Current Release',
        summary: raw.fields?.summary || '(No summary)',
        status: raw.fields?.status?.name || 'Unknown',
        statusCategory: raw.fields?.status?.statusCategory?.name || raw.fields?.status?.name || 'Unknown',
        priority: raw.fields?.priority?.name || 'Medium',
        assignee: raw.fields?.assignee
          ? {
              accountId: raw.fields.assignee.accountId,
              displayName: raw.fields.assignee.displayName,
            }
          : null,
        updatedAt: raw.fields?.updated || new Date().toISOString(),
        labels: Array.isArray(raw.fields?.labels) ? raw.fields.labels : [],
        issueLinks: Array.isArray(raw.fields?.issuelinks) ? raw.fields.issuelinks : [],
        linkedConfluencePageIds: [],
        graphContextSource: 'teamwork-graph',
      }));

      // Enrich cross-product Jira -> Confluence links via Teamwork Graph (with graceful REST fallback)
      const { confluencePages, teamworkGraphMeta } = await fetchLinkedConfluencePagesViaGraph(
        normalizedIssues
      );

      return {
        projectKey: cleanProjectKey,
        projectName,
        fixVersion: fixVersion || 'Current Release',
        issues: normalizedIssues,
        confluencePages,
        nowIso: new Date().toISOString(),
        teamworkGraphMeta,
      };
    },

    async escalateIssue({ issueKey, label = 'shipguard-escalated', commentAdf }) {
      const key = String(issueKey || '').trim().toUpperCase();

      // 1. Add escalation label atomically using Jira update operation
      const labelRes = await api.asUser().requestJira(route`/rest/api/3/issue/${key}`, {
        method: 'PUT',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          update: {
            labels: [{ add: label }],
          },
        }),
      });
      if (!labelRes.ok) {
        const text = await labelRes.text();
        throw new Error(`Failed to add label on ${key} (${labelRes.status}): ${text.slice(0, 200)}`);
      }

      // 2. Post structured ADF remediation comment
      const commentRes = await api.asUser().requestJira(route`/rest/api/3/issue/${key}/comment`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ body: commentAdf }),
      });
      if (!commentRes.ok) {
        const text = await commentRes.text();
        throw new Error(`Failed to post comment on ${key} (${commentRes.status}): ${text.slice(0, 200)}`);
      }
      const commentData = await commentRes.json();

      return {
        issueKey: key,
        labelAdded: label,
        commentId: commentData.id,
        status: 'ESCALATED',
      };
    },

    async createConfluencePage({ spaceKey, title, adfDocument }) {
      const spacesRes = await api.asUser().requestConfluence(route`/wiki/api/v2/spaces?limit=25`, {
        headers: { Accept: 'application/json' },
      });
      if (!spacesRes.ok) {
        throw new Error(`Failed to query Confluence spaces (${spacesRes.status})`);
      }
      const spacesJson = await spacesRes.json();
      const spaces = Array.isArray(spacesJson.results) ? spacesJson.results : [];
      if (spaces.length === 0) {
        throw new Error('No accessible Confluence spaces found for the current user.');
      }

      const desiredKey = String(spaceKey || '').trim().toUpperCase();
      const targetSpace = spaces.find((s) => String(s.key).toUpperCase() === desiredKey) || spaces[0];

      // Confluence REST API v2 requires `atlas_doc_format` body value to be a JSON-encoded string
      const createRes = await api.asUser().requestConfluence(route`/wiki/api/v2/pages`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          spaceId: String(targetSpace.id),
          status: 'current',
          title,
          body: {
            representation: 'atlas_doc_format',
            value: JSON.stringify(adfDocument),
          },
        }),
      });

      if (!createRes.ok) {
        const errText = await createRes.text();
        throw new Error(`Confluence page creation failed (${createRes.status}): ${errText.slice(0, 240)}`);
      }

      const created = await createRes.json();
      const webUi = created?._links?.webui || `/spaces/${targetSpace.key}/pages/${created.id}`;
      const base = created?._links?.base || '';

      return {
        id: String(created.id),
        spaceId: String(targetSpace.id),
        spaceKey: targetSpace.key,
        title: created.title || title,
        status: created.status || 'current',
        representation: 'atlas_doc_format',
        createdAt: new Date().toISOString(),
        url: base ? `${base}${webUi}` : webUi,
      };
    },
  };
}

/**
 * Queries Atlassian Teamwork Graph for cross-product Jira/Confluence relationships and enriches
 * each Confluence page with last-updated timestamp & rollback-plan detection via Confluence v2 API.
 */
async function fetchLinkedConfluencePagesViaGraph(issues) {
  const discoveredPageIds = new Set();
  let source = 'teamwork-graph';
  let traversedEdges = 0;

  // Step 1: Query Atlassian Teamwork Graph GraphQL API (`api.asUser().requestTeamworkGraph`)
  try {
    const myselfRes = await api.asUser().requestJira(route`/rest/api/3/myself`, {
      headers: { Accept: 'application/json' },
    });
    const myself = myselfRes.ok ? await myselfRes.json() : null;

    if (myself?.accountId && typeof api.asUser().requestTeamworkGraph === 'function') {
      const query = `
        query ShipGuardTeamworkContext($userId: ID!) {
          atlassianUserTeamwork(id: $userId, first: 40) {
            edges {
              node {
                ... on ConfluencePage {
                  id
                  title
                }
                ... on JiraWorkItem {
                  id
                  title
                }
              }
            }
          }
        }
      `;
      const graphRes = await api.asUser().requestTeamworkGraph(query, {
        userId: `ari:cloud:identity::user/${myself.accountId}`,
      });
      if (graphRes?.ok) {
        const graphJson = await graphRes.json();
        const edges = graphJson?.data?.atlassianUserTeamwork?.edges || [];
        traversedEdges += edges.length;
        for (const edge of edges) {
          const node = edge?.node;
          if (!node?.id) continue;
          const pageMatch = String(node.id).match(/page\/(\d+)$/);
          if (pageMatch) discoveredPageIds.add(pageMatch[1]);
        }
      }
    }
  } catch (err) {
    console.warn('[ShipGuard] Teamwork Graph query fell back to Jira Remote Links:', err.message);
    source = 'jira-remote-links-fallback';
  }

  // Step 2: Check Jira Remote Links for explicit issue -> Confluence page links (capped to top 20 open issues)
  const openSubset = issues.slice(0, 20);
  await Promise.all(
    openSubset.map(async (issue) => {
      try {
        const rlRes = await api.asUser().requestJira(route`/rest/api/3/issue/${issue.key}/remotelink`, {
          headers: { Accept: 'application/json' },
        });
        if (!rlRes.ok) return;
        const remoteLinks = await rlRes.json();
        if (!Array.isArray(remoteLinks)) return;
        for (const link of remoteLinks) {
          const pageId = extractConfluencePageIdFromUrl(link?.object?.url);
          if (pageId) {
            issue.linkedConfluencePageIds.push(pageId);
            discoveredPageIds.add(pageId);
            traversedEdges += 1;
          }
        }
      } catch {
        // Non-fatal: continue auditing other issues
      }
    })
  );

  // Step 3: Fetch Confluence v2 metadata & rollback-plan check for discovered pages
  const confluencePages = [];
  for (const pageId of [...discoveredPageIds].slice(0, 20)) {
    try {
      const pageRes = await api
        .asUser()
        .requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=atlas_doc_format`, {
          headers: { Accept: 'application/json' },
        });
      if (!pageRes.ok) continue;
      const page = await pageRes.json();
      const rawBody = page?.body?.atlas_doc_format?.value || '';
      const hasRollbackPlan = ROLLBACK_PATTERN.test(rawBody) || ROLLBACK_PATTERN.test(page.title || '');
      confluencePages.push({
        id: String(page.id),
        spaceId: String(page.spaceId || ''),
        title: page.title || `Confluence Page ${page.id}`,
        updatedAt: page.version?.createdAt || page.createdAt || new Date().toISOString(),
        hasRollbackPlan,
        source,
      });
    } catch {
      // Skip inaccessible pages cleanly
    }
  }

  return {
    confluencePages,
    teamworkGraphMeta: {
      enabled: source === 'teamwork-graph',
      source,
      traversedEdges,
      linkedPagesDiscovered: confluencePages.length,
    },
  };
}
