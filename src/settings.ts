import { storage } from '#imports';
import { ALL_TYPES, type EntityType, type VaultSnapshot } from './engine';

/** Réglages de l'utilisateur : chrome.storage.local (persistants, jamais envoyés). */
export interface KestlerSettings {
  /** Interrupteur général. */
  enabled: boolean;
  /** Types détectés automatiquement (NOM = mots-clés). */
  enabledTypes: EntityType[];
  /** Mots-clés personnalisés : noms, clients, projets… */
  keywords: string[];
}

export const DEFAULT_SETTINGS: KestlerSettings = {
  enabled: true,
  enabledTypes: [...ALL_TYPES],
  keywords: [],
};

export const settingsItem = storage.defineItem<KestlerSettings>('local:settings', {
  fallback: DEFAULT_SETTINGS,
});

/**
 * Vault de la session : chrome.storage.session = en mémoire uniquement, jamais
 * écrit sur le disque, effacé à la fermeture du navigateur. Il survit en
 * revanche au rechargement d'un onglet, ce qui permet de restaurer les
 * anciennes réponses. Un seul vault pour toutes les conversations : un même
 * nom garde le même jeton partout.
 */
export const vaultItem = storage.defineItem<VaultSnapshot>('session:vault', {
  fallback: [],
});
