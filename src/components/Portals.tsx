import { useEffect, useState } from 'react';

type Row = { code: string; name: string; district: string; kg: number; fee: number; credit: number; due: number; paidAt: string };
type Data = {
  month: string;
  households: Row[];
  schedule: { id: string; name: string; district: string; date: string; timeWindow: string; stream: string; urgent?: boolean }[];
  proposals: { date: string; text: string }[];
};
const COMPANY_EMAIL = 'truckgreenhighfive@gmail.com';
const vnd = (n: number) => `${n.toLocaleString('vi-VN')}đ`;
const sum = (rows: Row[], f: (r: Row) => number) => Number(rows.reduce((a, r) => a + f(r), 0).toFixed(1));

function printBill(r: Row, month: string) {
  const w = window.open('', '_blank');
  if (!w) return;
  w.document.write(`<meta charset="utf-8"><title>Biên lai ${r.code}</title><body style="font-family:sans-serif;max-width:420px;margin:30px auto">
<h2>GreenTruck · Biên lai thu tiền rác</h2><p>Số: GT-${month}-${r.code}<br>Kỳ: ${month}<br>Ngày thanh toán: ${r.paidAt}</p>
<p>Khách hàng: <b>${r.name}</b><br>${r.district}</p><hr><p>Phí thu gom: ${vnd(r.fee)}<br>Cấn trừ điểm xanh: -${vnd(r.credit)}</p>
<h3>Đã thu: ${vnd(r.due)}</h3><button onclick="print()">In / Lưu PDF</button>`);
  w.document.close();
}

const Card = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="bg-white rounded-2xl border border-slate-200 p-5 overflow-x-auto">
    <h3 className="font-bold text-slate-900 mb-3">{title}</h3>
    {children}
  </section>
);

