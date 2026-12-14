import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Clock3, Download, Printer, X } from "lucide-react";
import { api } from "../../services/api";
import type { SatCounts, SatDay, SatMonth, SatOverview, SatPage, SatReport, SatRow, SatTerm } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, TabBar, card, iso, monthOf, pretty, saveBlob } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const TABS = ["Overview", "Daily Attendance", "Monthly View", "Attendance Report"] as const;
const STATUS: Record<string, { label: string; chip: string; dot: string; hex: string }> = {
  PRESENT: { label: "Present", chip: "bg-emerald-100 text-emerald-800", dot: "bg-emerald-500", hex: "#22c55e" },
  ABSENT: { label: "Absent", chip: "bg-rose-100 text-rose-800", dot: "bg-rose-500", hex: "#ef4444" },
  LATE: { label: "Late", chip: "bg-amber-100 text-amber-800", dot: "bg-amber-500", hex: "#f59e0b" },
  HALF_DAY: { label: "Half Day", chip: "bg-violet-100 text-violet-800", dot: "bg-violet-500", hex: "#8b5cf6" },
  ON_LEAVE: { label: "On Leave", chip: "bg-sky-100 text-sky-800", dot: "bg-sky-500", hex: "#0ea5e9" },
  NOT_MARKED: { label: "Not marked", chip: "bg-slate-100 text-slate-600", dot: "bg-slate-300", hex: "#cbd5e1" },
};
const St = ({ s }: { s: string | null }) => { const x = STATUS[s ?? ""]; return x ? <span className={`inline-block rounded-md px-2.5 py-0.5 text-[12px] font-semibold ${x.chip}`}>{x.label}</span> : <span className="text-slate-400">—</span>; };
const pc = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v}%`);
const share = (n: number, t: number) => (t ? Math.round((n * 100) / t) : 0);

function Donut({ c, size = 110 }: { c: SatCounts; size?: number }) {
  const parts = [["PRESENT", c.present], ["ABSENT", c.absent], ["LATE", c.late], ["HALF_DAY", c.halfDay], ["ON_LEAVE", c.onLeave]] as const;
  let acc = 0;
  const stops = c.marked ? parts.filter(([, n]) => n > 0).map(([k, n]) => { const a = acc, b = acc + (n * 100) / c.marked; acc = b; return `${STATUS[k].hex} ${a}% ${b}%`; }).join(", ") : "#e2e8f0 0% 100%";
  return <div className="relative shrink-0 rounded-full" style={{ width: size, height: size, background: `conic-gradient(${stops})` }}><div className="absolute inset-[14%] grid place-items-center rounded-full bg-white text-center leading-tight"><b className="text-[18px] text-[#101b69]">{pc(c.pct)}</b><span className="text-[10px] text-slate-500">Attendance</span></div></div>;
}
const Kpis = ({ c }: { c: SatCounts }) => (
  <div className="grid flex-1 grid-cols-2 gap-3 sm:grid-cols-4">{([["PRESENT", c.present], ["ABSENT", c.absent], ["LATE", c.late], ["HALF_DAY", c.halfDay]] as const).map(([k, n]) => <div key={k} className={`rounded-xl p-3 text-center ${STATUS[k].chip.split(" ")[0]}/60`}><p className="text-[12px] font-semibold text-slate-600">{STATUS[k].label}</p><p className="text-[24px] font-extrabold text-[#101b69]">{n}</p><p className="text-[11px] text-slate-500">{n === 1 ? "day" : "days"}</p></div>)}</div>
);
function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" onClick={onClose}>
      <div className={`h-full w-full overflow-y-auto bg-white p-5 shadow-2xl ${wide ? "max-w-[1100px]" : "max-w-[640px]"}`} onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-[17px] font-extrabold text-[#101b69]">{title}</h2><button type="button" aria-label="Close" onClick={onClose} className="rounded p-1.5 hover:bg-slate-100"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}
const Pager = ({ page, total, size, onPage }: { page: number; total: number; size: number; onPage: (p: number) => void }) => {
  const pages = Math.max(1, Math.ceil(total / size));
  return <div className="mt-3 flex items-center justify-between text-[12px] text-slate-500"><span>{total === 0 ? "No records" : `Showing ${(page - 1) * size + 1} - ${Math.min(page * size, total)} of ${total} records`}</span><div className="flex gap-1"><button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded border border-[#d8e9fb] px-2 py-1 disabled:opacity-40">‹</button>{Array.from({ length: Math.min(pages, 7) }, (_, i) => i + 1).map((p) => <button key={p} type="button" onClick={() => onPage(p)} className={`rounded border px-2.5 py-1 ${p === page ? "border-blue-600 bg-blue-600 text-white" : "border-[#d8e9fb]"}`}>{p}</button>)}<button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded border border-[#d8e9fb] px-2 py-1 disabled:opacity-40">›</button></div></div>;
};

/** Period by period detail of one day (the "View" drawer). */
function DayDrawer({ cid, date, onClose, onError }: { cid: number; date: string; onClose: () => void; onError: (m: string) => void }) {
  const [d, setD] = useState<SatDay | null>(null);
  const [i, setI] = useState(0);
  useEffect(() => { setD(null); setI(0); api.student.atDay(cid, date).then(setD).catch((e) => onError(errText(e))); }, [cid, date, onError]);
  const p = d?.periods[i];
  const fmt = (t: string) => new Date(`2000-01-01T${t}:00`).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
  return (
    <Modal title={`Attendance Details - ${d ? `${pretty(d.date)} (${d.dayName.slice(0, 3)})` : pretty(date)}`} onClose={onClose}>
      {!d ? <p className="text-[13px] text-slate-500">Loading…</p> : (
        <div className="space-y-4 text-[13px]">
          <div className="flex items-center justify-between rounded-xl border border-[#d8e9fb] p-4"><div><p className="text-[16px] font-extrabold text-[#101b69]">{p ? p.subject : "Full day"}</p><p className="text-slate-500">{p ? `Period ${p.no}` : d.note ?? "No periods published for this day"}</p></div><St s={d.status} /></div>
          <dl className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2 [&_dt]:text-slate-500 [&_dd]:font-semibold">
            <div className="flex justify-between"><dt>Date</dt><dd>{pretty(d.date)} ({d.dayName})</dd></div><div className="flex justify-between"><dt>Marked By</dt><dd>{d.markedBy ?? "Teacher"}</dd></div>
            <div className="flex justify-between"><dt>Time</dt><dd>{p ? `${fmt(p.start)} – ${fmt(p.end)}` : "—"}</dd></div><div className="flex justify-between"><dt>Marked On</dt><dd>{d.markedOn ?? "—"}</dd></div>
            <div className="flex justify-between"><dt>Subject</dt><dd>{p?.subject ?? "—"}</dd></div><div className="flex justify-between"><dt>Academic Year</dt><dd>{d.yearName ?? "—"}</dd></div>
            <div className="flex justify-between"><dt>Teacher</dt><dd>{p?.teacher ?? "—"}</dd></div><div className="flex justify-between"><dt>Term</dt><dd>{d.termName ?? "—"}</dd></div>
            <div className="flex justify-between"><dt>Room</dt><dd>{p?.room ?? "—"}</dd></div><div className="flex justify-between"><dt>Class</dt><dd>{d.classLabel}</dd></div>
            <div className="flex justify-between"><dt>Attendance Status</dt><dd>{STATUS[d.status ?? ""]?.label ?? "—"}</dd></div><div className="flex justify-between"><dt>In / Out</dt><dd>{d.in ?? "—"} / {d.out ?? "—"}{d.duration ? ` (${d.duration})` : ""}</dd></div>
          </dl>
          {p && <div className={card}><h3 className="mb-3 font-extrabold text-[#101b69]">Attendance Timeline</h3><div className="flex items-start justify-between text-center text-[12px]">{[["Class Start", p.start], ["Marked", d.markedOn ? d.markedOn.slice(-8) : "—"], ["Class End", p.end], ["Attendance Saved", d.markedOn ? "✓" : "—"]].map(([k, v], x) => <div key={k} className="flex-1"><span className={`mx-auto mb-1 block h-3.5 w-3.5 rounded-full ${x < 2 ? "bg-emerald-500" : "bg-slate-300"}`} /><b>{v}</b><p className="text-slate-500">{k}</p></div>)}</div></div>}
          <div className={card}><h3 className="mb-2 font-extrabold text-[#101b69]">Teacher Remarks</h3>{d.remarks ? <p className="rounded-lg bg-emerald-50 p-3">{d.remarks}</p> : <p className="text-slate-500">No remarks for this day.</p>}</div>
          <div className="flex items-center justify-between gap-2 pt-2">
            <button type="button" disabled={i <= 0} onClick={() => setI(i - 1)} className="flex items-center gap-1 rounded-lg border border-blue-200 px-4 py-2 font-semibold text-blue-700 disabled:opacity-40"><ChevronLeft size={14} />Previous Period</button>
            <span className="text-[12px] text-slate-500">{d.periods.length ? `Period ${i + 1} of ${d.periods.length}` : ""}</span>
            <button type="button" disabled={i >= d.periods.length - 1} onClick={() => setI(i + 1)} className="flex items-center gap-1 rounded-lg bg-[#0875fb] px-4 py-2 font-semibold text-white disabled:opacity-40">Next Period<ChevronRight size={14} /></button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function MonthModal({ cid, month, onClose, onError }: { cid: number; month: string; onClose: () => void; onError: (m: string) => void }) {
  const [m, setM] = useState<SatMonth | null>(null);
  useEffect(() => { api.student.atMonth(cid, month).then(setM).catch((e) => onError(errText(e))); }, [cid, month, onError]);
  const dl = () => api.student.atDownload(cid, "MONTH", month).then((b) => saveBlob(b, `attendance-${month}.csv`)).catch((e) => onError(errText(e)));
  return (
    <Modal title={`Monthly Attendance Details – ${new Date(`${month}-01T00:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}`} onClose={onClose} wide>
      {!m ? <p className="text-[13px] text-slate-500">Loading…</p> : (
        <div className="space-y-4 text-[13px] print:text-[11px]">
          <div className="flex flex-wrap items-center gap-4"><div><p className="text-[17px] font-extrabold text-[#101b69]">{m.studentName}</p><p className="text-slate-500">{m.classLabel}{m.admissionNo ? ` · Student ID: ${m.admissionNo}` : ""}</p></div><Donut c={m.counts} /><Kpis c={m.counts} /><div className="rounded-xl bg-blue-50 p-3 text-center"><p className="text-[12px] font-semibold text-slate-600">Total Working Days</p><p className="text-[24px] font-extrabold text-[#101b69]">{m.workingDays}</p></div></div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className={card}><h3 className="mb-2 font-extrabold text-[#101b69]">Attendance Calendar</h3><Cal month={m.month} rows={m.rows} off={m.offDays} onPick={undefined} /></div>
            <div className="space-y-4">
              <div className={card}><h3 className="mb-2 font-extrabold text-[#101b69]">Attendance Summary</h3><table className="w-full text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th>Status</th><th>Days</th><th>Percentage</th></tr></thead><tbody className="divide-y divide-slate-100">{(["PRESENT", "ABSENT", "LATE", "HALF_DAY", "ON_LEAVE"] as const).map((k) => { const n = k === "PRESENT" ? m.counts.present : k === "ABSENT" ? m.counts.absent : k === "LATE" ? m.counts.late : k === "HALF_DAY" ? m.counts.halfDay : m.counts.onLeave; return <tr key={k}><td className="py-1.5"><span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${STATUS[k].dot}`} />{STATUS[k].label}</td><td>{n}</td><td>{share(n, m.counts.marked)}%</td></tr>; })}</tbody></table></div>
              <div className={`${card} overflow-x-auto`}><h3 className="mb-2 font-extrabold text-[#101b69]">Subject-wise Attendance</h3>{m.subjects.length === 0 ? <p className="text-slate-500">Needs a published timetable and marked days.</p> : <table className="w-full min-w-[320px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th>Subject</th><th>Held</th><th>Attended</th><th>Absent</th><th>%</th></tr></thead><tbody className="divide-y divide-slate-100">{m.subjects.map((s) => <tr key={s.subject}><td className="py-1.5">{s.subject}</td><td>{s.held}</td><td>{s.attended}</td><td className={s.absent ? "font-bold text-rose-600" : ""}>{s.absent}</td><td>{pc(s.pct)}</td></tr>)}</tbody></table>}</div>
            </div>
          </div>
          <div className={card}><h3 className="mb-2 font-extrabold text-[#101b69]">Remarks / Notes</h3>{m.notes.length === 0 ? <p className="text-slate-500">No remarks this month.</p> : <ul className="divide-y divide-slate-100">{m.notes.map((n, i) => <li key={i} className="flex items-center gap-3 py-2"><span className="w-24 font-semibold">{pretty(n.date)}</span><St s={n.status} /><span className="text-slate-600">{n.text}</span></li>)}</ul>}</div>
          <div className="flex gap-3 print:hidden"><button type="button" onClick={dl} className="flex items-center gap-1.5 rounded-lg border border-blue-200 px-4 py-2 font-semibold text-blue-700"><Download size={14} />Download Monthly Report</button><button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 rounded-lg border border-blue-200 px-4 py-2 font-semibold text-blue-700"><Printer size={14} />Print</button><button type="button" onClick={onClose} className="ml-auto rounded-lg bg-[#0875fb] px-6 py-2 font-semibold text-white">Close</button></div>
        </div>
      )}
    </Modal>
  );
}

function Cal({ month, rows, off, onPick }: { month: string; rows: SatRow[]; off: string[]; onPick?: (date: string) => void }) {
  const [y, mo] = month.split("-").map(Number);
  const lead = (new Date(y, mo - 1, 1).getDay() + 6) % 7, days = new Date(y, mo, 0).getDate();
  const by = new Map(rows.map((r) => [r.date, r]));
  return (
    <div>
      <div className="grid grid-cols-7 gap-1.5 text-center">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <span key={d} className="text-[11px] font-semibold text-slate-500">{d}</span>)}
        {Array.from({ length: lead }, (_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }, (_, i) => { const k = `${month}-${String(i + 1).padStart(2, "0")}`; const r = by.get(k); const x = r ? STATUS[r.status] : undefined; const isOff = off.includes(k);
          return <button key={k} type="button" disabled={!r || !onPick} onClick={() => r && onPick?.(k)} title={r ? `${x?.label ?? r.status}${r.remarks ? ` – ${r.remarks}` : ""}` : isOff ? "No classes" : ""} className={`mx-auto grid h-9 w-9 place-items-center rounded-full text-[12px] font-semibold ${x ? `${x.chip} ${onPick ? "hover:ring-2 hover:ring-blue-300" : ""}` : isOff ? "bg-slate-100 text-slate-300" : "text-slate-500"}`}>{i + 1}</button>; })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-slate-600">{(["PRESENT", "ABSENT", "LATE", "HALF_DAY", "ON_LEAVE"] as const).map((k) => <span key={k} className="flex items-center gap-1"><i className={`h-2.5 w-2.5 rounded-full ${STATUS[k].dot}`} />{STATUS[k].label}</span>)}<span className="flex items-center gap-1"><i className="h-2.5 w-2.5 rounded-full bg-slate-200" />No classes</span></div>
    </div>
  );
}

