/**
 * Charte visuelle de MELC Express mobile.
 *
 * Toutes les couleurs et espacements de l'app sont définis ICI et nulle part
 * ailleurs. Un écran ne doit jamais écrire "#141414" en dur : il écrit
 * couleurs.texte. Ainsi, changer l'apparence de l'app se fait à un seul endroit.
 */

export const couleurs = {
  // ── Surfaces ──
  fond: '#FFFFFF',          // fond des écrans
  carte: '#F2F2F3',         // cartes, champs, boutons clairs
  carteAppuyee: '#E6E6E8',  // carte au moment où le doigt appuie
  fondInfo: '#EEEAFC',      // bandeau d'information (violet très pâle)
  squelette: '#E6E6E8',     // blocs gris affichés pendant un chargement
  fondCarte: '#E9E9EC',     // ce qu'on voit sur la carte avant que les tuiles arrivent
  fondCamera: '#1C1C1E',    // fond derrière l'image de la caméra

  // ── Traits ──
  bordure: '#E4E4E7',       // séparateurs, contours de champs

  // ── Textes ──
  texte: '#0F0F10',         // texte principal
  texteDoux: '#55555C',     // texte secondaire
  texteTresDoux: '#6B6B73', // méta, onglet inactif
  texteInverse: '#FFFFFF',  // texte sur fond foncé
  texteInactif: '#52525B',  // texte d'un bouton désactivé

  // ── L'encre : le noir de la marque ──
  // En-tête, bouton foncé (« Réessayer », « Autoriser »), onglet actif, étape
  // en cours. C'est aussi le fond de l'écran de démarrage (app.json).
  encre: '#0F0F10',
  encreAppuyee: '#2A2A2E',  // bouton foncé appuyé
  texteSurEncre: '#B4B4BB', // texte secondaire posé sur l'encre

  // ── La couleur d'action : rouge ──
  // Le bouton principal de chaque écran et le badge Express. Rien d'autre ne
  // la porte : l'œil doit la repérer d'un coup, même en plein soleil.
  primaire: '#D92D20',
  primaireAppuye: '#B8241A',
  primaireDoux: '#FDE8E6',  // fond d'une icône liée à l'action principale

  // ── Ce qui est validé ──
  succes: '#157F3B',        // étape faite, mission certifiée
  succesDoux: '#DFF3E6',
  succesTexte: '#146C34',

  // ── Erreur, échec ──
  // Volontairement un autre rouge que « primaire » : plus sombre, pour qu'on
  // ne confonde pas « agir » et « ça s'est mal passé ».
  erreur: '#B42318',
  erreurAppuyee: '#912018',
  erreurDoux: '#FDE7E5',

  // ── Teintes des badges ──
  violet: '#5B3FD3',        // mission En route, ma position sur la carte
  violetDoux: '#EEEAFC',
  ambre: '#8A4B00',         // À accepter, Non payé
  ambreDoux: '#FFF1D6',
  bleu: '#1D4ED8',          // Acceptée, Partiel
  bleuDoux: '#E3EBFF',
  gris: '#3F3F46',          // Refusée
  grisDoux: '#E4E4E7',

  inactif: '#D4D4D8',       // bouton désactivé, étape non atteinte
};

/** Espacements. On s'en tient à ces valeurs pour garder un rythme régulier. */
export const espaces = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

/** Arrondis des coins. */
export const arrondis = {
  champ: 14,   // champs de saisie, bandeaux
  carte: 16,   // cartes et blocs
};

/*
 * ⚠️ Pas de valeur « géante » (999) pour faire une pilule : Android ne
 * l'arrondit pas toujours, et l'élément reste carré. Un bouton, un badge, un
 * onglet aux bouts ronds prend donc pour arrondi EXACTEMENT la moitié de sa
 * hauteur, écrite en clair à côté de sa hauteur.
 */

/** Hauteurs communes. 56 : assez grand pour un pouce, même pressé. */
export const hauteurs = {
  bouton: 56,
  champ: 56,
  boutonCompact: 40, // petit bouton dans un bandeau (« Réessayer », « Autoriser »)
};

/**
 * Couleurs des badges de statut de paiement (fond clair + texte foncé assorti).
 * Reprises de la maquette, converties d'oklch en hex pour React Native.
 */
export const badgesPaiement = {
  non_paye: { fond: couleurs.ambreDoux, texte: couleurs.ambre },        // Non payé — ambre
  partiel:  { fond: couleurs.bleuDoux, texte: couleurs.bleu },          // Partiel — bleu
  paye:     { fond: couleurs.succesDoux, texte: couleurs.succesTexte }, // Payé — vert
};

/**
 * Couleurs des badges de statut de mission.
 *
 * L'ambre appelle une action du livreur, le violet plein dit « il est sur la
 * route » (l'état le plus important de sa journée), le vert que c'est fini,
 * le rouge qu'il faut y revenir.
 *
 * CERTIFIEE n'est pas un statut du serveur : c'est une mission LIVREE que le
 * bureau a vérifiée (champ certifieeLe rempli). Elle a son propre badge, vert
 * plein, pour que le livreur voie que l'affaire est close.
 */
export const badgesMission = {
  PROPOSEE:  { fond: couleurs.ambreDoux, texte: couleurs.ambre },        // il doit répondre
  ACCEPTEE:  { fond: couleurs.bleuDoux, texte: couleurs.bleu },          // pris en charge
  EN_COURS:  { fond: couleurs.violet, texte: couleurs.texteInverse },    // sur la route
  LIVREE:    { fond: couleurs.succesDoux, texte: couleurs.succesTexte }, // remis au client
  CERTIFIEE: { fond: couleurs.succes, texte: couleurs.texteInverse },    // vérifié par le bureau
  REFUSEE:   { fond: couleurs.grisDoux, texte: couleurs.gris },          // classé sans suite
  ECHOUEE:   { fond: couleurs.erreurDoux, texte: couleurs.erreur },      // à reprendre
};

/**
 * Tailles de texte, en points. Police : Roboto, celle du système.
 *
 * Un cran en dessous de la maquette, à la demande du propriétaire du projet
 * (5 octobre 2026) : en vrai sur le téléphone, les tailles d'origine
 * paraissaient trop grosses. Pour tout agrandir ou tout réduire d'un coup,
 * c'est ici qu'il faut toucher — les écrans n'écrivent jamais de taille en dur.
 *
 * Rien en dessous de 13 : l'app se lit en plein soleil, d'une main, sur des
 * téléphones d'entrée de gamme.
 */
export const textes = {
  grandTitre: 26, // titre d'écran (ex. « Mes missions »), gras
  titre: 20,      // gras
  sousTitre: 16,  // gras (nom du client sur une fiche)
  corps: 15,      // normal (ou gras pour « corpsFort »)
  petit: 14,
  mini: 13,       // libellés de champ, sur-titres, badges, onglets
  montant: 24,    // somme à encaisser, gras
  bouton: 15,     // texte des boutons, gras
};

/**
 * Hauteur de ligne associée à chaque taille. À donner en `lineHeight` avec la
 * taille correspondante, pour que les textes sur plusieurs lignes respirent
 * de la même façon partout.
 */
export const interlignes = {
  grandTitre: 32,
  titre: 26,
  sousTitre: 22,
  corps: 21,
  petit: 20,
  mini: 18,
  montant: 28,
  bouton: 20,
};
