/**
 * Note text rules (pure), the same limits the server checks: 1 to 2000 characters. The panel also refuses
 * text that is only spaces, so a blank note is never saved.
 */

export const NOTE_MAX_LENGTH = 2000;

/** Why the text cannot be saved, or null when it can. */
export function noteProblem(text: string): 'empty' | 'too_long' | null {
  if (text.trim() === '') return 'empty';
  if (text.length > NOTE_MAX_LENGTH) return 'too_long';
  return null;
}