const Table = ({ rows, onView, wide }: { rows: SatRow[]; onView: (d: string) => void; wide?: boolean }) => (
  <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Date</th><th>Day</th><th>Status</th><th>In Time</th><th>Out Time</th>{wide && <th>Duration</th>}<th>Remarks</th><th>Action</th></tr></thead>
    <tbody className="divide-y divide-slate-100">{rows.map((r) => <tr key={r.date}><td className="py-2.5 font-semibold">{pretty(r.date)}</td><td>{r.day}</td><td><St s={r.status} /></td><td>{r.in ?? "—"}</td><td>{r.out ?? "—"}</td>{wide && <td>{r.duration ?? "—"}</td>}<td>{r.remarks || "—"}</td><td><button type="button" onClick={() => onView(r.date)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td></tr>)}</tbody></table></div>
);

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [term, setTerm] = useState<number | null>(null);
  const [view, setView] = useState<string | null>(null);
  const [monthModal, setMonthModal] = useState(false);
  const [ov, setOv] = useState<SatOverview | null>(null);
  const [insMonth, setInsMonth] = useState(monthOf(new Date()));
  useEffect(() => { api.student.atOverview(cid, term, insMonth).then(setOv).catch((e) => onError(errText(e))); }, [cid, term, insMonth, onError]);
  const terms: SatTerm[] = ov?.terms ?? [];

  // daily
  const [mode, setMode] = useState<"Day" | "Log">("Day");
  const [day, setDay] = useState(() => iso(new Date()));
  const [dd, setDd] = useState<SatDay | null>(null);
  const [from, setFrom] = useState(""); const [to, setTo] = useState(""); const [status, setStatus] = useState("ALL");
  const [pg, setPg] = useState(1);
  const [list, setList] = useState<SatPage | null>(null);
  const [pickPeriod, setPickPeriod] = useState<string | null>(null);
  useEffect(() => { if (tab === "Daily Attendance" && mode === "Day") api.student.atDay(cid, day).then(setDd).catch((e) => onError(errText(e))); }, [cid, tab, mode, day, onError]);
  useEffect(() => { if (tab === "Daily Attendance" && mode === "Log") api.student.atDaily(cid, { term, from: from || undefined, to: to || undefined, status, page: pg, size: 10 }).then(setList).catch((e) => onError(errText(e))); }, [cid, tab, mode, term, from, to, status, pg, onError]);
  const shiftDay = (n: number) => { const d = new Date(`${day}T00:00:00`); d.setDate(d.getDate() + n); setDay(iso(d)); };

  // monthly
  const [month, setMonth] = useState(monthOf(new Date()));
  const [mv, setMv] = useState<SatMonth | null>(null);
  const [mp, setMp] = useState(1);
  useEffect(() => { if (tab === "Monthly View") { setMv(null); api.student.atMonth(cid, month).then(setMv).catch((e) => onError(errText(e))); } }, [cid, tab, month, onError]);
  const shiftMonth = (n: number) => { const [y, m] = month.split("-").map(Number); setMp(1); setMonth(monthOf(new Date(y, m - 1 + n, 1))); };

  // report
  const [rep, setRep] = useState<SatReport | null>(null);
  const [repMonth, setRepMonth] = useState(monthOf(new Date()));
  useEffect(() => { if (tab === "Attendance Report") api.student.atReport(cid, term).then(setRep).catch((e) => onError(errText(e))); }, [cid, tab, term, onError]);
  const download = useCallback((kind: string) => api.student.atDownload(cid, kind, repMonth, term).then((b) => saveBlob(b, `attendance-${kind.toLowerCase()}.csv`)).catch((e) => onError(errText(e))), [cid, repMonth, term, onError]);

  const mrows = mv ? mv.rows.slice().reverse() : [];
  return (
    <div className="space-y-4 text-[13px]">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1"><TabBar tabs={TABS} active={tab} onPick={(t) => { setTab(t); }} /></div>
        <label className="text-[11px] font-semibold text-slate-500">Academic Year<span className="mt-0.5 block rounded-lg border border-[#d8e9fb] bg-white px-3 py-1.5 text-[13px] text-[#101b69]">{ov?.yearName ?? "—"}</span></label>
        <label className="text-[11px] font-semibold text-slate-500">Term<select value={term ?? ""} onChange={(e) => { setPg(1); setTerm(e.target.value ? Number(e.target.value) : null); }} className="mt-0.5 block rounded-lg border border-[#d8e9fb] bg-white px-3 py-1.5 text-[13px] text-[#101b69]"><option value="">Full year</option>{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      </div>

      {tab === "Overview" && (!ov ? <p className="text-slate-500">Loading…</p> : (
        <>
          {ov.below && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 font-semibold text-rose-700">Attendance is below the school minimum of {ov.minPct}%.</div>}
          <div className={`${card} flex flex-wrap items-center gap-5`}><Donut c={ov.total} size={120} /><div><p className="font-extrabold text-[#101b69]">Overall Attendance</p><p className="text-slate-500">{ov.total.present + ov.total.late} / {ov.total.marked} days</p></div><Kpis c={ov.total} /></div>
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <div className={card}><div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Recent Attendance (Last 7 Days)</h2><button type="button" onClick={() => setTab("Daily Attendance")} className="text-[12px] font-semibold text-blue-600">View All</button></div>{ov.recent.length === 0 ? <p className="text-slate-500">No attendance has been marked yet.</p> : <Table rows={ov.recent} onView={setView} />}</div>
            <div className={card}><div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Attendance Insights</h2><input type="month" value={insMonth} onChange={(e) => e.target.value && setInsMonth(e.target.value)} className="rounded border border-[#d8e9fb] px-2 py-1" /></div>
              <div className="flex items-center gap-5"><Donut c={ov.monthCounts} size={120} /><ul className="space-y-1.5">{(["PRESENT", "ABSENT", "LATE", "HALF_DAY"] as const).map((k) => { const n = k === "PRESENT" ? ov.monthCounts.present : k === "ABSENT" ? ov.monthCounts.absent : k === "LATE" ? ov.monthCounts.late : ov.monthCounts.halfDay; return <li key={k} className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-full ${STATUS[k].dot}`} />{STATUS[k].label}<b className="ml-auto pl-4">{n} ({share(n, ov.monthCounts.marked)}%)</b></li>; })}</ul></div>
              <p className={`mt-4 rounded-lg px-3 py-2 text-[12px] font-semibold ${(ov.monthCounts.pct ?? 100) >= ov.minPct ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700"}`}>{ov.monthCounts.marked === 0 ? "Nothing marked this month." : (ov.monthCounts.pct ?? 0) >= ov.minPct ? "Good attendance! Keep it up." : "Below the minimum — please keep an eye on it."}</p>
              <button type="button" onClick={() => nav("/student/leave")} className="mt-3 text-[12px] font-semibold text-blue-600">Apply for leave →</button>
            </div>
          </div>
        </>
      ))}

      {tab === "Daily Attendance" && (
        <div className={card}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {(["Day", "Log"] as const).map((v) => <button key={v} type="button" onClick={() => setMode(v)} className={`rounded-lg px-3 py-1.5 font-semibold ${mode === v ? "bg-[#0875fb] text-white" : "bg-slate-50 text-slate-600"}`}>{v === "Day" ? "By period" : "Daily log"}</button>)}
            {mode === "Day" ? <div className="ml-auto flex items-center gap-1"><button type="button" aria-label="Previous day" onClick={() => shiftDay(-1)} className="rounded border border-[#d8e9fb] p-1.5"><ChevronLeft size={14} /></button><input type="date" value={day} onChange={(e) => e.target.value && setDay(e.target.value)} className="rounded border border-[#d8e9fb] px-2 py-1.5" /><button type="button" aria-label="Next day" onClick={() => shiftDay(1)} className="rounded border border-[#d8e9fb] p-1.5"><ChevronRight size={14} /></button></div>
              : <div className="ml-auto flex flex-wrap items-center gap-2"><input type="date" value={from} onChange={(e) => { setPg(1); setFrom(e.target.value); }} className="rounded border border-[#d8e9fb] px-2 py-1.5" aria-label="From" /><input type="date" value={to} onChange={(e) => { setPg(1); setTo(e.target.value); }} className="rounded border border-[#d8e9fb] px-2 py-1.5" aria-label="To" /><select value={status} onChange={(e) => { setPg(1); setStatus(e.target.value); }} className="rounded border border-[#d8e9fb] px-2 py-1.5"><option value="ALL">All statuses</option>{["PRESENT", "ABSENT", "LATE", "HALF_DAY", "ON_LEAVE"].map((k) => <option key={k} value={k}>{STATUS[k].label}</option>)}</select></div>}
          </div>
          {mode === "Day" ? (!dd ? <p className="text-slate-500">Loading…</p> : (
            <>
              <p className="mb-2 flex items-center gap-2 text-slate-600">{dd.dayName}, {pretty(dd.date)} — Day status: <St s={dd.status} />{dd.note && <span className="font-semibold text-amber-600">{dd.note}</span>}{dd.remarks && <span>· {dd.remarks}</span>}</p>
              {dd.periods.length === 0 ? <p className="text-slate-500">{dd.working ? "No published timetable for this day." : "No classes on this day."}</p> : (
                <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Period</th><th>Time</th><th>Subject</th><th>Teacher</th><th>Status</th><th>Remarks</th><th>Action</th></tr></thead>
                  <tbody className="divide-y divide-slate-100">{dd.periods.map((p) => <tr key={p.no}><td className="py-2.5">{p.no}</td><td>{p.start} – {p.end}</td><td className="font-semibold">{p.subject}</td><td>{p.teacher ?? "—"}</td><td><St s={p.status} /></td><td>{dd.remarks || "—"}</td><td><button type="button" onClick={() => setPickPeriod(dd.date)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td></tr>)}</tbody></table></div>
              )}
              <p className="mt-3 text-[11px] text-slate-500">Attendance is marked once per day by the class teacher, so every period shows the day's status.</p>
            </>
          )) : (!list ? <p className="text-slate-500">Loading…</p> : <><Table rows={list.rows} onView={setView} wide /><Pager page={list.page} total={list.total} size={list.size} onPage={setPg} /></>)}
        </div>
      )}

      {tab === "Monthly View" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2"><button type="button" aria-label="Previous month" onClick={() => shiftMonth(-1)} className="rounded border border-[#d8e9fb] p-1.5"><ChevronLeft size={14} /></button><input type="month" value={month} onChange={(e) => { if (e.target.value) { setMp(1); setMonth(e.target.value); } }} className="rounded border border-[#d8e9fb] px-2 py-1.5" /><button type="button" aria-label="Next month" onClick={() => shiftMonth(1)} className="rounded border border-[#d8e9fb] p-1.5"><ChevronRight size={14} /></button><button type="button" onClick={() => setMonthModal(true)} className="ml-auto rounded-lg bg-[#0875fb] px-4 py-1.5 font-semibold text-white">Detailed View</button></div>
          {!mv ? <p className="text-slate-500">Loading…</p> : (
            <>
              <div className={`${card} flex flex-wrap items-center gap-5`}><Donut c={mv.counts} /><Kpis c={mv.counts} /></div>
              <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
                <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Attendance Details</h2>{mrows.length === 0 ? <p className="text-slate-500">No attendance marked in this month.</p> : <><Table rows={mrows.slice((mp - 1) * 10, mp * 10)} onView={setView} /><Pager page={mp} total={mrows.length} size={10} onPage={setMp} /></>}</div>
                <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Calendar</h2><Cal month={mv.month} rows={mv.rows} off={mv.offDays} onPick={setView} /></div>
              </div>
            </>
          )}
        </div>
      )}

      {tab === "Attendance Report" && (!rep ? <p className="text-slate-500">Loading…</p> : (
        <div className="space-y-4">
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <div className="space-y-4">
              <div className={`${card} overflow-x-auto`}><h2 className="mb-3 font-extrabold text-[#101b69]">Attendance Summary</h2><table className="w-full min-w-[520px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Month</th><th>Working Days</th><th>Present</th><th>Absent</th><th>Late</th><th>Half Day</th><th>Attendance %</th></tr></thead>
                <tbody className="divide-y divide-slate-100">{rep.months.map((l) => <tr key={l.month}><td className="py-2 font-semibold">{l.label}</td><td>{l.workingDays}</td><td>{l.present}</td><td className={l.absent ? "text-rose-600" : ""}>{l.absent}</td><td>{l.late}</td><td>{l.halfDay}</td><td className="font-bold">{pc(l.pct)}</td></tr>)}</tbody></table></div>
              <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Monthly Attendance Trend</h2><Trend months={rep.months} /></div>
            </div>
            <div className="space-y-4">
              <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Download Report</h2><div className="space-y-3">
                <div className="flex items-center gap-3"><div className="flex-1"><b>Monthly Report</b><p className="text-[12px] text-slate-500">Day-by-day report for the selected month.</p><input type="month" value={repMonth} onChange={(e) => e.target.value && setRepMonth(e.target.value)} className="mt-1 rounded border border-[#d8e9fb] px-2 py-1" /></div><button type="button" onClick={() => download("MONTH")} className="rounded-lg border border-blue-200 px-3 py-1.5 font-semibold text-blue-700">Download</button></div>
                <div className="flex items-center gap-3"><div className="flex-1"><b>Term Report</b><p className="text-[12px] text-slate-500">Month-wise summary of the selected term.</p></div><button type="button" onClick={() => download("TERM")} className="rounded-lg border border-blue-200 px-3 py-1.5 font-semibold text-blue-700">Download</button></div>
                <div className="flex items-center gap-3"><div className="flex-1"><b>Yearly Report</b><p className="text-[12px] text-slate-500">Month-wise summary of the academic year.</p></div><button type="button" onClick={() => download("YEAR")} className="rounded-lg border border-blue-200 px-3 py-1.5 font-semibold text-blue-700">Download</button></div></div>
                <p className="mt-3 text-[11px] text-slate-500">Reports download as CSV (opens in Excel).</p></div>
              <div className={card}><div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Report Preview</h2><button type="button" onClick={() => window.print()} className="flex items-center gap-1 text-[12px] font-semibold text-blue-600"><Printer size={13} />Print</button></div>
                <p className="text-[12px] text-slate-500">{rep.yearName ?? ""}{rep.termId ? ` · ${rep.terms.find((t) => t.id === rep.termId)?.name ?? ""}` : " · Full year"}</p>
                <table className="mt-2 w-full text-left"><tbody className="divide-y divide-slate-100">{([["Present", rep.total.present], ["Absent", rep.total.absent], ["Late", rep.total.late], ["Half Day", rep.total.halfDay], ["On Leave", rep.total.onLeave], ["Days marked", rep.total.marked]] as const).map(([k, n]) => <tr key={k}><td className="py-1.5">{k}</td><td className="font-semibold">{n}</td><td>{k === "Days marked" ? "" : `${share(n, rep.total.marked)}%`}</td></tr>)}<tr><td className="py-1.5 font-bold">Attendance</td><td className="font-bold" colSpan={2}>{pc(rep.total.pct)}</td></tr></tbody></table></div>
            </div>
          </div>
        </div>
      ))}

      {view && <DayDrawer cid={cid} date={view} onClose={() => setView(null)} onError={onError} />}
      {pickPeriod && <DayDrawer cid={cid} date={pickPeriod} onClose={() => setPickPeriod(null)} onError={onError} />}
      {monthModal && <MonthModal cid={cid} month={month} onClose={() => setMonthModal(false)} onError={onError} />}
    </div>
  );
}

function Trend({ months }: { months: { label: string; pct: number | null }[] }) {
  const pts = months.map((m, i) => ({ x: months.length === 1 ? 160 : 20 + (i * 280) / (months.length - 1), y: m.pct === null ? null : 110 - ((Math.max(60, Math.min(100, m.pct)) - 60) / 40) * 100, v: m.pct, l: m.label.split(" ")[0].slice(0, 3) }));
  const line = pts.filter((p) => p.y !== null);
  if (line.length === 0) return <p className="text-slate-500">No attendance marked yet.</p>;
  return <svg viewBox="0 0 320 140" className="w-full"><g stroke="#e3eefb">{[10, 60, 110].map((y) => <line key={y} x1="20" x2="300" y1={y} y2={y} />)}</g><text x="0" y="14" fontSize="8" fill="#64748b">100%</text><text x="0" y="114" fontSize="8" fill="#64748b">60%</text>
    <polyline fill="none" stroke="#0875fb" strokeWidth="2" points={line.map((p) => `${p.x},${p.y}`).join(" ")} />{pts.map((p, i) => <g key={i}>{p.y !== null && <><circle cx={p.x} cy={p.y} r="3" fill="#0875fb" /><text x={p.x} y={p.y - 6} fontSize="8" textAnchor="middle" fill="#101b69">{p.v}%</text></>}<text x={p.x} y="132" fontSize="8" textAnchor="middle" fill="#64748b">{p.l}</text></g>)}</svg>;
}

export default function StudentAttendance() { return <StudentPage title="Attendance" icon={<Clock3 size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
