import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';

import Layout from '@/components/layout/Layout';
import ScrollToTop from '@/components/layout/ScrollToTop';

import WhatsAppFlottant from '@/components/ui/WhatsAppFlottant';

import Accueil from '@/pages/Accueil';
import APropos from '@/pages/APropos';
import Boutique from '@/pages/Boutique';
import ProductPage from '@/pages/ProductPage';
import Contact from '@/pages/Contact';
import Realisations from '@/pages/Realisations';
import NotFound from '@/pages/NotFound';

import { adminRoutes } from '@/admin/AdminRoutes';
import useTracker from '@/hooks/useTracker';

const SITE_URL = 'https://planetechsarl.com';

const SEO_PAR_ROUTE = {
  '/': {
    title:
      'PLANETECH SARL — Technologies, télécommunications et services · Cotonou',
    description:
      'PLANETECH SARL, Cotonou (Bénin) : BTP, informatique, électricité, télécom et réseau, branchement FTTH/FTTX. Demandez votre devis.',
  },
  '/a-propos': {
    title: 'À propos | PLANETECH SARL · Cotonou, Bénin',
    description:
      'Découvrez PLANETECH SARL à Cotonou : expertise en électricité, informatique, télécommunications, réseaux et BTP au Bénin.',
  },
  '/boutique': {
    title: 'Boutique | PLANETECH SARL · Cotonou, Bénin',
    description:
      'Parcourez le catalogue PLANETECH SARL à Cotonou : onduleurs, câbles, matériel électrique HT/MT, équipements réseau et informatique.',
  },
  '/realisations': {
    title: 'Nos Réalisations | PLANETECH SARL · Cotonou, Bénin',
    description:
      'Projets et réalisations de PLANETECH SARL au Bénin dans les télécommunications, réseaux, électricité et infrastructures.',
  },
  '/contact': {
    title: 'Contact et devis | PLANETECH SARL · Cotonou, Bénin',
    description:
      'Contactez PLANETECH SARL à Houéyiho, Cotonou pour vos commandes, interventions techniques et demandes de devis.',
  },
};

function definirMeta(nomOuPropriete, valeur, estPropriete = false) {
  const selecteur = estPropriete
    ? `meta[property="${nomOuPropriete}"]`
    : `meta[name="${nomOuPropriete}"]`;
  let balise = document.head.querySelector(selecteur);
  if (!balise) {
    balise = document.createElement('meta');
    balise.setAttribute(estPropriete ? 'property' : 'name', nomOuPropriete);
    document.head.appendChild(balise);
  }
  balise.setAttribute('content', valeur);
}

function definirCanonical(url) {
  let lien = document.head.querySelector('link[rel="canonical"]');
  if (!lien) {
    lien = document.createElement('link');
    lien.setAttribute('rel', 'canonical');
    document.head.appendChild(lien);
  }
  lien.setAttribute('href', url);
}

function SeoRouteSync() {
  const { pathname } = useLocation();

  useEffect(() => {
    const cheminPropre = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
    const urlCanonique = `${SITE_URL}${cheminPropre === '/' ? '/' : cheminPropre}`;
    definirCanonical(urlCanonique);

    // ProductPage gère lui-même son titre, sa description et son canonical détaillés
    if (cheminPropre.startsWith('/produit/')) {
      return;
    }

    let configSeo = SEO_PAR_ROUTE[cheminPropre];

    if (!configSeo && cheminPropre.startsWith('/boutique/')) {
      const segments = cheminPropre.replace(/^\/boutique\//, '').split('/').filter(Boolean);
      const libelle = segments
        .map((s) => decodeURIComponent(s).replace(/-/g, ' '))
        .join(' — ');
      configSeo = {
        title: `${libelle} | Boutique PLANETECH SARL · Cotonou`,
        description: `Découvrez ${libelle} chez PLANETECH SARL à Cotonou, Bénin. Équipements professionnels et demandes de devis.`,
      };
    }

    if (!configSeo) {
      configSeo = SEO_PAR_ROUTE['/'];
    }

    document.title = configSeo.title;
    definirMeta('description', configSeo.description, false);
    definirMeta('og:title', configSeo.title, true);
    definirMeta('og:description', configSeo.description, true);
    definirMeta('og:url', urlCanonique, true);
  }, [pathname]);

  return null;
}

function Tracker() {
  useTracker();
  return null;
}

export default function App() {
  return (
    <>
      <SeoRouteSync />
      <ScrollToTop />
      <Tracker />

      {/* Bouton WhatsApp flottant global */}
      <WhatsAppFlottant />

      <Routes>
        {/* ================================
            PAGES PUBLIQUES
        ================================= */}
        <Route element={<Layout />}>
          <Route path="/" element={<Accueil />} />

          <Route path="/a-propos" element={<APropos />} />

          <Route path="/boutique" element={<Boutique />} />
          <Route path="/boutique/:categorieSlug" element={<Boutique />} />
          <Route
            path="/boutique/:categorieSlug/:sousCategorieSlug"
            element={<Boutique />}
          />

          <Route path="/produit/:slug" element={<ProductPage />} />

          <Route path="/contact" element={<Contact />} />

          <Route path="/realisations" element={<Realisations />} />

          <Route path="*" element={<NotFound />} />
        </Route>

        {/* ================================
            ADMINISTRATION
        ================================= */}
        {adminRoutes}
      </Routes>
    </>
  );
}