/**
 * ShipGuard AI — Forge Function Entrypoints for Rovo Agent & `rovo:mcp` Actions
 *
 * Each exported function maps directly to a `modules.function` handler in `manifest.yml`.
 */

import { createAtlassianClient } from './atlassian-client.js';
import { storage } from './storage.js';
import { createRovoActions } from './rovo-core.js';

const actions = createRovoActions({
  atlassian: createAtlassianClient(),
  storage,
});

export async function analyzeReleaseReadiness(payload) {
  return actions.analyzeReleaseReadiness(payload);
}

export async function detectDependencyCycles(payload) {
  return actions.detectDependencyCycles(payload);
}

export async function auditSpecDrift(payload) {
  return actions.auditSpecDrift(payload);
}

export async function escalateStaleBlockers(payload) {
  return actions.escalateStaleBlockers(payload);
}

export async function publishReadinessReport(payload) {
  return actions.publishReadinessReport(payload);
}
