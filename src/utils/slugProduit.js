const MOTS_DOUBLONS_OU_BRUIT = new Set([
  'on',
  'line',
  '3s',
  '3',
  '400v',
  'e3sups20khb1',
  'srv10ki',
  '10-kw',
  'kw',
]);

/**
 * Nettoie et raccourcit un nom/slug produit :
 * - retire les codes/ID finaux (ex: -7813, -7795)
 * - supprime les doublons évidents
 * - limite à 6 mots max (hors suffixe -cotonou)
 * - ajoute -cotonou à la fin
 */
export function genererSlugCourtCotonou(nomOuSlug, maxMots = 6) {
  const brut = String(nomOuSlug || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Retire un éventuel suffixe -cotonou existant pour le normaliser proprement
    .replace(/-cotonou(?=-\d+|$)/g, '')
    // Retire un éventuel ID numérique final (ex: -7813)
    .replace(/-\d+$/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const tokens = brut.split('-').filter(Boolean);
  const nettoyes = [];
  const vus = new Set();

  // Normalisation ciblée des doublons fréquents (ex: 10-kva + 10-kw -> garde 10kva)
  for (let i = 0; i < tokens.length; i++) {
    const cour = tokens[i];
    const suiv = tokens[i + 1];

    if (/^\d+$/.test(cour) && (suiv === 'kva' || suiv === 'kw')) {
      const unite = `${cour}${suiv}`;
      if (!vus.has(unite) && !vus.has('kva-kw-traite')) {
        vus.add(unite);
        vus.add('kva-kw-traite');
        nettoyes.push(unite);
      }
      i++; // saute 'kva' ou 'kw' déjà fusionné
      continue;
    }

    if (MOTS_DOUBLONS_OU_BRUIT.has(cour)) continue;

    // Évite la répétition exacte d'un mot consécutif ou déjà présent
    if (!vus.has(cour)) {
      vus.add(cour);
      nettoyes.push(cour);
    }
  }

  const selection = nettoyes.slice(0, maxMots);
  const base = selection.length > 0 ? selection.join('-') : 'produit-pro';

  return `${base}-cotonou`;
}

/**
 * Table de correspondance (ancien slug -> nouveau slug).
 * Peut être alimentée statiquement ou depuis l'API Laravel.
 */
export const REDIRECTIONS_SLUGS_PRODUITS = {
  '10-kva-apc-easy-ups-srv-srv10ki-onduleur-on-line-10-kw-7813':
    'onduleur-apc-easy-ups-srv-10kva-cotonou',
  '20kva-easy-ups-3s-apc-onduleur-on-line-400v-e3sups20khb1-schneider-7795':
    'onduleur-apc-easy-ups-20kva-schneider-cotonou',
};

/**
 * Résout un slug entrant :
 * - si c'est un ancien slug connu ou un slug contenant un ID final / doublon,
 *   retourne le nouveau slug canonique pour déclencher une redirection.
 */
export function resoudreSlugProduit(slugEntrant, produits = []) {
  const propre = String(slugEntrant || '').trim().toLowerCase();
  if (!propre) return { slugCanonique: '', doitRediriger: false };

  if (REDIRECTIONS_SLUGS_PRODUITS[propre]) {
    return {
      slugCanonique: REDIRECTIONS_SLUGS_PRODUITS[propre],
      doitRediriger: true,
    };
  }

  const produitMatch = produits.find((p) => {
    const ancien = String(p.ancien_slug || p.slug_ancien || '').toLowerCase();
    const nouveau = String(
      p.slug || genererSlugCourtCotonou(p.nom || p.name || '')
    ).toLowerCase();
    return ancien === propre || (nouveau === propre && /-\d+$/.test(propre));
  });

  if (produitMatch) {
    const cible =
      produitMatch.slug ||
      genererSlugCourtCotonou(produitMatch.nom || produitMatch.name || '');
    return {
      slugCanonique: cible,
      doitRediriger: cible !== propre,
    };
  }

  // Si l'URL contient un ID numérique final (ex: ...-7813), on calcule la version courte
  if (/-\d+$/.test(propre)) {
    const court = genererSlugCourtCotonou(propre);
    return {
      slugCanonique: court,
      doitRediriger: court !== propre,
    };
  }

  return { slugCanonique: propre, doitRediriger: false };
}