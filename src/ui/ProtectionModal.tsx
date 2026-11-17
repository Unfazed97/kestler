import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { RuleMatch } from '../engine';
import type { PageTheme } from '../content/theme';
import { SHORT_LABELS, TYPE_LABELS } from './labels';
import { toSegments } from './segments';

export interface ProtectionModalProps {
  /** Le message tel que tapé par l'utilisateur. */
  text: string;
  /** Ce que le moteur a détecté. */
  matches: RuleMatch[];
  /** Thème du site : fond #F2F0EF en clair, #353535 en sombre. */
  theme: PageTheme;
  /** Jetons qui seraient attribués aux correspondances gardées (aperçu, sans rien enregistrer). */
  previewTokens: (kept: RuleMatch[]) => string[];
  onConfirm: (kept: RuleMatch[]) => void;
  onSendRaw: () => void;
  onCancel: () => void;
}

export function ProtectionModal(props: ProtectionModalProps) {
  // Index des détections gardées (toutes au départ). Un clic en retire ou en remet une.
  const [kept, setKept] = useState(() => new Set(props.matches.map((_, i) => i)));
  const confirmRef = useRef<HTMLButtonElement>(null);

  const keptMatches = props.matches.filter((_, i) => kept.has(i));
  const tokens = useMemo(() => props.previewTokens(keptMatches), [kept]);
  const tokenOf = (index: number) => tokens[keptMatches.indexOf(props.matches[index]!)];
  const segments = useMemo(() => toSegments(props.text, props.matches), [props.text, props.matches]);

  useEffect(() => confirmRef.current?.focus(), []);

  function toggle(index: number) {
    const next = new Set(kept);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setKept(next);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      props.onCancel();
    }
  }

  const count = props.matches.length;

  return (
    <div
      class={`fixed inset-0 z-[2147483647] flex items-center justify-center p-4 font-kestler text-k-text ${
        props.theme === 'light' ? 'kestler-light bg-black/15' : 'kestler-dark bg-black/30'
      }`}
      onKeyDown={onKeyDown}
      onClick={(e) => e.target === e.currentTarget && props.onCancel()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="kestler-title"
        class="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden kestler-glass rounded-2xl text-[15px] leading-normal"
      >
        <header class="flex items-center gap-3 border-b border-k-line px-6 py-4">
          <span class="size-2.5 rounded-full bg-kestler-accent" aria-hidden="true" />
          <span class="text-lg font-semibold tracking-tight">Kestler</span>
          <span id="kestler-title" class="ml-auto text-sm text-k-text/70">
            {count} donnée{count > 1 ? 's' : ''} sensible{count > 1 ? 's' : ''} détectée
            {count > 1 ? 's' : ''}
          </span>
        </header>

        <div class="flex flex-col gap-5 overflow-y-auto px-6 py-5">
          <div class="max-h-48 overflow-y-auto rounded-xl border border-k-line p-4 text-sm whitespace-pre-wrap break-words">
            {segments.map((segment, i) =>
              segment.matchIndex === undefined ? (
                <span key={i}>{segment.text}</span>
              ) : (
                // Un <span> plutôt qu'un <button> : Chrome n'autorise pas de retour à la
                // ligne à l'intérieur d'un bouton, ce qui casserait le texte.
                <span
                  key={i}
                  role="button"
                  tabIndex={0}
                  aria-pressed={kept.has(segment.matchIndex)}
                  onClick={() => toggle(segment.matchIndex!)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      toggle(segment.matchIndex!);
                    }
                  }}
                  title={kept.has(segment.matchIndex) ? 'Cliquer pour ne pas protéger' : 'Cliquer pour protéger'}
                  class={
                    kept.has(segment.matchIndex)
                      ? 'cursor-pointer rounded bg-kestler-accent/25 px-0.5 text-k-mark [box-decoration-break:clone]'
                      : 'cursor-pointer rounded px-0.5 text-k-text/50 line-through [box-decoration-break:clone]'
                  }
                >
                  {segment.text}
                </span>
              ),
            )}
          </div>

          <ul class="flex flex-col gap-1">
            {props.matches.map((match, i) => (
              <li key={i}>
                <label class="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-k-text/5">
                  <input
                    type="checkbox"
                    checked={kept.has(i)}
                    onChange={() => toggle(i)}
                    class="size-4 accent-kestler-accent"
                  />
                  <span
                    class="shrink-0 rounded-full border border-k-line px-2 py-0.5 text-xs text-k-text/70"
                    title={TYPE_LABELS[match.type]}
                  >
                    {SHORT_LABELS[match.type]}
                  </span>
                  <span class={`min-w-0 truncate ${kept.has(i) ? '' : 'text-k-text/50 line-through'}`}>
                    {match.value}
                  </span>
                  <span class="ml-auto shrink-0 font-mono text-xs text-k-mark">
                    {kept.has(i) ? `→ ${tokenOf(i)}` : 'envoyé tel quel'}
                  </span>
                </label>
              </li>
            ))}
          </ul>

          <p class="text-xs text-k-text/50">
            L'IA ne recevra que les jetons. Les vraies valeurs seront réaffichées dans sa réponse,
            uniquement sur votre écran.
          </p>
        </div>

        <footer class="flex flex-wrap items-center gap-2 border-t border-k-line px-6 py-4">
          <button
            type="button"
            onClick={props.onSendRaw}
            class="rounded-lg px-3 py-2 text-sm text-k-text/60 hover:text-k-text"
          >
            Envoyer sans protéger
          </button>
          <button
            type="button"
            onClick={props.onCancel}
            class="ml-auto rounded-lg border border-k-line px-4 py-2 text-sm hover:bg-k-text/5"
          >
            Modifier
          </button>
          <button
            ref={confirmRef}
            type="button"
            onClick={() => props.onConfirm(keptMatches)}
            class="rounded-lg bg-kestler-accent px-4 py-2 text-sm font-semibold text-kestler-bg hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-k-text"
          >
            Envoyer anonymisé
          </button>
        </footer>
      </div>
    </div>
  );
}
