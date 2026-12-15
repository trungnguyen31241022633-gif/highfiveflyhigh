import { useState, useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ScanLine,
  BarChart3,
  Gift,
  Info,
  ArrowRight,
  LogOut,
  CheckCircle2,
  CalendarClock,
  Flame,
  Globe,
} from 'lucide-react';
import { GreenCodeGate } from './components/GreenCodeGate';
import { WasteScannerPanel } from './components/WasteScannerPanel';
import { PerformanceTrackerPanel } from './components/PerformanceTrackerPanel';
import { RewardsHubPanel } from './components/RewardsHubPanel';
import { AboutUsSection } from './components/AboutUsSection';
import { RobotTruckMascot } from './components/RobotTruckMascot';
import { Portals } from './components/Portals';
import { CATEGORY_LABELS, UI_COPY, type Lang } from './i18n';
import type { DashboardPayload } from './types';

type ActiveSection = 'overview' | 'scanner' | 'tracker' | 'rewards' | 'about';

const SESSION_KEY = 'truckgreen_active_code';
const LANG_KEY = 'truckgreen_lang';

const Coin = () => (
  <span title="+10" className="inline-flex items-center justify-center align-top -mt-1 ml-1 w-4 h-4 rounded-full bg-amber-400 border-2 border-amber-200 text-[8px] font-black text-amber-900">đ</span>
);

