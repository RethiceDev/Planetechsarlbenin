export const NUMERO_WHATSAPP_PLANETEK = '2290168681885';

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL || '').replace(/\/+$/, '');
const SITE_URL = (
  import.meta.env.VITE_SITE_URL || 'https://planetechsarl.com'
).replace(/\/+$/, '');

const MOTS_VIDES_SLUGS = new Set([
  'le',
  'la',
  'les',
  'l',
  'un',
  'une',
  'des',
  'de',
  'du',
  'pour',
  'et',
  'en',
  'a',
  'au',
  'aux',
  'avec',
  'sur',
  'par',
]);

/**
 * Nettoie un numéro de téléphone / WhatsApp pour wa.me (chiffres uniquement, indicatif 229 par défaut au Bénin).
 */
export function normaliserNumeroWhatsApp(numero, indicatifDefaut = '229') {
  const chiffres = String(numero ?? '').replace(/\D+/g, '');
  if (!chiffres) return '';

  // Numéro local béninois à 8 chiffres ou 10 chiffres (ex. 01xxxxxxxx) -> préfixe 229
  if (chiffres.length === 8) {
    return `${indicatifDefaut}${chiffres}`;
  }
  if (chiffres.length === 10 && chiffres.startsWith('01')) {
    return `${indicatifDefaut}${chiffres}`;
  }

  return chiffres;
}

/**
 * Construit un lien https://wa.me/... propre avec message encodé.
 */
export function construireLienWhatsApp(numeroBrut, message) {
  const numero = normaliserNumeroWhatsApp(numeroBrut);
  const texte = String(message ?? '').trim();
  if (!numero) return '';
  if (!texte) return `https://wa.me/${numero}`;
  return `https://wa.me/${numero}?text=${encodeURIComponent(texte)}`;
}

export function construireLienWhatsAppPlanetech(message) {
  return construireLienWhatsApp(NUMERO_WHATSAPP_PLANETEK, message);
}

/**
 * Génère un slug court et propre (max 6 mots + "-cotonou") sans ID à la fin ni doublons.
 * Exemple :
 * "BLUEGATE 2000VA : L'onduleur puissant pour une alimentation continue et sûre"
 * -> "bluegate-2000va-onduleur-alimentation-continue-sure-cotonou"
 */
export function genererSlugProduit(produit, maxMots = 6) {
  if (produit && typeof produit === 'object' && produit.slug) {
    return String(produit.slug)
      .trim()
      .toLowerCase()
      .replace(/^\/+|\/+$/g, '');
  }

  const nom = String(produit?.name ?? produit?.nom ?? 'produit').trim();

  const base = nom
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/-cotonou(?=-\d+|$)/g, '')
    .replace(/-\d+$/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  const mots = base.split('-').filter(Boolean);
  const filtres = [];
  const vus = new Set();

  for (const mot of mots) {
    if (mot === 'cotonou') continue;
    if (vus.has(mot)) continue;

    // Garde les mots vides seulement si on a encore de la place après avoir filtré
    if (MOTS_VIDES_SLUGS.has(mot) && filtres.length >= maxMots - 2) {
      continue;
    }

    vus.add(mot);
    filtres.push(mot);

    if (filtres.length >= maxMots) break;
  }

  // Si tous les mots étaient filtrés, reprend les premiers tokens bruts sans doublon
  if (filtres.length === 0) {
    for (const mot of mots) {
      if (mot === 'cotonou' || vus.has(mot)) continue;
      vus.add(mot);
      filtres.push(mot);
      if (filtres.length >= maxMots) break;
    }
  }

  const slugCourt = filtres.length > 0 ? filtres.join('-') : 'produit';
  return `${slugCourt}-cotonou`;
}

/**
 * Extrait l'ID numérique d'un paramètre ou slug produit (ex: onduleur-1000va-6 ou 6).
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
 * Retourne le prix numérique valide (> 0) ou null si "Prix sur devis" / absent / 0.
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
 * Retourne le chemin relatif propre vers la fiche produit (ex. /produit/bluegate-2000va-onduleur-alimentation-continue-sure-cotonou).
 */
export function construireCheminProduit(produit) {
  const slug = genererSlugProduit(produit);
  return `/produit/${encodeURIComponent(slug)}`;
}

/**
 * Construit l'URL propre vers la fiche produit (relative par défaut, ou absolue si absolue = true).
 */
export function construireUrlProduit(produit, absolue = false) {
  const chemin = construireCheminProduit(produit);
  if (!absolue) return chemin;

  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : SITE_URL;

  return `${String(origin).replace(/\/+$/, '')}${chemin}`;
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
 * Génère le message WhatsApp structuré pour une commande ou une demande de devis.
 */
export function construireMessageCommandeWhatsApp({
  panier = [],
  nom = '',
  quartier = '',
  whatsapp = '',
  reference = '',
}) {
  const items = Array.isArray(panier) ? panier : [];
  const avecPrix = items.filter((item) => aUnPrix(item));
  const sansPrix = items.filter((item) => !aUnPrix(item));

  const totalAvecPrix = avecPrix.reduce((somme, item) => {
    const qte = Math.max(1, Number(item.quantite) || 1);
    const pu = obtenirPrixNumerique(item);
    return somme + pu * qte;
  }, 0);

  const lignes = ['🌐 Commande depuis le site web (planetechsarl.com)'];

  // Cas 1 : uniquement des produits sur devis
  if (avecPrix.length === 0 && sansPrix.length > 0) {
    lignes.push('Bonjour PLANETECH Sarl, je veux un devis pour :');
    sansPrix.forEach((item) => {
      const qte = Math.max(1, Number(item.quantite) || 1);
      lignes.push(`- ${qte}x ${obtenirNomProduit(item)} (Prix sur devis)`);
    });
  } else {
    lignes.push('Bonjour PLANETECH Sarl, je veux commander :');

    if (avecPrix.length > 0) {
      lignes.push('✅ PRODUITS AVEC PRIX :');
      avecPrix.forEach((item) => {
        const qte = Math.max(1, Number(item.quantite) || 1);
        const pu = obtenirPrixNumerique(item);
        const totalLigne = pu * qte;
        lignes.push(
          `- ${qte}x ${obtenirNomProduit(item)} = ${formaterFCFA(totalLigne)}`
        );
      });
      lignes.push(`Total : ${formaterFCFA(totalAvecPrix)}`);
    }

    if (sansPrix.length > 0) {
      lignes.push('❓ PRODUITS SUR DEVIS :');
      sansPrix.forEach((item) => {
        const qte = Math.max(1, Number(item.quantite) || 1);
        lignes.push(`- ${qte}x ${obtenirNomProduit(item)}`);
      });
    }
  }

  if (reference) {
    lignes.push(`Référence : ${reference}`);
  }
  if (nom.trim()) {
    lignes.push(`Mon nom : ${nom.trim()}`);
  }
  if (quartier.trim()) {
    lignes.push(`Mon quartier : ${quartier.trim()}`);
  }
  if (whatsapp.trim()) {
    lignes.push(`Mon numéro WhatsApp : ${whatsapp.trim()}`);
  }

  return lignes.join('\n');
}