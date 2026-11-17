import { render } from 'preact';
// CSS intégré au script et passé au Shadow DOM : aucun fichier exposé aux sites.
import modalCss from '../../styles/app.css?inline';
import { adapterFor, readText, writeText } from '../../adapters';
import { applyTokens, Vault, type RuleMatch } from '../../engine';
import { DEFAULT_SETTINGS, settingsItem, vaultItem, type KestlerSettings } from '../../settings';
import { ProtectionModal, type ProtectionModalProps } from '../../ui/ProtectionModal';
import { loadKestlerFont } from '../../content/font';
import { detectPageTheme } from '../../content/theme';
import { approveNextSend, installInterceptor, type SensitiveSend } from '../../content/interceptor';
import { restoreTokens, watchAndRestore } from '../../content/restore';

export default defineContentScript({
  matches: ['https://chatgpt.com/*', 'https://claude.ai/*'],
  // Le plus tôt possible : nos écouteurs doivent être posés AVANT ceux du site,
  // sinon le site peut envoyer le message avant que Kestler ne le voie.
  runAt: 'document_start',
  cssInjectionMode: 'manual',

  async main(ctx) {
    const adapter = adapterFor(location.hostname);
    if (!adapter) return;
    console.info(`[Kestler] actif sur ${adapter.name}`);

    // --- État : réglages et vault, gardés à jour en mémoire -------------------
    let settings: KestlerSettings = DEFAULT_SETTINGS;
    let vault = new Vault();
    let sessionStorageOk = true;
    let modalHost: HTMLElement | null = null;

    // --- 1. Interception de l'envoi : tout de suite --------------------------
    // La modale n'existe pas encore : `uiReady` attend qu'elle soit prête.
    let resolveUi: (open: (request: SensitiveSend) => void) => void;
    const uiReady = new Promise<(request: SensitiveSend) => void>((resolve) => (resolveUi = resolve));

    installInterceptor({
      adapter,
      getSettings: () => settings,
      isOwnUi: (event) => modalHost !== null && event.composedPath().includes(modalHost),
      onSensitiveSend: (request) => void uiReady.then((open) => open(request)),
    });

    ctx.onInvalidated(() =>
      console.info('[Kestler] extension mise à jour : rechargez la page pour la nouvelle version'),
    );

    // --- 2. Réglages et vault --------------------------------------------------
    settings = await settingsItem.getValue();
    settingsItem.watch((value) => (settings = value));

    try {
      vault = Vault.fromJSON(await vaultItem.getValue());
      vaultItem.watch((snapshot) => {
        vault = Vault.fromJSON(snapshot);
        if (document.body) restoreTokens(document.body, vault); // un autre onglet a ajouté des jetons
      });
    } catch (error) {
      // storage.session pas encore ouvert aux content scripts : vault en mémoire de l'onglet.
      sessionStorageOk = false;
      console.info('[Kestler] vault limité à cet onglet', error);
    }

    /** Recharge le vault partagé (un autre onglet a pu ajouter des jetons). */
    async function refreshVault(): Promise<void> {
      if (!sessionStorageOk) return;
      try {
        vault = Vault.fromJSON(await vaultItem.getValue());
      } catch (error) {
        sessionStorageOk = false; // ex. : extension rechargée sans recharger l'onglet
        console.info('[Kestler] vault partagé indisponible, on continue dans cet onglet', error);
      }
    }

    async function saveVault(): Promise<void> {
      if (!sessionStorageOk) return;
      try {
        await vaultItem.setValue(vault.toJSON());
      } catch (error) {
        sessionStorageOk = false;
        console.info('[Kestler] vault non enregistré, on continue dans cet onglet', error);
      }
    }

    // --- 3. Ce qui a besoin de la page : affichage et modale -----------------
    await domReady();

    restoreTokens(document.body, vault);
    watchAndRestore(() => vault);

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
    modalHost = ui.shadowHost;

    function openModal(props: ProtectionModalProps): void {
      ui.mount();
      render(<ProtectionModal {...props} />, ui.uiContainer);
    }

    function closeModal(): void {
      ui.remove();
    }

    /**
     * La modale est ouverte si elle est dans la page. On ne garde pas de variable
     * à part : WXT peut la retirer lui-même (extension rechargée), et une variable
     * restée sur "ouverte" bloquerait tous les envois sans rien afficher.
     */
    const isModalOpen = () => ui.shadowHost.isConnected;

    /** Laisse au site le temps de prendre en compte le texte (bouton d'envoi activé), puis envoie. */
    function sendWhenReady(composer: HTMLElement, resume: () => void): void {
      setTimeout(() => {
        approveNextSend(readText(composer));
        resume();
      }, 80);
    }

    resolveUi!(({ composer, text, matches, resume }) => {
      if (isModalOpen()) {
        console.info('[Kestler] modale déjà ouverte : envoi bloqué en attendant votre choix');
        return;
      }
      console.info('[Kestler] modale ouverte');

      openModal({
        text,
        theme: detectPageTheme(),
        matches,
        // Aperçu des jetons sur une copie du vault : rien n'est enregistré avant validation.
        previewTokens: (kept: RuleMatch[]) =>
          applyTokens(text, kept, Vault.fromJSON(vault.toJSON())).detections.map((d) => d.token),

        onConfirm: async (kept: RuleMatch[]) => {
          closeModal();
          await refreshVault();
          const anonymized = applyTokens(text, kept, vault).text;
          await saveVault();
          writeText(composer, anonymized);
          console.info('[Kestler] envoi anonymisé');
          sendWhenReady(composer, resume);
        },

        onSendRaw: () => {
          closeModal();
          composer.focus();
          console.info('[Kestler] envoi sans protection (choix de l’utilisateur)');
          sendWhenReady(composer, resume);
        },

        onCancel: () => {
          closeModal();
          composer.focus();
          console.info('[Kestler] envoi annulé, texte conservé');
        },
      });
    });
  },
});

function domReady(): Promise<void> {
  if (document.readyState !== 'loading') return Promise.resolve();
  return new Promise((resolve) => document.addEventListener('DOMContentLoaded', () => resolve(), { once: true }));
}
