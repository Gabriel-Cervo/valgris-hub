import { readJson, writeJson } from '../../../lib/storage';

export function readChecklistRecord(storageKey: string): Record<string, boolean> {
  const parsed = readJson<Record<string, boolean>>(storageKey, {});
  return parsed && typeof parsed === 'object' ? parsed : {};
}

export function writeChecklistRecord(storageKey: string, record: Record<string, boolean>): void {
  writeJson(storageKey, record);
}
