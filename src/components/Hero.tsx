import React from 'react';
import { 
  ArrowRight, 
  TrendingUp, 
  Zap, 
  ShieldCheck,
} from 'lucide-react';
import { useSite } from '../context/SiteContext';

interface HeroProps {
  onExploreServices: () => void;
  onContactClick: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onExploreServices, onContactClick }) => {
  const { config } = useSite();
  const { hero } = config;
  return (
    <section 
      className="relative pt-28 pb-16 lg:pt-36 lg:pb-24 overflow-hidden subtle-grid"
      aria-label="Introducción RAE Marketing Services"
    >
      {/* Decorative gradient glow orbs in background */}
      <div 
        className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[450px] bg-gradient-to-tr from-brand-blue/15 via-brand-light/20 to-transparent blur-3xl rounded-full -z-10"
        aria-hidden="true" 
      />
      <div 
        className="pointer-events-none absolute top-1/3 -right-24 w-[400px] h-[400px] bg-brand-light/10 blur-3xl rounded-full -z-10"
        aria-hidden="true" 
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column: Copy & Calls to Action */}
          <div className="lg:col-span-6 flex flex-col items-start text-left z-10">
            
            {/* Slogan Pill Badge */}
            <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/90 border border-brand-blue/20 shadow-xs mb-6 backdrop-blur-sm">
              <span className="flex h-2 w-2 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-blue opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-blue"></span>
              </span>
              <span className="text-[11px] sm:text-xs font-bold tracking-wider uppercase text-brand-navy">
                {hero.badgeText || "Ideas • Estrategia • Resultados"}
              </span>
            </div>

            {/* Main H1 Headline */}
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-[3.25rem] font-extrabold text-brand-navy leading-[1.12] tracking-tight mb-5 whitespace-pre-line">
              {hero.headlineMain || "SOLUCIONES DIGITALES\nPARA NEGOCIOS"}<br />
              <span className="text-gradient">{hero.headlineGradient || "QUE QUIEREN MÁS."}</span>
            </h1>

            {/* Subheadline & Description */}
            <p className="text-base sm:text-lg font-semibold text-brand-navy/90 mb-3 max-w-xl">
              {hero.subheadline || "Transformamos ideas en experiencias digitales que ayudan a tu negocio a crecer."}
            </p>
            <p className="text-sm sm:text-base text-slate-600 mb-8 leading-relaxed max-w-xl">
              {hero.description || "Estrategia, diseño y tecnología trabajando juntos para crear una presencia digital sólida, profesional y orientada estrictamente a generar impacto comercial."}
            </p>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto mb-8">
              <button
                type="button"
                onClick={onContactClick}
                className="inline-flex items-center justify-center gap-2.5 bg-brand-blue hover:bg-blue-600 text-white font-bold text-sm sm:text-base px-7 py-3.5 rounded-full shadow-lg shadow-brand-blue/25 hover:shadow-xl hover:shadow-brand-blue/35 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0"
              >
                <span>{hero.ctaPrimary || "Impulsa tu negocio"}</span>
                <ArrowRight size={18} />
              </button>

              <button
                type="button"
                onClick={onExploreServices}
                className="inline-flex items-center justify-center gap-2 bg-white/90 hover:bg-white text-brand-navy hover:text-brand-blue border border-slate-200/90 font-bold text-sm sm:text-base px-6 py-3.5 rounded-full shadow-xs hover:border-brand-blue/30 transition-all duration-200"
              >
                <span>{hero.ctaSecondary || "Explorar servicios"}</span>
              </button>
            </div>

            {/* Emotional Support Phrase & Trust badges */}
            <div className="pt-4 border-t border-slate-200/70 w-full flex flex-wrap items-center gap-y-2 gap-x-6 text-xs text-slate-600">
              <div className="flex items-center gap-1.5 text-brand-blue font-script text-xl font-bold">
                <span>Tu crecimiento, nuestra pasión.</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-500 font-medium">
                <ShieldCheck size={16} className="text-brand-blue" />
                <span>Enfoque 100% en conversión</span>
              </div>
            </div>

          </div>

          <div className="lg:col-span-6">
            <img src={hero.customImageUrl} alt="Banner RAE Marketing Services" className="w-full h-auto rounded-3xl object-cover shadow-premium" />
          </div>
        </div>
      </div>
    </section>
  );
};
