import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Printer } from "lucide-react";
import { api } from "../../services/api";
import type { RsCard } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, card } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { GradeDonut, gradeTone, pc } from "./StudentResShared";

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const { term } = useParams();
  const [d, setD] = useState<RsCard | null>(null);
  useEffect(() => { api.student.rsCard(cid, Number(term)).then(setD).catch((e) => onError(errText(e))); }, [cid, term, onError]);
  if (!d) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const kpi = [
    ["Overall Percentage", pc(d.totals.pct), d.delta === null ? "" : `${d.delta >= 0 ? "▲" : "▼"} ${Math.abs(d.delta)}% vs previous term`],
    ["Overall Grade", d.totals.grade ?? "—", ""],
    ["Total Marks", String(d.totals.obtained), `out of ${d.totals.max}`],
    ["Class Rank", d.rank ? `${d.rank} / ${d.classSize}` : "—", d.rankDelta === null ? "" : d.rankDelta > 0 ? `▲ Improved by ${d.rankDelta} rank${d.rankDelta === 1 ? "" : "s"}` : d.rankDelta < 0 ? `▼ Dropped ${-d.rankDelta} rank${d.rankDelta === -1 ? "" : "s"}` : "Same rank"],
    [`Attendance (${d.termName ?? "Term"})`, d.attendance ? pc(d.attendance.pct) : "—", d.attendance ? `${d.attendance.presentDays} / ${d.attendance.totalDays} days` : ""],
  ];
  return (
    <div className="space-y-4 text-[13px]">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden"><p className="text-[12px] text-slate-500"><button type="button" onClick={() => nav("/student/results")} className="text-blue-600">Exams & Results</button> › Report Cards › {d.termName} › <b className="text-[#101b69]">View Report Card</b></p>
        <div className="flex gap-2"><button type="button" onClick={() => window.print()} className="rounded-lg bg-[#0875fb] px-4 py-2 font-semibold text-white">Download PDF</button><button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 rounded-lg border border-blue-300 px-4 py-2 font-semibold text-blue-700"><Printer size={14} />Print</button></div></div>
      <p className="hidden text-[11px] text-slate-500 print:block">Generated on {d.generatedOn}</p>
      <div className={`${card} flex flex-wrap items-center gap-4`}><div className="flex-1"><h1 className="text-[22px] font-extrabold text-[#101b69]">{d.termName} Report Card</h1><p className="text-slate-600">{d.child.name} · Academic Year {d.yearName ?? "—"} · {d.classLabel}{d.admissionNo ? ` · Adm. No ${d.admissionNo}` : ""}{d.classTeacher ? ` · Class Teacher: ${d.classTeacher}` : ""}</p></div>{d.published && <span className={`rounded-lg px-4 py-2 font-semibold ${d.passed ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>{d.passed ? "Passed all subjects" : "Some subjects need improvement"}</span>}</div>
      {!d.published ? <div className={`${card} text-slate-600`}>No approved results for this term yet.</div> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{kpi.map(([k, v, s]) => <div key={k} className="rounded-xl border border-[#d8e9fb] bg-white p-4"><p className="text-[12px] text-slate-600">{k}</p><p className="text-[24px] font-extrabold text-[#101b69]">{v}</p><p className={`text-[11px] ${s.startsWith("▼") ? "text-rose-600" : "text-emerald-600"}`}>{s}</p></div>)}</div>
          <div className="grid gap-4 xl:grid-cols-[1.7fr_1fr]">
            <div className={`${card} overflow-x-auto`}><h2 className="mb-3 font-extrabold text-[#101b69]">Subject-wise Results</h2><table className="w-full min-w-[640px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">#</th><th>Subject</th><th>Max</th><th>Obtained</th><th>%</th><th>Grade</th><th>Class Avg</th><th>Remarks</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{d.rows.map((r, i) => <tr key={r.subjectId}><td className="py-2">{i + 1}</td><td className="font-bold text-[#101b69]">{r.subject}</td><td>{r.max}</td><td>{r.obtained}</td><td>{pc(r.pct)}</td><td className={`font-bold ${gradeTone(r.grade)}`}>{r.grade ?? "—"}</td><td>{pc(r.classAvg)}</td><td className="text-slate-600">{r.remark}</td></tr>)}
                <tr className="bg-blue-50/50 font-extrabold"><td /><td className="py-2">Total</td><td>{d.totals.max}</td><td>{d.totals.obtained}</td><td>{pc(d.totals.pct)}</td><td>{d.totals.grade}</td><td /><td /></tr></tbody></table></div>
            <div className="space-y-4">
              <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Grade Distribution</h2><GradeDonut dist={d.dist} /></div>
              <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Subject-wise Performance</h2><div className="space-y-1.5">{d.rows.map((r) => <div key={r.subjectId} className="flex items-center gap-2 text-[11px]"><span className="w-24 truncate">{r.subject}</span><div className="relative h-3 flex-1 rounded bg-slate-100"><div className="absolute inset-y-0 left-0 rounded bg-blue-500" style={{ width: `${r.pct ?? 0}%` }} />{r.classAvg !== null && <div className="absolute inset-y-0 w-0.5 bg-orange-500" style={{ left: `${r.classAvg}%` }} title={`Class average ${r.classAvg}%`} />}</div><b className="w-9 text-right">{r.pct}%</b></div>)}<p className="pt-1 text-[10px] text-slate-500">Blue = {d.child.name}; orange mark = class average.</p></div></div>
            </div>
          </div>
          <div className="grid gap-4 xl:grid-cols-3">
            <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Performance Summary</h2><p className="text-slate-700">{d.summary}</p><p className="mt-2 text-[11px] text-slate-500">Generated automatically from the approved marks.</p></div>
            <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Strengths</h2>{d.strengths.length === 0 ? <p className="text-slate-500">—</p> : <ul className="space-y-1.5">{d.strengths.map((s) => <li key={s} className="flex gap-2"><span className="text-emerald-500">✔</span>{s}</li>)}</ul>}</div>
            <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Areas for Improvement</h2>{d.improvements.length === 0 ? <p className="text-slate-500">Nothing to flag — keep it up!</p> : <ul className="space-y-1.5">{d.improvements.map((s) => <li key={s} className="flex gap-2"><span className="text-orange-500">›</span>{s}</li>)}</ul>}</div>
          </div>
        </>
      )}
    </div>
  );
}
export default function StudentReportCard() { return <StudentPage title="Report Card" icon={<Printer size={20} />} bare>{(c) => <Body {...c} />}</StudentPage>; }
