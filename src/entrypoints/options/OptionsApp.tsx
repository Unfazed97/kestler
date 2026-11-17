import { useEffect, useState } from 'preact/hooks';
import type { EntityType } from '../../engine';
import { ALL_TYPES } from '../../engine';
import { DEFAULT_SETTINGS, settingsItem, type KestlerSettings } from '../../settings';
import { BrandLogo } from '../../ui/BrandLogo';
import { TYPE_EXAMPLES, TYPE_LABELS } from '../../ui/labels';
import { fold } from '../../engine/normalize';

export function OptionsApp() {
  const [settings, setSettings] = useState<KestlerSettings>(DEFAULT_SETTINGS);
  const [loaded, setLoaded] = useState(false);
  const [draft, setDraft] = useState('');
  const [savedAt, setSavedAt] = useState(0);

  useEffect(() => {
    void settingsItem.getValue().then((value) => {
      setSettings(value);
      setLoaded(true);
    });
    // Si les réglages changent ailleurs (autre onglet), on se met à jour.
    return settingsItem.watch((value) => setSettings(value));
  }, []);

  /** Chaque modification est enregistrée tout de suite. */
  async function save(next: KestlerSettings) {
    setSettings(next);
    await settingsItem.setValue(next);
    setSavedAt(Date.now());
  }

  function toggleType(type: EntityType) {
    const has = settings.enabledTypes.includes(type);
    const enabledTypes = has
      ? settings.enabledTypes.filter((t) => t !== type)
      : [...settings.enabledTypes, type];
    void save({ ...settings, enabledTypes });
  }

  function addKeywords(event: Event) {
    event.preventDefault();
    // On accepte plusieurs mots-clés séparés par des virgules ou des retours à la ligne.
    const known = new Set(settings.keywords.map(fold));
    const added = draft
      .split(/[,\n]/)
      .map((k) => k.trim())
      .filter((k) => k !== '' && !known.has(fold(k)));
    if (added.length > 0) void save({ ...settings, keywords: [...settings.keywords, ...added] });
    setDraft('');
  }

  function removeKeyword(keyword: string) {
    void save({ ...settings, keywords: settings.keywords.filter((k) => k !== keyword) });
  }

  if (!loaded) return null;

  return (
    <main class="min-h-screen bg-kestler-bg font-kestler text-kestler-paper">
      <div class="mx-auto max-w-2xl px-6 py-12">
        <header class="mb-10 flex items-center gap-4">
          <div>
            <h1 class="mb-2 flex">
              <BrandLogo height={40} />
            </h1>
            <p class="text-sm text-kestler-paper/60">
              Vos données sensibles restent sur votre ordinateur.
            </p>
          </div>
          <SavedBadge savedAt={savedAt} />
        </header>

        <Section>
          <label class="flex cursor-pointer items-center justify-between gap-6">
            <span>
              <span class="block font-semibold">Protection active</span>
              <span class="text-sm text-kestler-paper/60">
                Sur chatgpt.com et claude.ai, avant chaque envoi.
              </span>
            </span>
            <Switch
              checked={settings.enabled}
              onChange={() => void save({ ...settings, enabled: !settings.enabled })}
            />
          </label>
        </Section>

        <Section title="Données détectées">
          <ul class="divide-y divide-kestler-gray">
            {ALL_TYPES.map((type) => (
              <li key={type}>
                <label class="flex cursor-pointer items-center justify-between gap-6 py-3">
                  <span>
                    <span class="block">{TYPE_LABELS[type]}</span>
                    <span class="text-sm text-kestler-paper/50">{TYPE_EXAMPLES[type]}</span>
                  </span>
                  <Switch
                    checked={settings.enabledTypes.includes(type)}
                    onChange={() => toggleType(type)}
                  />
                </label>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="Mots-clés personnalisés">
          <p class="mb-4 text-sm text-kestler-paper/60">
            Noms, clients, projets… Ils seront remplacés par [NOM_1], [NOM_2]… La recherche ignore
            les majuscules et les accents, et ne porte que sur des mots entiers.
          </p>
          <form onSubmit={addKeywords} class="mb-4 flex gap-2">
            <input
              value={draft}
              onInput={(e) => setDraft(e.currentTarget.value)}
              placeholder="Ex. : Hélène Durand, Acme Industries"
              class="min-w-0 flex-1 rounded-lg border border-kestler-gray bg-transparent px-3 py-2 outline-none placeholder:text-kestler-paper/30 focus:border-kestler-accent"
            />
            <button
              type="submit"
              class="rounded-lg bg-kestler-accent px-4 py-2 font-semibold text-kestler-bg hover:opacity-90"
            >
              Ajouter
            </button>
          </form>
          {settings.keywords.length === 0 ? (
            <p class="text-sm text-kestler-paper/40">Aucun mot-clé pour l'instant.</p>
          ) : (
            <ul class="flex flex-wrap gap-2">
              {settings.keywords.map((keyword) => (
                <li
                  key={keyword}
                  class="flex items-center gap-1 rounded-full border border-kestler-gray py-1 pr-1 pl-3 text-sm"
                >
                  {keyword}
                  <button
                    type="button"
                    onClick={() => removeKeyword(keyword)}
                    aria-label={`Retirer ${keyword}`}
                    class="flex size-6 items-center justify-center rounded-full text-kestler-paper/50 hover:bg-kestler-gray hover:text-kestler-paper"
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <footer class="mt-10 text-center text-xs text-kestler-paper/40">
          100 % local : Kestler n'envoie aucune donnée, nulle part.
        </footer>
      </div>
    </main>
  );
}

function Section(props: { title?: string; children: preact.ComponentChildren }) {
  return (
    <section class="mb-6 rounded-2xl border border-kestler-gray p-6">
      {props.title && <h2 class="mb-4 text-lg font-semibold">{props.title}</h2>}
      {props.children}
    </section>
  );
}

function Switch(props: { checked: boolean; onChange: () => void }) {
  return (
    <span class="relative inline-flex shrink-0">
      <input
        type="checkbox"
        checked={props.checked}
        onChange={props.onChange}
        class="peer sr-only"
      />
      <span class="h-6 w-11 rounded-full bg-kestler-gray transition-colors peer-checked:bg-kestler-accent peer-focus-visible:outline-2 peer-focus-visible:outline-kestler-accent" />
      <span class="pointer-events-none absolute top-1 left-1 size-4 rounded-full bg-kestler-paper transition-[left] peer-checked:left-6" />
    </span>
  );
}

function SavedBadge(props: { savedAt: number }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (props.savedAt === 0) return;
    setVisible(true);
    const timer = setTimeout(() => setVisible(false), 1500);
    return () => clearTimeout(timer);
  }, [props.savedAt]);
  return (
    <span
      class={`ml-auto text-sm text-kestler-accent transition-opacity ${visible ? 'opacity-100' : 'opacity-0'}`}
      aria-live="polite"
    >
      Enregistré
    </span>
  );
}
