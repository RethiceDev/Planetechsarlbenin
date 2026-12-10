import { useEffect, useMemo, useState } from 'react';
import {
  ShoppingCart,
  X,
  Plus,
  Minus,
  Trash2,
  MessageCircle,
} from 'lucide-react';
import FormulaireCommande from '@/components/boutique/FormulaireCommande';
import {
  aUnPrix,
  formaterFCFA,
  obtenirNomProduit,
  obtenirPrixNumerique,
  obtenirUrlImageProduit,
} from '@/utils/produitHelper';

export const STORAGE_PANIER_KEY = 'planetech_panier_v1';

export function lirePanierLocalStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_PANIER_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function PanierDrawer({
  panier,
  setPanier,
  ouvert,
  setOuvert,
}) {
  const [formulaireCommandeOuvert, setFormulaireCommandeOuvert] =
    useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PANIER_KEY, JSON.stringify(panier));
    } catch {
      // ignore
    }
  }, [panier]);

  const augmenterQuantite = (id) => {
    setPanier((panierActuel) =>
      panierActuel.map((item) =>
        item.id === id
          ? { ...item, quantite: (Number(item.quantite) || 1) + 1 }
          : item
      )
    );
  };

  const diminuerQuantite = (id) => {
    setPanier((panierActuel) =>
      panierActuel
        .map((item) =>
          item.id === id
            ? { ...item, quantite: (Number(item.quantite) || 1) - 1 }
            : item
        )
        .filter((item) => (Number(item.quantite) || 0) > 0)
    );
  };

  const modifierQuantiteDirecte = (id, valeurBrute) => {
    if (valeurBrute === '') {
      setPanier((panierActuel) =>
        panierActuel.map((item) =>
          item.id === id ? { ...item, quantite: '' } : item
        )
      );
      return;
    }

    const parsed = parseInt(valeurBrute, 10);
    if (Number.isNaN(parsed)) return;

    const quantiteValide = Math.max(1, Math.min(100000, parsed));
    setPanier((panierActuel) =>
      panierActuel.map((item) =>
        item.id === id ? { ...item, quantite: quantiteValide } : item
      )
    );
  };

  const finaliserQuantiteAuBlur = (id) => {
    setPanier((panierActuel) =>
      panierActuel.map((item) => {
        if (item.id !== id) return item;
        const num = Number(item.quantite);
        return {
          ...item,
          quantite:
            !Number.isFinite(num) || num < 1
              ? 1
              : Math.min(100000, Math.floor(num)),
        };
      })
    );
  };

  const supprimerDuPanier = (id) => {
    setPanier((panierActuel) => panierActuel.filter((item) => item.id !== id));
  };

  const viderPanier = () => {
    setPanier([]);
  };

  const nombreArticlesPanier = useMemo(() => {
    return panier.reduce(
      (total, item) => total + Math.max(1, Number(item.quantite) || 1),
      0
    );
  }, [panier]);

  const totalFCFA = useMemo(() => {
    return panier.reduce((somme, item) => {
      const pu = obtenirPrixNumerique(item);
      if (pu === null) return somme;
      return somme + pu * Math.max(1, Number(item.quantite) || 1);
    }, 0);
  }, [panier]);

  const contientProduitSansPrix = useMemo(() => {
    return panier.some((item) => !aUnPrix(item));
  }, [panier]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="fixed bottom-6 right-24 z-40 flex items-center gap-3 rounded-full bg-forest-700 px-5 py-3.5 text-sm font-bold text-white shadow-xl transition-all duration-300 hover:bg-signal hover:shadow-2xl"
        aria-label="Ouvrir le panier"
      >
        <div className="relative">
          <ShoppingCart size={21} />
          {nombreArticlesPanier > 0 && (
            <span className="absolute -right-3 -top-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-signal px-1 text-[10px] font-bold text-white">
              {nombreArticlesPanier}
            </span>
          )}
        </div>
        <span className="hidden sm:inline">Panier</span>
      </button>

      {ouvert && (
        <div
          className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
          onClick={() => setOuvert(false)}
        />
      )}

      <aside
        className={`fixed right-0 top-0 z-[60] flex h-full w-full max-w-md flex-col bg-white shadow-2xl transition-transform duration-300 ${
          ouvert ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-forest-100 px-5 py-4">
          <div>
            <h2 className="text-xl font-bold text-forest-800">Mon panier</h2>
            <p className="mt-1 text-sm text-slate-muted">
              {nombreArticlesPanier === 0
                ? 'Votre panier est vide'
                : `${nombreArticlesPanier} article${
                    nombreArticlesPanier > 1 ? 's' : ''
                  }`}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setOuvert(false)}
            className="rounded-full p-2 text-slate-muted transition hover:bg-forest-50 hover:text-forest-700"
            aria-label="Fermer le panier"
          >
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {panier.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full bg-forest-50">
                <ShoppingCart size={35} className="text-forest-400" />
              </div>
              <h3 className="mt-5 font-bold text-forest-800">
                Votre panier est vide
              </h3>
              <p className="mt-2 max-w-xs text-sm leading-relaxed text-slate-muted">
                Ajoutez des produits depuis la boutique pour commencer votre
                commande.
              </p>
              <button
                type="button"
                onClick={() => setOuvert(false)}
                className="mt-6 rounded-full bg-forest-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-signal"
              >
                Continuer mes achats
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {panier.map((item) => {
                const imgSrc = obtenirUrlImageProduit(item);
                const itemNom = obtenirNomProduit(item);
                const pu = obtenirPrixNumerique(item);
                const qteAffichee =
                  item.quantite === '' ? '' : Number(item.quantite) || 1;
                const qteCalcul = Math.max(1, Number(item.quantite) || 1);

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl border border-forest-100 bg-white p-4"
                  >
                    <div className="flex gap-3">
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-forest-50">
                        {imgSrc ? (
                          <img
                            src={imgSrc}
                            alt={itemNom}
                            className="h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-xs text-slate-muted">
                            Pas d'image
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-2 text-sm font-bold text-forest-800">
                          {itemNom}
                        </h3>

                        <p className="mt-1 text-xs font-bold text-emerald-800">
                          {pu !== null
                            ? `${formaterFCFA(pu * qteCalcul)} (${formaterFCFA(pu)} / u)`
                            : 'Prix sur devis'}
                        </p>

                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-forest-100">
                            <button
                              type="button"
                              onClick={() => diminuerQuantite(item.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-l-full text-forest-700 transition hover:bg-forest-50"
                              aria-label={`Diminuer la quantité de ${itemNom}`}
                            >
                              <Minus size={14} />
                            </button>

                            <input
                              type="number"
                              min="1"
                              max="100000"
                              inputMode="numeric"
                              value={qteAffichee}
                              onChange={(e) =>
                                modifierQuantiteDirecte(item.id, e.target.value)
                              }
                              onBlur={() => finaliserQuantiteAuBlur(item.id)}
                              aria-label={`Quantité de ${itemNom}`}
                              className="h-8 w-14 border-x border-forest-100 px-1 text-center text-sm font-bold text-forest-800 outline-none focus:bg-forest-50 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                            />

                            <button
                              type="button"
                              onClick={() => augmenterQuantite(item.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-r-full text-forest-700 transition hover:bg-forest-50"
                              aria-label={`Augmenter la quantité de ${itemNom}`}
                            >
                              <Plus size={14} />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => supprimerDuPanier(item.id)}
                            className="rounded-full p-2 text-red-500 transition hover:bg-red-50"
                            aria-label={`Supprimer ${itemNom} du panier`}
                          >
                            <Trash2 size={17} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {panier.length > 0 && (
          <div className="border-t border-forest-100 bg-white px-5 py-5">
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-muted">
                Articles ({nombreArticlesPanier}) · Total
              </span>
              <span className="text-lg font-extrabold text-forest-800">
                {formaterFCFA(totalFCFA)}
              </span>
            </div>

            {contientProduitSansPrix && (
              <p className="mb-3 text-center text-xs font-medium text-amber-700">
                Produits sur devis non inclus dans le total
              </p>
            )}

            <button
              type="button"
              onClick={() => {
                setOuvert(false);
                setFormulaireCommandeOuvert(true);
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-800"
            >
              <MessageCircle size={18} />
              Commander sur WhatsApp
            </button>

            <button
              type="button"
              onClick={viderPanier}
              className="mt-3 w-full rounded-full border border-red-200 px-5 py-3 text-sm font-semibold text-red-500 transition hover:bg-red-50"
            >
              Vider le panier
            </button>
          </div>
        )}
      </aside>

      <FormulaireCommande
        ouvert={formulaireCommandeOuvert}
        panier={panier}
        onFermer={() => setFormulaireCommandeOuvert(false)}
        onSucces={() => {
          setPanier([]);
        }}
      />
    </>
  );
}