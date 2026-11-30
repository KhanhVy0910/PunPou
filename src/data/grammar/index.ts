import type { GrammarPoint } from '../../types/grammar';
import { SHIN_KANZEN_GRAMMAR } from './shinKanzen';
import { SOU_MATOME_W1_W2_GRAMMAR } from './souMatomeW1W2';
import { SOU_MATOME_W4_W5_W6_GRAMMAR } from './souMatomeW4W5W6';

export const ALL_GRAMMAR_POINTS: GrammarPoint[] = [
  ...SHIN_KANZEN_GRAMMAR,
  ...SOU_MATOME_W1_W2_GRAMMAR,
  ...SOU_MATOME_W4_W5_W6_GRAMMAR,
];

export const GRAMMAR_BY_ID: Record<string, GrammarPoint> = Object.fromEntries(
  ALL_GRAMMAR_POINTS.map((item) => [item.id, item])
);
