import { useEffect, useState } from 'react';
import {
  BarChart3, CalendarClock, CheckCircle2, ClipboardList, FileText, LogOut, Mail, MapPin,
  Receipt, Scale, Send, ShieldCheck, Truck, XCircle, Building2, Landmark, Languages,
} from 'lucide-react';
import { CATEGORY_LABELS, type Lang } from '../i18n';
import { WASTE_CATEGORIES, type WasteCategory } from '../types';

type Status = 'unpaid' | 'paid' | 'invoiced';
type Row = { code: string; name: string; district: string; kg: number; fee: number; credit: number; due: number; status: Status; paidAt: string };
type Ticket = { id: string; date: string; topic: string; priority: 'normal' | 'urgent'; text: string; status: 'pending' | 'approved' | 'rejected'; reply: string };
type Data = {
  month: string;
  areas: { district: string; kg: number; byCategory: Record<string, number> }[];
  daily: { date: string; byDistrict: Record<string, number> }[];
  tickets: Ticket[];
  households?: Row[];
  schedule?: { id: string; name: string; district: string; date: string; timeWindow: string; stream: WasteCategory; urgent?: boolean }[];
};

const EMAIL = 'truckgreenhighfive@gmail.com';
const CAT_COLOR: Record<string, string> = {
  'Recyclables (Plastic / Metal / Glass)': '#2563eb', 'Organic / Food Waste': '#16a34a',
  'Paper & Cardboard': '#f59e0b', 'General / Residual Waste': '#64748b', 'Hazardous & E-Waste': '#dc2626',
};
const AREA_COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#a855f7', '#ef4444', '#14b8a6'];

