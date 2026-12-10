import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingCart,
  Info,
  X,
  PackageCheck,
  Tag,
  Layers3,
  Copy,
  Check,
  Share2,
  ExternalLink,
} from 'lucide-react';
import {
  aUnPrix,
  construireUrlProduit,
  formaterFCFA,
  obtenirDescriptionProduit,
  obtenirNomProduit,
  obtenirPrixNumerique,
  obtenirUrlImageProduit,
} from '@/utils/produitHelper';

export default function CarteProduit({
  produit,
  onAjouterPanier,
  onOuvrirProduit,
  onFermerProduit,
  modalForceOuvert = false,
}) {
  const [modalInterneOuvert, setModalInterneOuvert] = useState(false);
  const [lienCopie, setLienCopie] = useState(false);

  const estOuvert = Boolean(modalForceOuvert || modalInterneOuvert);

  const nomProduit = produit ? obtenirNomProduit(produit) : 'Produit PLANETECH';
  const imageUrl = produit ? obtenirUrlImageProduit(produit) : null;
  const descriptionAffichee = produit ? obtenirDescriptionProduit(produit) : '';
  const prixNumerique = produit ? obtenirPrixNumerique(produit) : null;
  const produitAvecPrix = produit ? aUnPrix(produit) : false;

  const affichagePrix = produitAvecPrix
    ? formaterFCFA(prixNumerique)
    : 'Prix sur devis';

  const sousCategorie = produit?.sous_categorie;
  const categorie = sousCategorie?.category;
  const estDisponible = Boolean(produit?.stock ?? produit?.disponible ?? true);

  const ouvrirModal = () => {
    if (!produit) return;
    setModalInterneOuvert(true);
    onOuvrirProduit?.(produit);
  };

  const fermerModal = () => {
    setModalInterneOuvert(false);
    setLienCopie(false);
    onFermerProduit?.();
  };

  useEffect(() => {
    if (!estOuvert) return undefined;

    const ancienOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const fermerAvecEchap = (event) => {
      if (event.key === 'Escape') {
        fermerModal();
      }
    };

    document.addEventListener('keydown', fermerAvecEchap);

    return () => {
      document.body.style.overflow = ancienOverflow;
      document.removeEventListener('keydown', fermerAvecEchap);
    };
  }, [estOuvert]);

  if (!produit) return null;

  const cheminProduit = construireUrlProduit(produit, false);
  const urlDirecte = construireUrlProduit(produit, true);

  const copierLienProduit = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(urlDirecte);
      } else {
        const inputTemp = document.createElement('input');
        inputTemp.value = urlDirecte;
        inputTemp.setAttribute('readonly', '');
        inputTemp.style.position = 'absolute';
        inputTemp.style.left = '-9999px';
        document.body.appendChild(inputTemp);
        inputTemp.select();
        document.execCommand('copy');
        document.body.removeChild(inputTemp);
      }
      setLienCopie(true);
      setTimeout(() => setLienCopie(false), 2500);
    } catch {
      setLienCopie(false);
    }
  };

  const partagerLienWhatsApp = () => {
    const texte = `Bonjour PLANETECH Sarl, voici ce produit : ${nomProduit}\n${urlDirecte}`;
    const urlWa = `https://wa.me/?text=${encodeURIComponent(texte)}`;
    window.open(urlWa, '_blank', 'noopener,noreferrer');
  };

  const ajouterDepuisCarte = () => {
    if (!estDisponible) return;
    onAjouterPanier?.(produit);
  };

  const ajouterDepuisModal = () => {
    if (!estDisponible) return;
    onAjouterPanier?.(produit);
    fermerModal();
  };

  const LogoPlanetech = ({ className = '' }) => (
    <div
      className={`absolute left-3 top-3 z-10 flex items-center justify-center ${className}`}
    >
      <img
        src="/logo.png"
        alt="Logo PLANETECH SARL"
        className="h-9 w-auto max-w-[100px] object-contain"
        onError={(event) => {
          event.currentTarget.style.display = 'none';
        }}
      />
    </div>
  );

  return (
    <>
      <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-emerald-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
        <div className="relative h-52 w-full overflow-hidden bg-emerald-50">
          <Link to={cheminProduit} className="block h-full w-full">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={nomProduit}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                onError={(event) => {
                  event.currentTarget.style.display = 'none';
                  const fallback =
                    event.currentTarget.parentElement?.parentElement?.querySelector(
                      '[data-photo-fallback]'
                    );
                  fallback?.classList.remove('hidden');
                }}
              />
            ) : null}
          </Link>

          <div
            data-photo-fallback
            className={`${
              imageUrl ? 'hidden' : 'flex'
            } pointer-events-none absolute inset-0 items-center justify-center text-sm text-slate-500`}
          >
            Photo non disponible
          </div>

          <LogoPlanetech />

          {categorie?.nom && (
            <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-full border border-white/70 bg-white/95 px-3 py-1.5 text-xs font-semibold text-emerald-800 shadow-sm backdrop-blur">
              {categorie.nom}
            </span>
          )}

          <button
            type="button"
            onClick={ouvrirModal}
            aria-label={`Voir la fiche technique de ${nomProduit}`}
            title="Voir la fiche technique"
            className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white text-emerald-800 shadow-lg transition-all duration-300 hover:bg-emerald-800 hover:text-white focus:outline-none focus:ring-2 focus:ring-emerald-700 md:h-auto md:w-auto md:gap-2 md:px-4 md:py-2.5 md:translate-y-2 md:opacity-0 md:group-hover:translate-y-0 md:group-hover:opacity-100"
          >
            <Info size={19} />
            <span className="hidden text-sm font-semibold md:inline">
              Voir la fiche technique
            </span>
          </button>
        </div>

        <div className="flex flex-1 flex-col p-5">
          {sousCategorie?.nom && (
            <span className="mb-2 text-xs font-semibold uppercase tracking-wide text-emerald-700">
              {sousCategorie.nom}
            </span>
          )}

          <h3 className="text-lg font-bold leading-snug text-emerald-950">
            <Link to={cheminProduit} className="hover:text-emerald-700 hover:underline">
              {nomProduit}
            </Link>
          </h3>

          <div className="mt-5 flex items-center justify-between gap-2 border-t border-emerald-100 pt-4">
            <span
              className={
                produitAvecPrix
                  ? 'text-base font-bold text-emerald-800'
                  : 'rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800'
              }
            >
              {affichagePrix}
            </span>

            <span
              className={
                estDisponible
                  ? 'rounded-full bg-green-50 px-3 py-1.5 text-xs font-semibold text-green-700'
                  : 'rounded-full bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600'
              }
            >
              {estDisponible ? 'En stock' : 'Sur commande'}
            </span>
          </div>

          <button
            type="button"
            onClick={ajouterDepuisCarte}
            disabled={!estDisponible}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition-all duration-300 hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-gray-300"
          >
            <ShoppingCart size={18} strokeWidth={2} />
            {estDisponible ? 'Ajouter au panier' : 'Indisponible'}
          </button>
        </div>
      </article>

      {estOuvert && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-3 backdrop-blur-sm sm:p-6"
          onClick={fermerModal}
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby={`produit-titre-${produit.id ?? 'fiche'}`}
            className="relative flex max-h-[94vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-white/20 bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <header className="relative flex shrink-0 items-center justify-between gap-4 bg-gradient-to-r from-emerald-950 via-emerald-900 to-emerald-700 px-5 py-4 text-white sm:px-7 sm:py-5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                  <PackageCheck size={22} />
                </div>

                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200">
                    Catalogue PLANETECH · Fiche produit
                  </p>
                  <h2
                    id={`produit-titre-${produit.id ?? 'fiche'}`}
                    className="mt-1 truncate text-lg font-bold sm:text-xl"
                  >
                    {nomProduit}
                  </h2>
                </div>
              </div>

              <button
                type="button"
                onClick={fermerModal}
                aria-label="Fermer la fiche technique"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-white"
              >
                <X size={20} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 lg:grid-cols-2">
                <div className="border-b border-emerald-100 bg-gradient-to-b from-emerald-50 to-white p-5 sm:p-7 lg:border-b-0 lg:border-r">
                  <div className="relative flex min-h-[230px] items-center justify-center overflow-hidden rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm sm:min-h-[320px]">
                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={nomProduit}
                        className="max-h-[360px] w-full object-contain"
                        onError={(event) => {
                          event.currentTarget.style.display = 'none';
                          const fallback =
                            event.currentTarget.parentElement?.querySelector(
                              '[data-modal-photo-fallback]'
                            );
                          fallback?.classList.remove('hidden');
                        }}
                      />
                    ) : null}

                    <div
                      data-modal-photo-fallback
                      className={`${
                        imageUrl ? 'hidden' : 'flex'
                      } absolute inset-0 items-center justify-center text-sm text-slate-500`}
                    >
                      Photo non disponible
                    </div>

                    <LogoPlanetech />
                  </div>

                  <div className="mt-5">
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                      Produit sélectionné
                    </p>
                    <h3 className="mt-1 text-xl font-extrabold leading-tight text-emerald-950 sm:text-2xl">
                      {nomProduit}
                    </h3>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        {produitAvecPrix ? 'Prix unitaire' : 'Tarification'}
                      </p>
                      <p className="mt-1 text-xl font-extrabold text-emerald-800">
                        {affichagePrix}
                      </p>
                    </div>

                    <div className="rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Disponibilité
                      </p>
                      <span
                        className={`mt-2 inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${
                          estDisponible
                            ? 'bg-green-50 text-green-700'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 rounded-full ${
                            estDisponible ? 'bg-green-500' : 'bg-slate-400'
                          }`}
                        />
                        {estDisponible ? 'En stock' : 'Sur commande'}
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={copierLienProduit}
                      className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold text-emerald-900 transition hover:bg-emerald-50"
                    >
                      {lienCopie ? (
                        <>
                          <Check size={15} className="text-green-600" />
                          <span>Lien copié</span>
                        </>
                      ) : (
                        <>
                          <Copy size={15} />
                          <span>Copier le lien</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={partagerLienWhatsApp}
                      className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
                    >
                      <Share2 size={15} />
                      <span>Partager sur WhatsApp</span>
                    </button>

                    <Link
                      to={cheminProduit}
                      onClick={fermerModal}
                      className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-4 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-50"
                    >
                      <ExternalLink size={15} />
                      <span>Page dédiée</span>
                    </Link>
                  </div>
                </div>

                <div className="p-5 sm:p-7">
                  <div className="mb-5 flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                      <Info size={19} />
                    </div>

                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-emerald-700">
                        Informations détaillées
                      </p>
                      <h3 className="mt-1 text-lg font-extrabold text-slate-900 sm:text-xl">
                        Description technique
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-slate-500">
                        Retrouvez ci-dessous la description complète du produit.
                      </p>
                    </div>
                  </div>

                  <div className="mb-5 rounded-2xl border border-emerald-100 bg-white p-4 shadow-sm">
                    <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-500">
                      Catégorisation du produit
                    </p>

                    <div className="flex flex-wrap gap-2">
                      {categorie?.nom ? (
                        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-800 px-3 py-2 text-xs font-semibold text-white">
                          <Layers3 size={14} />
                          {categorie.nom}
                        </span>
                      ) : null}

                      {sousCategorie?.nom ? (
                        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
                          <Tag size={14} />
                          {sousCategorie.nom}
                        </span>
                      ) : null}

                      {!categorie?.nom && !sousCategorie?.nom ? (
                        <span className="text-xs text-slate-500">
                          Catégorie non renseignée
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50 via-white to-white p-5 shadow-sm sm:p-6">
                    <div
                      className="absolute bottom-0 left-0 top-0 w-1 bg-emerald-600"
                      aria-hidden="true"
                    />

                    <div className="flex items-start gap-3 pl-2">
                      <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-800">
                        <Info size={18} />
                      </div>

                      <p className="min-w-0 whitespace-pre-line break-words text-sm leading-7 text-slate-700">
                        {descriptionAffichee}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <footer className="flex shrink-0 flex-col-reverse gap-3 border-t border-emerald-100 bg-white p-4 sm:flex-row sm:items-center sm:justify-between sm:px-7 sm:py-4">
              <button
                type="button"
                onClick={fermerModal}
                className="inline-flex items-center justify-center rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-600 transition hover:bg-slate-50"
              >
                Fermer la fiche
              </button>

              <button
                type="button"
                onClick={ajouterDepuisModal}
                disabled={!estDisponible}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-emerald-800 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <ShoppingCart size={18} />
                {estDisponible ? 'Ajouter au panier' : 'Indisponible'}
              </button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}