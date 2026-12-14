import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ClipboardList } from "lucide-react";
import { api } from "../../services/api";
import type { RsCard, RsOverview, RsProgress, RsResults, RsTerm } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, TabBar, card } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { GradeDonut, Meter, TermPick, TrendChart, gradeTone, pc } from "./StudentResShared";

const TABS = ["Overview", "Results", "Report Cards", "Progress"] as const;
const Empty = ({ term }: { term: string | null }) => <div className={`${card} text-slate-600`}>{term ? `No approved results for ${term} yet.` : "No approved results yet."} They appear here as soon as the school publishes them.</div>;
const Delta = ({ v, unit, label }: { v: number | null; unit: string; label: string }) => (v === null ? null : <p className={`text-[11px] font-semibold ${v >= 0 ? "text-emerald-600" : "text-rose-600"}`}>{v >= 0 ? "▲" : "▼"} {Math.abs(v)}{unit} {label}</p>);

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [term, setTerm] = useState<number | null>(null);
  const [ov, setOv] = useState<RsOverview | null>(null);
  const [rs, setRs] = useState<RsResults | null>(null);
  const [pr, setPr] = useState<RsProgress | null>(null);
  const [cardData, setCard] = useState<RsCard | null>(null);
  const [subject, setSubject] = useState<number | null>(null);
  const [terms, setTerms] = useState<RsTerm[]>([]);
  const [year, setYear] = useState<string | null>(null);
  const [prev, setPrev] = useState<number | null>(null);

  useEffect(() => { api.student.rsOverview(cid, term).then((x) => { setOv(x); setTerms(x.terms); setYear(x.yearName); if (term === null && x.termId !== null) setTerm(x.termId); }).catch((e) => onError(errText(e))); }, [cid, term, onError]);
  useEffect(() => { if (tab === "Results") api.student.rsResults(cid, term).then(setRs).catch((e) => onError(errText(e))); }, [cid, tab, term, onError]);
  useEffect(() => { if (tab === "Report Cards") api.student.rsCard(cid, prev ?? term).then(setCard).catch((e) => onError(errText(e))); }, [cid, tab, term, prev, onError]);
  useEffect(() => { if (tab === "Progress") api.student.rsProgress(cid, term, subject).then(setPr).catch((e) => onError(errText(e))); }, [cid, tab, term, subject, onError]);

  return (
    <div className="space-y-4 text-[13px]">
      <div className="flex flex-wrap items-center gap-3"><div className="flex-1"><TabBar tabs={TABS} active={tab} onPick={setTab} /></div><TermPick terms={terms} value={term} onChange={(id) => { setTerm(id); setPrev(null); }} year={year} /></div>

      {tab === "Overview" && (!ov ? <p className="text-slate-500">Loading…</p> : !ov.published ? <Empty term={ov.termName} /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4"><p className="text-[12px] text-slate-600">Overall Percentage</p><p className="text-[26px] font-extrabold text-[#101b69]">{pc(ov.pct)}</p><Delta v={ov.delta} unit="%" label="vs previous term" /></div>
            <div className="rounded-xl border border-violet-100 bg-violet-50/50 p-4"><p className="text-[12px] text-slate-600">Overall Grade</p><p className={`text-[26px] font-extrabold ${gradeTone(ov.grade)}`}>{ov.grade ?? "—"}</p><p className="text-[11px] text-slate-500">{ov.gradeNote}</p></div>
            <div className="rounded-xl border border-orange-100 bg-orange-50/50 p-4"><p className="text-[12px] text-slate-600">Subjects</p><p className="text-[26px] font-extrabold text-[#101b69]">{ov.subjects}</p><p className="text-[11px] text-slate-500">{ov.passed} passed · {ov.distinctions} distinction{ov.distinctions === 1 ? "" : "s"}</p></div>
            <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-4"><p className="text-[12px] text-slate-600">Class Rank</p><p className="text-[26px] font-extrabold text-[#101b69]">{ov.rank ?? "—"}{ov.rank ? <span className="text-[16px] text-slate-500"> / {ov.classSize}</span> : null}</p><Delta v={ov.rankDelta} unit="" label={ov.rankDelta !== null && ov.rankDelta < 0 ? "ranks" : "ranks improved"} /></div>
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
            <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Term-wise Performance Trend</h2><TrendChart points={ov.trend} /></div>
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Grade Distribution ({ov.termName})</h2><GradeDonut dist={ov.dist} /></div>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Top Performing Subjects</h2>{ov.top.map((b) => <div key={b.name} className="mb-2 flex items-center gap-3"><span className="w-36 truncate font-semibold">{b.name}</span><b className="w-12">{pc(b.pct)}</b><Meter pct={b.pct} /></div>)}</div>
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Areas to Improve</h2>{ov.improve.map((b) => <div key={b.name} className="mb-2 flex items-center gap-3"><span className="w-36 truncate font-semibold">{b.name}</span><b className="w-12">{pc(b.pct)}</b><Meter pct={b.pct} tone="bg-amber-400" /></div>)}</div>
          </div>
        </>
      ))}

      {tab === "Results" && (!rs ? <p className="text-slate-500">Loading…</p> : !rs.published ? <Empty term={rs.termName} /> : (
        <div className={card}>
          <h2 className="font-extrabold text-[#101b69]">{rs.termName} Results</h2><p className="mb-3 text-slate-500">Your subject-wise marks and grades for the selected term.</p>
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">#</th><th>Subject</th><th>Maximum Marks</th><th>Marks Obtained</th><th>Percentage</th><th>Grade</th><th>Result</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{rs.rows.map((r, i) => <tr key={r.subjectId}><td className="py-2.5">{i + 1}</td><td className="font-bold text-[#101b69]">{r.subject}</td><td>{r.max}</td><td>{r.obtained}</td><td>{pc(r.pct)}</td><td className={`font-bold ${gradeTone(r.grade)}`}>{r.grade ?? "—"}</td><td><span className={`rounded px-2.5 py-0.5 text-[12px] font-semibold ${r.result === "Passed" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>{r.result}</span></td></tr>)}</tbody></table></div>
          <div className="mt-4 grid gap-3 rounded-xl bg-blue-50/50 p-4 sm:grid-cols-4">{[["Total Marks", rs.totals.max], ["Marks Obtained", rs.totals.obtained], ["Overall Percentage", pc(rs.totals.pct)], ["Overall Grade", rs.totals.grade ?? "—"]].map(([k, v]) => <div key={String(k)}><p className="text-[12px] text-slate-500">{k}</p><p className="text-[20px] font-extrabold text-[#101b69]">{v}</p></div>)}</div>
        </div>
      ))}

      {tab === "Report Cards" && (!cardData ? <p className="text-slate-500">Loading…</p> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cardData.terms.filter((t) => t.hasData).map((t) => <button key={t.id} type="button" onClick={() => setPrev(t.id)} className={`rounded-xl border p-4 text-left ${(prev ?? term) === t.id ? "border-blue-400 bg-blue-50" : "border-[#d8e9fb] bg-white"}`}><p className="font-bold text-[#101b69]">{t.name}</p><p className="text-[11px] text-slate-500">{t.start.slice(0, 4)} – {t.end.slice(0, 4)}</p><span className="mt-2 block rounded border border-blue-200 py-1 text-center font-semibold text-blue-700">View Report Card</span></button>)}</div>
          {!cardData.published ? <Empty term={cardData.termName} /> : (
            <div className={card}>
              <div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Report Card Preview - {cardData.termName} ({cardData.yearName})</h2><button type="button" onClick={() => nav(`/student/results/card/${cardData.termId}`)} className="rounded-lg bg-[#0875fb] px-4 py-2 font-semibold text-white">Open Full Report Card</button></div>
              <div className="grid gap-4 lg:grid-cols-[1fr_2fr]"><dl className="space-y-1.5 rounded-lg border border-[#e3eefb] p-3">{[["Name", cardData.child.name], ["Class", cardData.classLabel], ["Admission No.", cardData.admissionNo ?? "—"], ["Academic Year", cardData.yearName ?? "—"], ["Term", cardData.termName ?? "—"], ["Class Teacher", cardData.classTeacher ?? "—"]].map(([k, v]) => <div key={k} className="flex justify-between gap-2"><dt className="text-slate-500">{k}</dt><dd className="font-semibold">{v}</dd></div>)}</dl>
                <div className="overflow-x-auto"><table className="w-full min-w-[420px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-1.5">Subject</th><th>Max</th><th>Obtained</th><th>%</th><th>Grade</th></tr></thead><tbody className="divide-y divide-slate-100">{cardData.rows.map((r) => <tr key={r.subjectId}><td className="py-1.5">{r.subject}</td><td>{r.max}</td><td>{r.obtained}</td><td>{pc(r.pct)}</td><td className={`font-bold ${gradeTone(r.grade)}`}>{r.grade}</td></tr>)}<tr className="font-extrabold"><td className="py-1.5">Total</td><td>{cardData.totals.max}</td><td>{cardData.totals.obtained}</td><td>{pc(cardData.totals.pct)}</td><td>{cardData.totals.grade}</td></tr></tbody></table></div></div>
              {cardData.summary && <p className="mt-3 rounded-lg bg-violet-50 p-3 text-slate-700">{cardData.summary}</p>}
            </div>
          )}
        </>
      ))}

      {tab === "Progress" && (!pr ? <p className="text-slate-500">Loading…</p> : !pr.published ? <Empty term={null} /> : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Overall Progress</h2><TrendChart points={pr.overall} /></div>
            <div className={card}><div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Subject Progress</h2><select value={pr.subjectId ?? ""} onChange={(e) => setSubject(Number(e.target.value))} className="rounded border border-[#d8e9fb] px-2 py-1">{pr.subjects.map((s) => { const [n, id] = s.name.split("|"); return <option key={id} value={id}>{n}</option>; })}</select></div><TrendChart points={pr.subjectTrend} /></div>
          </div>
          <div className="grid gap-4 xl:grid-cols-[1fr_1.4fr]">
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Assessment-wise Progress{pr.subject ? ` (${pr.subject})` : ""}</h2>{pr.assessments.length === 0 ? <p className="text-slate-500">No assessments for this term.</p> : pr.assessments.map((b) => <div key={b.name} className="mb-2 flex items-center gap-3"><span className="w-40 truncate">{b.name}</span><Meter pct={b.pct} tone="bg-blue-500" /><b className="w-12 text-right">{pc(b.pct)}</b></div>)}</div>
            <div className={card}><h2 className="mb-1 font-extrabold text-[#101b69]">Comparative Performance</h2><p className="mb-3 flex gap-4 text-[11px] text-slate-600"><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-blue-500" />{cardData?.child.name ?? "You"}</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-sky-300" />Class average</span><span><i className="mr-1 inline-block h-2.5 w-2.5 rounded-sm bg-orange-400" />Grade average</span></p>
              <div className="flex h-[170px] items-end gap-2 overflow-x-auto">{pr.compare.map((c) => <div key={c.subject} className="flex min-w-[48px] flex-1 flex-col items-center"><div className="flex h-[140px] w-full items-end justify-center gap-0.5">{([[c.me, "bg-blue-500"], [c.section, "bg-sky-300"], [c.grade, "bg-orange-400"]] as const).map(([v, cl], i) => <div key={i} title={`${v ?? "—"}%`} className={`w-2.5 rounded-t ${cl}`} style={{ height: `${v ?? 0}%` }} />)}</div><span className="w-full truncate text-center text-[10px] text-slate-500" title={c.subject}>{c.subject}</span></div>)}</div></div>
          </div>
        </>
      ))}
    </div>
  );
}
export default function StudentResults() { return <StudentPage title="Results / Report Card" icon={<ClipboardList size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
