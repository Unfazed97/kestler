# Kestler — Modèle de menaces

*Version du 17 novembre 2026, établie sur le code au commit `7e17f88`, testée à la main sur ChatGPT et Claude.*
*À relire à chaque évolution importante : nouvelle fonctionnalité, nouveau site, changement de stockage.*

## 1. Ce que Kestler protège, en une phrase

Kestler empêche que des données sensibles **contenues dans le texte d'un message** se
retrouvent **chez le fournisseur d'IA** (OpenAI, Anthropic) : ses serveurs, son historique,
ses éventuels jeux d'entraînement et ses fuites de données ne contiennent que des jetons
(`[NOM_1]`, `[TEL_1]`…).

Kestler ne protège **pas** l'ordinateur de l'utilisateur, ni ce qui se passe dans la page du
site avant l'envoi ou après l'affichage (voir menaces M3 et M4).

## 2. Ce qu'on protège (les actifs)

| Actif | Où il vit aujourd'hui | Sensibilité |
|---|---|---|
| Texte original du message | Zone de saisie du site, le temps de la frappe | Élevée |
| Vault (jeton ↔ vraie valeur) | `chrome.storage.session` : mémoire uniquement, effacé à la fermeture de Chrome | Élevée : c'est la clé de lecture de tout l'historique |
| Mots-clés personnalisés (noms, clients, projets) | `chrome.storage.local` : **sur le disque, en clair** | Élevée : la liste elle-même est une donnée sensible |
| Réglages (interrupteurs) | `chrome.storage.local` | Faible |
| Vraies valeurs réaffichées | Texte de la page du site (DOM) | Élevée |

## 3. Tableau des menaces

**Légende.** Protégé : ✅ oui · 🟠 en partie · ❌ non.
Priorité : 🔴 haute · 🟡 moyenne · ⚪ basse.

### Côté fournisseur d'IA et réseau : la raison d'être de Kestler

| # | Menace | Protégé | Comment aujourd'hui | Risque restant | Piste d'amélioration | Prio |
|---|---|---|---|---|---|---|
| M1 | Le fournisseur d'IA stocke, réutilise ou se fait voler l'historique des conversations | ✅ | Seuls les jetons sont envoyés ; vérifié sur ChatGPT et Claude avec le bouton « Copier » du site | Les données **non détectées** partent en clair (voir M10) | Élargir la détection (M10) | — |
| M2 | Interception du message sur le réseau | ✅ | Jetons + HTTPS du site | Aucun pour les données détectées | — | — |
| M11 | Recoupement : l'IA relie plusieurs conversations grâce aux mêmes jetons | 🟠 | Un seul vault pour toutes les conversations : « Karim » est `[NOM_1]` partout | Le fournisseur sait que c'est la même personne, sans savoir qui | Option : un vault par conversation (perd la cohérence entre conversations) | ⚪ |
| M12 | Réidentification par le contexte (« le DRH de la mairie de X ») | ❌ | Aucun : Kestler ne lit que des motifs et des mots-clés | Le contexte peut suffire à identifier quelqu'un | Sensibiliser l'utilisateur dans l'interface ; détection d'entités locale (NER) | 🟡 |

### Dans la page du site : les trous connus

| # | Menace | Protégé | Comment aujourd'hui | Risque restant | Piste d'amélioration | Prio |
|---|---|---|---|---|---|---|
| M3 | Les scripts du site lisent le texte **pendant la frappe** (brouillons sauvegardés, télémétrie, enregistrement de session) | ❌ | Kestler n'intervient qu'à l'envoi | Les vraies valeurs peuvent partir sans qu'aucun message ne soit envoyé. On ignore si ChatGPT/Claude le font, mais c'est techniquement possible | **Zone de saisie Kestler** (Shadow DOM fermé) : le site ne voit que la version anonymisée | 🔴 |
| M4 | Les scripts du site lisent les **vraies valeurs réaffichées** | ❌ | Kestler réécrit le texte de la page (`nodeValue`) | Le site peut relire et transmettre ces valeurs | **Affichage dans une couche isolée** (Shadow DOM fermé) au lieu de modifier la page | 🔴 |
| M5 | Pièces jointes, images, fichiers, et texte long que le site convertit en pièce jointe | ❌ | Non analysés | Une donnée dans un PDF ou une capture part en clair | Analyser le texte collé avant conversion ; avertir ou bloquer à l'ajout de fichier | 🔴 |
| M6 | Dictée vocale et mode voix | ❌ | Non couverts | La voix part directement au fournisseur | Avertir quand le mode voix est actif | 🟡 |
| M7 | Le site change son interface : bouton, raccourci ou nouvel écran non reconnu ; modifier ou régénérer un message | 🟠 | Sélecteurs + règle de secours ; diagnostic `[Kestler] bouton non reconnu` ; Entrée et bouton testés à la main sur ChatGPT et Claude (12 tests manuels chacun) | Une nouvelle façon d'envoyer peut passer sans protection, **sans alerte** | Mode « échec fermé » : si la saisie contient des données sensibles et que l'envoi n'a pas été vu, alerter ; tests automatisés de bout en bout sur les vrais sites | 🔴 |
| M8 | Le bouton « Copier » du site copie la version avec jetons | ✅ | Pas une fuite : c'est la version anonymisée | Gêne d'utilisation seulement | Bouton « Copier avec les vraies valeurs » de Kestler | ⚪ |
| M9 | Le site détecte que l'utilisateur a Kestler | 🟠 | Aucune ressource exposée (`web_accessible_resources` vide) | L'élément `<kestler-modal>` et les textes restaurés trahissent l'extension | Nom d'élément neutre ; affichage isolé (M4) | ⚪ |

