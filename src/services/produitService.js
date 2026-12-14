import { api, USE_MOCK_API } from './api';
import { PRODUITS } from '@/data/produits';
import {
  extraireIdDepuisParamProduit,
  genererSlugProduit,
  slugifierTexte,
} from '@/utils/produitHelper';
import { genererSlugCourtCotonou, resoudreSlugProduit } from '../utils/slugProduit';

export const PRODUITS_PAR_PAGE = 24;

function normaliserPagination(payload, pageDemandee, parPageDemande) {
  if (Array.isArray(payload)) {
    return {
      produits: payload,
      page: 1,
      derniere: 1,
      total: payload.length,
      parPage: payload.length,
      liens: [],
    };
  }

  return {
    produits: payload?.data ?? [],
    page: payload?.current_page ?? pageDemandee,
    derniere: payload?.last_page ?? 1,
    total: payload?.total ?? (payload?.data?.length ?? 0),
    parPage: payload?.per_page ?? parPageDemande,
    liens: payload?.links ?? [],
  };
}

function correspondAuSlug(produit, slugCible) {
  if (!produit || !slugCible) return false;
  const propre = String(slugCible).trim().toLowerCase();

  if (produit.slug && String(produit.slug).trim().toLowerCase() === propre) {
    return true;
  }

  if (genererSlugProduit(produit).toLowerCase() === propre) {
    return true;
  }

  const nomSlug = slugifierTexte(produit.name || produit.nom || '');
  const sansCotonou = propre.replace(/-cotonou$/i, '');
  return nomSlug === sansCotonou;
}

export async function listerProduits({
  page = 1,
  parPage = PRODUITS_PAR_PAGE,
  categorieId = null,
  sousCategorieId = null,
  recherche = '',
  signal,
} = {}) {
  if (USE_MOCK_API) {
    await new Promise((resolve) => setTimeout(resolve, 300));

    const terme = recherche.trim().toLowerCase();

    const filtres = PRODUITS.filter((produit) => {
      const sousCat = produit.sous_categorie;
      const cat = sousCat?.category;

      if (categorieId && String(cat?.id) !== String(categorieId)) {
        return false;
      }

      if (
        sousCategorieId &&
        String(sousCat?.id ?? produit.sous_categorie_id) !==
          String(sousCategorieId)
      ) {
        return false;
      }

      if (!terme) {
        return true;
      }

      return [produit.name, produit.nom, produit.description, sousCat?.nom, cat?.nom]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(terme);
    });

    const derniere = Math.max(1, Math.ceil(filtres.length / parPage));
    const pageCourante = Math.min(Math.max(1, page), derniere);
    const debut = (pageCourante - 1) * parPage;

    return {
      produits: filtres.slice(debut, debut + parPage),
      page: pageCourante,
      derniere,
      total: filtres.length,
      parPage,
      liens: [],
    };
  }

  const params = { page, per_page: parPage };

  if (categorieId) params.category_id = categorieId;
  if (sousCategorieId) params.sous_categorie_id = sousCategorieId;
  if (recherche && recherche.trim()) params.search = recherche.trim();

  const { data } = await api.get('/produits', { params, signal });

  return normaliserPagination(data, page, parPage);
}

export async function listerCategories({ signal } = {}) {
  if (USE_MOCK_API) {
    await new Promise((resolve) => setTimeout(resolve, 200));

    const map = new Map();

    PRODUITS.forEach((produit) => {
      const sousCat = produit.sous_categorie;
      const cat = sousCat?.category;

      if (!cat?.id) return;

      if (!map.has(cat.id)) {
        map.set(cat.id, { id: cat.id, nom: cat.nom, sous_categories: [] });
      }

      const courante = map.get(cat.id);

      if (
        sousCat?.id &&
        !courante.sous_categories.some((s) => s.id === sousCat.id)
      ) {
        courante.sous_categories.push({
          id: sousCat.id,
          nom: sousCat.nom,
          category_id: cat.id,
        });
      }
    });

    return Array.from(map.values());
  }

  const { data } = await api.get('/categories', { signal });

  const liste = Array.isArray(data) ? data : data?.data ?? [];

  return liste.map((cat) => ({
    ...cat,
    sous_categories: cat.sous_categories ?? [],
  }));
}

/**
 * Récupère un produit par ID, slug-ID ou slug court sans ID.
 */
export async function obtenirProduit(identifiant, { signal } = {}) {
  if (!identifiant) return null;

  const brut = decodeURIComponent(String(identifiant)).trim().toLowerCase();
  const { slugCanonique } = resoudreSlugProduit(brut);
  const cibles = new Set([brut, slugCanonique].filter(Boolean));
  const idNumerique = extraireIdDepuisParamProduit(brut);

  const correspondAuProduit = (produit) => {
    if (!produit || typeof produit !== 'object') return false;
    if (idNumerique !== null && Number(produit.id) === idNumerique) return true;
    if (produit.slug && cibles.has(String(produit.slug).trim().toLowerCase())) return true;

    const nomProduit = produit.nom || produit.name || '';
    if (nomProduit) {
      const slugCalcule = genererSlugCourtCotonou(nomProduit).toLowerCase();
      if (cibles.has(slugCalcule)) return true;
    }

    return false;
  };

  if (USE_MOCK_API) {
    return PRODUITS.find(correspondAuProduit) || null;
  }

  // 1. Appel direct par slug ou ID numérique
  try {
    const { data } = await api.get(`/produits/${encodeURIComponent(slugCanonique || brut)}`, { signal });
    const produit = data?.data ?? data;
    if (produit && typeof produit === 'object' && (produit.id || produit.name || produit.nom)) {
      return produit;
    }
  } catch (error) {
    if (error?.response?.status && error.response.status !== 404) {
      throw error;
    }
  }

  // 2. Repli sur la liste /produits (max per_page=100 selon validation Laravel)
  try {
    const motsCles = (slugCanonique || brut)
      .replace(/-cotonou$/, '')
      .replace(/-/g, ' ')
      .trim();

    const { data } = await api.get('/produits', {
      params: { per_page: 100, search: motsCles },
      signal,
    });
    const liste = Array.isArray(data) ? data : data?.data ?? [];
    return liste.find(correspondAuProduit) || null;
  } catch (error) {
    if (error?.response?.status === 404) {
      return null;
    }
    throw error;
  }
}