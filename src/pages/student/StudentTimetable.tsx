import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpen, CalendarDays, CalendarCheck, ClipboardList, Clock3, GraduationCap, NotebookPen } from "lucide-react";
import { api } from "../../services/api";
import type { SpWork, TtOverview, TtWeek } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { Chip, StudentPage, card, pretty } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { KIND_LABEL, TtTabs, dayBox, dueChip, subjectTone, when } from "./StudentTtShared";

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const [o, setO] = useState<TtOverview | null>(null);
  const [wk, setWk] = useState<TtWeek | null>(null);
  const [hw, setHw] = useState<SpWork[]>([]);
  const [exTab, setExTab] = useState<"up" | "past">("up");
  useEffect(() => {
    setO(null);
    api.student.ttOverview(cid).then(setO).catch((e) => onError(errText(e)));
    api.student.ttWeek(cid).then(setWk).catch(() => undefined);
    api.student.work(cid, "PENDING").then((x) => setHw(x.items)).catch(() => undefined);
  }, [cid, onError]);
  if (!o) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const kpi = [
    { label: "Subjects", value: String(o.subjects), sub: `Core: ${o.core} · Electives: ${o.elective}`, icon: BookOpen, to: "/student/timetable/subjects" },
    { label: "Classes per Week", value: String(o.classesPerWeek), sub: o.maxPerDay ? `up to ${o.maxPerDay} per day` : "Not published yet", icon: CalendarDays, to: "/student/timetable/full" },
    { label: "Homework Pending", value: String(o.homeworkPending), sub: o.homeworkDueTomorrow ? `${o.homeworkDueTomorrow} due tomorrow` : "None due tomorrow", icon: NotebookPen, to: "/student/timetable/homework" },
    { label: "Upcoming Exams", value: String(o.upcomingExams), sub: o.nextExamDate ? `Next: ${pretty(o.nextExamDate)}` : "None scheduled", icon: ClipboardList, to: "/student/timetable/exams" },
    { label: "Next Class", value: o.next?.subject ?? "—", sub: o.next ? `${when(o.next.date)} · ${o.next.start} - ${o.next.end}` : "No class coming up", icon: Clock3, to: "/student/timetable/full" },
    { label: "Today's Schedule", value: o.classesTotal ? `${o.classesDone} / ${o.classesTotal}` : "—", sub: o.classesTotal ? "classes completed" : "No classes today", icon: CalendarCheck, to: "/student/timetable/full" },
  ];
  const exams = exTab === "up" ? o.examsUpcoming : o.examsPast;
  const grid = wk && wk.published ? wk : null;
  const weekSlots = grid ? grid.slots.filter((s) => grid.cells.some((c) => c.slotId === s.id)) : [];
  return (
    <div className="space-y-4 text-[13px]">
      <TtTabs />
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
        {kpi.map(({ label, value, sub, icon: Icon, to }) => (
          <button key={label} type="button" onClick={() => nav(to)} className="rounded-xl border border-[#d8e9fb] bg-white p-4 text-left transition hover:border-blue-300">
            <div className="flex items-center justify-between text-slate-500"><span className="text-[12px] font-semibold">{label}</span><Icon size={16} className="text-blue-500" /></div>
            <p className="mt-1 truncate text-[20px] font-extrabold text-[#101b69]">{value}</p><p className="truncate text-[11px] text-slate-500">{sub}</p>
          </button>
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className={`${card} overflow-x-auto`}>
          <div className="mb-3 flex items-center justify-between"><div><h2 className="text-[15px] font-extrabold text-[#101b69]">Today's Schedule</h2><p className="text-[12px] text-slate-500">{new Date(`${o.today_date}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", weekday: "long" })}</p></div><button type="button" onClick={() => nav("/student/timetable/full")} className="text-[12px] font-semibold text-blue-600">View Full Timetable →</button></div>
          {o.today.length === 0 ? <p className="text-slate-500">No classes today.</p> : (
            <table className="w-full min-w-[520px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Period</th><th>Time</th><th>Subject</th><th>Teacher</th><th>Room</th><th>Status</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{o.today.map((p, i) => <tr key={i}><td className="py-2">{p.name}</td><td className="font-semibold">{p.start} - {p.end}</td><td className="font-bold text-[#101b69]">{p.subject}</td><td>{p.teacher ?? "—"}</td><td>{p.room || "—"}</td><td><Chip s={p.status} label={p.status === "ONGOING" ? "In Progress" : undefined} /></td></tr>)}</tbody></table>
          )}
        </div>
        <div className={card}>
          <div className="mb-3 flex items-center justify-between"><div><h2 className="text-[15px] font-extrabold text-[#101b69]">Upcoming Events</h2><p className="text-[12px] text-slate-500">Next 7 days</p></div><button type="button" onClick={() => nav("/student/calendar")} className="text-[12px] font-semibold text-blue-600">View Calendar →</button></div>
          {o.events.length === 0 ? <p className="text-slate-500">Nothing in the next 7 days.</p> : <ul className="space-y-2">{o.events.map((e, i) => <li key={i} className="flex items-center gap-3 rounded-lg border border-[#e3eefb] p-2">{dayBox(e.date)}<span className="min-w-0 flex-1"><span className="block truncate font-bold text-[#101b69]">{e.title}</span><span className="block truncate text-[11px] text-slate-500">{KIND_LABEL[e.kind]}{e.subject ? ` · ${e.subject}` : ""}</span></span><span className="shrink-0 text-[11px] font-semibold text-slate-600">{when(e.date)}</span></li>)}</ul>}
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <div className={`${card} overflow-x-auto`}>
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[15px] font-extrabold text-[#101b69]"><GraduationCap size={16} className="text-violet-600" />Subjects</h2><button type="button" onClick={() => nav("/student/timetable/subjects")} className="text-[12px] font-semibold text-blue-600">View all</button></div>
          {o.subjectRows.length === 0 ? <p className="text-slate-500">No subjects are assigned to this class yet.</p> : (
            <table className="w-full min-w-[420px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Subject</th><th>Teacher</th><th>Code</th><th /></tr></thead>
              <tbody className="divide-y divide-slate-100">{o.subjectRows.slice(0, 8).map((s) => <tr key={s.id}><td className="py-2 font-bold text-[#101b69]">{s.name}</td><td>{s.teachers || "—"}</td><td>{s.code || "—"}</td><td className="text-right"><button type="button" onClick={() => nav(`/student/timetable/subjects/${s.id}`)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td></tr>)}</tbody></table>
          )}
        </div>
        <div className={`${card} overflow-x-auto`}>
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[15px] font-extrabold text-[#101b69]"><CalendarDays size={16} className="text-emerald-600" />This week</h2><button type="button" onClick={() => nav("/student/timetable/full")} className="text-[12px] font-semibold text-blue-600">Full timetable</button></div>
          {!grid ? <p className="text-slate-500">The timetable for this class isn't published yet.</p> : (
            <table className="w-full min-w-[460px] border-separate border-spacing-1 text-center text-[11px]"><thead><tr><th className="text-slate-500">Time</th>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].slice(0, grid.days.some((d) => d.dow === 6 && grid.cells.some((c) => c.dow === 6)) ? 6 : 5).map((d) => <th key={d} className="text-slate-500">{d}</th>)}</tr></thead>
              <tbody>{weekSlots.map((s) => <tr key={s.id}><td className="whitespace-nowrap text-left text-[10px] text-slate-500">{s.start}</td>{[1, 2, 3, 4, 5, 6].slice(0, grid.cells.some((c) => c.dow === 6) ? 6 : 5).map((d) => { const c = grid.cells.find((x) => x.slotId === s.id && x.dow === d); return <td key={d} className={`rounded px-1 py-1.5 font-semibold ${c ? subjectTone(c.subject) : "bg-slate-50 text-slate-300"}`}>{c ? c.subject.slice(0, 5) : "—"}</td>; })}</tr>)}</tbody></table>
          )}
        </div>
        <div className={card}>
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[15px] font-extrabold text-[#101b69]"><NotebookPen size={16} className="text-amber-600" />Homework</h2><button type="button" onClick={() => nav("/student/timetable/homework")} className="text-[12px] font-semibold text-blue-600">View all</button></div>
          {hw.length === 0 ? <p className="text-slate-500">No pending homework or assignments.</p> : <ul className="space-y-2">{hw.slice(0, 5).map((w) => <li key={`${w.kind}${w.id}`} className="flex items-center gap-3 rounded-lg border border-[#e3eefb] p-2"><span className={`h-8 w-1.5 rounded ${subjectTone(w.subject).split(" ")[0]}`} /><span className="min-w-0 flex-1"><span className="block truncate font-bold text-[#101b69]">{w.title}</span><span className="block truncate text-[11px] text-slate-500">{w.subject} · {w.kind === "HOMEWORK" ? "Homework" : "Assignment"}</span></span>{dueChip(w.dueDate)}</li>)}</ul>}
        </div>
        <div className={`${card} overflow-x-auto`}>
          <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[15px] font-extrabold text-[#101b69]"><ClipboardList size={16} className="text-rose-600" />Exam Schedule</h2><div className="flex gap-1">{(["up", "past"] as const).map((t) => <button key={t} type="button" onClick={() => setExTab(t)} className={`rounded px-3 py-1 text-[12px] font-semibold ${exTab === t ? "bg-[#0875fb] text-white" : "bg-slate-50 text-slate-600"}`}>{t === "up" ? `Upcoming (${o.examsUpcoming.length})` : "Past"}</button>)}</div></div>
          {exams.length === 0 ? <p className="text-slate-500">{exTab === "up" ? "No upcoming exams." : "No past exams."}</p> : (
            <table className="w-full min-w-[420px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Date</th><th>Exam</th><th>Subject</th><th /></tr></thead>
              <tbody className="divide-y divide-slate-100">{exams.map((e) => <tr key={`${e.examId}-${e.subjectId}`}><td className="py-2 font-semibold">{pretty(e.date)}</td><td>{e.exam}</td><td>{e.subject}</td><td className="text-right"><button type="button" onClick={() => nav(`/student/timetable/exams/${e.examId}/${e.subjectId}`)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td></tr>)}</tbody></table>
          )}
        </div>
      </div>
    </div>
  );
}
export default function StudentTimetable() { return <StudentPage title="Timetable" icon={<CalendarDays size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