const T = {
  vi: {
    b2b: 'Cổng doanh nghiệp', b2g: 'Cổng chính quyền', loginB2B: 'Đăng nhập B2B', loginB2G: 'Đăng nhập B2G', enter: 'Vào hệ thống',
    codeHint: 'Nhập mã', wrong: 'Mã không đúng', close: 'Đóng', logout: 'Đăng xuất', sub: 'Hệ thống thu gom rác thông minh',
    nav: { overview: 'Tổng quan', schedule: 'Lịch thu gom', invoices: 'Hóa đơn', tickets: 'Ticket', areas: 'Khu vực', review: 'Duyệt ticket', contact: 'Liên hệ khẩn' },
    kg: 'Rác thu trong tháng', due: 'Phải thu', collected: 'Đã thu', invoiced: 'Đã xuất hóa đơn', pendingTk: 'Ticket chờ duyệt', areasN: 'Khu vực', approved: 'Đã duyệt',
    latest: 'Lịch trình thu gom mới nhất', empty: 'Chưa có dữ liệu', urgent: 'KHẨN', customer: 'Khách hàng', amount: 'Số tiền', status: 'Trạng thái', bill: 'Biên lai',
    st: { unpaid: 'Chưa thanh toán', paid: 'Đã thanh toán', invoiced: 'Đã xuất hóa đơn' }, export: 'Xuất bill',
    newTicket: 'Gửi ticket lên chính quyền', topic: 'Chủ đề', topics: { route: 'Tuyến thu gom', equipment: 'Thiết bị / xe', policy: 'Chính sách', other: 'Khác' },
    priority: 'Mức độ', normal: 'Bình thường', content: 'Nội dung ticket…', send: 'Gửi ticket', myTickets: 'Ticket đã gửi', reply: 'Phản hồi',
    tkStatus: { pending: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối' },
    byArea: 'Lượng rác theo khu vực (kg)', trend: 'Xu hướng 14 ngày theo khu vực', share: 'Tỷ trọng theo khu vực',
    approve: 'Duyệt', reject: 'Từ chối', replyPh: 'Phản hồi gửi doanh nghiệp…', contactT: 'Liên hệ khẩn cấp doanh nghiệp', contactD: 'Gửi email trực tiếp đến doanh nghiệp vận hành.', contactBtn: 'Gửi email khẩn',
    mailSubject: '[KHẨN] Liên hệ từ chính quyền', noMoney: 'Cổng này chỉ theo dõi dữ liệu rác, không hiển thị dòng tiền.',
    billTitle: 'Biên lai thu tiền rác', no: 'Số', period: 'Kỳ', cust: 'Khách hàng', fee: 'Phí thu gom', credit: 'Cấn trừ điểm xanh', total: 'Tổng thanh toán', date: 'Ngày', print: 'In / Lưu PDF',
  },
  en: {
    b2b: 'Business portal', b2g: 'Government portal', loginB2B: 'Login by B2B', loginB2G: 'Login by B2G', enter: 'Enter system',
    codeHint: 'Enter code', wrong: 'Wrong code', close: 'Close', logout: 'Sign out', sub: 'Smart waste collection system',
    nav: { overview: 'Overview', schedule: 'Collections', invoices: 'Invoices', tickets: 'Tickets', areas: 'Areas', review: 'Review tickets', contact: 'Emergency' },
    kg: 'Waste collected this month', due: 'Receivable', collected: 'Collected', invoiced: 'Invoiced', pendingTk: 'Pending tickets', areasN: 'Areas', approved: 'Approved',
    latest: 'Latest collection schedule', empty: 'No data yet', urgent: 'URGENT', customer: 'Customer', amount: 'Amount', status: 'Status', bill: 'Receipt',
    st: { unpaid: 'Unpaid', paid: 'Paid', invoiced: 'Invoice issued' }, export: 'Export bill',
    newTicket: 'Send a ticket to the authorities', topic: 'Topic', topics: { route: 'Collection route', equipment: 'Equipment / trucks', policy: 'Policy', other: 'Other' },
    priority: 'Priority', normal: 'Normal', content: 'Ticket details…', send: 'Send ticket', myTickets: 'Sent tickets', reply: 'Response',
    tkStatus: { pending: 'Pending', approved: 'Approved', rejected: 'Rejected' },
    byArea: 'Waste by area (kg)', trend: '14-day trend by area', share: 'Share by area',
    approve: 'Approve', reject: 'Reject', replyPh: 'Response to the business…', contactT: 'Urgent contact to the business', contactD: 'Email the operating company directly.', contactBtn: 'Send urgent email',
    mailSubject: '[URGENT] Message from the authorities', noMoney: 'This portal tracks waste data only. Cash flow is not shown.',
    billTitle: 'Waste collection receipt', no: 'No.', period: 'Period', cust: 'Customer', fee: 'Collection fee', credit: 'Green points credit', total: 'Total paid', date: 'Date', print: 'Print / Save PDF',
  },
};
type Copy = (typeof T)['vi'];
const vnd = (n: number) => `${n.toLocaleString('vi-VN')}đ`;
const sum = (xs: number[]) => Number(xs.reduce((a, b) => a + b, 0).toFixed(1));

function printBill(r: Row, month: string, c: Copy) {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<meta charset="utf-8"><title>${c.billTitle} ${r.code}</title><body style="font-family:Montserrat,sans-serif;max-width:440px;margin:30px auto;color:#0f2a20">
<h2 style="color:#047857;margin:0">GreenTruck</h2><h3 style="margin:4px 0 16px">${c.billTitle}</h3>
<p>${c.no}: GT-${month}-${r.code}<br>${c.period}: ${month}<br>${c.date}: ${r.paidAt}</p>
<p>${c.cust}: <b>${r.name}</b><br>${r.district}</p><hr>
<p>${c.fee}: ${vnd(r.fee)}<br>${c.credit}: -${vnd(r.credit)}</p>
<h3>${c.total}: ${vnd(r.due)}</h3><p>${c.st[r.status]}</p><button onclick="print()">${c.print}</button>`);
  w.document.close();
}

/* ---------- small UI parts ---------- */
const Panel = ({ title, icon, children, className = '' }: { title?: string; icon?: React.ReactNode; children: React.ReactNode; className?: string }) => (
  <section className={`bg-white rounded-2xl border border-slate-200 shadow-sm p-5 ${className}`}>
    {title && <h3 className="flex items-center gap-2 font-bold text-slate-900 mb-4">{icon}{title}</h3>}
    {children}
  </section>
);
const TONES: Record<string, string> = {
  emerald: 'bg-emerald-100 text-emerald-700', rose: 'bg-rose-100 text-rose-700',
  sky: 'bg-sky-100 text-sky-700', amber: 'bg-amber-100 text-amber-700',
};
const Kpi = ({ label, value, icon, tone = 'emerald' }: { label: string; value: string; icon: React.ReactNode; tone?: string }) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 flex items-center gap-4">
    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${TONES[tone]} shrink-0`}>{icon}</div>
    <div className="min-w-0"><p className="text-xs text-slate-500">{label}</p><p className="text-2xl font-extrabold text-slate-900 tabular-nums truncate">{value}</p></div>
  </div>
);
const Pill = ({ tone, children }: { tone: string; children: React.ReactNode }) => (
  <span className={`inline-block px-2.5 py-1 rounded-full text-[11px] font-bold ${tone}`}>{children}</span>
);
const STATUS_TONE: Record<string, string> = {
  unpaid: 'bg-rose-100 text-rose-700', paid: 'bg-emerald-100 text-emerald-700', invoiced: 'bg-sky-100 text-sky-700',
  pending: 'bg-amber-100 text-amber-700', approved: 'bg-emerald-100 text-emerald-700', rejected: 'bg-rose-100 text-rose-700',
};