export function Portals() {
  const [role, setRole] = useState<'B2B' | 'B2G' | null>(null);
  const [code, setCode] = useState('');
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState('');
  const [text, setText] = useState('');

  const call = async (extra: object = {}) => {
    const res = await fetch('/api/portal', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: role, ...extra }),
    });
    const json = await res.json();
    if (json.ok) setData(json.data);
    return json.ok as boolean;
  };

  // refresh every 5 s so new resident bookings appear
  useEffect(() => {
    if (!data) return;
    const id = setInterval(() => call(), 5000);
    return () => clearInterval(id);
  }, [data !== null]);

  const close = () => { setRole(null); setData(null); setCode(''); setError(''); };
  const login = async (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().toUpperCase() !== role || !(await call())) setError('Mã không đúng');
  };

  if (!role)
    return (
      <div className="fixed bottom-4 right-4 z-40 flex gap-2">
        {(['B2B', 'B2G'] as const).map((r) => (
          <button key={r} type="button" onClick={() => setRole(r)} className="px-4 py-2.5 rounded-xl bg-white text-emerald-900 text-sm font-bold shadow-xl cursor-pointer">
            Login by {r}
          </button>
        ))}
      </div>
    );

  if (!data)
    return (
      <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 animate-[fadein_.4s_ease]">
        <style>{'@keyframes fadein{from{opacity:0;transform:translateY(12px)}to{opacity:1}}'}</style>
        <form onSubmit={login} className="bg-white rounded-2xl p-6 w-full max-w-xs space-y-3 text-center">
          <p className="font-bold text-slate-900">{role === 'B2B' ? 'Đối tác doanh nghiệp' : 'Cơ quan chính quyền'}</p>
          <input autoFocus value={code} onChange={(e) => setCode(e.target.value)} placeholder={`Nhập code "${role}"`} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-slate-900 text-center" />
          {error && <p className="text-xs text-red-600">{error}</p>}
          <button className="w-full py-2 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">Đăng nhập</button>
          <button type="button" onClick={close} className="text-xs underline text-slate-500 cursor-pointer">Đóng</button>
        </form>
      </div>
    );

  const rows = data.households;
  const paid = rows.filter((r) => r.paidAt);
  const areas = [...new Set(rows.map((r) => r.district))];
  const stats = [
    [`Tổng rác thu trong tháng ${data.month}`, `${sum(rows, (r) => r.kg)} kg`],
    ['Tổng tiền phải thu', vnd(sum(rows.filter((r) => !r.paidAt), (r) => r.due))],
    ['Tổng tiền đã thu', vnd(sum(paid, (r) => r.due))],
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-100 overflow-y-auto text-sm text-slate-700">
      <header className="bg-emerald-950 text-white px-5 py-4 flex justify-between">
        <b>GreenTruck · {role === 'B2B' ? 'Hệ thống doanh nghiệp' : 'Dashboard chính quyền'}</b>
        <button type="button" onClick={close} className="underline cursor-pointer">Đăng xuất</button>
      </header>
      <main className="max-w-5xl mx-auto p-4 space-y-4">
        <div className="grid sm:grid-cols-3 gap-4">
          {stats.map(([k, v]) => (
            <Card key={k} title={k}><p className="text-2xl font-extrabold text-emerald-700">{v}</p></Card>
          ))}
        </div>

        {role === 'B2B' ? (
          <>
            <Card title="Lịch trình thu gom (mới nhất)">
              <div className="max-h-64 overflow-y-auto">
                {data.schedule.map((s) => (
                  <p key={s.id} className="border-t py-2">
                    <b>{s.date}</b> · {s.timeWindow} · {s.name} ({s.district}) · {s.stream}
                    {s.urgent && <span className="ml-2 px-2 rounded bg-red-600 text-white font-bold">URGENT</span>}
                  </p>
                ))}
              </div>
            </Card>
            <Card title="Danh sách thanh toán">
              <table className="w-full text-left whitespace-nowrap">
                <thead><tr><th>Khách hàng</th><th>Rác (kg)</th><th>Phải thu</th><th>Đã thanh toán</th><th>Biên lai</th></tr></thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.code} className="border-t">
                      <td className="py-2">{r.name}</td><td>{r.kg}</td><td>{vnd(r.due)}</td>
                      <td><input type="checkbox" checked={!!r.paidAt} onChange={() => call({ action: 'paid', household: r.code })} className="w-4 h-4 cursor-pointer" /></td>
                      <td>{r.paidAt ? <button type="button" onClick={() => printBill(r, data.month)} className="underline text-emerald-700 cursor-pointer">Xuất bill</button> : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <Card title="Gửi đề xuất lên chính quyền">
              <form onSubmit={async (e) => { e.preventDefault(); if (await call({ action: 'propose', text })) setText(''); }} className="flex gap-2">
                <input value={text} onChange={(e) => setText(e.target.value)} className="flex-1 px-3 py-2 rounded-xl border border-slate-300" placeholder="Nội dung đề xuất" />
                <button className="px-4 rounded-xl bg-emerald-600 text-white font-bold cursor-pointer">Gửi</button>
              </form>
            </Card>
          </>
        ) : (
          <>
            <Card title="Tổng rác đã thu theo khu vực (B2B + B2C)">
              {areas.map((a) => (
                <p key={a} className="border-t py-2 flex justify-between"><span>{a}</span><b>{sum(rows.filter((r) => r.district === a), (r) => r.kg)} kg</b></p>
              ))}
            </Card>
            <Card title="Đề xuất từ doanh nghiệp">
              {data.proposals.length === 0 && <p>Chưa có đề xuất.</p>}
              {data.proposals.map((p, i) => <p key={i} className="border-t py-2">{p.date} · {p.text}</p>)}
            </Card>
            <a href={`mailto:${COMPANY_EMAIL}?subject=${encodeURIComponent('[KHẨN] Liên hệ từ chính quyền')}`} className="block text-center py-3 rounded-xl bg-red-600 text-white font-bold">
              Liên hệ khẩn cấp doanh nghiệp (email)
            </a>
          </>
        )}
      </main>
    </div>
  );
}
