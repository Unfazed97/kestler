import type { EntityType } from '../engine';

/** Libellés affichés dans l'interface. */
export const TYPE_LABELS: Record<EntityType, string> = {
  EMAIL: 'Adresses email',
  TEL: 'Téléphones',
  IBAN: 'IBAN',
  NIR: 'N° de sécurité sociale',
  IP: 'Adresses IP',
  NOM: 'Mots-clés personnalisés',
};

export const TYPE_EXAMPLES: Record<EntityType, string> = {
  EMAIL: 'jean.dupont@exemple.fr',
  TEL: '06 12 34 56 78, +33 1 42 68 53 00',
  IBAN: 'FR76 3000 6000 0112 3456 7890 189',
  NIR: '1 85 05 78 006 084 91',
  IP: '192.168.1.10, 2001:db8::1',
  NOM: 'les mots de votre liste ci-dessous',
};

/** Libellés courts, pour les pastilles de la modale. */
export const SHORT_LABELS: Record<EntityType, string> = {
  EMAIL: 'Email',
  TEL: 'Téléphone',
  IBAN: 'IBAN',
  NIR: 'N° Sécu',
  IP: 'IP',
  NOM: 'Mot-clé',
};
