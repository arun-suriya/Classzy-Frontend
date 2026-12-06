import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { BookOpenCheck, CalendarCheck2, CalendarDays, ChevronLeft, ChevronRight, ClipboardCheck, ClipboardList, House, IdCard, MessageSquare, UserRound, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import type { TcEvent, TcHome } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { Notice } from "../super-admin/AcademicShared";
import { shortDay, t12 } from "../school/DeskShared";
import { TeacherPage, card, iso } from "./TeacherShared";

const STATUS: Record<string, [string, string, string]> = {
  COMPLETED: ["Completed", "bg-emerald-100 text-emerald-700", "bg-emerald-500"],
  ONGOING: ["Ongoing", "bg-blue-100 text-blue-700", "bg-blue-600"],
  UPCOMING: ["Upcoming", "bg-slate-100 text-slate-500", "bg-slate-300"],
};
const TAG: Record<string, string> = { "Due Today": "bg-orange-100 text-orange-700", "To grade": "bg-blue-100 text-blue-700", Draft: "bg-amber-100 text-amber-800" };
const TODO_ICON: Record<string, [typeof IdCard, string]> = { ATTENDANCE: [ClipboardList, "bg-emerald-100 text-emerald-600"], ASSIGNMENT: [BookOpenCheck, "bg-orange-100 text-orange-600"], EXAM: [ClipboardCheck, "bg-violet-100 text-violet-600"] };
const DOT: Record<string, string> = { HOLIDAY: "bg-rose-500", EXAM: "bg-red-500", MEETING: "bg-violet-500", SPORTS: "bg-emerald-500" };
const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function MiniCalendar({ today, onError }: { today: string; onError: (m: string) => void }) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [ev, setEv] = useState<TcEvent[]>([]);
  const nav = useNavigate();
  useEffect(() => { let live = true; api.teacher.calendar(month).then((r) => { if (live) setEv(r); }).catch((e) => { if (live) onError(errText(e)); }); return () => { live = false; }; }, [month, onError]);
  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1).getDay();
  const days = new Date(y, m, 0).getDate();
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const key = (d: number) => iso(new Date(y, m - 1, d));
  const marks = (d: number) => ev.filter((e) => e.date <= key(d) && e.endDate >= key(d));
  const shift = (by: number) => { const d = new Date(y, m - 1 + by, 1); setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`); };
  return (
    <div className={card}>
      <div className="mb-3 flex items-center gap-2">
        <CalendarDays size={18} className="text-blue-600" />
        <h2 className="flex-1 text-[16px] font-extrabold text-[#101b69]">{new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2>
        <button type="button" onClick={() => setMonth(today.slice(0, 7))} className="rounded-md border border-blue-200 px-3 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50">Today</button>
        <button type="button" aria-label="Previous month" onClick={() => shift(-1)} className="rounded p-1 hover:bg-blue-50"><ChevronLeft size={16} /></button>
        <button type="button" aria-label="Next month" onClick={() => shift(1)} className="rounded p-1 hover:bg-blue-50"><ChevronRight size={16} /></button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-[12px]">
        {WD.map((d) => <span key={d} className="py-1 font-semibold text-slate-500">{d}</span>)}
        {cells.map((d, i) => d === null ? <span key={i} /> : (
          <button key={i} type="button" onClick={() => nav("/teacher/calendar")} className="mx-auto flex h-9 w-9 flex-col items-center justify-center rounded-full hover:bg-blue-50" title={marks(d).map((e) => e.title).join(", ")}>
            <span className={`grid h-7 w-7 place-items-center rounded-full ${key(d) === today ? "bg-[#0875fb] font-bold text-white" : "text-[#17245e]"}`}>{d}</span>
            <span className="-mt-0.5 flex h-1.5 gap-0.5">{marks(d).slice(0, 3).map((e, k) => <span key={k} className={`h-1 w-1 rounded-full ${DOT[e.category] ?? "bg-blue-500"}`} />)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Kpi({ icon, tone, value, label, sub, subTone }: { icon: ReactNode; tone: string; value: ReactNode; label: string; sub?: string; subTone?: string }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-[#d8e9fb] bg-white p-4">
      <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${tone}`}>{icon}</span>
      <div className="min-w-0"><div className="text-[12px] font-semibold text-[#17245e]">{label}</div><div className="text-[26px] font-extrabold leading-tight text-[#101b69]">{value}</div>{sub && <div className={`truncate text-[11px] ${subTone ?? "text-slate-500"}`}>{sub}</div>}</div>
    </div>
  );
}

