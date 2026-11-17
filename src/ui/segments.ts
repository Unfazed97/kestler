import type { RuleMatch } from '../engine';

/** Un morceau du texte : soit du texte normal, soit une détection (index dans la liste). */
export interface Segment {
  text: string;
  matchIndex?: number;
}

/** Découpe le texte en morceaux pour surligner les détections. `matches` : triées, sans chevauchement. */
export function toSegments(text: string, matches: readonly RuleMatch[]): Segment[] {
  const segments: Segment[] = [];
  let cursor = 0;
  matches.forEach((m, matchIndex) => {
    if (m.start > cursor) segments.push({ text: text.slice(cursor, m.start) });
    segments.push({ text: text.slice(m.start, m.end), matchIndex });
    cursor = m.end;
  });
  if (cursor < text.length) segments.push({ text: text.slice(cursor) });
  return segments;
}
