/**
 * ShipGuard AI — Forge UI Kit Resolver Entrypoint (`modules.function[key=resolver]`)
 *
 * Powers both `jira:projectPage` (ShipGuard Release Cockpit) and `jira:issuePanel`
 * (ShipGuard Blocker & Drift Radar) natively on Atlassian Forge.
 */

import Resolver from '@forge/resolver';
import { createAtlassianClient } from './atlassian-client.js';
import { storage } from './storage.js';
import { createRovoActions, MCP_TOOL_CATALOG } from './rovo-core.js';

const resolver = new Resolver();
const atlassian = createAtlassianClient();
const rovoActions = createRovoActions({ atlassian, storage });

function resolveProjectKey(req) {
  return (
    req?.payload?.projectKey ||
    req?.context?.extension?.project?.key ||
    (req?.context?.extension?.issue?.key ? String(req.context.extension.issue.key).split('-')[0] : null) ||
    'PAY'
  );
}

resolver.define('getReleaseAudit', async (req) => {
  const projectKey = resolveProjectKey(req);
  const fixVersion = req?.payload?.fixVersion || undefined;
  const result = await rovoActions.analyzeReleaseReadiness({ projectKey, fixVersion });
  const history = await storage.getAuditHistory(projectKey);
  return {
    audit: result.audit,
    history,
    mcpTools: MCP_TOOL_CATALOG,
  };
});

resolver.define('getIssueRadar', async (req) => {
  const issueKey = req?.payload?.issueKey || req?.context?.extension?.issue?.key;
  const projectKey = resolveProjectKey(req);
  const fixVersion = req?.payload?.fixVersion || undefined;
  if (!issueKey) {
    throw new Error('Issue key not available in Jira context.');
  }
  return rovoActions.getIssueRadar({ projectKey, fixVersion, issueKey });
});

resolver.define('getPolicy', async (req) => {
  const projectKey = resolveProjectKey(req);
  return storage.getPolicy(projectKey);
});

resolver.define('savePolicy', async (req) => {
  const projectKey = resolveProjectKey(req);
  return storage.savePolicy(projectKey, req?.payload?.policy || {});
});

resolver.define('escalateBlockers', async (req) => {
  const projectKey = resolveProjectKey(req);
  const fixVersion = req?.payload?.fixVersion || undefined;
  const dryRun = req?.payload?.dryRun === undefined ? true : Boolean(req.payload.dryRun);
  return rovoActions.escalateStaleBlockers({ projectKey, fixVersion, dryRun });
});

resolver.define('publishConfluenceReport', async (req) => {
  const projectKey = resolveProjectKey(req);
  const fixVersion = req?.payload?.fixVersion || undefined;
  const spaceKey = req?.payload?.spaceKey || undefined;
  return rovoActions.publishReadinessReport({ projectKey, fixVersion, spaceKey });
});

resolver.define('getAuditHistory', async (req) => {
  const projectKey = resolveProjectKey(req);
  return storage.getAuditHistory(projectKey);
});

export const handler = resolver.getDefinitions();
