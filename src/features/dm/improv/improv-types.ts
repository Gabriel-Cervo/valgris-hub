import type { DmState } from '../../../types';

export type UpdateDm = (updater: (prev: DmState) => DmState) => void;
