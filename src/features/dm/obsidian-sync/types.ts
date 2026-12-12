import type { ParsedObsidianNote } from '../../../lib/obsidian-parser';

export interface PendingImportFile {
  id: string;
  sourceLabel: string;
  parsed: ParsedObsidianNote;
}

export type ExportSection = 'threats' | 'challenges' | 'sheets' | 'castle';