export default function App() {
  const [lang, setLang] = useState<Lang>(() => {
    const stored = localStorage.getItem(LANG_KEY);
    return stored === 'vi' ? 'vi' : 'en';
  });
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [activeSection, setActiveSection] = useState<ActiveSection>('overview');
  const [showAboutBeforeLogin, setShowAboutBeforeLogin] = useState(false);
  const [welcomeBanner, setWelcomeBanner] = useState<string | null>(null);
  const [restoringSession, setRestoringSession] = useState(true);

  const handleChangeLang = (nextLang: Lang) => {
    setLang(nextLang);
    localStorage.setItem(LANG_KEY, nextLang);
    if (welcomeBanner) {
      setWelcomeBanner(
        nextLang === 'vi'
          ? 'Bạn đã đăng nhập thành công, GreenTruck Platform xin chào'
          : 'You have successfully logged in, GreenTruck Platform welcomes you'
      );
    }
  };

  useEffect(() => {
    const savedCode = sessionStorage.getItem(SESSION_KEY);
    if (!savedCode) {
      setRestoringSession(false);
      return;
    }

    fetch(`/api/household/${encodeURIComponent(savedCode)}`)
      .then((res) => res.json())
      .then((json) => {
        if (json.ok && json.data) {
          setDashboard(json.data as DashboardPayload);
        } else {
          sessionStorage.removeItem(SESSION_KEY);
        }
      })
      .catch(() => {
        sessionStorage.removeItem(SESSION_KEY);
      })
      .finally(() => {
        setRestoringSession(false);
      });
  }, []);

  const handleLoginSuccess = (payload: DashboardPayload, message: string) => {
    sessionStorage.setItem(SESSION_KEY, payload.household.code);
    setDashboard(payload);
    setWelcomeBanner(message);
    setActiveSection('overview');
    setShowAboutBeforeLogin(false);
  };

  const handleLogout = () => {
    sessionStorage.removeItem(SESSION_KEY);
    setDashboard(null);
    setWelcomeBanner(null);
    setActiveSection('overview');
  };

  const tNav = UI_COPY[lang].nav;
  const tOverview = UI_COPY[lang].overview;
  const catLabels = CATEGORY_LABELS[lang];

  const nextPickup = dashboard?.household.schedule?.[0];
  const nextPickupSummary = nextPickup
    ? `${nextPickup.date} (${nextPickup.timeWindow}) · ${catLabels[nextPickup.stream] || nextPickup.stream}`
    : undefined;

  const household = dashboard?.household;
  const accuracyRate = household
    ? household.logs14Days.length > 0
      ? Math.round(
          (household.logs14Days.filter((l) => l.isCorrect).length /
            household.logs14Days.length) *
            100
        )
      : 100
    : 0;
  const netMonthlyBill = household
    ? Math.max(0, household.monthlyBaseBillUsd - household.monthlyEcoDiscountUsd).toFixed(2)
    : '0.00';

  const navItems: Array<{ id: ActiveSection; label: string }> = [
    { id: 'overview', label: tNav.overview },
    { id: 'scanner', label: tNav.scanner },
    { id: 'tracker', label: tNav.tracker },
    { id: 'rewards', label: tNav.rewards },
    { id: 'about', label: tNav.about },
  ];

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      {/* Blurred Garden & Forest Atmospheric Backdrop */}
      <div
        aria-hidden="true"
        className="fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      >
        <img
          src="/images/forest_garden_backdrop_1797087967237.jpg"
          alt=""
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover scale-110 blur-xl opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-emerald-950/85 via-emerald-900/65 to-teal-950/80" />
      </div>

      <AnimatePresence mode="wait">
        {restoringSession ? (
          <motion.div
            key="restoring"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="min-h-screen flex items-center justify-center text-white text-sm font-medium"
          >
            {lang === 'vi' ? 'Đang tải GreenTruck Platform...' : 'Loading GreenTruck Platform...'}
          </motion.div>
        ) : !dashboard ? (
          showAboutBeforeLogin ? (
            <motion.div
              key="about-guest"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="max-w-6xl mx-auto px-4 sm:px-8 py-10"
            >
              <div className="bg-white/92 backdrop-blur-xl rounded-3xl border border-white/40 shadow-2xl p-6 sm:p-10">
                <AboutUsSection
                  lang={lang}
                  showBackButton
                  onBack={() => setShowAboutBeforeLogin(false)}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="login-gate"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              <GreenCodeGate
                lang={lang}
                onChangeLang={handleChangeLang}
                onLoginSuccess={handleLoginSuccess}
                onOpenAboutPreview={() => setShowAboutBeforeLogin(true)}
              />
            </motion.div>
          )
        ) : (
          <motion.div
            key="authenticated-app"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="min-h-screen flex flex-col"
          >
            {/* Three-Zone Top Bar Contract */}
            <header className="sticky top-0 z-30 bg-emerald-950/80 backdrop-blur-xl border-b border-white/15">
              <div className="max-w-7xl mx-auto px-4 sm:px-8 py-3.5 flex items-center justify-between gap-8">
                {/* Zone 1: Single clean wordmark */}
                <button
                  type="button"
                  onClick={() => setActiveSection('overview')}
                  className="text-lg font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
                >
                  GreenTruck
                </button>

                {/* Zone 2: 5 concise single-line nav links */}
                <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-emerald-100/85">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActiveSection(item.id)}
                      className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        activeSection === item.id
                          ? 'text-white border-emerald-400'
                          : 'border-transparent hover:text-white hover:border-emerald-400/50'
                      }`}
                    >
                      {item.label}
{item.id === 'scanner' && <Coin />}
                    </button>
                  ))}
                </nav>

                {/* Zone 3: 1 primary action */}
                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="btn-neon-outline px-4 py-2 rounded-lg bg-white/10 border border-white/25 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>{tNav.signOut}</span>
                  </button>
                </div>
              </div>

              {/* Mobile Section Switcher */}
              <div className="md:hidden px-4 pb-2.5 flex items-center gap-2 overflow-x-auto">
                {navItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveSection(item.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      activeSection === item.id
                        ? 'bg-emerald-500 text-white'
                        : 'bg-white/10 text-emerald-100'
                    }`}
                  >
                    {item.label}
{item.id === 'scanner' && <Coin />}
                  </button>
                ))}
              </div>
            </header>

            <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 pb-24">
              {/* Language Switch Utility Row (keeps 3-zone header clean) */}
              <div className="flex items-center justify-end mb-4">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-emerald-950/75 backdrop-blur-md border border-white/15 text-xs">
                  <Globe className="w-3.5 h-3.5 text-emerald-300 ml-2 mr-1" />
                  <button
                    type="button"
                    onClick={() => handleChangeLang('en')}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                      lang === 'en'
                        ? 'bg-emerald-500 text-white'
                        : 'text-emerald-100 hover:text-white'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeLang('vi')}
                    className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer transition-colors ${
                      lang === 'vi'
                        ? 'bg-emerald-500 text-white'
                        : 'text-emerald-100 hover:text-white'
                    }`}
                  >
                    Tiếng Việt
                  </button>
                </div>
              </div>

              {welcomeBanner && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 rounded-2xl bg-emerald-950/90 border border-emerald-400/40 text-white px-5 py-3.5 flex items-center justify-between gap-4 shadow-lg"
                >
                  <div className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{welcomeBanner}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setWelcomeBanner(null)}
                    className="text-xs text-emerald-200 hover:text-white underline cursor-pointer shrink-0"
                  >
                    {tOverview.dismiss}
                  </button>
                </motion.div>
              )}

              <div className="bg-white/90 backdrop-blur-xl rounded-3xl border border-white/50 shadow-2xl p-6 sm:p-8 lg:p-10">
                <AnimatePresence mode="wait">
                  {activeSection === 'overview' && household && (
                    <motion.div
                      key={`section-overview-${lang}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      className="space-y-8"
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-b border-slate-200 pb-6">
                        <div className="space-y-2">
                          <div className="text-xs font-semibold text-emerald-700">
                            {household.householdName} · {tOverview.codeWord} {household.code} ·{' '}
                            {household.district}
                          </div>
                          <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
                            {tOverview.welcomeBack} Highfiveflyhigh
                          </h1>
                          <p className="text-sm text-slate-600 max-w-2xl">{tOverview.subtitle}</p>
                        </div>

                        <button
                          type="button"
                          onClick={() => setActiveSection('scanner')}
                          className="btn-neon px-6 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-bold flex items-center gap-2 cursor-pointer self-start lg:self-center whitespace-nowrap shrink-0"
                        >
                          <ScanLine className="w-4 h-4" />
                          <span>{tOverview.scanNowBtn}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5">
                          <p className="text-xs text-slate-500">{tOverview.pointsLabel}</p>
                          <p className="text-3xl font-extrabold text-emerald-700 font-mono tabular-nums mt-1.5">
                            {household.greenPoints}
                          </p>
                          <p className="text-xs text-slate-600 mt-1">{tOverview.pointsHint}</p>
                        </div>

                        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5">
                          <p className="text-xs text-slate-500">{tOverview.accLabel}</p>
                          <p className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums mt-1.5">
                            {accuracyRate}%
                          </p>
                          <p className="text-xs text-emerald-700 mt-1 tabular-nums">
                            {tOverview.accHint} {household.neighborhoodAvgAccuracy}%
                          </p>
                        </div>

                        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5">
                          <p className="text-xs text-slate-500">{tOverview.streakLabel}</p>
                          <p className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums mt-1.5">
                            {household.habitStreakDays} / {household.habitTargetDays} {lang === 'vi' ? 'ngày' : 'days'}
                          </p>
                          <p className="text-xs text-slate-600 mt-1 flex items-center gap-1">
                            <Flame className="w-3.5 h-3.5 text-emerald-600" />
                            <span>{tOverview.streakHint}</span>
                          </p>
                        </div>

                        <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5">
                          <p className="text-xs text-slate-500">{tOverview.billLabel}</p>
                          <p className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums mt-1.5">
                            {Number(netMonthlyBill).toLocaleString('vi-VN')}đ
                          </p>
                          <p className="text-xs text-emerald-700 mt-1 tabular-nums">
                            {tOverview.billHintPrefix} {household.monthlyEcoDiscountUsd.toLocaleString('vi-VN')}đ{' '}
                            {tOverview.billHintSuffix}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                              <ScanLine className="w-4 h-4" />
                              <span>{tOverview.card1Kicker}</span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mt-1.5">
                              {tOverview.card1Title}
                            </h3>
                            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                              {tOverview.card1Desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveSection('scanner')}
                            className="btn-neon self-start px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            {tOverview.card1Btn}
                          </button>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                              <BarChart3 className="w-4 h-4" />
                              <span>{tOverview.card2Kicker}</span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mt-1.5">
                              {tOverview.card2Title}
                            </h3>
                            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                              {nextPickup
                                ? `${tOverview.card2NextPrefix} ${nextPickup.date} (${nextPickup.timeWindow}) · ${catLabels[nextPickup.stream] || nextPickup.stream}.`
                                : tOverview.card2DefaultDesc}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveSection('tracker')}
                            className="btn-neon self-start px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer flex items-center gap-1.5"
                          >
                            <CalendarClock className="w-3.5 h-3.5" />
                            <span>{tOverview.card2Btn}</span>
                          </button>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                              <Gift className="w-4 h-4" />
                              <span>{tOverview.card3Kicker}</span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mt-1.5">
                              {tOverview.card3Title}
                            </h3>
                            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                              {tOverview.card3DescPrefix} {household.greenPoints}{' '}
                              {tOverview.card3DescSuffix}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveSection('rewards')}
                            className="btn-neon self-start px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            {tOverview.card3Btn}
                          </button>
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                              <Info className="w-4 h-4" />
                              <span>{tOverview.card4Kicker}</span>
                            </div>
                            <h3 className="text-lg font-bold text-slate-900 mt-1.5">
                              {tOverview.card4Title}
                            </h3>
                            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                              {tOverview.card4Desc}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveSection('about')}
                            className="btn-neon-outline self-start px-4 py-2 rounded-xl border border-emerald-600 text-emerald-800 text-xs font-semibold cursor-pointer"
                          >
                            {tOverview.card4Btn}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {activeSection === 'scanner' && household && (
                    <motion.div
                      key={`section-scanner-${lang}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                    >
                      <WasteScannerPanel
                        lang={lang}
                        code={household.code}
                        onDataUpdated={(updated) => setDashboard(updated)}
                      />
                    </motion.div>
                  )}

                  {activeSection === 'tracker' && dashboard && (
                    <motion.div
                      key={`section-tracker-${lang}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                    >
                      <PerformanceTrackerPanel
                        lang={lang}
                        data={dashboard}
                        onDataUpdated={(updated) => setDashboard(updated)}
                      />
                    </motion.div>
                  )}

                  {activeSection === 'rewards' && dashboard && (
                    <motion.div
                      key={`section-rewards-${lang}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                    >
                      <RewardsHubPanel
                        lang={lang}
                        data={dashboard}
                        onDataUpdated={(updated) => setDashboard(updated)}
                      />
                    </motion.div>
                  )}

                  {activeSection === 'about' && (
                    <motion.div
                      key={`section-about-${lang}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                    >
                      <AboutUsSection lang={lang} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </main>

            <footer className="max-w-7xl w-full mx-auto px-4 sm:px-8 pb-8 pt-2 text-xs text-emerald-100/80 flex flex-wrap items-center justify-between gap-2">
              <span>GreenTruck Platform · Team HighFiveFlyHigh</span>
              <span>
                {lang === 'vi' ? 'Liên hệ:' : 'Contact:'} truckgreenhighfive@gmail.com
              </span>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>

      {!dashboard && <Portals />}

      {/* Bottom-Left Robot Garbage Truck Mascot */}
      <RobotTruckMascot
        lang={lang}
        householdName={household?.householdName}
        nextPickupSummary={nextPickupSummary}
        onNavigateTab={(tab) => {
          if (dashboard) setActiveSection(tab);
        }}
      />
    </div>
  );
}
