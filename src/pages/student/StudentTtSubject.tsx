import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarDays, Download, ExternalLink, MessageSquare } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../../services/api";
import type { TtRes, TtSubjDetail } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { Chip, StudentPage, TabBar, card, pretty, saveBlob } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { dueChip } from "./StudentTtShared";

const TABS = ["Overview", "Learning Resources", "Homework & Assignments", "Exams & Assessments", "Progress"] as const;

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const { id } = useParams();
  const [d, setD] = useState<TtSubjDetail | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  useEffect(() => { setD(null); api.student.ttSubject(cid, Number(id)).then(setD).catch((e) => onError(errText(e))); }, [cid, id, onError]);
  if (!d) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const open = (r: TtRes) => { if (r.link) window.open(r.link, "_blank", "noopener"); else if (r.fileId) api.student.ttResource(cid, r.id).then((b) => saveBlob(b, r.fileName ?? r.title)).catch((e) => onError(errText(e))); };
  const stats = [["Average score", d.avgPct === null ? "—" : `${d.avgPct}%`], ["Pending assignments", String(d.pendingWork)], ["Upcoming exams", String(d.upcomingExams)], ["Periods per week", String(d.subj.periodsPerWeek)]];
  return (
    <div className="space-y-4 text-[13px]">
      <p className="text-[12px] text-slate-500"><button type="button" className="text-blue-600" onClick={() => nav("/student/timetable")}>Timetable</button> › <button type="button" className="text-blue-600" onClick={() => nav("/student/timetable/subjects")}>Subjects</button> › <b className="text-[#101b69]">{d.subj.name}</b></p>
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr_1fr]">
        <div className={card}><div className="flex flex-wrap items-center gap-2"><h1 className="text-[22px] font-extrabold text-[#101b69]">{d.subj.name}</h1><span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">{d.subj.type} Subject</span></div>
          <p className="mt-2 text-slate-600">{d.subj.code ? `Subject Code: ${d.subj.code} · ` : ""}{d.info.classLabel}{d.info.yearName ? ` · ${d.info.yearName}` : ""}{d.info.termName ? ` · ${d.info.termName}` : ""}</p></div>
        <div className={card}><p className="text-[11px] font-semibold uppercase text-slate-500">Teacher</p>{d.teacher ? <><p className="mt-1 font-extrabold text-[#101b69]">{d.teacher.name}</p>{d.teacher.email && <p className="text-[12px] text-slate-600">{d.teacher.email}</p>}<button type="button" onClick={() => nav("/student/messages")} className="mt-2 flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-1.5 font-semibold text-blue-700"><MessageSquare size={13} />Message</button></> : <p className="mt-1 text-slate-500">Not assigned yet.</p>}</div>
        <div className={card}><p className="text-[11px] font-semibold uppercase text-slate-500">Next class</p>{d.next ? <><p className="mt-1 font-extrabold text-[#101b69]">{pretty(d.next.date)}</p><p>{d.next.start} - {d.next.end}</p><p className="text-slate-500">{d.next.room ? `Room: ${d.next.room}` : ""}</p></> : <p className="mt-1 text-slate-500">No class coming up.</p>}</div>
      </div>
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      {tab === "Overview" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([k, v]) => <div key={k} className="rounded-xl border border-[#d8e9fb] bg-white p-4"><p className="text-[11px] font-semibold uppercase text-slate-500">{k}</p><p className="mt-1 text-[22px] font-extrabold text-[#101b69]">{v}</p></div>)}</div>
          <div className="grid gap-4 xl:grid-cols-2">
            <div className={card}><h2 className="mb-3 text-[15px] font-extrabold text-[#101b69]">Class Schedule</h2>{d.schedule.length === 0 ? <p className="text-slate-500">Not scheduled yet.</p> : <table className="w-full text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-1.5">Day</th><th>Period</th><th>Time</th><th>Room</th></tr></thead><tbody className="divide-y divide-slate-100">{d.schedule.map((s, i) => <tr key={i}><td className="py-1.5">{s.day}</td><td>{s.period}</td><td>{s.start} - {s.end}</td><td>{s.room || "—"}</td></tr>)}</tbody></table>}<button type="button" onClick={() => nav("/student/timetable/full")} className="mt-3 flex items-center gap-1.5 font-semibold text-blue-600"><CalendarDays size={13} />View full timetable</button></div>
            <div className={card}><h2 className="mb-3 text-[15px] font-extrabold text-[#101b69]">Upcoming Tasks</h2>{(() => { const t = [...d.work.filter((w) => w.status === "PENDING" || w.status === "OVERDUE").map((w) => ({ k: `w${w.kind}${w.id}`, title: w.title, sub: w.kind === "HOMEWORK" ? "Homework" : "Assignment", date: w.dueDate })), ...d.exams.filter((e) => !e.past).map((e) => ({ k: `e${e.examId}`, title: e.exam, sub: "Exam", date: e.date }))].sort((a, b) => a.date.localeCompare(b.date)); return t.length === 0 ? <p className="text-slate-500">Nothing pending.</p> : <ul className="space-y-2">{t.slice(0, 6).map((x) => <li key={x.k} className="flex items-center justify-between gap-2 rounded-lg border border-[#e3eefb] p-2"><span className="min-w-0"><span className="block truncate font-bold text-[#101b69]">{x.title}</span><span className="text-[11px] text-slate-500">{x.sub} · {pretty(x.date)}</span></span>{dueChip(x.date)}</li>)}</ul>; })()}</div>
          </div>
        </>
      )}
      {tab === "Learning Resources" && (
        <div className={`${card} overflow-x-auto`}>{d.resources.length === 0 ? <p className="text-slate-500">Your teacher hasn't shared any resources for this subject yet.</p> : (
          <table className="w-full min-w-[520px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Title</th><th>Topic</th><th>Type</th><th>Shared by</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">{d.resources.map((r) => <tr key={r.id}><td className="py-2 font-bold text-[#101b69]">{r.title}</td><td>{r.topic ?? "—"}</td><td>{r.type}</td><td>{r.teacher ?? "—"}</td><td className="text-right"><button type="button" onClick={() => open(r)} className="inline-flex items-center gap-1 rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">{r.link ? <><ExternalLink size={12} />Open</> : <><Download size={12} />Download</>}</button></td></tr>)}</tbody></table>
        )}</div>
      )}
      {tab === "Homework & Assignments" && (
        <div className={`${card} overflow-x-auto`}>{d.work.length === 0 ? <p className="text-slate-500">No homework or assignments for this subject.</p> : (
          <table className="w-full min-w-[520px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Title</th><th>Type</th><th>Due</th><th>Marks</th><th>Status</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{d.work.map((w) => <tr key={`${w.kind}${w.id}`}><td className="py-2 font-bold text-[#101b69]">{w.title}</td><td>{w.kind === "HOMEWORK" ? "Homework" : "Assignment"}</td><td>{pretty(w.dueDate)}</td><td>{w.marks !== null ? `${w.marks}/${w.maxMarks ?? "—"}` : w.maxMarks ?? "—"}</td><td><Chip s={w.status} /></td></tr>)}</tbody></table>
        )}</div>
      )}
      {tab === "Exams & Assessments" && (
        <div className={`${card} overflow-x-auto`}>{d.exams.length === 0 ? <p className="text-slate-500">No exams are scheduled for this subject.</p> : (
          <table className="w-full min-w-[520px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Date</th><th>Exam</th><th>Time</th><th>Max marks</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">{d.exams.map((e) => <tr key={`${e.examId}`} className={e.past ? "text-slate-500" : ""}><td className="py-2 font-semibold">{pretty(e.date)}</td><td>{e.exam}</td><td>{e.start ? `${e.start}${e.end ? ` - ${e.end}` : ""}` : "—"}</td><td>{e.maxMarks}</td><td className="text-right"><button type="button" onClick={() => nav(`/student/timetable/exams/${e.examId}/${e.subjectId}`)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td></tr>)}</tbody></table>
        )}</div>
      )}
      {tab === "Progress" && (
        <div className={card}>{d.progress.length === 0 ? <p className="text-slate-500">Results appear here once the school approves them.</p> : (
          <div className="h-[260px]"><ResponsiveContainer width="100%" height="100%"><LineChart data={d.progress}><CartesianGrid strokeDasharray="3 3" stroke="#e3eefb" /><XAxis dataKey="exam" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} /><Tooltip /><Line type="monotone" dataKey="percent" stroke="#0875fb" strokeWidth={2} dot /></LineChart></ResponsiveContainer></div>
        )}</div>
      )}
    </div>
  );
}
export default function StudentTtSubject() { return <StudentPage title="Subject" icon={<CalendarDays size={20} />} bare>{(c) => <Body {...c} />}</StudentPage>; }
