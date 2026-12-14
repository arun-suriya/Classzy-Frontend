import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../../services/api";
import type { TtCal } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, card, iso, pretty, saveBlob } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { KIND_LABEL, KIND_TONE, when } from "./StudentTtShared";
import { useNavigate } from "react-router-dom";

const KINDS = ["CLASS", "HOMEWORK", "EXAM", "EVENT", "HOLIDAY", "ASSIGNMENT", "MEETING"] as const;
type Kind = (typeof KINDS)[number];

const ics = (e: TtCal) => {
  const d = e.date.replaceAll("-", "");
  const t = e.time ? `T${e.time.replace(":", "")}00` : "";
  return new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Classzy//EN", "BEGIN:VEVENT", `UID:${e.kind}${e.refId}-${d}@classzy`, `DTSTAMP:${d}T000000Z`, e.time ? `DTSTART:${d}${t}` : `DTSTART;VALUE=DATE:${d}`, `SUMMARY:${e.title.replace(/[\n,;]/g, " ")}`, e.place ? `LOCATION:${e.place.replace(/[\n,;]/g, " ")}` : "", "END:VEVENT", "END:VCALENDAR"].filter(Boolean).join("\r\n")], { type: "text/calendar" });
};

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [items, setItems] = useState<TtCal[]>([]);
  const [on, setOn] = useState<Set<Kind>>(new Set(KINDS.filter((k) => k !== "CLASS")));
  const [sel, setSel] = useState<TtCal | null>(null);
  const [list, setList] = useState(false);
  const ym = iso(m).slice(0, 7);
  useEffect(() => { api.student.ttCalendar(cid, ym).then(setItems).catch((e) => onError(errText(e))); }, [cid, ym, onError]);
  const shown = useMemo(() => items.filter((i) => on.has(i.kind)), [items, on]);
  const by = useMemo(() => { const r = new Map<string, TtCal[]>(); shown.forEach((i) => r.set(i.date, [...(r.get(i.date) ?? []), i])); return r; }, [shown]);
  const offset = (m.getDay() + 6) % 7;
  const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const todayIso = iso(new Date());
  const upcoming = shown.filter((i) => i.date >= todayIso && i.kind !== "CLASS").slice(0, 6);
  const toggle = (k: Kind) => setOn((s) => { const n = new Set(s); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  const goto = (e: TtCal) => { if (e.kind === "HOMEWORK" || e.kind === "ASSIGNMENT") nav("/student/assignments"); else if (e.kind === "MEETING") nav("/student/messages"); else if (e.kind === "EXAM") nav("/student/timetable/exams"); };
  return (
    <div className="space-y-4 text-[13px]">
      <div className={`${card} flex flex-wrap items-center gap-2`}>
        {KINDS.map((k) => <button key={k} type="button" onClick={() => toggle(k)} className={`rounded-full border px-3 py-1 font-semibold ${on.has(k) ? `${KIND_TONE[k]} border-current` : "border-slate-200 bg-white text-slate-400"}`}>{KIND_LABEL[k]}{k === "CLASS" ? "es" : "s"}</button>)}
        <div className="ml-auto flex gap-1">{[["Month", false], ["List", true]].map(([l, v]) => <button key={String(l)} type="button" onClick={() => setList(Boolean(v))} className={`rounded-lg px-3 py-1.5 font-semibold ${list === v ? "bg-[#0875fb] text-white" : "bg-slate-50 text-slate-600"}`}>{String(l)}</button>)}</div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className={card}>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-[15px] font-extrabold text-[#101b69]">{m.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2><div className="flex items-center gap-2"><button type="button" aria-label="Previous month" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() - 1, 1))} className="rounded border border-[#d8e9fb] p-1"><ChevronLeft size={15} /></button><button type="button" onClick={() => { const d = new Date(); setM(new Date(d.getFullYear(), d.getMonth(), 1)); }} className="rounded border border-blue-200 px-3 py-1 font-semibold text-blue-700">Today</button><button type="button" aria-label="Next month" onClick={() => setM(new Date(m.getFullYear(), m.getMonth() + 1, 1))} className="rounded border border-[#d8e9fb] p-1"><ChevronRight size={15} /></button></div></div>
          {list ? (shown.length === 0 ? <p className="text-slate-500">Nothing this month for the selected filters.</p> : <ul className="divide-y divide-slate-100">{shown.map((e, i) => <li key={i}><button type="button" onClick={() => setSel(e)} className="flex w-full items-center gap-3 py-2 text-left"><span className="w-24 shrink-0 font-semibold">{pretty(e.date)}</span><span className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold ${KIND_TONE[e.kind]}`}>{KIND_LABEL[e.kind]}</span><span className="truncate font-bold text-[#101b69]">{e.title}</span></button></li>)}</ul>) : (
            <div className="grid grid-cols-7 gap-1 text-[11px]">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <b key={d} className="py-1 text-center text-slate-500">{d}</b>)}
              {Array.from({ length: offset }, (_, i) => <span key={`b${i}`} />)}
              {Array.from({ length: days }, (_, i) => { const k = `${ym}-${String(i + 1).padStart(2, "0")}`; const l = by.get(k) ?? []; return <div key={k} className={`min-h-[84px] rounded-lg border p-1 ${k === todayIso ? "border-blue-400 bg-blue-50/40" : "border-[#e3eefb]"}`}><b>{i + 1}</b>{l.slice(0, 3).map((e, j) => <button key={j} type="button" onClick={() => setSel(e)} className={`mt-0.5 block w-full truncate rounded px-1 text-left ${KIND_TONE[e.kind]}`}>{e.title}</button>)}{l.length > 3 && <span className="text-[10px] text-slate-500">+{l.length - 3} more</span>}</div>; })}
            </div>
          )}
        </div>
        <div className="space-y-4">
          <div className={card}><h3 className="mb-2 font-extrabold text-[#101b69]">Upcoming Events</h3>{upcoming.length === 0 ? <p className="text-[12px] text-slate-500">Nothing coming up this month.</p> : <ul className="space-y-1.5 text-[12px]">{upcoming.map((e, i) => <li key={i}><button type="button" onClick={() => setSel(e)} className="flex w-full items-center gap-2 text-left"><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${KIND_TONE[e.kind]}`}>{KIND_LABEL[e.kind]}</span><span className="flex-1 truncate font-semibold">{e.title}</span><span className="text-slate-500">{when(e.date)}</span></button></li>)}</ul>}</div>
          <div className={card}><h3 className="mb-2 font-extrabold text-[#101b69]">Event Details</h3>{!sel ? <p className="text-[12px] text-slate-500">Select an event on the calendar.</p> : (
            <div className="space-y-2 text-[12px]"><span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${KIND_TONE[sel.kind]}`}>{KIND_LABEL[sel.kind]}</span><p className="text-[14px] font-extrabold text-[#101b69]">{sel.title}</p>
              <p><span className="text-slate-500">Date: </span><b>{pretty(sel.date)}{sel.endDate !== sel.date ? ` – ${pretty(sel.endDate)}` : ""}</b></p>
              {sel.time && <p><span className="text-slate-500">Time: </span><b>{sel.time}</b></p>}{sel.place && <p><span className="text-slate-500">Place: </span><b>{sel.place}</b></p>}{sel.subject && <p><span className="text-slate-500">Subject: </span><b>{sel.subject}</b></p>}
              <div className="flex flex-wrap gap-2 pt-1">{["HOMEWORK", "ASSIGNMENT", "EXAM", "MEETING"].includes(sel.kind) && <button type="button" onClick={() => goto(sel)} className="rounded bg-[#0875fb] px-3 py-1.5 font-semibold text-white">{sel.kind === "EXAM" ? "View Exam" : sel.kind === "MEETING" ? "Open Messages" : "View Assignment"}</button>}<button type="button" onClick={() => saveBlob(ics(sel), `${sel.title.slice(0, 30)}.ics`)} className="rounded border border-blue-200 px-3 py-1.5 font-semibold text-blue-700">Add to Personal Calendar</button></div></div>
          )}</div>
        </div>
      </div>
    </div>
  );
}
export default function StudentCalendar() { return <StudentPage title="Calendar" icon={<CalendarDays size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