### Qualité de la détection

| # | Menace | Protégé | Comment aujourd'hui | Risque restant | Piste d'amélioration | Prio |
|---|---|---|---|---|---|---|
| M10 | Faux négatifs : une donnée sensible non reconnue | 🟠 | Règles : email, téléphone FR, IBAN (mod 97), NIR (clé), IPv4/IPv6, mots-clés | Non détectés : noms hors liste, adresses postales, dates de naissance, n° de carte bancaire, SIRET/SIREN, plaques, téléphones étrangers, n° de passeport | Nouvelles règles (carte bancaire avec Luhn, SIRET avec Luhn, adresse, date de naissance, téléphones internationaux) ; détection de noms locale | 🔴 |
| M13 | Faux positifs : un n° de commande pris pour un téléphone | ✅ | La modale permet de décocher | Gêne seulement | — | ⚪ |

### Sur l'ordinateur de l'utilisateur

| # | Menace | Protégé | Comment aujourd'hui | Risque restant | Piste d'amélioration | Prio |
|---|---|---|---|---|---|---|
| M14 | Ordinateur volé, éteint ou verrouillé | 🟠 | Vault jamais écrit sur le disque | **Les mots-clés sont sur le disque en clair** : la liste des clients et des noms est lisible | Chiffrer les mots-clés (mot de passe, AES-GCM) ; rappeler de chiffrer le disque (FileVault) | 🟡 |
| M15 | Quelqu'un utilise la session ouverte | ❌ | — | Il voit l'écran, l'historique restauré et les réglages | Hors de portée d'une extension (verrouillage de la session) | ⚪ |
| M16 | Logiciel espion sur le système | ❌ | — | Il voit le clavier, l'écran et la mémoire | Hors périmètre | — |
| M17 | Autre extension malveillante avec accès à chatgpt.com ou claude.ai | ❌ | — | Elle lit la saisie et la page comme le site lui-même | Les pistes de M3 et M4 réduisent ce qu'elle peut lire | 🟡 |

### Kestler lui-même

| # | Menace | Protégé | Comment aujourd'hui | Risque restant | Piste d'amélioration | Prio |
|---|---|---|---|---|---|---|
| M18 | Kestler envoie des données quelque part (bug ou version piégée) | 🟠 | CSP `connect-src 'none'` pour les **pages** de l'extension ; aucun appel réseau dans notre code, vérifié en relisant le paquet ; les messages console ne contiennent aucune valeur | La CSP **ne couvre pas le script injecté** dans les sites : là, c'est le code qui garantit l'absence d'appels | Test automatisé qui refuse tout `fetch`, `XMLHttpRequest`, `WebSocket` ou `sendBeacon` dans notre code ; code source publié pour audit | 🟡 |
| M19 | Dépendance npm compromise (chaîne d'approvisionnement) | 🟠 | `pnpm-lock.yaml` fige les versions ; peu de dépendances à l'exécution (Preact) | Une mise à jour piégée d'un outil de build | `pnpm audit` en CI ; mises à jour relues ; build reproductible | 🟡 |
| M20 | Mise à jour malveillante via le Chrome Web Store (compte développeur volé) | ❌ | Pas encore publié | Une fausse version installée chez tous les utilisateurs | Double authentification sur le compte ; publication signée et vérifiable | 🟡 |

## 4. Décisions prises

| Date | Décision | Raison |
|---|---|---|
| 2026-11-17 | Vault en mémoire de session (`chrome.storage.session`), effacé à la fermeture de Chrome. Les anciennes conversations réaffichent alors les jetons. | Option la plus sûre : rien de sensible sur le disque. Préférée à un vault sur disque, en clair ou chiffré par mot de passe. |
| 2026-11-17 | Un seul vault pour toutes les conversations. | Cohérence (`Karim` = `[NOM_1]` partout) et simplicité ; coût : M11. |
| 2026-11-17 | Aucune ressource exposée aux sites ; police et CSS intégrés au script. | Réduit la détection de l'extension (M9) et évite les blocages par la CSP des sites. |

## 5. Améliorations recommandées, par ordre

1. **Zone de saisie Kestler** (M3, M17) : le site ne voit jamais le texte original.
2. **Affichage isolé des vraies valeurs** (M4, M9, M17) : le site ne peut pas les relire.
3. **Mode « échec fermé » et tests de bout en bout** (M7) : savoir quand une nouvelle façon d'envoyer échappe à Kestler.
4. **Nouvelles règles de détection** (M10) : carte bancaire, SIRET, adresse, date de naissance, téléphones internationaux.
5. **Pièces jointes et texte collé** (M5).
6. **Chiffrement des mots-clés** (M14).
7. **Test automatique « zéro réseau »** sur le paquet final (M18).

## 6. Hors périmètre

- Sécurité du système d'exploitation, des autres logiciels et du matériel.
- Ce que le fournisseur d'IA fait des jetons (il ne connaît pas les vraies valeurs).
- Les sites autres que chatgpt.com et claude.ai : l'extension n'y a pas accès.
