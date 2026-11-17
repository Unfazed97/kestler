import type { RuleMatch } from '../types';

// Un octet : 0 à 255, sans zéro en tête ("01" refusé).
const OCTET = '(?:25[0-5]|2[0-4]\\d|1\\d\\d|[1-9]?\\d)';
// Pas collé à une lettre, un chiffre ou un point (sinon "1.2.3.4.5" ou "v1.2.3.4").
// Un point final est accepté : "serveur 10.0.0.1."
const IPV4 = new RegExp(`(?<![\\w.])${OCTET}(?:\\.${OCTET}){3}(?!\\w|\\.\\d)`, 'g');

// "version 1.2.3.4", "v. 10.0.1.2", "build 4.1.0.12" : numéros de version, pas des IP.
const VERSION_CONTEXT = /\b(?:v|ver|version|build|release)\.?\s*$/i;

export function findIpv4s(text: string): RuleMatch[] {
  const matches: RuleMatch[] = [];
  for (const m of text.matchAll(IPV4)) {
    const before = text.slice(Math.max(0, m.index - 12), m.index);
    if (VERSION_CONTEXT.test(before)) continue;
    matches.push({ type: 'IP', value: m[0], start: m.index, end: m.index + m[0].length });
  }
  return matches;
}
