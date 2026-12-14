import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../../services/api";
import type { TtCal, TtWeek } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, card, iso, pretty, prettyShort } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { KIND_LABEL, KIND_TONE, TtTabs, subjectDot, subjectTone, when } from "./StudentTtShared";

type View = "Week" | "Month" | "Day" | "List";
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };

function Body({ cid, onError }: SCtx) {
  const [view, setView] = useState<View>("Week");
  const [anchor, setAnchor] = useState(() => new Date());
  const [wk, setWk] = useState<TtWeek | null>(null);
  const [month, setMonth] = useState<TtCal[]>([]);
  const a = iso(anchor);
  useEffect(() => { api.student.ttWeek(cid, a).then(setWk).catch((e) => onError(errText(e))); }, [cid, a, onError]);
  const ym = a.slice(0, 7);
  useEffect(() => { if (view === "Month") api.student.ttCalendar(cid, ym).then(setMonth).catch((e) => onError(errText(e))); }, [cid, ym, view, onError]);

  const step = (dir: number) => setAnchor((d) => view === "Month" ? new Date(d.getFullYear(), d.getMonth() + dir, 1) : view === "Day" ? addDays(d, dir) : addDays(d, 7 * dir));
  const label = !wk ? "" : view === "Month" ? anchor.toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : view === "Day" ? pretty(a) : `${prettyShort(wk.start)} – ${pretty(wk.end)}`;
  const slots = useMemo(() => (wk ? wk.slots.filter((s) => wk.cells.some((c) => c.slotId === s.id) || s.type !== "CLASS") : []), [wk]);
  const hasSat = !!wk?.cells.some((c) => c.dow === 6);
  const dayCount = hasSat ? 6 : 5;
  const dow = ((anchor.getDay() + 6) % 7) + 1;

  const grid = (cols: number[]) => wk && (
    <div className="overflow-x-auto"><table className="w-full min-w-[640px] border-separate border-spacing-1.5 text-center text-[12px]">
      <thead><tr><th className="w-24 text-left text-[11px] text-slate-500">Time</th>{cols.map((d) => { const dd = wk.days.find((x) => x.dow === d); return <th key={d} className="text-[#101b69]">{DAYS[d - 1]}<span className="block text-[10px] font-medium text-slate-500">{dd ? prettyShort(dd.date) : ""}</span>{dd && !dd.works && <span className="block text-[10px] font-semibold text-amber-600">{dd.note}</span>}</th>; })}</tr></thead>
      <tbody>{slots.map((s) => s.type !== "CLASS" && !wk.cells.some((c) => c.slotId === s.id)
        ? <tr key={s.id}><td className="whitespace-nowrap text-left text-[11px] text-slate-500">{s.start} - {s.end}</td><td colSpan={cols.length} className="rounded bg-slate-100 py-1.5 font-semibold text-slate-500">{s.name}</td></tr>
        : <tr key={s.id}><td className="whitespace-nowrap text-left text-[11px] text-slate-500">{s.start} - {s.end}</td>{cols.map((d) => { const c = wk.cells.find((x) => x.slotId === s.id && x.dow === d); const off = wk.days.find((x) => x.dow === d)?.works === false;
          return <td key={d} className={`h-[52px] rounded-lg px-1 ${c ? (off ? "bg-slate-100 text-slate-400" : subjectTone(c.subject)) : "bg-slate-50 text-slate-300"}`}>{c ? <><b className="block truncate">{c.subject}</b><span className="block truncate text-[10px] opacity-80">{c.teacher ?? ""}</span><span className="block truncate text-[10px] opacity-70">{c.room ?? ""}</span></> : "—"}</td>; })}</tr>)}</tbody>
    </table></div>
  );

  const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const offset = (first.getDay() + 6) % 7;
  const cells = Array.from({ length: Math.ceil((offset + new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate()) / 7) * 7 }, (_, i) => addDays(first, i - offset));
  const byDate = new Map<string, TtCal[]>();
  month.forEach((m) => { const k = m.date; byDate.set(k, [...(byDate.get(k) ?? []), m]); });

  return (
    <div className="space-y-4 text-[13px]">
      <TtTabs />
      <div className={`${card} flex flex-wrap items-center gap-3`}>
        <div className="flex gap-1">{(["Week", "Month", "Day", "List"] as const).map((v) => <button key={v} type="button" onClick={() => setView(v)} className={`rounded-lg px-3 py-1.5 font-semibold ${view === v ? "bg-[#0875fb] text-white" : "bg-slate-50 text-slate-600 hover:bg-blue-50"}`}>{v}</button>)}</div>
        <div className="ml-auto flex items-center gap-2"><button type="button" onClick={() => step(-1)} className="rounded border border-[#d8e9fb] p-1.5" aria-label="Previous"><ChevronLeft size={15} /></button><b className="min-w-[170px] text-center text-[#101b69]">{label}</b><button type="button" onClick={() => step(1)} className="rounded border border-[#d8e9fb] p-1.5" aria-label="Next"><ChevronRight size={15} /></button><button type="button" onClick={() => setAnchor(new Date())} className="rounded border border-blue-200 px-3 py-1.5 font-semibold text-blue-700">Today</button></div>
      </div>
      {wk && !wk.published && <p className={`${card} text-slate-600`}>The timetable for your class hasn't been published yet.</p>}
      <div className="grid gap-4 xl:grid-cols-[1fr_280px]">
        <div className={card}>
          {!wk ? <p className="text-slate-500">Loading…</p> : view === "Week" ? grid(Array.from({ length: dayCount }, (_, i) => i + 1))
            : view === "Day" ? grid([Math.min(dow, 6)])
            : view === "Month" ? (
              <div className="grid grid-cols-7 gap-1 text-[11px]">{DAYS.concat("Sun").map((d) => <b key={d} className="py-1 text-center text-slate-500">{d}</b>)}
                {cells.map((d) => { const k = iso(d); const list = byDate.get(k) ?? []; const inM = d.getMonth() === anchor.getMonth(); return <div key={k} className={`min-h-[78px] rounded-lg border p-1 ${inM ? "border-[#e3eefb] bg-white" : "border-transparent bg-slate-50 text-slate-300"} ${k === iso(new Date()) ? "ring-2 ring-blue-300" : ""}`}><b>{d.getDate()}</b>{inM && list.filter((x) => x.kind !== "CLASS").slice(0, 2).map((x, i) => <span key={i} className={`mt-0.5 block truncate rounded px-1 ${KIND_TONE[x.kind]}`}>{x.title}</span>)}{inM && list.filter((x) => x.kind === "CLASS").length > 0 && <span className="mt-0.5 block text-[10px] text-slate-500">{list.filter((x) => x.kind === "CLASS").length} classes</span>}</div>; })}
              </div>
            ) : (
              <table className="w-full text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Day</th><th>Time</th><th>Subject</th><th>Teacher</th><th>Room</th></tr></thead>
                <tbody className="divide-y divide-slate-100">{wk.days.flatMap((d) => wk.slots.flatMap((s) => { const c = wk.cells.find((x) => x.slotId === s.id && x.dow === d.dow); return c ? [{ d, s, c }] : []; })).map(({ d, s, c }) => <tr key={`${d.date}${s.id}`} className={d.works ? "" : "text-slate-400"}><td className="py-2">{DAYS[d.dow - 1]} {prettyShort(d.date)}</td><td>{s.start} - {s.end}</td><td className="font-bold text-[#101b69]">{c.subject}</td><td>{c.teacher ?? "—"}</td><td>{c.room ?? "—"}</td></tr>)}</tbody></table>
            )}
        </div>
        <div className="space-y-4">
          {wk && <div className={card}><h3 className="mb-2 font-extrabold text-[#101b69]">Class Information</h3><dl className="space-y-1 text-[12px]"><div className="flex justify-between"><dt className="text-slate-500">Class</dt><dd className="font-semibold">{wk.info.classLabel}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Class Teacher</dt><dd className="font-semibold">{wk.info.classTeacher ?? "—"}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Room</dt><dd className="font-semibold">{wk.info.room || "—"}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Academic Year</dt><dd className="font-semibold">{wk.info.yearName ?? "—"}</dd></div><div className="flex justify-between"><dt className="text-slate-500">Term</dt><dd className="font-semibold">{wk.info.termName ?? "—"}</dd></div></dl></div>}
          {wk && <div className={card}><h3 className="mb-2 font-extrabold text-[#101b69]">Subjects</h3><ul className="space-y-1.5 text-[12px]">{wk.subjects.map((s) => <li key={s.id} className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${subjectDot(s.name)}`} /><span className="flex-1 truncate font-semibold">{s.name}</span><span className="truncate text-slate-500">{s.teachers.split(",")[0]}</span></li>)}</ul></div>}
          {wk && <div className={card}><h3 className="mb-2 font-extrabold text-[#101b69]">Upcoming Events <span className="text-[11px] font-medium text-slate-500">(next 7 days)</span></h3>{wk.events.length === 0 ? <p className="text-[12px] text-slate-500">Nothing coming up.</p> : <ul className="space-y-1.5 text-[12px]">{wk.events.map((e, i) => <li key={i} className="flex items-center gap-2"><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${KIND_TONE[e.kind]}`}>{KIND_LABEL[e.kind]}</span><span className="flex-1 truncate font-semibold">{e.title}</span><span className="text-slate-500">{when(e.date)}</span></li>)}</ul>}</div>}
        </div>
      </div>
    </div>
  );
}
export default function StudentTtFull() { return <StudentPage title="Timetable" icon={<CalendarDays size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
