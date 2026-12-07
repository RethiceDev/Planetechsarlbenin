const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || '').replace(/\/+$/, '');

/**
 * Génère un slug lisible à partir du nom d'un produit.
 */
export function genererSlugProduit(produit) {
  const nom = String(produit?.name ?? produit?.nom ?? 'produit').trim();
  const base = nom
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const slug = base || 'produit';
  return produit?.id ? `${slug}-${produit.id}` : slug;
}

/**
 * Extrait l'ID numérique d'un paramètre ?produit=onduleur-1000va-6 ou ?produit=6
 */
export function extraireIdDepuisParamProduit(param) {
  if (!param) return null;
  const propre = String(param).trim();
  if (/^\d+$/.test(propre)) return Number(propre);

  const matchFin = propre.match(/-(\d+)$/);
  if (matchFin) return Number(matchFin[1]);

  return null;
}

/**
 * Retourne le prix numérique valide (> 0) ou null si "sur devis" / absent / 0.
 */
export function obtenirPrixNumerique(produit) {
  if (!produit || typeof produit !== 'object') return null;

  const brut =
    produit.price !== undefined && produit.price !== null
      ? produit.price
      : produit.prix;

  if (brut === null || brut === undefined || brut === '') return null;

  const nombre = Number(String(brut).replace(/\s+/g, '').replace(',', '.'));
  if (!Number.isFinite(nombre) || nombre <= 0) return null;

  return nombre;
}

/**
 * Indique si le produit possède un prix fixe (> 0).
 */
export function aUnPrix(produit) {
  return obtenirPrixNumerique(produit) !== null;
}

/**
 * Formate un montant en FCFA (ex: 45 000 FCFA).
 */
export function formaterFCFA(montant) {
  const valeur = Number(montant);
  if (!Number.isFinite(valeur) || valeur <= 0) return '0 FCFA';
  const arrondi = Math.round(valeur);
  const avecEspaces = String(arrondi).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${avecEspaces} FCFA`;
}

/**
 * Construit l'URL complète d'image en toute sécurité (sans planter si absente).
 */
export function obtenirUrlImageProduit(produit) {
  if (!produit || typeof produit !== 'object') return null;

  const source = produit.photo ?? produit.image ?? null;
  if (!source || typeof source !== 'string') return null;

  const trimmed = source.trim();
  if (!trimmed) return null;

  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('data:')) {
    return trimmed;
  }

  const propre = trimmed.replace(/^\/?(storage\/)+/, '');
  return BACKEND_URL ? `${BACKEND_URL}/storage/${propre}` : `/storage/${propre}`;
}

/**
 * Retourne une description sûre (jamais undefined/null).
 */
export function obtenirDescriptionProduit(produit) {
  const texte = String(produit?.description ?? '').trim();
  return texte || 'Aucune description disponible pour ce produit.';
}

/**
 * Retourne un nom de produit sûr.
 */
export function obtenirNomProduit(produit) {
  const nom = String(produit?.name ?? produit?.nom ?? '').trim();
  return nom || 'Produit PLANETECH';
}

/**
 * Construit l'URL directe vers la boutique avec le produit sélectionné.
 */
export function construireUrlProduit(produit) {
  const slug = genererSlugProduit(produit);
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}/boutique?produit=${encodeURIComponent(slug)}`;
}

/**
 * Convertit un nom (catégorie, sous-catégorie, produit) en slug propre sans accents.
 */
export function slugifierTexte(texte, fallback = 'element') {
  const propre = String(texte ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return propre || fallback;
}

/**
 * Prépare les données de pro forma / récapitulatif pour le système & le tableau de bord Laravel.
 */
export function genererProFormaTexte(panier = []) {
  const items = Array.isArray(panier) ? panier : [];
  const avecPrix = items.filter((item) => aUnPrix(item));
  const sansPrix = items.filter((item) => !aUnPrix(item));

  const sousTotalChiffre = avecPrix.reduce(
    (somme, item) =>
      somme + obtenirPrixNumerique(item) * (Number(item.quantite) || 1),
    0
  );

  const dateStr = new Date().toLocaleDateString('fr-FR');
  const ref = `PF-PLT-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}`;

  const lignes = [
    '========================================',
    'FACTURE PRO FORMA — PLANETECH SARL',
    '========================================',
    `Référence : ${ref}`,
    `Date : ${dateStr}`,
    '----------------------------------------',
  ];

  if (avecPrix.length > 0) {
    lignes.push('ARTICLES AVEC PRIX :');
    avecPrix.forEach((item) => {
      const qte = Number(item.quantite) || 1;
      const pu = obtenirPrixNumerique(item);
      const totalLigne = pu * qte;
      lignes.push(
        `• ${obtenirNomProduit(item)} x${qte} — PU: ${formaterFCFA(pu)} | Total: ${formaterFCFA(totalLigne)}`
      );
    });
    lignes.push('----------------------------------------');
  }

  if (sansPrix.length > 0) {
    lignes.push('ARTICLES SUR DEVIS :');
    sansPrix.forEach((item) => {
      const qte = Number(item.quantite) || 1;
      lignes.push(`• ${obtenirNomProduit(item)} x${qte} — Sur devis`);
    });
    lignes.push('----------------------------------------');
  }

  lignes.push(`TOTAL ARTICLES AVEC PRIX : ${formaterFCFA(sousTotalChiffre)}`);
  if (sansPrix.length > 0) {
    lignes.push('Produits sur devis non inclus dans le total');
  }
  lignes.push('========================================');
  lignes.push('PLANETECH SARL — Cotonou, Bénin');

  return {
    ref,
    dateStr,
    avecPrix,
    sansPrix,
    sousTotalChiffre,
    texte: lignes.join('\n'),
  };
}