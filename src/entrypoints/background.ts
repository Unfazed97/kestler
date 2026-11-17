export default defineBackground(() => {
  // Le vault vit dans chrome.storage.session. Par défaut, seules les pages de
  // l'extension y ont accès ; on l'ouvre aussi aux content scripts.
  void browser.storage.session.setAccessLevel({ accessLevel: 'TRUSTED_AND_UNTRUSTED_CONTEXTS' });

  // Clic sur l'icône de l'extension → page de réglages.
  browser.action.onClicked.addListener(() => {
    void browser.runtime.openOptionsPage();
  });
});