function AreaBars({ data, lang }: { data: Data; lang: Lang }) {
  const [on, setOn] = useState(false);
  useEffect(() => { const id = setTimeout(() => setOn(true), 60); return () => clearTimeout(id); }, []);
  const max = Math.max(1, ...data.areas.map((a) => a.kg));
  return (
    <div className="space-y-4">
      {data.areas.map((a) => (
        <div key={a.district}>
          <div className="flex justify-between text-sm mb-1"><span className="font-semibold text-slate-700 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-emerald-600" />{a.district}</span><b className="tabular-nums">{a.kg} kg</b></div>
          <div className="h-5 rounded-full bg-slate-100 overflow-hidden flex" style={{ width: `${(a.kg / max) * 100}%`, minWidth: 40, transition: 'width .9s cubic-bezier(.2,.8,.2,1)', ...(on ? {} : { width: 0 }) }}>
            {Object.entries(a.byCategory).map(([c, v]) => (
              <div key={c} title={`${CATEGORY_LABELS[lang][c as WasteCategory]}: ${v} kg`} style={{ width: `${(v / a.kg) * 100}%`, background: CAT_COLOR[c] }} />
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap gap-x-4 gap-y-1.5 pt-2 border-t border-slate-100">
        {WASTE_CATEGORIES.map((c) => (
          <span key={c} className="flex items-center gap-1.5 text-xs text-slate-600"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: CAT_COLOR[c] }} />{CATEGORY_LABELS[lang][c]}</span>
        ))}
      </div>
    </div>
  );
}

function Trend({ data }: { data: Data }) {
  const names = data.areas.map((a) => a.district);
  const max = Math.max(3, ...data.daily.flatMap((d) => Object.values(d.byDistrict)));
  const X = (i: number) => 40 + (i * 540) / 13, Y = (v: number) => 170 - (v / max) * 150;
  return (
    <div>
      <svg viewBox="0 0 600 200" className="w-full">
        {[0, 1, 2, 3].map((g) => <g key={g}><line x1="40" x2="580" y1={170 - g * 50} y2={170 - g * 50} stroke="#e2e8f0" /><text x="34" y={174 - g * 50} fontSize="10" textAnchor="end" fill="#94a3b8">{Math.round((max * g) / 3)}</text></g>)}
        {data.daily.map((d, i) => i % 3 === 0 && <text key={d.date} x={X(i)} y="190" fontSize="10" textAnchor="middle" fill="#94a3b8">{d.date.slice(5)}</text>)}
        {names.map((n, k) => (
          <polyline key={n} fill="none" stroke={AREA_COLORS[k % 6]} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round"
            points={data.daily.map((d, i) => `${X(i)},${Y(d.byDistrict[n] || 0)}`).join(' ')} />
        ))}
      </svg>
      <div className="flex flex-wrap gap-4 mt-2">
        {names.map((n, k) => <span key={n} className="flex items-center gap-1.5 text-xs text-slate-600"><i className="w-3 h-1 rounded" style={{ background: AREA_COLORS[k % 6] }} />{n}</span>)}
      </div>
    </div>
  );
}

function Donut({ data }: { data: Data }) {
  const total = sum(data.areas.map((a) => a.kg)) || 1;
  let acc = 0;
  const stops = data.areas.map((a, k) => { const s = acc; acc += (a.kg / total) * 100; return `${AREA_COLORS[k % 6]} ${s}% ${acc}%`; });
  return (
    <div className="flex items-center gap-6 flex-wrap">
      <div className="w-36 h-36 rounded-full shrink-0 relative" style={{ background: `conic-gradient(${stops.join(',')})` }}>
        <div className="absolute inset-5 rounded-full bg-white flex flex-col items-center justify-center"><b className="text-xl tabular-nums">{total}</b><span className="text-[10px] text-slate-500">kg</span></div>
      </div>
      <div className="space-y-1.5 text-sm">
        {data.areas.map((a, k) => <p key={a.district} className="flex items-center gap-2"><i className="w-2.5 h-2.5 rounded-full" style={{ background: AREA_COLORS[k % 6] }} />{a.district} <b className="tabular-nums">{Math.round((a.kg / total) * 100)}%</b></p>)}
      </div>
    </div>
  );
}

function TicketCard({ tk, c, children }: { tk: Ticket; c: Copy; children?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 p-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <Pill tone={STATUS_TONE[tk.status]}>{c.tkStatus[tk.status]}</Pill>
        {tk.priority === 'urgent' && <Pill tone="bg-rose-600 text-white">{c.urgent}</Pill>}
        <span className="text-xs text-slate-500">{tk.date} · {c.topics[tk.topic as keyof Copy['topics']] || tk.topic}</span>
      </div>
      <p className="text-sm text-slate-800">{tk.text}</p>
      {tk.reply && <p className="text-xs bg-slate-50 rounded-lg p-2.5 text-slate-600"><b>{c.reply}:</b> {tk.reply}</p>}
      {children}
    </div>
  );
}

/* ---------- main ---------- */
export function Portals() {
  const [lang, setLang] = useState<Lang>(() => (localStorage.getItem('truckgreen_lang') === 'en' ? 'en' : 'vi'));
  const c = T[lang];
  const [role, setRole] = useState<'B2B' | 'B2G' | null>(null);
  const [code, setCode] = useState('');
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState('overview');
  const [tk, setTk] = useState({ topic: 'route', priority: 'normal', text: '' });
  const [replies, setReplies] = useState<Record<string, string>>({});

  const setL = (l: Lang) => { setLang(l); localStorage.setItem('truckgreen_lang', l); };
  const call = async (extra: object = {}) => {
    const res = await fetch('/api/portal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: role, ...extra }) });
    const json = await res.json();
    if (json.ok) setData(json.data);
    return json.ok as boolean;
  };
  useEffect(() => {
    if (!data) return;
    const id = setInterval(() => call(), 5000); // pick up new resident bookings
    return () => clearInterval(id);
  }, [data !== null]);

  const close = () => { setRole(null); setData(null); setCode(''); setError(false); setTab('overview'); };
  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = code.trim().toUpperCase() === role && (await call());
    setError(!ok);
  };

  const LangSwitch = ({ dark = false }: { dark?: boolean }) => (
    <div className={`flex items-center gap-1 rounded-lg p-1 text-xs font-bold ${dark ? 'bg-white/10 text-emerald-100' : 'bg-slate-100 text-slate-600'}`}>
      <Languages className="w-3.5 h-3.5 mx-1" />
      {(['vi', 'en'] as Lang[]).map((l) => (
        <button key={l} type="button" onClick={() => setL(l)} className={`px-2 py-1 rounded-md cursor-pointer ${lang === l ? 'bg-emerald-500 text-white' : ''}`}>{l.toUpperCase()}</button>
      ))}
    </div>
  );

  if (!role)
    return (
      <div className="fixed bottom-4 right-4 z-40 flex gap-2">
        {(['B2B', 'B2G'] as const).map((r) => (
          <button key={r} type="button" onClick={() => setRole(r)} className="px-4 py-2.5 rounded-xl bg-white/95 text-emerald-900 text-sm font-bold shadow-xl hover:bg-white flex items-center gap-2 cursor-pointer">
            {r === 'B2B' ? <Building2 className="w-4 h-4" /> : <Landmark className="w-4 h-4" />}
            {r === 'B2B' ? T[lang].loginB2B : T[lang].loginB2G}
          </button>
        ))}
      </div>
    );

  if (!data)
    return (
      <div className="fixed inset-0 z-50 bg-emerald-950/70 backdrop-blur-sm flex items-center justify-center p-4">
        <style>{'@keyframes pin{from{opacity:0;transform:translateY(16px) scale(.97)}to{opacity:1;transform:none}}'}</style>
        <form onSubmit={login} style={{ animation: 'pin .45s ease both' }} className="bg-white rounded-3xl p-7 w-full max-w-sm space-y-4 text-center shadow-2xl">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">{role === 'B2B' ? <Building2 /> : <Landmark />}</div>
          <div><p className="font-extrabold text-xl text-slate-900">{role === 'B2B' ? c.b2b : c.b2g}</p><p className="text-xs text-slate-500">{c.sub}</p></div>
          <input autoFocus value={code} onChange={(e) => { setCode(e.target.value); setError(false); }} placeholder={`${c.codeHint} "${role}"`} className="w-full px-4 py-3 rounded-xl border border-slate-300 text-slate-900 text-center font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          {error && <p className="text-xs text-rose-600 font-semibold">{c.wrong}</p>}
          <button className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer">{c.enter}</button>
          <div className="flex items-center justify-between"><button type="button" onClick={close} className="text-xs underline text-slate-500 cursor-pointer">{c.close}</button><LangSwitch /></div>
        </form>
      </div>
    );

  const rows = data.households || [];
  const pending = data.tickets.filter((t) => t.status === 'pending').length;
  const navB2B = [['overview', BarChart3], ['schedule', CalendarClock], ['invoices', Receipt], ['tickets', ClipboardList]] as const;
  const navB2G = [['overview', BarChart3], ['review', ShieldCheck], ['contact', Mail]] as const;
  const nav = role === 'B2B' ? navB2B : navB2G;
  const totalKg = sum(data.areas.map((a) => a.kg));

  return (
    <div className="fixed inset-0 z-50 bg-slate-100 flex flex-col md:flex-row text-slate-700">
      <style>{'@keyframes pin{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}'}</style>
      <aside className="md:w-64 bg-emerald-950 text-white flex md:flex-col items-center md:items-stretch gap-2 p-3 md:p-5 shrink-0 overflow-x-auto">
        <div className="hidden md:block mb-6"><p className="text-xl font-extrabold">Green<span className="text-emerald-400">Truck</span></p><p className="text-xs text-emerald-200/80">{role === 'B2B' ? c.b2b : c.b2g}</p></div>
        {nav.map(([id, Icon]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${tab === id ? 'bg-emerald-500 text-white shadow-lg' : 'text-emerald-100 hover:bg-white/10'}`}>
            <Icon className="w-4 h-4" />{c.nav[id as keyof Copy['nav']]}
            {id === 'review' && pending > 0 && <span className="ml-auto bg-amber-400 text-emerald-950 rounded-full text-[10px] px-1.5 font-black">{pending}</span>}
          </button>
        ))}
        <div className="md:mt-auto flex md:flex-col gap-2 ml-auto md:ml-0 shrink-0">
          <LangSwitch dark />
          <button type="button" onClick={close} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-emerald-100 hover:bg-white/10 cursor-pointer"><LogOut className="w-4 h-4" />{c.logout}</button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-4 md:p-8">
        <div key={`${tab}-${lang}`} style={{ animation: 'pin .35s ease both' }} className="max-w-5xl mx-auto space-y-5">
          <h2 className="text-2xl font-extrabold text-slate-900">{c.nav[tab as keyof Copy['nav']]} <span className="text-sm font-semibold text-slate-400">· {data.month}</span></h2>

          {tab === 'overview' && (
            <>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <Kpi label={c.kg} value={`${totalKg} kg`} icon={<Scale />} />
                {role === 'B2B' ? (
                  <>
                    <Kpi label={c.due} value={vnd(sum(rows.filter((r) => r.status === 'unpaid').map((r) => r.due)))} icon={<Receipt />} tone="rose" />
                    <Kpi label={c.collected} value={vnd(sum(rows.filter((r) => r.status === 'paid').map((r) => r.due)))} icon={<CheckCircle2 />} />
                    <Kpi label={c.invoiced} value={String(rows.filter((r) => r.status === 'invoiced').length)} icon={<FileText />} tone="sky" />
                  </>
                ) : (
                  <>
                    <Kpi label={c.areasN} value={String(data.areas.length)} icon={<MapPin />} tone="sky" />
                    <Kpi label={c.pendingTk} value={String(pending)} icon={<ClipboardList />} tone="amber" />
                    <Kpi label={c.approved} value={String(data.tickets.filter((t) => t.status === 'approved').length)} icon={<CheckCircle2 />} />
                  </>
                )}
              </div>
              <div className="grid lg:grid-cols-5 gap-5">
                <Panel className="lg:col-span-3" title={c.byArea} icon={<BarChart3 className="w-4 h-4 text-emerald-600" />}><AreaBars data={data} lang={lang} /></Panel>
                <Panel className="lg:col-span-2" title={c.share} icon={<MapPin className="w-4 h-4 text-emerald-600" />}><Donut data={data} /></Panel>
              </div>
              <Panel title={c.trend}><Trend data={data} /></Panel>
              {role === 'B2G' && <p className="text-xs text-slate-500">{c.noMoney}</p>}
            </>
          )}

          {tab === 'schedule' && (
            <Panel title={c.latest} icon={<Truck className="w-4 h-4 text-emerald-600" />}>
              {(data.schedule || []).length === 0 && <p className="text-sm">{c.empty}</p>}
              <div className="divide-y divide-slate-100">
                {(data.schedule || []).map((s) => (
                  <div key={s.id} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                    <b className="tabular-nums w-24">{s.date}</b>
                    <span className="text-slate-500 tabular-nums">{s.timeWindow}</span>
                    <span className="font-semibold text-slate-800">{s.name}</span>
                    <span className="text-slate-500">{s.district}</span>
                    <span className="ml-auto flex items-center gap-2"><i className="w-2.5 h-2.5 rounded-sm" style={{ background: CAT_COLOR[s.stream] }} />{CATEGORY_LABELS[lang][s.stream] || s.stream}{s.urgent && <Pill tone="bg-rose-600 text-white">{c.urgent}</Pill>}</span>
                  </div>
                ))}
              </div>
            </Panel>
          )}

          {tab === 'invoices' && (
            <Panel title={c.nav.invoices} icon={<Receipt className="w-4 h-4 text-emerald-600" />}>
              <div className="overflow-x-auto"><table className="w-full text-sm text-left whitespace-nowrap">
                <thead><tr className="text-xs text-slate-500 uppercase"><th className="pb-2">{c.customer}</th><th>kg</th><th>{c.amount}</th><th>{c.status}</th><th>{c.bill}</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.code} className="border-t border-slate-100">
                      <td className="py-3"><b className="text-slate-900">{r.name}</b><br /><span className="text-xs text-slate-500">{r.district}</span></td>
                      <td className="tabular-nums">{r.kg}</td><td className="font-semibold tabular-nums">{vnd(r.due)}</td>
                      <td>
                        <select value={r.status} onChange={(e) => call({ action: 'invoice', household: r.code, status: e.target.value })} className={`rounded-full px-3 py-1.5 text-xs font-bold border-0 cursor-pointer ${STATUS_TONE[r.status]}`}>
                          {(['unpaid', 'paid', 'invoiced'] as Status[]).map((s) => <option key={s} value={s}>{c.st[s]}</option>)}
                        </select>
                      </td>
                      <td>{r.status !== 'unpaid' ? <button type="button" onClick={() => printBill(r, data.month, c)} className="flex items-center gap-1 text-emerald-700 font-semibold hover:underline cursor-pointer"><FileText className="w-4 h-4" />{c.export}</button> : <span className="text-slate-300">—</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table></div>
            </Panel>
          )}

          {tab === 'tickets' && (
            <div className="grid lg:grid-cols-5 gap-5">
              <Panel className="lg:col-span-2 h-fit" title={c.newTicket} icon={<Send className="w-4 h-4 text-emerald-600" />}>
                <form onSubmit={async (e) => { e.preventDefault(); if (tk.text.trim() && (await call({ action: 'ticket', ...tk }))) setTk({ ...tk, text: '' }); }} className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs font-semibold text-slate-500">{c.topic}
                      <select value={tk.topic} onChange={(e) => setTk({ ...tk, topic: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white">
                        {Object.entries(c.topics).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select></label>
                    <label className="text-xs font-semibold text-slate-500">{c.priority}
                      <select value={tk.priority} onChange={(e) => setTk({ ...tk, priority: e.target.value })} className="mt-1 w-full px-2.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white">
                        <option value="normal">{c.normal}</option><option value="urgent">{c.urgent}</option>
                      </select></label>
                  </div>
                  <textarea value={tk.text} onChange={(e) => setTk({ ...tk, text: e.target.value })} rows={5} placeholder={c.content} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
                  <button className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"><Send className="w-4 h-4" />{c.send}</button>
                </form>
              </Panel>
              <Panel className="lg:col-span-3" title={c.myTickets} icon={<ClipboardList className="w-4 h-4 text-emerald-600" />}>
                <div className="space-y-3">{data.tickets.length === 0 && <p className="text-sm">{c.empty}</p>}{data.tickets.map((t) => <TicketCard key={t.id} tk={t} c={c} />)}</div>
              </Panel>
            </div>
          )}

          {tab === 'review' && (
            <Panel title={c.nav.review} icon={<ShieldCheck className="w-4 h-4 text-emerald-600" />}>
              <div className="space-y-3">
                {data.tickets.length === 0 && <p className="text-sm">{c.empty}</p>}
                {data.tickets.map((t) => (
                  <TicketCard key={t.id} tk={t} c={c}>
                    {t.status === 'pending' && (
                      <div className="flex flex-col sm:flex-row gap-2 pt-1">
                        <input value={replies[t.id] || ''} onChange={(e) => setReplies({ ...replies, [t.id]: e.target.value })} placeholder={c.replyPh} className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900" />
                        <button type="button" onClick={() => call({ action: 'review', id: t.id, status: 'approved', reply: replies[t.id] })} className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-bold flex items-center gap-1.5 cursor-pointer"><CheckCircle2 className="w-4 h-4" />{c.approve}</button>
                        <button type="button" onClick={() => call({ action: 'review', id: t.id, status: 'rejected', reply: replies[t.id] })} className="px-4 py-2 rounded-lg bg-rose-100 text-rose-700 text-sm font-bold flex items-center gap-1.5 cursor-pointer"><XCircle className="w-4 h-4" />{c.reject}</button>
                      </div>
                    )}
                  </TicketCard>
                ))}
              </div>
            </Panel>
          )}

          {tab === 'contact' && (
            <Panel>
              <div className="flex flex-col items-center text-center gap-3 py-8">
                <div className="w-16 h-16 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center"><Mail className="w-8 h-8" /></div>
                <h3 className="text-xl font-extrabold text-slate-900">{c.contactT}</h3>
                <p className="text-sm text-slate-500 max-w-sm">{c.contactD}<br />{EMAIL}</p>
                <a href={`mailto:${EMAIL}?subject=${encodeURIComponent(c.mailSubject)}`} className="px-6 py-3 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold">{c.contactBtn}</a>
              </div>
            </Panel>
          )}
        </div>
      </main>
    </div>
  );
}
