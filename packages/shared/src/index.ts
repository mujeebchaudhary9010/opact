export * from './schemas';
export * from './score';

export const APP_NAME = 'OPACT';

export function formatScore(score: number | null): string {
  if (score == null) return 'Not enough data';
  return `${Math.round(score * 100)}`;
}
