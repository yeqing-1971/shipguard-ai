/**
 * ShipGuard AI — Atlassian Forge Hosted Key-Value Store (`@forge/kvs`) Adapter
 *
 * Uses Atlassian's Runs-on-Atlassian Forge Storage (`storage:app` scope) with zero external DB.
 */

import { kvs } from '@forge/kvs';
import { createStorageService } from './storage-core.js';

export const storage = createStorageService({
  async get(key) {
    return kvs.get(key);
  },
  async set(key, value) {
    return kvs.set(key, value);
  },
  async delete(key) {
    return kvs.delete(key);
  },
});

export default storage;