function Body({ onError }: { onError: (m: string) => void }) {
  const nav = useNavigate();
  const [h, setH] = useState<TcHome | null>(null);
  useEffect(() => { api.teacher.home().then(setH).catch((e) => onError(errText(e))); }, [onError]);
  if (!h) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const initials = (h.name ?? "T").split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const short = (l: string) => l.replace("Grade ", "").replace(" – ", "");
  const pct = h.attendanceTotal > 0 ? Math.round((h.attendanceMarked * 100) / h.attendanceTotal) : null;
  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
      <div className="min-w-0 space-y-4">
        <div className="flex items-center gap-5 rounded-xl bg-gradient-to-r from-[#0f2a8f] via-[#1d4ed8] to-[#38a0f8] p-6 text-white">
          <span className="grid h-24 w-24 shrink-0 place-items-center rounded-full border-4 border-white/80 bg-white/20 text-[30px] font-extrabold">{initials}</span>
          <div className="min-w-0">
            <h2 className="text-[28px] font-extrabold leading-tight">Welcome, {h.name}!</h2>
            <p className="text-[14px] text-white/90">Inspire. Educate. Empower.</p>
            <p className="mt-3 text-[13px] font-semibold text-white/95">{h.designation ?? "Teacher"}{h.classes.length > 0 && <>  |  Classes: {h.classes.map((c) => short(c.label)).join(", ")}</>}{h.yearName && <>  |  Academic Year: {h.yearName}</>}</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
          <Kpi icon={<House size={20} />} tone="bg-blue-100 text-blue-600" value={h.sections} label="My Classes" sub={h.classes.map((c) => short(c.label)).join(", ") || "—"} />
          <Kpi icon={<Users size={20} />} tone="bg-orange-100 text-orange-600" value={h.students} label="Total Students" sub={h.classes.map((c) => `${short(c.label)}: ${c.students}`).join("  ") || "—"} />
          <Kpi icon={<CalendarCheck2 size={20} />} tone="bg-sky-100 text-sky-600" value={h.periodsToday} label="Today's Classes" sub={`${h.periodsDone} completed`} subTone="text-emerald-600" />
          <Kpi icon={<BookOpenCheck size={20} />} tone="bg-orange-100 text-orange-600" value={h.toGrade} label="Pending Assignments" sub="to grade" subTone="text-orange-600" />
          <Kpi icon={<ClipboardList size={20} />} tone="bg-emerald-100 text-emerald-600" value={h.attendanceTotal > 0 ? `${h.attendanceMarked}/${h.attendanceTotal}` : "—"} label="Attendance Today" sub={pct === null ? "no class of yours" : `${pct}%`} subTone="text-emerald-600" />
          <Kpi icon={<MessageSquare size={20} />} tone="bg-violet-100 text-violet-600" value={h.messagesSent} label="Messages Sent" sub="last 30 days" />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <div className={card}>
            <div className="mb-1 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#101b69]"><CalendarDays size={17} className="text-blue-600" />Today's Schedule</h2><button type="button" onClick={() => nav("/teacher/timetable")} className="text-[12px] font-semibold text-blue-600 hover:underline">View Full Timetable</button></div>
            <p className="mb-2 text-[12px] text-slate-500">{new Date(h.today + "T00:00").toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" })}</p>
            {h.schedule.length === 0 ? <p className="py-8 text-center text-[13px] text-slate-500">No periods scheduled today.</p> : (
              <ul className="divide-y divide-[#e3eefc]">
                {h.schedule.map((p, i) => { const st = STATUS[p.status] ?? STATUS.UPCOMING; return (
                  <li key={i} className="flex items-center gap-3 py-2.5">
                    <span className={`h-9 w-1 shrink-0 rounded ${st[2]}`} />
                    <span className="w-[104px] shrink-0 text-[12px] text-[#17245e]">{t12(p.start)} – {t12(p.end)}</span>
                    <span className="min-w-0 flex-1 text-[13px] font-bold text-[#101b69]">{p.subject}<span className="block text-[11px] font-normal text-slate-500">{p.sectionLabel}{p.room ? ` · Room ${p.room}` : ""}</span></span>
                    <span className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${st[1]}`}>{st[0]}</span>
                  </li>
                ); })}
              </ul>
            )}
          </div>
          <div className={card}>
            <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#101b69]"><ClipboardList size={17} className="text-blue-600" />Pending Tasks</h2><button type="button" onClick={() => nav("/teacher/assignments")} className="text-[12px] font-semibold text-blue-600 hover:underline">View All</button></div>
            {h.todo.length === 0 ? <p className="py-8 text-center text-[13px] text-slate-500">You're all caught up.</p> : (
              <ul className="space-y-2">{h.todo.map((t, i) => { const [Icon, tone] = TODO_ICON[t.kind] ?? [ClipboardList, "bg-blue-100 text-blue-600"]; return (
                <li key={i}><button type="button" onClick={() => nav(t.link)} className="flex w-full items-center gap-3 rounded-lg border border-[#e3eefc] px-3 py-2.5 text-left hover:bg-blue-50">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${tone}`}><Icon size={17} /></span>
                  <span className="min-w-0 flex-1 text-[13px] font-bold text-[#101b69]">{t.title}<span className="block text-[11px] font-normal text-slate-500">{t.detail}</span></span>
                  <span className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-semibold ${TAG[t.tag] ?? "bg-slate-100 text-slate-600"}`}>{t.tag}</span>
                </button></li>
              ); })}</ul>
            )}
          </div>
        </div>
      </div>
      <div className="space-y-4">
        <MiniCalendar today={h.today} onError={onError} />
        <div className={card}>
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[16px] font-extrabold text-[#101b69]"><UserRound size={17} className="text-blue-600" />Upcoming Events</h2><button type="button" onClick={() => nav("/teacher/calendar")} className="text-[12px] font-semibold text-blue-600 hover:underline">View All</button></div>
          {h.events.length === 0 ? <p className="text-[13px] text-slate-500">Nothing coming up.</p> : (
            <ul className="space-y-2.5">{h.events.map((e) => <li key={e.id} className="flex items-start gap-3 text-[13px]"><span className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-sm ${DOT[e.category] ?? "bg-blue-500"}`} /><span className="w-14 shrink-0 text-[12px] font-semibold text-[#17245e]">{shortDay(e.date).slice(0, 6)}</span><span className="min-w-0 flex-1 text-[#17245e]">{e.title}{e.location ? <span className="block text-[11px] text-slate-500">{e.location}</span> : null}</span></li>)}</ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default function TeacherHome() {
  return <TeacherPage title="" icon={<House size={26} />} needsLink={false}>{(c) => (c.opts.linked ? <Body onError={c.onError} /> : <Notice tone="info">We couldn't link your login to a staff record. Ask your school administrator to check your staff profile.</Notice>)}</TeacherPage>;
}
