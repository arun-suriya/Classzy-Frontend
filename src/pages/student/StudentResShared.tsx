import type { RsGrade, RsTerm, RsTrend } from "../../services/api";

export const GRADE_COLORS = ["#22c55e", "#3b82f6", "#60a5fa", "#fbbf24", "#fb923c", "#ef4444", "#a78bfa", "#14b8a6"];
export const gradeTone = (g: string | null) => (!g ? "text-slate-500" : g.startsWith("A") ? "text-emerald-700" : g.startsWith("B") ? "text-blue-700" : g.startsWith("C") ? "text-amber-700" : "text-rose-700");
export const gradeBg = (g: string | null) => (!g ? "bg-slate-100 text-slate-600" : g.startsWith("A") ? "bg-emerald-100 text-emerald-700" : g.startsWith("B") ? "bg-blue-100 text-blue-700" : g.startsWith("C") ? "bg-amber-100 text-amber-700" : "bg-rose-100 text-rose-700");
export const pc = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v}%`);

export function TermPick({ terms, value, onChange, year }: { terms: RsTerm[]; value: number | null; onChange: (id: number) => void; year: string | null | undefined }) {
  return (
    <div className="flex gap-3 print:hidden">
      <label className="text-[11px] font-semibold text-slate-500">Academic Year<span className="mt-0.5 block rounded-lg border border-[#d8e9fb] bg-white px-3 py-1.5 text-[13px] text-[#101b69]">{year ?? "—"}</span></label>
      <label className="text-[11px] font-semibold text-slate-500">Term<select value={value ?? ""} onChange={(e) => onChange(Number(e.target.value))} className="mt-0.5 block rounded-lg border border-[#d8e9fb] bg-white px-3 py-1.5 text-[13px] text-[#101b69]">{terms.length === 0 && <option value="">—</option>}{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
    </div>
  );
}

export function GradeDonut({ dist, label = "Subjects" }: { dist: RsGrade[]; label?: string }) {
  const total = dist.reduce((a, b) => a + b.count, 0);
  let acc = 0;
  const stops = total ? dist.filter((d) => d.count > 0).map((d) => { const i = dist.indexOf(d); const a = acc, b = acc + (d.count * 100) / total; acc = b; return `${GRADE_COLORS[i % GRADE_COLORS.length]} ${a}% ${b}%`; }).join(", ") : "#e2e8f0 0% 100%";
  return (
    <div className="flex items-center gap-6">
      <div className="relative h-[140px] w-[140px] shrink-0 rounded-full" style={{ background: `conic-gradient(${stops})` }}><div className="absolute inset-[20%] grid place-items-center rounded-full bg-white text-center leading-tight"><b className="text-[22px] text-[#101b69]">{total}</b><span className="text-[11px] text-slate-500">{label}</span></div></div>
      <ul className="space-y-1">{dist.map((d, i) => <li key={d.grade} className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full" style={{ background: GRADE_COLORS[i % GRADE_COLORS.length] }} /><span className="w-8 font-semibold">{d.grade}</span><b className="ml-auto pl-6">{d.count}</b></li>)}</ul>
    </div>
  );
}

export function TrendChart({ points, height = 170 }: { points: RsTrend[]; height?: number }) {
  const pts = points.filter((p) => p.pct !== null);
  if (pts.length === 0) return <p className="text-[13px] text-slate-500">No results yet.</p>;
  const W = 420, H = height, L = 30, R = 14, T = 18, B = 28;
  const lo = Math.max(0, Math.floor((Math.min(...pts.map((p) => p.pct as number)) - 10) / 10) * 10), hi = 100;
  const x = (i: number) => (pts.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (pts.length - 1));
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo)) * (H - T - B);
  const line = pts.map((p, i) => `${x(i)},${y(p.pct as number)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full">
      {[lo, (lo + hi) / 2, hi].map((v) => <g key={v}><line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="#e3eefb" /><text x={L - 4} y={y(v) + 3} fontSize="9" textAnchor="end" fill="#64748b">{v}</text></g>)}
      {pts.length > 1 && <polygon points={`${x(0)},${y(lo)} ${line} ${x(pts.length - 1)},${y(lo)}`} fill="#3b82f6" opacity="0.08" />}
      <polyline fill="none" stroke="#2563eb" strokeWidth="2" points={line} />
      {pts.map((p, i) => <g key={p.termId + p.label}><circle cx={x(i)} cy={y(p.pct as number)} r="3.5" fill="#2563eb" /><text x={x(i)} y={y(p.pct as number) - 8} fontSize="10" textAnchor="middle" fontWeight="600" fill="#101b69">{p.pct}%</text><text x={x(i)} y={H - 10} fontSize="9" textAnchor="middle" fill="#64748b">{p.label}</text></g>)}
    </svg>
  );
}

export const Meter = ({ pct, tone = "bg-emerald-500" }: { pct: number | null; tone?: string }) => <div className="h-2 flex-1 rounded-full bg-slate-100"><div className={`h-2 rounded-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, pct ?? 0))}%` }} /></div>;
