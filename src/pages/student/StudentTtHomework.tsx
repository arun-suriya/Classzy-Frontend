import { useEffect, useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../../services/api";
import type { SpWork, TtCal } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { Chip, StudentPage, card, iso, pretty } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { KIND_TONE, TtTabs, dueChip, subjectTone } from "./StudentTtShared";

function Body({ cid, onError }: SCtx) {
  const [m, setM] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [items, setItems] = useState<TtCal[]>([]);
  const [work, setWork] = useState<SpWork[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const ym = iso(m).slice(0, 7);
  useEffect(() => { api.student.ttCalendar(cid, ym).then((r) => setItems(r.filter((x) => x.kind === "HOMEWORK" || x.kind === "ASSIGNMENT"))).catch((e) => onError(errText(e))); }, [cid, ym, onError]);
  useEffect(() => { api.student.work(cid, "ALL").then((x) => setWork(x.items)).catch((e) => onError(errText(e))); }, [cid, onError]);
  const offset = (m.getDay() + 6) % 7;
  const days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate();
  const by = useMemo(() => { const r = new Map<string, TtCal[]>(); items.forEach((i) => r.set(i.date, [...(r.get(i.date) ?? []), i])); return r; }, [items]);
  const list = work.filter((w) => w.dueDate.startsWith(ym) && (!sel || w.dueDate === sel)).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  return (
    <div className="space-y-4 text-[13px]">
      <TtTabs />
      <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
        <div className={card}>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-[15px] font-extrabold text-[#101b69]">Homework Calendar</h2><div className="flex items-center gap-2"><button type="button" aria-label="Previous month" onClick={() => { setSel(null); setM(new Date(m.getFullYear(), m.getMonth() - 1, 1)); }} className="rounded border border-[#d8e9fb] p-1"><ChevronLeft size={15} /></button><b className="min-w-[120px] text-center">{m.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b><button type="button" aria-label="Next month" onClick={() => { setSel(null); setM(new Date(m.getFullYear(), m.getMonth() + 1, 1)); }} className="rounded border border-[#d8e9fb] p-1"><ChevronRight size={15} /></button></div></div>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px]">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <b key={d} className="py-1 text-slate-500">{d}</b>)}
            {Array.from({ length: offset }, (_, i) => <span key={`b${i}`} />)}
            {Array.from({ length: days }, (_, i) => { const k = `${ym}-${String(i + 1).padStart(2, "0")}`; const l = by.get(k) ?? []; return <button key={k} type="button" onClick={() => setSel(sel === k ? null : k)} className={`min-h-[52px] rounded-lg border p-1 ${sel === k ? "border-blue-400 bg-blue-50" : "border-[#e3eefb]"} ${k === iso(new Date()) ? "ring-2 ring-blue-200" : ""}`}><b>{i + 1}</b>{l.length > 0 && <span className={`mt-0.5 block rounded px-1 text-[10px] font-semibold ${KIND_TONE[l[0].kind]}`}>{l.length} due</span>}</button>; })}
          </div>
        </div>
        <div className={card}>
          <h2 className="mb-3 text-[15px] font-extrabold text-[#101b69]">{sel ? `Due on ${pretty(sel)}` : "Homework & Assignments this month"}</h2>
          {list.length === 0 ? <p className="text-slate-500">Nothing due {sel ? "on this day" : "this month"}.</p> : <ul className="space-y-2">{list.map((w) => <li key={`${w.kind}${w.id}`} className="flex items-center gap-3 rounded-lg border border-[#e3eefb] p-2"><span className={`h-9 w-1.5 rounded ${subjectTone(w.subject).split(" ")[0]}`} /><span className="min-w-0 flex-1"><span className="block truncate font-bold text-[#101b69]">{w.title}</span><span className="block truncate text-[11px] text-slate-500">{w.subject} · {w.kind === "HOMEWORK" ? "Homework" : "Assignment"} · Due {pretty(w.dueDate)}</span></span>{w.status === "PENDING" ? dueChip(w.dueDate) : <Chip s={w.status} />}</li>)}</ul>}
        </div>
      </div>
    </div>
  );
}
export default function StudentTtHomework() { return <StudentPage title="Homework Calendar" icon={<CalendarDays size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
