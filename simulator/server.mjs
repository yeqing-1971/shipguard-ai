/**
 * ShipGuard AI — Zero-Dependency Local Interactive Simulator & Demo Server
 *
 * Runs the exact same deterministic analyzer (`src/analyzer.js`), ADF generator (`src/adf.js`),
 * KVS storage service (`src/storage-core.js`), and Rovo/MCP action handlers (`src/rovo-core.js`)
 * locally on Node.js 24 without requiring external packages or an Atlassian Cloud site.
 */

import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

import { createInitialDemoState, createMockAtlassianClient } from '../src/demo-data.js';
import { createMemoryKvs, createStorageService } from '../src/storage-core.js';
import { createRovoActions, MCP_TOOL_CATALOG } from '../src/rovo-core.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const INDEX_HTML_PATH = path.join(__dirname, 'public', 'index.html');

function sendJson(res, statusCode, data) {
  const body = JSON.stringify(data, null, 2);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch {
    throw Object.assign(new Error('Invalid JSON request body'), { statusCode: 400 });
  }
}

export function createSimulatorApp() {
  let atlassian;
  let storage;
  let rovo;

  function resetState() {
    atlassian = createMockAtlassianClient(createInitialDemoState());
    storage = createStorageService(createMemoryKvs());
    rovo = createRovoActions({ atlassian, storage });
  }

  resetState();

  async function handleRequest(req, res) {
    const url = new URL(req.url || '/', `http://${req.headers.host || '127.0.0.1'}`);
    const pathname = url.pathname;
    const method = (req.method || 'GET').toUpperCase();

    try {
      // Static UI entrypoint
      if (method === 'GET' && (pathname === '/' || pathname === '/index.html')) {
        const html = await readFile(INDEX_HTML_PATH, 'utf8');
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(html);
        return;
      }

      if (method === 'GET' && pathname === '/api/health') {
        sendJson(res, 200, {
          ok: true,
          service: 'shipguard-ai-simulator',
          runtime: process.version,
          runsOnAtlassian: true,
          forgeModules: [
            'jira:projectPage',
            'jira:issuePanel',
            'rovo:agent',
            'rovo:mcp',
            'action (5 tools)',
            '@forge/kvs',
            'requestTeamworkGraph',
          ],
        });
        return;
      }

      if (method === 'GET' && pathname === '/api/releases') {
        const releases = await atlassian.listReleases();
        sendJson(res, 200, { releases });
        return;
      }

      if (method === 'GET' && pathname === '/api/mcp/tools') {
        sendJson(res, 200, {
          appRovo: {
            tag: 'shipgrd',
            description:
              'Audit Jira release readiness, blocker cycles, spec drift, and publish Confluence sign-off.',
            keywords: ['release-gate', 'blockers', 'risk-audit', 'adf-report'],
          },
          mcpModule: {
            key: 'shipguard-mcp',
            name: 'ShipGuard MCP',
          },
          tools: MCP_TOOL_CATALOG.map((t) => ({
            ...t,
            mcpName: `shipgrd__${t.key}`,
          })),
        });
        return;
      }

      if (method === 'GET' && pathname === '/api/audit') {
        const projectKey = (url.searchParams.get('projectKey') || 'PAY').toUpperCase();
        const fixVersion = url.searchParams.get('fixVersion') || undefined;
        const staleDays = url.searchParams.get('staleDays')
          ? Number(url.searchParams.get('staleDays'))
          : undefined;
        const result = await rovo.analyzeReleaseReadiness({ projectKey, fixVersion, staleDays });
        const [history, policy] = await Promise.all([
          storage.getAuditHistory(projectKey),
          storage.getPolicy(projectKey),
        ]);
        sendJson(res, 200, {
          audit: result.audit,
          summary: result.summary,
          history,
          policy,
          publishedPages: atlassian.state.publishedPages,
          commentsCount: atlassian.state.comments.length,
        });
        return;
      }

      if (method === 'GET' && pathname.startsWith('/api/issue/')) {
        const issueKey = decodeURIComponent(pathname.slice('/api/issue/'.length)).toUpperCase();
        const projectKey =
          (url.searchParams.get('projectKey') || issueKey.split('-')[0] || 'PAY').toUpperCase();
        const fixVersion = url.searchParams.get('fixVersion') || undefined;
        const radar = await rovo.getIssueRadar({ projectKey, fixVersion, issueKey });
        sendJson(res, 200, radar);
        return;
      }

      if (method === 'GET' && pathname === '/api/history') {
        const projectKey = (url.searchParams.get('projectKey') || 'PAY').toUpperCase();
        const history = await storage.getAuditHistory(projectKey);
        const escalations = await storage.getEscalations(projectKey);
        sendJson(res, 200, { projectKey, history, escalations });
        return;
      }

      if (method === 'GET' && pathname === '/api/policy') {
        const projectKey = (url.searchParams.get('projectKey') || 'PAY').toUpperCase();
        const policy = await storage.getPolicy(projectKey);
        sendJson(res, 200, { projectKey, policy });
        return;
      }

      if (method === 'POST' && pathname === '/api/policy') {
        const body = await readJsonBody(req);
        const projectKey = String(body.projectKey || 'PAY').toUpperCase();
        const saved = await storage.savePolicy(projectKey, body.policy || body);
        sendJson(res, 200, { projectKey, policy: saved });
        return;
      }

      if (method === 'POST' && pathname === '/api/rovo/chat') {
        const body = await readJsonBody(req);
        const response = await rovo.handleRovoChatPrompt({
          prompt: body.prompt || 'Is our release ready to ship?',
          projectKey: body.projectKey || 'PAY',
          fixVersion: body.fixVersion,
        });
        sendJson(res, 200, response);
        return;
      }

      if (method === 'POST' && pathname.startsWith('/api/rovo/action/')) {
        const actionKey = decodeURIComponent(pathname.slice('/api/rovo/action/'.length));
        const body = await readJsonBody(req);
        const handlers = {
          'analyze-release-readiness': (p) => rovo.analyzeReleaseReadiness(p),
          'detect-dependency-cycles': (p) => rovo.detectDependencyCycles(p),
          'audit-spec-drift': (p) => rovo.auditSpecDrift(p),
          'escalate-stale-blockers': (p) => rovo.escalateStaleBlockers(p),
          'publish-readiness-report': (p) => rovo.publishReadinessReport(p),
        };
        const fn = handlers[actionKey];
        if (!fn) {
          sendJson(res, 404, { error: `Unknown Rovo/MCP action: ${actionKey}` });
          return;
        }
        const result = await fn(body);
        sendJson(res, 200, result);
        return;
      }

      if (method === 'POST' && pathname === '/api/actions/escalate') {
        const body = await readJsonBody(req);
        const result = await rovo.escalateStaleBlockers({
          projectKey: body.projectKey || 'PAY',
          fixVersion: body.fixVersion,
          dryRun: body.dryRun === undefined ? true : Boolean(body.dryRun),
        });
        sendJson(res, 200, result);
        return;
      }

      if (method === 'POST' && pathname === '/api/actions/break-cycle') {
        const body = await readJsonBody(req);
        const fromKey = String(body.fromKey || 'PAY-112').toUpperCase();
        const toKey = String(body.toKey || 'PAY-104').toUpperCase();
        const projectKey = String(body.projectKey || fromKey.split('-')[0] || 'PAY').toUpperCase();
        const removed = await atlassian.breakCycleLink({ fromKey, toKey });
        const refreshed = await rovo.analyzeReleaseReadiness({
          projectKey,
          fixVersion: body.fixVersion,
        });
        sendJson(res, 200, {
          ...removed,
          updatedDecision: refreshed.decision,
          updatedConfidenceScore: refreshed.confidenceScore,
          audit: refreshed.audit,
        });
        return;
      }

      if (method === 'POST' && pathname === '/api/actions/publish-report') {
        const body = await readJsonBody(req);
        const result = await rovo.publishReadinessReport({
          projectKey: body.projectKey || 'PAY',
          fixVersion: body.fixVersion,
          spaceKey: body.spaceKey,
        });
        sendJson(res, 200, result);
        return;
      }

      if (method === 'POST' && pathname === '/api/reset') {
        resetState();
        sendJson(res, 200, { ok: true, message: 'Demo state reset cleanly.' });
        return;
      }

      sendJson(res, 404, { error: `Not found: ${method} ${pathname}` });
    } catch (err) {
      const code = err?.statusCode || 500;
      sendJson(res, code, { error: err?.message || 'Internal server error' });
    }
  }

  return {
    server: http.createServer(handleRequest),
    resetState,
  };
}

export async function startSimulatorServer({ port = Number(process.env.PORT || 4260), host = '127.0.0.1' } = {}) {
  const { server, resetState } = createSimulatorApp();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, resolve);
  });
  const addr = server.address();
  const baseUrl = `http://${host}:${addr.port}`;
  return { server, port: addr.port, baseUrl, resetState };
}

// Run directly when invoked as `node simulator/server.mjs`
const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  startSimulatorServer()
    .then(({ baseUrl }) => {
      console.log(`\n🛡️  ShipGuard AI Local Forge & Rovo Simulator running at ${baseUrl}`);
      console.log(`   • Control Center UI: ${baseUrl}/`);
      console.log(`   • Health Check:      ${baseUrl}/api/health`);
      console.log(`   • MCP Tool Catalog:  ${baseUrl}/api/mcp/tools`);
      console.log(`   • Press Ctrl+C to stop.\n`);
    })
    .catch((err) => {
      console.error('Failed to start ShipGuard AI simulator:', err);
      process.exit(1);
    });
}
