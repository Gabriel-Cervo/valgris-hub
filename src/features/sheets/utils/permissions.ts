import type { AuthSession, CharacterSheet, UserRole } from '../../../types';

/**
 * Determina se o usuário atual pode editar valores operacionais (PV/PD/PA, cargas, notas, lesões) da ficha.
 */
export function canEditOperationalSheet(
  sheetId: string,
  effectiveRole: UserRole,
  session: Pick<AuthSession, 'playerSheetId'>
): boolean {
  if (effectiveRole === 'dm') return true;
  if (!session.playerSheetId) return false;
  return session.playerSheetId === sheetId;
}

/**
 * Determina se o usuário atual pode alterar estrutura da ficha (atributos, perícias, nome, cartas vinculadas, dmNotes).
 */
export function canEditStructuralSheet(effectiveRole: UserRole): boolean {
  return effectiveRole === 'dm';
}

/**
 * Escolhe qual ficha deve abrir inicialmente conforme a sessão.
 */
export function resolveInitialSheetId(
  sheets: CharacterSheet[],
  session: Pick<AuthSession, 'playerSheetId'>,
  currentId: string | null
): string | null {
  if (sheets.length === 0) return null;
  if (currentId && sheets.some((s) => s.id === currentId)) return currentId;
  if (session.playerSheetId && sheets.some((s) => s.id === session.playerSheetId)) {
    return session.playerSheetId;
  }
  return sheets[0].id;
}
