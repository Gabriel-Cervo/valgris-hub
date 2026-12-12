import type { DieStep } from '../../../types';

export interface PrintableSkillRow {
  key: string;
  label: string;
  die: DieStep;
  /** Dado do atributo ligado à perícia (para quem rola dados físicos) */
  attrDie: DieStep;
}
