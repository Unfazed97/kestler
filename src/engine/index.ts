// API publique du moteur. Le reste de l'extension n'importe que depuis ce fichier.
export {
  ALL_TYPES,
  anonymize,
  applyTokens,
  detect,
  type AnonymizeOptions,
  type AnonymizeResult,
  type DetectOptions,
} from './anonymizer';
export { deanonymize } from './deanonymizer';
export { Vault, type VaultSnapshot } from './vault';
export type { Detection, EntityType, RuleMatch } from './types';
