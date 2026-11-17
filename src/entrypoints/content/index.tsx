import { render } from 'preact';
// CSS intégré au script et passé au Shadow DOM : aucun fichier exposé aux sites.
import modalCss from '../../styles/app.css?inline';
import { adapterFor, readText, writeText } from '../../adapters';
import { applyTokens, Vault, type RuleMatch } from '../../engine';
import { DEFAULT_SETTINGS, settingsItem, vaultItem, type KestlerSettings } from '../../settings';
import { ProtectionModal } from '../../ui/ProtectionModal';
import { loadKestlerFont } from '../../content/font';
import { approveNextSend, installInterceptor } from '../../content/interceptor';
import { restoreTokens, watchAndRestore } from '../../content/restore';

export default defineContentScript({
  matches: ['https://chatgpt.com/*', 'https://claude.ai/*'],
  runAt: 'document_idle',
  cssInjectionMode: 'manual',

  async main(ctx) {
    const adapter = adapterFor(location.hostname);
    if (!adapter) return;

    // --- État : réglages et vault, gardés à jour en mémoire -------------------
    let settings: KestlerSettings = DEFAULT_SETTINGS;
    let vault = new Vault();
    let sessionStorageOk = true;

    settings = await settingsItem.getValue();
    settingsItem.watch((value) => (settings = value));

    try {
      vault = Vault.fromJSON(await vaultItem.getValue());
      vaultItem.watch((snapshot) => {
        vault = Vault.fromJSON(snapshot);
        restoreTokens(document.body, vault); // un autre onglet a ajouté des jetons
      });
    } catch (error) {
      // storage.session pas encore ouvert aux content scripts : vault en mémoire de l'onglet.
      sessionStorageOk = false;
      console.debug('[Kestler] vault limité à cet onglet', error);
    }

    async function saveVault(): Promise<void> {
      if (sessionStorageOk) await vaultItem.setValue(vault.toJSON());
    }

    // --- Affichage : jetons → vraies valeurs, sur l'écran uniquement ---------
    restoreTokens(document.body, vault);
    watchAndRestore(() => vault);

    // --- Modale ---------------------------------------------------------------
    void loadKestlerFont();
    const ui = await createShadowRootUi(ctx, {
      name: 'kestler-modal',
      css: modalCss,
      position: 'modal',
      zIndex: 2147483647,
      isolateEvents: true,
      onMount: (container) => container,
      onRemove: (container) => container && render(null, container),
    });

    function openModal(props: Parameters<typeof ProtectionModal>[0]): void {
      ui.mount();
      render(<ProtectionModal {...props} />, ui.uiContainer);
    }

    function closeModal(): void {
      ui.remove();
    }

    // --- Interception de l'envoi ---------------------------------------------
    let modalOpen = false;

    installInterceptor({
      adapter,
      getSettings: () => settings,
      isOwnUi: (event) => event.composedPath().includes(ui.shadowHost),
      onSensitiveSend: ({ composer, text, matches, resume }) => {
        if (modalOpen) return;
        modalOpen = true;

        const finish = () => {
          modalOpen = false;
          closeModal();
        };

        openModal({
          text,
          matches,
          // Aperçu des jetons sur une copie du vault : rien n'est enregistré avant validation.
          previewTokens: (kept: RuleMatch[]) =>
            applyTokens(text, kept, Vault.fromJSON(vault.toJSON())).detections.map((d) => d.token),

          onConfirm: async (kept: RuleMatch[]) => {
            finish();
            if (sessionStorageOk) vault = Vault.fromJSON(await vaultItem.getValue());
            const anonymized = applyTokens(text, kept, vault).text;
            await saveVault();
            writeText(composer, anonymized);
            sendWhenReady(composer, resume);
          },

          onSendRaw: () => {
            finish();
            composer.focus();
            sendWhenReady(composer, resume);
          },

          onCancel: () => {
            finish();
            composer.focus();
          },
        });
      },
    });

    /** Laisse au site le temps de prendre en compte le texte (bouton d'envoi activé), puis envoie. */
    function sendWhenReady(composer: HTMLElement, resume: () => void): void {
      setTimeout(() => {
        approveNextSend(readText(composer));
        resume();
      }, 80);
    }
  },
});
