import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CalendarDays, Clock3, Download, ExternalLink, MapPin, Tag } from "lucide-react";
import { api } from "../../services/api";
import type { TtExamDetail, TtRes } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { Chip, StudentPage, TabBar, card, pretty, saveBlob } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const TABS = ["Overview", "Study Materials", "Results"] as const;

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const { examId, subjectId } = useParams();
  const [d, setD] = useState<TtExamDetail | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  useEffect(() => { setD(null); api.student.ttExam(cid, Number(examId), Number(subjectId)).then(setD).catch((e) => onError(errText(e))); }, [cid, examId, subjectId, onError]);
  if (!d) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const e = d.exam;
  const open = (r: TtRes) => { if (r.link) window.open(r.link, "_blank", "noopener"); else if (r.fileId) api.student.ttResource(cid, r.id).then((b) => saveBlob(b, r.fileName ?? r.title)).catch((x) => onError(errText(x))); };
  const tiles = [[CalendarDays, "Date", pretty(e.date)], [Clock3, "Time", e.start ? `${e.start}${e.end ? ` - ${e.end}` : ""}` : "—"], [MapPin, "Venue", d.venue ?? "—"], [Tag, "Exam Type", e.type ?? "—"]] as const;
  const rows: [string, string][] = [["Exam", e.exam], ["Subject", e.subject], ["Class", d.info.classLabel], ["Academic Year", d.info.yearName ?? "—"], ["Term", d.info.termName ?? "—"], ["Maximum Marks", String(e.maxMarks)], ["Duration", d.hours ? `${d.hours} hours` : "—"], ["Subject Teacher", d.teacher?.name ?? "—"]];
  return (
    <div className="space-y-4 text-[13px]">
      <p className="text-[12px] text-slate-500"><button type="button" className="text-blue-600" onClick={() => nav("/student/timetable/exams")}>Exam Schedule</button> › <b className="text-[#101b69]">{e.subject} – {e.exam}</b></p>
      <div className={card}><div className="flex flex-wrap items-center gap-2"><h1 className="text-[20px] font-extrabold text-[#101b69]">{e.subject} – {e.exam}</h1><Chip s={e.past ? "COMPLETED" : "UPCOMING"} label={e.status} /></div><p className="mt-1 text-slate-600">{d.info.classLabel}{d.info.yearName ? ` · ${d.info.yearName}` : ""}{d.info.termName ? ` · ${d.info.termName}` : ""}</p></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{tiles.map(([Icon, k, v]) => <div key={k} className="flex items-center gap-3 rounded-xl border border-[#d8e9fb] bg-white p-4"><Icon size={20} className="text-blue-500" /><div><p className="text-[11px] font-semibold uppercase text-slate-500">{k}</p><p className="font-extrabold text-[#101b69]">{v}</p></div></div>)}</div>
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      {tab === "Overview" && <div className={card}><h2 className="mb-3 text-[15px] font-extrabold text-[#101b69]">Exam Information</h2><dl className="grid gap-x-8 gap-y-2 sm:grid-cols-2">{rows.map(([k, v]) => <div key={k} className="flex justify-between border-b border-slate-100 py-1.5"><dt className="text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>{d.teacher?.email && <p className="mt-3 text-[12px] text-slate-500">Questions? Contact {d.teacher.name} at {d.teacher.email}.</p>}</div>}
      {tab === "Study Materials" && <div className={`${card} overflow-x-auto`}>{d.resources.length === 0 ? <p className="text-slate-500">No study materials have been shared for this subject yet.</p> : <table className="w-full min-w-[480px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Title</th><th>Topic</th><th>Type</th><th /></tr></thead><tbody className="divide-y divide-slate-100">{d.resources.map((r) => <tr key={r.id}><td className="py-2 font-bold text-[#101b69]">{r.title}</td><td>{r.topic ?? "—"}</td><td>{r.type}</td><td className="text-right"><button type="button" onClick={() => open(r)} className="inline-flex items-center gap-1 rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">{r.link ? <><ExternalLink size={12} />Open</> : <><Download size={12} />Download</>}</button></td></tr>)}</tbody></table>}</div>}
      {tab === "Results" && <div className={card}><h2 className="mb-2 text-[15px] font-extrabold text-[#101b69]">Results & Performance</h2>{d.resultPublished ? <div className="flex flex-wrap gap-6"><div><p className="text-[11px] uppercase text-slate-500">Marks</p><p className="text-[22px] font-extrabold text-[#101b69]">{d.marks} / {e.maxMarks}</p></div><div><p className="text-[11px] uppercase text-slate-500">Percentage</p><p className="text-[22px] font-extrabold text-[#101b69]">{d.percent}%</p></div>{d.grade && <div><p className="text-[11px] uppercase text-slate-500">Grade</p><p className="text-[22px] font-extrabold text-emerald-700">{d.grade}</p></div>}</div> : <p className="text-slate-500">Results have not been published yet.</p>}</div>}
    </div>
  );
}
export default function StudentTtExam() { return <StudentPage title="Exam Details" icon={<CalendarDays size={20} />} bare>{(c) => <Body {...c} />}</StudentPage>; }
