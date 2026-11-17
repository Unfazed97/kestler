// API publique du moteur. Le reste de l'extension n'importe que depuis ce fichier.
export { anonymize, type AnonymizeOptions, type AnonymizeResult } from './anonymizer';
export { deanonymize } from './deanonymizer';
export { Vault } from './vault';
export type { Detection, EntityType, RuleMatch } from './types';
