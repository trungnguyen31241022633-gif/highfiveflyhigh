import React, { useState } from 'react';
import { ArrowRight, KeyRound, Mail, ShieldCheck, AlertCircle, CheckCircle2, Info, Globe } from 'lucide-react';
import type { DashboardPayload } from '../types';
import { UI_COPY, type Lang } from '../i18n';

interface GreenCodeGateProps {
  lang: Lang;
  onChangeLang: (lang: Lang) => void;
  onLoginSuccess: (payload: DashboardPayload, welcomeMessage: string) => void;
  onOpenAboutPreview: () => void;
}

const SAMPLE_CODES = [
  { code: 'G5Green', label: 'G5 Test Residence' },
  { code: 'GREEN-2026', label: 'Villa Canopy A-12' },
  { code: 'ECO-HIGH5', label: 'HighFive Residence 05' },
  { code: 'H5FH-101', label: 'Riverfront Apt 101' },
];

export const GreenCodeGate: React.FC<GreenCodeGateProps> = ({
  lang,
  onChangeLang,
  onLoginSuccess,
  onOpenAboutPreview,
}) => {
  const t = UI_COPY[lang].gate;
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmed = code.trim();
    if (!trimmed) {
      setErrorMessage(t.defaultInvalidError);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: trimmed, lang }),
      });
      const json = await res.json();

      if (!res.ok || !json.ok) {
        setErrorMessage(json.message || t.defaultInvalidError);
        return;
      }

      setSuccessMessage(json.message);
      setTimeout(() => {
        onLoginSuccess(json.data as DashboardPayload, json.message);
      }, 900);
    } catch {
      setErrorMessage(t.networkError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col justify-between px-4 sm:px-8 py-8 max-w-6xl mx-auto">
      <header className="flex items-center justify-between gap-8 py-2">
        <span className="text-xl font-bold tracking-tight text-white whitespace-nowrap shrink-0">
          TruckGreen
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center p-1 rounded-lg bg-white/10 backdrop-blur-md border border-white/20">
            <Globe className="w-3.5 h-3.5 text-emerald-200 ml-1.5 mr-1 shrink-0" />
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                lang === 'en' ? 'bg-emerald-500 text-white' : 'text-emerald-100 hover:text-white'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('vi')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                lang === 'vi' ? 'bg-emerald-500 text-white' : 'text-emerald-100 hover:text-white'
              }`}
            >
              VI
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenAboutPreview}
            className="btn-neon-outline px-4 py-2 text-xs font-semibold text-emerald-50 bg-white/10 backdrop-blur-md border border-white/25 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.aboutBtn}
          </button>
        </div>
      </header>

      <main className="my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <section className="lg:col-span-7 flex flex-col justify-center text-white pr-0 lg:pr-8">
          <p className="text-xs font-semibold tracking-wide text-emerald-200 mb-3">
            {t.kicker}
          </p>
          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] mb-5 text-white">
            {t.headline}
          </h1>
          <p className="text-base sm:text-lg text-emerald-50/90 leading-relaxed max-w-2xl mb-8">
            {t.subtitle}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-white/20 pt-6">
            <div>
              <p className="text-2xl font-bold text-emerald-300 tabular-nums">{t.feat1Title}</p>
              <p className="text-xs text-emerald-100/80 mt-1">{t.feat1Desc}</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-300 tabular-nums">{t.feat2Title}</p>
              <p className="text-xs text-emerald-100/80 mt-1">{t.feat2Desc}</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-emerald-300 tabular-nums">{t.feat3Title}</p>
              <p className="text-xs text-emerald-100/80 mt-1">{t.feat3Desc}</p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5 bg-white/94 backdrop-blur-xl rounded-2xl border border-emerald-950/10 shadow-2xl p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-11 h-11 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-slate-900">{t.loginTitle}</h2>
                <p className="text-xs text-slate-600">{t.loginSubtitle}</p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="green-code-input"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  {t.codeLabel}
                </label>
                <input
                  id="green-code-input"
                  type="text"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (errorMessage) setErrorMessage(null);
                  }}
                  placeholder={t.codePlaceholder}
                  autoComplete="off"
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-white text-slate-900 font-mono text-sm tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-shadow"
                />
              </div>

              {errorMessage && (
                <div
                  role="alert"
                  className="rounded-xl bg-red-50 border border-red-200 p-3.5 flex items-start gap-2.5 text-red-900 text-xs leading-relaxed"
                >
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{t.accessDenied}</p>
                    <p className="mt-0.5">{errorMessage}</p>
                  </div>
                </div>
              )}

              {successMessage && (
                <div
                  role="status"
                  className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 flex items-start gap-2.5 text-emerald-950 text-xs leading-relaxed"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">{t.verified}</p>
                    <p className="mt-0.5">{successMessage}</p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="btn-neon w-full py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{loading ? t.verifyingBtn : t.signInBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2.5">
                <Info className="w-3.5 h-3.5 text-emerald-600" />
                <span>{t.demoTitle}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SAMPLE_CODES.map((item) => (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      setCode(item.code);
                      setErrorMessage(null);
                    }}
                    className="btn-neon-outline text-left px-3 py-2 rounded-lg border border-slate-200 bg-slate-50 hover:bg-emerald-50 cursor-pointer"
                  >
                    <div className="font-mono text-xs font-semibold text-emerald-700">
                      {item.code}
                    </div>
                    <div className="text-[11px] text-slate-600 truncate">{item.label}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-slate-400" />
              <span>{t.supportLine}</span>
            </span>
          </div>
        </section>
      </main>

      <footer className="py-2 text-xs text-emerald-100/75 flex flex-wrap items-center justify-between gap-2">
        <span>{t.footerLeft}</span>
        <span>{t.footerRight}</span>
      </footer>
    </div>
  );
};
