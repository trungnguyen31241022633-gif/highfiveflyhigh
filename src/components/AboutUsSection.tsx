import React from 'react';
import { Truck, Laptop, Globe2, Mail, ArrowLeft } from 'lucide-react';
import { UI_COPY, type Lang } from '../i18n';

interface AboutUsSectionProps {
  lang: Lang;
  onBack?: () => void;
  showBackButton?: boolean;
}

export const AboutUsSection: React.FC<AboutUsSectionProps> = ({
  lang,
  onBack,
  showBackButton,
}) => {
  const t = UI_COPY[lang].about;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-emerald-950/10 pb-5">
        <div>
          <p className="text-xs font-semibold text-emerald-700 mb-1">{t.kicker}</p>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {t.title}
          </h2>
        </div>
        {showBackButton && onBack && (
          <button
            type="button"
            onClick={onBack}
            className="btn-neon-outline px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold flex items-center gap-1.5 cursor-pointer self-start"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.backBtn}</span>
          </button>
        )}
      </div>

      {/* Core Mission Question & Editorial Showcase */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-6 bg-emerald-950 text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <p className="text-xs font-semibold text-emerald-300 mb-3">{t.missionLabel}</p>
            <blockquote className="text-xl sm:text-2xl font-bold leading-snug text-white">
              {t.quote}
            </blockquote>
            <p className="text-sm text-emerald-100/85 leading-relaxed mt-5">{t.story}</p>
          </div>
          <div className="mt-6 pt-5 border-t border-white/15 flex items-center justify-between text-xs text-emerald-200">
            <span>HighFiveFlyHigh Initiative</span>
            <span className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5" />
              <span>truckgreenhighfive@gmail.com</span>
            </span>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl overflow-hidden border border-slate-200 bg-white">
          <img
            src="/assets/aistudio/image_38e571b5.png"
            alt="GreenTruck Multi-Compartment Smart Sorting Collection Truck"
            referrerPolicy="no-referrer"
            className="w-full h-full min-h-[260px] object-cover"
          />
        </div>
      </div>

      {/* Two Main Product Drivers */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-slate-900">{t.driversTitle}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white/95 rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-700">{t.d1Kicker}</p>
                <h4 className="text-base font-bold text-slate-900">{t.d1Title}</h4>
              </div>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{t.d1Desc}</p>
          </div>

          <div className="bg-white/95 rounded-2xl border border-slate-200 p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <Laptop className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-emerald-700">{t.d2Kicker}</p>
                <h4 className="text-base font-bold text-slate-900">{t.d2Title}</h4>
              </div>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">{t.d2Desc}</p>
          </div>
        </div>
      </div>

      {/* Market Opportunity & Strategic Roadmap */}
      <div className="bg-white/95 rounded-2xl border border-slate-200 p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-8 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
            <Globe2 className="w-4 h-4" />
            <span>{t.geoKicker}</span>
          </div>
          <h3 className="text-xl font-bold text-slate-900">{t.geoTitle}</h3>
          <p className="text-sm text-slate-600 leading-relaxed">{t.geoP1}</p>
          <p className="text-sm text-slate-600 leading-relaxed">{t.geoP2}</p>
        </div>
        <div className="md:col-span-4 rounded-xl bg-emerald-50 border border-emerald-200 p-5 space-y-3">
          <p className="text-xs font-bold text-emerald-900">{t.partnerTitle}</p>
          <p className="text-xs text-emerald-800 leading-relaxed">{t.partnerDesc}</p>
          <a
            href="mailto:truckgreenhighfive@gmail.com"
            className="btn-neon inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold whitespace-nowrap"
          >
            <Mail className="w-3.5 h-3.5" />
            <span>{t.contactBtn}</span>
          </a>
        </div>
      </div>
    </div>
  );
};
