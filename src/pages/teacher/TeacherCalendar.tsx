import { useEffect, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../../services/api";
import type { TcEvent } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { shortDay, t12 } from "../school/DeskShared";
import { TeacherPage, card } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const CAT: Record<string, string> = { HOLIDAY: "bg-rose-100 text-rose-700", EXAM: "bg-amber-100 text-amber-800", MEETING: "bg-violet-100 text-violet-700" };
const shift = (m: string, by: number) => { const [y, mo] = m.split("-").map(Number); const d = new Date(y, mo - 1 + by, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const label = (m: string) => { const [y, mo] = m.split("-").map(Number); return new Date(y, mo - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" }); };

function Body({ c }: { c: TCtx }) {
  const [month, setMonth] = useState(c.opts.today.slice(0, 7));
  const [list, setList] = useState<TcEvent[] | null>(null);
  useEffect(() => {
    setList(null);
    let live = true;
    api.teacher.calendar(month).then((r) => { if (live) setList(r); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [month]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className={`${card} space-y-4`}>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Previous month" onClick={() => setMonth(shift(month, -1))} className="rounded-lg p-2 hover:bg-blue-50"><ChevronLeft size={18} /></button>
        <h2 className="min-w-[160px] text-center text-[17px] font-extrabold text-[#101b69]">{label(month)}</h2>
        <button type="button" aria-label="Next month" onClick={() => setMonth(shift(month, 1))} className="rounded-lg p-2 hover:bg-blue-50"><ChevronRight size={18} /></button>
      </div>
      {!list ? <p className="text-[13px] text-slate-500">Loading…</p> : list.length === 0 ? <p className="py-6 text-center text-[13px] text-slate-500">Nothing scheduled this month.</p> : (
        <ul className="divide-y divide-[#e3eefc]">
          {list.map((e) => (
            <li key={`${e.id}-${e.date}`} className="flex items-center gap-4 py-3">
              <span className="w-36 shrink-0 text-[12px] font-semibold text-blue-700">{shortDay(e.date)}{e.endDate !== e.date ? ` – ${shortDay(e.endDate)}` : ""}</span>
              <span className="min-w-0 flex-1"><span className="block text-[14px] font-bold text-[#101b69]">{e.title}</span><span className="block text-[12px] text-slate-500">{[e.time ? t12(e.time) : null, e.location].filter(Boolean).join(" · ") || "All day"}</span></span>
              <span className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${CAT[e.category] ?? "bg-blue-50 text-blue-700"}`}>{e.category.charAt(0) + e.category.slice(1).toLowerCase()}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function TeacherCalendar() {
  return <TeacherPage title="Calendar" icon={<CalendarDays size={26} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
