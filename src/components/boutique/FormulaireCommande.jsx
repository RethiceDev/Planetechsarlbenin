import { useMemo, useState } from 'react';
import { X, MessageCircle, CheckCircle2 } from 'lucide-react';

import { envoyerCommande } from '@/services/commandeService';
import {
  aUnPrix,
  construireLienWhatsAppPlanetech,
  construireMessageCommandeWhatsApp,
  formaterFCFA,
  obtenirNomProduit,
  obtenirPrixNumerique,
} from '@/utils/produitHelper';

export default function FormulaireCommande({
  ouvert,
  panier,
  onFermer,
  onSucces,
}) {
  const [formulaire, setFormulaire] = useState({
    nom: '',
    quartier: '',
    whatsapp: '',
  });

  const [erreur, setErreur] = useState('');
  const [envoiEnCours, setEnvoiEnCours] = useState(false);
  const [confirmation, setConfirmation] = useState(null);

  const resumePanier = useMemo(() => {
    const items = Array.isArray(panier) ? panier : [];
    const avecPrix = items.filter((item) => aUnPrix(item));
    const sansPrix = items.filter((item) => !aUnPrix(item));

    const totalChiffre = avecPrix.reduce((somme, item) => {
      const pu = obtenirPrixNumerique(item);
      if (pu === null) return somme;
      return somme + pu * Math.max(1, Number(item.quantite) || 1);
    }, 0);

    return {
      totalChiffre,
      nbAvecPrix: avecPrix.length,
      nbSansPrix: sansPrix.length,
      contientSansPrix: sansPrix.length > 0,
      uniquementSurDevis: avecPrix.length === 0 && sansPrix.length > 0,
    };
  }, [panier]);

  if (!ouvert) {
    return null;
  }

  const modifier = (champ, valeur) => {
    setFormulaire((ancien) => ({
      ...ancien,
      [champ]: valeur,
    }));
    setErreur('');
  };

  const soumettre = async (event) => {
    event.preventDefault();

    setErreur('');
    setConfirmation(null);

    if (!Array.isArray(panier) || panier.length === 0) {
      setErreur('Votre panier est vide.');
      return;
    }

    if (!formulaire.nom.trim()) {
      setErreur('Veuillez renseigner votre nom complet.');
      return;
    }

    if (!formulaire.quartier.trim()) {
      setErreur('Veuillez renseigner votre adresse ou quartier.');
      return;
    }

    if (!formulaire.whatsapp.trim()) {
      setErreur('Veuillez renseigner votre numéro WhatsApp.');
      return;
    }

    const nomPropre = formulaire.nom.trim();
    const quartierPropre = formulaire.quartier.trim();
    const whatsappPropre = formulaire.whatsapp.trim();
    const copiePanier = [...panier];

    setEnvoiEnCours(true);

    let referenceCommande = null;

    try {
      const reponse = await envoyerCommande({
        type_client: 'particulier',
        nom: nomPropre,
        quartier: quartierPropre,
        whatsapp: whatsappPropre,
        telephone: whatsappPropre,
        items: copiePanier.map((item) => {
          const pu = obtenirPrixNumerique(item);
          return {
            product_id: item.id ?? null,
            designation: obtenirNomProduit(item),
            quantite: Math.max(1, Number(item.quantite) || 1),
            prix_unitaire: pu,
            sur_devis: pu === null,
          };
        }),
      });
      referenceCommande = reponse?.reference ?? null;
    } catch (error) {
      console.warn('Enregistrement commande API :', error);
    }

    const messageWhatsApp = construireMessageCommandeWhatsApp({
      panier: copiePanier,
      nom: nomPropre,
      quartier: quartierPropre,
      whatsapp: whatsappPropre,
      reference: referenceCommande,
    });

    const lienWhatsApp = construireLienWhatsAppPlanetech(messageWhatsApp);

    // Ouverture directe (évite le blocage pop-up après await)
    if (lienWhatsApp) {
      const popup = window.open(lienWhatsApp, '_blank', 'noopener,noreferrer');
      if (!popup) {
        // Repli si le navigateur bloque l'ouverture d'un nouvel onglet
        window.location.assign(lienWhatsApp);
      }
    }

    setConfirmation({
      reference: referenceCommande,
      lienWhatsApp,
      messageWhatsApp,
      totalAffiche: resumePanier.totalChiffre,
      message:
        'Merci ! Votre commande a été envoyée sur WhatsApp. Notre équipe vous répond dans quelques minutes pour la confirmation et la pro forma.',
    });

    setEnvoiEnCours(false);
    onSucces?.({ reference: referenceCommande });
  };

  const reinitialiserEtFermer = () => {
    setConfirmation(null);
    setErreur('');
    onFermer?.();
  };

  const classeInput =
    'w-full rounded-xl border border-forest-100 bg-white px-4 py-3 text-sm text-ink outline-none transition placeholder:text-slate-muted/70 focus:border-signal focus:ring-2 focus:ring-signal/10';

  const classeLabel = 'mb-2 block text-sm font-semibold text-forest-800';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="max-h-[95vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white shadow-2xl">
        <div className="flex items-start justify-between border-b border-forest-100 px-6 py-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-50">
              <MessageCircle size={21} className="text-emerald-700" />
            </div>

            <div>
              <h2 className="text-xl font-bold text-forest-800">
                Commander sur WhatsApp
              </h2>

              <p className="mt-1 text-sm leading-relaxed text-slate-muted">
                {confirmation
                  ? `Total articles avec prix : ${formaterFCFA(confirmation.totalAffiche)}.`
                  : resumePanier.uniquementSurDevis
                  ? 'Demande de devis pour vos articles sélectionnés.'
                  : `Total articles avec prix : ${formaterFCFA(resumePanier.totalChiffre)}.`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={reinitialiserEtFermer}
            disabled={envoiEnCours}
            className="rounded-full p-2 text-slate-muted transition hover:bg-forest-50 hover:text-forest-700 disabled:cursor-not-allowed disabled:opacity-50"
            aria-label="Fermer"
          >
            <X size={21} />
          </button>
        </div>

        {confirmation ? (
          <div className="px-6 py-7 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-green-50">
              <CheckCircle2 size={34} className="text-green-600" />
            </div>

            <h3 className="mt-5 text-xl font-bold text-forest-800">
              Commande envoyée sur WhatsApp
            </h3>

            <p className="mt-3 text-sm leading-relaxed text-slate-muted">
              {confirmation.message}
            </p>

            {confirmation.reference && (
              <div className="mt-4 rounded-xl bg-forest-50 px-4 py-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-muted">
                  Référence
                </p>

                <p className="mt-1 text-lg font-bold text-forest-700">
                  {confirmation.reference}
                </p>
              </div>
            )}

            {confirmation.messageWhatsApp && (
              <div className="mt-4 rounded-xl border border-forest-100 bg-gray-50 p-3 text-left">
                <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-slate-muted">
                  Aperçu du message WhatsApp
                </p>
                <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-forest-900">
                  {confirmation.messageWhatsApp}
                </pre>
              </div>
            )}

            {confirmation.lienWhatsApp && (
              <a
                href={confirmation.lienWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-emerald-700 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
              >
                <MessageCircle size={18} />
                Ouvrir WhatsApp
              </a>
            )}

            <button
              type="button"
              onClick={reinitialiserEtFermer}
              className="mt-3 w-full rounded-full border border-forest-100 bg-white px-5 py-3 text-sm font-semibold text-forest-700 transition hover:bg-forest-50"
            >
              Fermer
            </button>
          </div>
        ) : (
          <form onSubmit={soumettre} className="space-y-5 px-6 py-6">
            {erreur && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
              >
                {erreur}
              </div>
            )}

            {resumePanier.contientSansPrix && !resumePanier.uniquementSurDevis && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
                Produits sur devis non inclus dans le total ({resumePanier.nbSansPrix}{' '}
                article{resumePanier.nbSansPrix > 1 ? 's' : ''} sur devis).
              </div>
            )}

            <div>
              <label htmlFor="commande-nom" className={classeLabel}>
                Nom complet
              </label>

              <input
                id="commande-nom"
                type="text"
                value={formulaire.nom}
                onChange={(event) => modifier('nom', event.target.value)}
                placeholder="Ex. Jean Kpoviessi"
                className={classeInput}
              />
            </div>

            <div>
              <label htmlFor="commande-quartier" className={classeLabel}>
                Adresse / Quartier
              </label>

              <input
                id="commande-quartier"
                type="text"
                value={formulaire.quartier}
                onChange={(event) => modifier('quartier', event.target.value)}
                placeholder="Ex. Godomey, Calavi, Houeyiho, Cotonou"
                className={classeInput}
              />
            </div>

            <div>
              <label htmlFor="commande-whatsapp" className={classeLabel}>
                Numéro WhatsApp
              </label>

              <input
                id="commande-whatsapp"
                type="tel"
                inputMode="tel"
                value={formulaire.whatsapp}
                onChange={(event) => modifier('whatsapp', event.target.value)}
                placeholder="Ex. 96 00 00 00 ou +229 01 96 00 00 00"
                className={classeInput}
              />
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={reinitialiserEtFermer}
                disabled={envoiEnCours}
                className="flex-1 rounded-full border border-forest-100 px-4 py-3 text-sm font-semibold text-forest-700 transition hover:bg-forest-50 disabled:opacity-50"
              >
                Annuler
              </button>

              <button
                type="submit"
                disabled={envoiEnCours}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-emerald-700 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <MessageCircle size={17} />
                {envoiEnCours ? 'Préparation…' : 'Commander sur WhatsApp'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}