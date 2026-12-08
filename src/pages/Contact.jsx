import { MessageCircle } from 'lucide-react';
import Section from '@/components/ui/Section';
import Coordonnees from '@/components/contact/Coordonnees';
import { construireLienWhatsAppPlanetech } from '@/utils/produitHelper';

export default function Contact() {
  const lienWhatsApp = construireLienWhatsAppPlanetech(
    'Bonjour PLANETECH Sarl, je souhaite vous contacter pour un besoin ou un devis.'
  );

  return (
    <>
      <Section fond="clair" className="py-12 md:py-16">
        <p className="text-sm text-slate-muted">Contact et devis sur WhatsApp</p>
        <h1 className="mt-3 max-w-prose font-display text-3xl font-bold leading-tight md:text-[2.6rem]">
          Décrivez votre besoin, nous chiffrons sur WhatsApp
        </h1>
        <p className="mt-4 max-w-prose leading-relaxed text-slate-muted">
          Plus votre description est précise (matériel, quantités, quartier,
          délai), plus notre réponse sera rapide et adaptée à votre projet.
        </p>
      </Section>

      <Section>
        <div className="grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-start">
          <div className="rounded-3xl border border-forest-100 bg-white p-6 shadow-sm sm:p-8">
            <h2 className="text-xl font-bold text-forest-800">
              Échange direct avec PLANETECH Sarl
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-muted">
              Nos échanges se font directement sur WhatsApp. Cliquez ci-dessous
              pour ouvrir la discussion avec notre équipe.
            </p>
            {lienWhatsApp && (
              <a
                href={lienWhatsApp}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-emerald-700 px-6 py-3 text-sm font-bold text-white transition hover:bg-emerald-800"
              >
                <MessageCircle size={18} />
                Discuter sur WhatsApp
              </a>
            )}
          </div>
          <Coordonnees />
        </div>
      </Section>
    </>
  );
}