import { createPortal } from 'react-dom';
import React, { useState } from 'react';
import {
  CalendarClock,
  MapPin,
  Receipt,
  TrendingUp,
  Trophy,
  Plus,
  CheckCircle2,
  XCircle,
  Truck,
} from 'lucide-react';
import { WASTE_CATEGORIES, type DashboardPayload, type WasteCategory, CollectionScheduleItem } from '../types';
import { CATEGORY_LABELS, SCHEDULE_STATUS_LABELS, UI_COPY, type Lang } from '../i18n';

interface PerformanceTrackerPanelProps {
  lang: Lang;
  data: DashboardPayload;
  onDataUpdated: (payload: DashboardPayload) => void;
}

function PickupCalendar({ lang, items }: { lang: Lang; items: CollectionScheduleItem[] }) {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  // show 5 weeks starting Monday of the current week, so next-month pickups stay visible
  const start = now.getDate() - ((now.getDay() + 6) % 7);
  const days = Array.from({ length: 35 }, (_, i) => new Date(y, m, start + i));
  const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  return (
    <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6">
      <h3 className="text-base font-bold text-slate-900 mb-3">{lang === 'vi' ? 'Lịch tổng' : 'Calendar'} · {m + 1}/{y}</h3>
      <div className="grid grid-cols-7 gap-1.5 text-center text-xs">
        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d, i) => (
          <b key={d} className="text-slate-500">{lang === 'vi' ? d : ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'][i]}</b>
        ))}
        {days.map((d) => {
          const pins = items.filter((i) => i.date === key(d));
          const urgent = pins.some((i) => i.urgent);
          return (
            <div key={key(d)} className={`h-14 rounded-lg border p-1 ${key(d) === key(now) ? 'border-emerald-500' : 'border-slate-200'} ${urgent ? 'bg-red-100' : pins.length ? 'bg-emerald-100' : ''}`}>
              <div className={d.getMonth() === m ? 'text-slate-800' : 'text-slate-400'}>{d.getDate()}</div>
              {pins.length > 0 && <div>📌{pins.length > 1 ? pins.length : ''}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export const PerformanceTrackerPanel: React.FC<PerformanceTrackerPanelProps> = ({
  lang,
  data,
  onDataUpdated,
}) => {
  const t = UI_COPY[lang].tracker;
  const catLabels = CATEGORY_LABELS[lang];
  const statusLabels = SCHEDULE_STATUS_LABELS[lang];
  const { household, leaderboard } = data;
  const [logFilter, setLogFilter] = useState<'all' | 'correct' | 'incorrect'>('all');
  const [booked, setBooked] = useState<CollectionScheduleItem | null>(null);
  const [pickupWindow, setPickupWindow] = useState('07:30 – 08:30');
  const [pickupStream, setPickupStream] = useState<WasteCategory>(WASTE_CATEGORIES[0]);
  const [pickupWeight, setPickupWeight] = useState('2.5');
  const [scheduling, setScheduling] = useState(false);

  const [districtInput, setDistrictInput] = useState(household.district);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  const logs = household.logs14Days;
  const totalScans = logs.length;
  const correctScans = logs.filter((l) => l.isCorrect).length;
  const accuracyRate = totalScans > 0 ? Math.round((correctScans / totalScans) * 100) : 100;
  const totalWeightKg = Number(logs.reduce((sum, l) => sum + l.weightKg, 0).toFixed(1));
  const netMonthlyBill = Number(
    Math.max(0, household.monthlyBaseBillUsd - household.monthlyEcoDiscountUsd).toFixed(2)
  );
  const monthlySavingsPct = Math.round(
    (household.monthlyEcoDiscountUsd / household.monthlyBaseBillUsd) * 100
  );

  const chartDays = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    const dateKey = d.toISOString().slice(0, 10);
    const dayLogs = logs.filter((l) => l.date === dateKey);
    const kg = dayLogs.reduce((s, l) => s + l.weightKg, 0);
    const hasFailure = dayLogs.some((l) => !l.isCorrect);
    return {
      dateKey,
      label: dateKey.slice(5),
      kg: Number(kg.toFixed(1)),
      count: dayLogs.length,
      hasFailure,
    };
  });
  const maxDayKg = Math.max(3, ...chartDays.map((d) => d.kg));

  const filteredLogs = logs.filter((l) => {
    if (logFilter === 'correct') return l.isCorrect;
    if (logFilter === 'incorrect') return !l.isCorrect;
    return true;
  });

  const handleScheduleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setScheduling(true);
    try {
      const res = await fetch('/api/schedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: household.code,
                    timeWindow: pickupWindow,
          stream: pickupStream,
          estimatedKg: Number(pickupWeight) || 2.0,
        }),
      });
      const json = await res.json();
      if (res.ok && json.ok) {
        const next = json.data as DashboardPayload;
        const old = new Set(household.schedule.map((i) => i.id));
        setBooked(next.household.schedule.find((i) => !old.has(i.id)) || null);
        onDataUpdated(next);
      }
    } finally {
      setScheduling(false);
    }
  };

  const handleUrgent = async () => {
    const res = await fetch('/api/schedule/urgent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: household.code, id: booked?.id }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      const next = json.data as DashboardPayload;
      setBooked(next.household.schedule.find((i) => i.id === booked?.id) || null);
      onDataUpdated(next);
    }
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      setLocationNote(
        lang === 'vi'
          ? 'Trình duyệt không hỗ trợ GPS. Hãy nhập tên khu phố bên dưới.'
          : 'Geolocation is unavailable in this browser. Enter your neighborhood below.'
      );
      return;
    }
    setLocating(true);
    setLocationNote(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const label = `GPS (${latitude.toFixed(3)}, ${longitude.toFixed(3)}) · Eco-Zone`;
          setDistrictInput(label);
          const res = await fetch(`/api/household/${encodeURIComponent(household.code)}/location`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ district: label, lat: latitude, lng: longitude }),
          });
          const json = await res.json();
          if (res.ok && json.ok) {
            onDataUpdated(json.data as DashboardPayload);
            setLocationNote(
              lang === 'vi'
                ? 'Đã đồng bộ dữ liệu khu phố theo tọa độ GPS của bạn.'
                : 'Neighborhood benchmark synced with your GPS coordinates.'
            );
          }
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setLocationNote(
          lang === 'vi'
            ? 'Quyền định vị bị từ chối. Bạn có thể nhập tên khu vực thủ công.'
            : 'Location permission declined. You can type your neighborhood manually.'
        );
      }
    );
  };

  const handleSaveDistrict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!districtInput.trim()) return;
    const res = await fetch(`/api/household/${encodeURIComponent(household.code)}/location`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ district: districtInput.trim() }),
    });
    const json = await res.json();
    if (res.ok && json.ok) {
      onDataUpdated(json.data as DashboardPayload);
      setLocationNote(
        lang === 'vi' ? 'Đã cập nhật thông tin khu phố.' : 'Neighborhood profile updated.'
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-emerald-950/10 pb-5">
        <p className="text-xs font-semibold text-emerald-700 mb-1">{t.kicker}</p>
        <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">{t.title}</h2>
        <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t.subtitle}</p>
      </div>

      {/* 4-column KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white/95 rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.kpi1}</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 tabular-nums mt-2">{accuracyRate}%</p>
          <p className="text-xs text-emerald-700 mt-1 tabular-nums">
            {t.kpi1Sub} {household.neighborhoodAvgAccuracy}%
          </p>
        </div>

        <div className="bg-white/95 rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.kpi2}</span>
            <Truck className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {Number(logs.filter((l) => l.date.startsWith(new Date().toISOString().slice(0, 7))).reduce((a, l) => a + l.weightKg, 0).toFixed(1))} kg
          </p>
          <p className="text-xs text-slate-600 mt-1 tabular-nums">
            {t.kpi2SubPrefix} {totalScans} {t.kpi2SubSuffix}
          </p>
        </div>

        <div className="bg-white/95 rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.kpi3}</span>
            <Receipt className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {netMonthlyBill.toLocaleString('vi-VN')}đ
          </p>
          <p className="text-xs text-emerald-700 mt-1 tabular-nums">
            {t.kpi3SubPrefix} {household.monthlyEcoDiscountUsd.toLocaleString('vi-VN')}đ ({monthlySavingsPct}%{' '}
            {t.kpi3SubSuffix})
          </p>
        </div>

        <div className="bg-white/95 rounded-2xl border border-slate-200 p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{t.kpi4}</span>
            <MapPin className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-bold text-slate-900 tabular-nums mt-2">
            {household.neighborhoodAvgBillUsd.toLocaleString('vi-VN')}đ
          </p>
          <p className="text-xs text-slate-600 mt-1 truncate">{household.district}</p>
        </div>
      </div>

      {/* Location + booking, side by side with the month calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-6">
        <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-emerald-600" />
              <span>{t.locTitle}</span>
            </h3>
            <p className="text-xs text-slate-600 mt-1">{t.locDesc}</p>
          </div>

          <form onSubmit={handleSaveDistrict} className="space-y-2.5">
            <input
              type="text"
              value={districtInput}
              onChange={(e) => setDistrictInput(e.target.value)}
              placeholder={t.locPlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDetectLocation}
                disabled={locating}
                className="btn-neon-outline flex-1 py-2 px-3 rounded-xl border border-emerald-600 text-emerald-800 text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {locating ? t.detectingGps : t.detectGps}
              </button>
              <button
                type="submit"
                className="btn-neon py-2 px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                {t.saveArea}
              </button>
            </div>
          </form>

          {locationNote && <p className="text-xs text-emerald-700">{locationNote}</p>}

          <div className="pt-3 border-t border-slate-200 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">{t.stdFee}</span>
              <span className="font-mono font-semibold text-slate-900 tabular-nums">
                {household.monthlyBaseBillUsd.toLocaleString('vi-VN')}đ
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">{t.ecoDiscount}</span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums">
                -{household.monthlyEcoDiscountUsd.toLocaleString('vi-VN')}đ
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-100 text-sm font-bold">
              <span className="text-slate-900">{t.netBill}</span>
              <span className="font-mono text-emerald-700 tabular-nums">
                {netMonthlyBill.toLocaleString('vi-VN')}đ
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-emerald-600" />
              <span>{t.scheduleTitle}</span>
            </h3>
          </div>

          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {household.schedule.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {catLabels[item.stream] || item.stream}
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5 tabular-nums">
                    {item.date} · {item.timeWindow} · {item.truckUnit}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <span
                    className={`text-[11px] font-semibold ${
                      item.status === 'En Route' ? 'text-emerald-700' : 'text-slate-700'
                    }`}
                  >
                    {statusLabels[item.status]}
                  </span>
                  <p className="text-[11px] font-mono text-slate-500 tabular-nums">
                    ~{item.estimatedKg} kg
                  </p>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleScheduleSubmit} className="pt-3 border-t border-slate-200 space-y-2.5">
            <p className="text-xs font-semibold text-slate-800">{t.reqPickupTitle}</p>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={pickupWindow}
                onChange={(e) => setPickupWindow(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
              >
                <option value="06:45 – 07:45">06:45 – 07:45</option>
                <option value="07:30 – 08:30">07:30 – 08:30</option>
                <option value="16:30 – 17:30">16:30 – 17:30</option>
              </select>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <select
                value={pickupStream}
                onChange={(e) => setPickupStream(e.target.value as WasteCategory)}
                className="col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 bg-white"
              >
                {WASTE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {catLabels[c]}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={pickupWeight}
                onChange={(e) => setPickupWeight(e.target.value)}
                placeholder="kg"
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs font-mono text-slate-900"
              />
            </div>
            <button
              type="submit"
              disabled={scheduling}
              className="btn-neon w-full py-2 px-4 rounded-xl bg-emerald-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{scheduling ? t.bookingBtn : t.bookBtn}</span>
            </button>
          </form>
        </div>
        </div>
        <PickupCalendar lang={lang} items={household.schedule} />
      </div>

      <div className="space-y-6">
        <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">{t.chartTitle}</h3>
              <p className="text-xs text-slate-500">{t.chartSub}</p>
            </div>
            <span className="text-xs font-mono text-slate-500 tabular-nums">{t.chartSpan}</span>
          </div>

          <div className="h-52 flex items-end justify-between gap-1.5 pt-4 border-b border-slate-200 pb-2">
            {chartDays.map((day) => {
              const heightPct = day.kg > 0 ? Math.max(12, Math.round((day.kg / maxDayKg) * 100)) : 4;
              return (
                <div
                  key={day.dateKey}
                  className="flex-1 flex flex-col items-center justify-end h-full group"
                  title={`${day.dateKey}: ${day.kg} kg (${day.count})`}
                >
                  <span className="text-[10px] font-mono tabular-nums text-slate-500 mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    {day.kg > 0 ? `${day.kg}k` : '0'}
                  </span>
                  <div
                    style={{ height: `${heightPct}%` }}
                    className={`w-full max-w-[22px] rounded-t-md transition-all ${
                      day.kg === 0
                        ? 'bg-slate-200'
                        : day.hasFailure
                        ? 'bg-amber-500'
                        : 'bg-emerald-600'
                    }`}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-slate-500 pt-2">
            <span>{chartDays[0]?.label}</span>
            <span>{chartDays[6]?.label}</span>
            <span>{chartDays[13]?.label}</span>
          </div>
        </div>

        <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Trophy className="w-4 h-4 text-emerald-600" />
              <span>{t.leaderboardTitle}</span>
            </h3>
            <span className="text-xs text-slate-500">{t.leaderboardSpan}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-3">{t.colRank}</th>
                  <th className="py-2 pr-3">{t.colHousehold}</th>
                  <th className="py-2 pr-3 text-right">{t.colAcc}</th>
                  <th className="py-2 pr-3 text-right">{t.colSorted}</th>
                  <th className="py-2 pr-3 text-right">{t.colBill}</th>
                  <th className="py-2 text-right">{t.colPoints}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {leaderboard.map((peer, index) => (
                  <tr
                    key={peer.id}
                    className={
                      peer.isCurrentHousehold
                        ? 'bg-emerald-50/80 font-semibold text-emerald-950'
                        : 'text-slate-700 hover:bg-slate-50'
                    }
                  >
                    <td className="py-2.5 pr-3 font-mono tabular-nums">#{index + 1}</td>
                    <td className="py-2.5 pr-3">
                      <div>{peer.name}</div>
                      <div className="text-[11px] font-normal text-slate-500">{peer.district}</div>
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {peer.accuracyRate}%
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {peer.recycledKg14d} kg
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums">
                      {peer.monthlyFeeUsd.toLocaleString('vi-VN')}đ
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold text-emerald-700 tabular-nums">
                      {peer.greenPoints}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {booked && createPortal(
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center space-y-3 shadow-2xl">
            <p className="text-lg font-bold text-emerald-700">{lang === 'vi' ? 'Hệ thống đã ghi nhận' : 'Booking recorded'}</p>
            <p className="text-sm text-slate-700">
              {lang === 'vi' ? 'Thời gian thu gom rác sẽ là' : 'Your waste will be collected on'} <b>{booked.date.split('-').reverse().join('/')}</b> ({booked.timeWindow})
            </p>
            {!booked.urgent && (
              <>
                <p className="text-xs text-slate-500">{lang === 'vi' ? 'Nếu khẩn cấp, bạn hãy nhấn vào đây:' : 'If it is urgent, press here:'}</p>
                <button type="button" onClick={handleUrgent} className="w-full py-2 rounded-xl bg-red-600 text-white text-sm font-bold cursor-pointer">Urgent</button>
              </>
            )}
            <button type="button" onClick={() => setBooked(null)} className="text-xs underline text-slate-500 cursor-pointer">OK</button>
          </div>
        </div>,
        document.body
      )}

      {/* 14-Day Household Activity Log */}
      <div className="bg-white/95 rounded-2xl border border-slate-200 p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-base font-bold text-slate-900">{t.logTitle}</h3>
            <p className="text-xs text-slate-500">{t.logSub}</p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
            {(['all', 'correct', 'incorrect'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setLogFilter(f)}
                className={`btn-neon-outline px-3 py-1 rounded-md text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  logFilter === f
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'text-slate-700 border-transparent hover:bg-white'
                }`}
              >
                {f === 'all' ? t.filterAll : f === 'correct' ? t.filterCorrect : t.filterIncorrect}
              </button>
            ))}
          </div>
        </div>

        {filteredLogs.length === 0 ? (
          <p className="text-xs text-slate-500 py-6 text-center">{t.emptyLogs}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                  <th className="py-2 pr-3">{t.colDate}</th>
                  <th className="py-2 pr-3">{t.colStream}</th>
                  <th className="py-2 pr-3">{t.colItems}</th>
                  <th className="py-2 pr-3 text-right">{t.colWeight}</th>
                  <th className="py-2 pr-3">{t.colResult}</th>
                  <th className="py-2 text-right">{t.colPoints}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filteredLogs.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 pr-3 font-mono text-slate-600 tabular-nums whitespace-nowrap">
                      {entry.date}
                    </td>
                    <td className="py-2.5 pr-3 font-medium text-slate-900">
                      {catLabels[entry.selectedCategory] || entry.selectedCategory}
                    </td>
                    <td className="py-2.5 pr-3 text-slate-600 max-w-xs truncate">
                      {entry.detectedItems.join(', ')}
                    </td>
                    <td className="py-2.5 pr-3 text-right font-mono tabular-nums text-slate-800">
                      {entry.weightKg} kg
                    </td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          entry.isCorrect ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {entry.isCorrect ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        <span>{entry.isCorrect ? t.resVerified : t.resResort}</span>
                      </span>
                    </td>
                    <td className="py-2.5 text-right font-mono font-bold tabular-nums text-emerald-700">
                      +{entry.pointsEarned}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
