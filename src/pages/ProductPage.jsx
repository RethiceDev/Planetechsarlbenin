import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Copy,
  Layers3,
  Share2,
  ShoppingCart,
  Tag,
} from 'lucide-react';
import PanierDrawer, {
  lirePanierLocalStorage,
} from '@/components/boutique/PanierDrawer';
import { obtenirProduit } from '@/services/produitService';
import {
  aUnPrix,
  construireUrlProduit,
  formaterFCFA,
  obtenirDescriptionProduit,
  obtenirNomProduit,
  obtenirPrixNumerique,
  obtenirUrlImageProduit,
  slugifierTexte,
} from '@/utils/produitHelper';

export default function ProductPage() {
  const { slug } = useParams();

  const [produit, setProduit] = useState(null);
  const [chargement, setChargement] = useState(true);
  const [lienCopie, setLienCopie] = useState(false);

  const [panier, setPanier] = useState(() => lirePanierLocalStorage());
  const [panierOuvert, setPanierOuvert] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setChargement(true);

    obtenirProduit(slug, { signal: controller.signal })
      .then((data) => {
        setProduit(data);
        setChargement(false);
      })
      .catch((err) => {
        if (err?.name !== 'CanceledError' && err?.name !== 'AbortError') {
          setProduit(null);
          setChargement(false);
        }
      });

    return () => controller.abort();
  }, [slug]);

  if (chargement) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-slate-500">
        Chargement du produit...
      </div>
    );
  }

  if (!produit) {
    return (
      <>
        <title>Produit introuvable | PLANETECH SarL</title>
        <meta name="robots" content="noindex, follow" />
        <div className="mx-auto max-w-3xl px-4 py-16 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Produit introuvable
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Ce produit n&apos;est plus disponible ou le lien a changé.
          </p>
          <Link
            to="/boutique"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            <ArrowLeft size={16} />
            Retour à la boutique
          </Link>
        </div>
      </>
    );
  }

  const nomProduit = obtenirNomProduit(produit);
  const description = obtenirDescriptionProduit(produit);
  const imageUrl = obtenirUrlImageProduit(produit);
  const prixNumerique = obtenirPrixNumerique(produit);
  const produitAvecPrix = aUnPrix(produit);
  const affichagePrix = produitAvecPrix
    ? formaterFCFA(prixNumerique)
    : 'Prix sur devis';
  const estDisponible = Boolean(produit?.stock ?? produit?.disponible ?? true);
  const sousCategorie = produit?.sous_categorie;
  const categorie = sousCategorie?.category;
  const urlCanonique = construireUrlProduit(produit, true);

  const titreSeo = `${nomProduit} à Cotonou | PLANETECH SarL`;

  const descriptionNettoyee =
    description && description !== 'Aucune description disponible pour ce produit.'
      ? description.replace(/\s+/g, ' ').trim()
      : `${nomProduit} disponible à Cotonou et au Bénin chez PLANETECH SarL.`;

  const suffixeLocal = ' — Cotonou, Bénin (PLANETECH SarL)';
  const metaDescription =
    descriptionNettoyee.length + suffixeLocal.length <= 160
      ? `${descriptionNettoyee}${suffixeLocal}`
      : `${descriptionNettoyee.slice(0, 157 - suffixeLocal.length).trim()}...${suffixeLocal}`;

  const ajouterAuPanier = () => {
    if (!estDisponible || !produit) return;
    setPanier((panierActuel) => {
      const existant = panierActuel.find((item) => item.id === produit.id);
      const sansExistant = panierActuel.filter((item) => item.id !== produit.id);

      const itemMisAJour = existant
        ? {
            ...existant,
            ...produit,
            quantite: (Number(existant.quantite) || 1) + 1,
          }
        : { ...produit, quantite: 1 };

      return [itemMisAJour, ...sansExistant];
    });
    setPanierOuvert(true);
  };

  const copierLienProduit = async () => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(urlCanonique);
      } else {
        const inputTemp = document.createElement('input');
        inputTemp.value = urlCanonique;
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
    const texte = `Bonjour PLANETECH Sarl, voici ce produit : ${nomProduit}\n${urlCanonique}`;
    const urlWa = `https://wa.me/?text=${encodeURIComponent(texte)}`;
    window.open(urlWa, '_blank', 'noopener,noreferrer');
  };

  const origineSite = (() => {
    try {
      return new URL(urlCanonique).origin;
    } catch {
      return 'https://planetechsarl.com';
    }
  })();

  const breadcrumbItems = [
    { name: 'Accueil', item: `${origineSite}/` },
    { name: 'Boutique', item: `${origineSite}/boutique` },
    ...(categorie?.nom
      ? [
          {
            name: categorie.nom,
            item: `${origineSite}/boutique/${slugifierTexte(categorie.nom)}`,
          },
        ]
      : []),
    { name: nomProduit, item: urlCanonique },
  ];

  const jsonLdProduct = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: nomProduit,
    description: descriptionNettoyee,
    image: imageUrl ? [imageUrl] : undefined,
    sku: String(produit.id ?? slug),
    category: sousCategorie?.nom || categorie?.nom || undefined,
    brand: {
      '@type': 'Brand',
      name: produit?.marque || 'PLANETECH',
    },
    offers: {
      '@type': 'Offer',
      url: urlCanonique,
      priceCurrency: 'XOF',
      ...(produitAvecPrix && prixNumerique !== null
        ? { price: Number(prixNumerique) }
        : {}),
      availability: estDisponible
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      areaServed: [
        { '@type': 'City', name: 'Cotonou' },
        { '@type': 'Country', name: 'Benin' },
      ],
    },
  };

  const jsonLdBreadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems.map((entry, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: entry.name,
      item: entry.item,
    })),
  };

  return (
    <>
      <title>{titreSeo}</title>
      <meta name="description" content={metaDescription} />
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href={urlCanonique} />
      <meta property="og:type" content="product" />
      <meta property="og:locale" content="fr_BJ" />
      <meta property="og:site_name" content="PLANETECH SarL" />
      <meta property="og:title" content={titreSeo} />
      <meta property="og:description" content={metaDescription} />
      {imageUrl && <meta property="og:image" content={imageUrl} />}
      {imageUrl && <meta property="og:image:alt" content={nomProduit} />}
      <meta property="og:url" content={urlCanonique} />

      <PanierDrawer
        panier={panier}
        setPanier={setPanier}
        ouvert={panierOuvert}
        setOuvert={setPanierOuvert}
      />

      <article className="mx-auto max-w-5xl px-4 py-10">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdProduct) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLdBreadcrumb) }}
        />

        <Link
          to="/boutique"
          className="mb-6 inline-flex items-center gap-2 text-xs font-semibold text-emerald-800 hover:underline"
        >
          <ArrowLeft size={15} />
          Retour à la boutique
        </Link>

        <div className="grid grid-cols-1 gap-8 rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm md:grid-cols-2">
          <div>
            <div className="flex items-center justify-center rounded-2xl bg-emerald-50 p-6">
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={`${nomProduit} - PLANETECH SarL Cotonou`}
                  loading="eager"
                  className="max-h-80 w-full object-contain"
                />
              ) : (
                <span className="text-sm text-slate-500">
                  Photo non disponible
                </span>
              )}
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
            </div>
          </div>

          <div className="flex flex-col justify-between">
            <div>
              {(categorie?.nom || sousCategorie?.nom) && (
                <div className="mb-3 flex flex-wrap gap-2">
                  {categorie?.nom && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-800 px-3 py-1 text-xs font-semibold text-white">
                      <Layers3 size={13} />
                      {categorie.nom}
                    </span>
                  )}
                  {sousCategorie?.nom && (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                      <Tag size={13} />
                      {sousCategorie.nom}
                    </span>
                  )}
                </div>
              )}

              <h1 className="text-2xl font-extrabold text-emerald-950">
                {nomProduit}
              </h1>

              <div className="mt-4 flex items-center gap-3">
                <p className="text-xl font-bold text-emerald-800">
                  {affichagePrix}
                </p>

                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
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

              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                {description}
              </p>
            </div>

            <div className="mt-8">
              <button
                type="button"
                onClick={ajouterAuPanier}
                disabled={!estDisponible}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-800 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <ShoppingCart size={18} />
                {estDisponible ? 'Ajouter au panier' : 'Indisponible'}
              </button>
            </div>
          </div>
        </div>
      </article>
    </>
  );
}