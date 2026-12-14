import { useNavigate, useLocation } from "react-router-dom";
import { Chip } from "./StudentShared";
import type { TtCal } from "../../services/api";

const PALETTE = ["bg-blue-100 text-blue-900", "bg-rose-100 text-rose-900", "bg-emerald-100 text-emerald-900", "bg-violet-100 text-violet-900", "bg-amber-100 text-amber-900", "bg-fuchsia-100 text-fuchsia-900", "bg-teal-100 text-teal-900", "bg-cyan-100 text-cyan-900"];
const DOTS = ["bg-blue-300", "bg-rose-300", "bg-emerald-300", "bg-violet-300", "bg-amber-300", "bg-fuchsia-300", "bg-teal-300", "bg-cyan-300"];
const hash = (s: string) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h % PALETTE.length; };
export const subjectTone = (name: string) => PALETTE[hash(name)];
export const subjectDot = (name: string) => DOTS[hash(name)];

export const KIND_TONE: Record<TtCal["kind"], string> = {
  CLASS: "bg-blue-50 text-blue-800", HOMEWORK: "bg-emerald-50 text-emerald-800", ASSIGNMENT: "bg-pink-50 text-pink-800", EXAM: "bg-rose-50 text-rose-800",
  EVENT: "bg-violet-50 text-violet-800", HOLIDAY: "bg-amber-50 text-amber-800", MEETING: "bg-orange-50 text-orange-800",
};
export const KIND_LABEL: Record<TtCal["kind"], string> = { CLASS: "Class", HOMEWORK: "Homework", ASSIGNMENT: "Assignment", EXAM: "Exam", EVENT: "Event", HOLIDAY: "Holiday", MEETING: "Meeting" };

const TABS = [["Overview", "/student/timetable"], ["Subjects", "/student/timetable/subjects"], ["Timetable", "/student/timetable/full"], ["Homework Calendar", "/student/timetable/homework"], ["Exam Schedule", "/student/timetable/exams"]] as const;

/** The tab strip at the top of every Timetable page. */
export function TtTabs() {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const active = (p: string) => (p === "/student/timetable" ? pathname === p : pathname.startsWith(p));
  return (
    <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-5">
      {TABS.map(([label, path]) => <button key={path} type="button" onClick={() => nav(path)} className={`rounded-lg border px-3 py-2.5 text-[13px] font-semibold transition ${active(path) ? "border-blue-400 bg-blue-50 text-blue-700 shadow-[0_2px_0_0_#60a5fa]" : "border-[#d8e9fb] bg-white text-[#17245e] hover:bg-blue-50/50"}`}>{label}</button>)}
    </div>
  );
}

export const when = (date: string) => {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  const d = new Date(`${date}T00:00:00`);
  const n = Math.round((d.getTime() - t.getTime()) / 86400000);
  return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n < 0 ? `${-n} day${n === -1 ? "" : "s"} ago` : `In ${n} days`;
};
export const dueChip = (date: string) => { const w = when(date); return <Chip s={w === "Today" || w === "Tomorrow" ? "OVERDUE" : "UPCOMING"} label={w === "Today" ? "Due Today" : w === "Tomorrow" ? "Due Tomorrow" : w} />; };
export const dayBox = (date: string) => { const d = new Date(`${date}T00:00:00`); return <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-slate-50 text-center leading-none"><b className="text-[15px] text-[#101b69]">{d.getDate()}</b><span className="text-[9px] font-semibold uppercase text-slate-500">{d.toLocaleDateString("en-IN", { month: "short" })}</span></span>; };
