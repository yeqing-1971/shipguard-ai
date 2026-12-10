/**
 * ShipGuard AI — Pure Storage Service Factory (Forge KVS Compatible)
 *
 * Persists per-project Release Gate Policies, Audit History Snapshots, and Escalation Logs.
 * Zero external dependencies — works with real `@forge/kvs` in production and `createMemoryKvs()` locally.
 */

import { DEFAULT_POLICY, normalizePolicy } from './analyzer.js';

const MAX_HISTORY_PER_PROJECT = 20;

export function createMemoryKvs() {
  const store = new Map();
  return {
    async get(key) {
      return store.has(key) ? structuredClone(store.get(key)) : undefined;
    },
    async set(key, value) {
      store.set(key, structuredClone(value));
    },
    async delete(key) {
      store.delete(key);
    },
    _dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

export function createStorageService(kvsClient) {
  const policyKey = (projectKey) => `policy:${String(projectKey || 'DEFAULT').toUpperCase()}`;
  const historyKey = (projectKey) => `history:${String(projectKey || 'DEFAULT').toUpperCase()}`;
  const escalationsKey = (projectKey) => `escalations:${String(projectKey || 'DEFAULT').toUpperCase()}`;

  return {
    async getPolicy(projectKey) {
      const saved = await kvsClient.get(policyKey(projectKey));
      return saved ? normalizePolicy(saved) : { ...DEFAULT_POLICY };
    },

    async savePolicy(projectKey, policyOverrides) {
      const normalized = normalizePolicy(policyOverrides);
      await kvsClient.set(policyKey(projectKey), normalized);
      return normalized;
    },

    async saveAuditSnapshot(audit, extraMeta = {}) {
      const key = historyKey(audit.projectKey);
      const existing = (await kvsClient.get(key)) || [];
      const snapshot = {
        id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
        timestamp: audit.generatedAt || new Date().toISOString(),
        projectKey: audit.projectKey,
        fixVersion: audit.fixVersion,
        decision: audit.decision,
        confidenceScore: audit.confidenceScore,
        cycleCount: audit.metrics.cycleCount,
        staleBlockerCount: audit.metrics.staleBlockerCount,
        specDriftCount: audit.metrics.specDriftCount,
        completionPct: audit.metrics.completionPct,
        confluencePageUrl: extraMeta.confluencePageUrl || null,
        trigger: extraMeta.trigger || 'audit',
      };

      const next = [snapshot, ...existing].slice(0, MAX_HISTORY_PER_PROJECT);
      await kvsClient.set(key, next);
      return snapshot;
    },

    async getAuditHistory(projectKey) {
      const existing = await kvsClient.get(historyKey(projectKey));
      return Array.isArray(existing) ? existing : [];
    },

    async recordEscalation(projectKey, record) {
      const key = escalationsKey(projectKey);
      const existing = (await kvsClient.get(key)) || [];
      const entry = {
        timestamp: new Date().toISOString(),
        ...record,
      };
      const next = [entry, ...existing].slice(0, 50);
      await kvsClient.set(key, next);
      return entry;
    },

    async getEscalations(projectKey) {
      const existing = await kvsClient.get(escalationsKey(projectKey));
      return Array.isArray(existing) ? existing : [];
    },
  };
}
