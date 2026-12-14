import { useEffect, useState } from "react";
import { FileSpreadsheet, FileText, Play, Save, Search, Trash2, TrendingUp, X } from "lucide-react";
import { api } from "../../services/api";
import type { TcColumn, TcProgress, TcReportTable, TcSaved, TcStudentDetail, TcTerm } from "../../services/api";
import { downloadReport } from "../super-admin/ReportExport";
import { Field, OutlineButton, PrimaryButton, controlClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs } from "../school/DeskShared";
import { Modal } from "../school/SchoolUi";
import { TabBar, TeacherPage, pctText, toneFor } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const TABS = ["Student Progress", "Class Reports", "Custom Reports"] as const;
type Tab = (typeof TABS)[number];
const box = "rounded-xl border border-[#d8e9fb] bg-white p-5";
const th = "border-b border-[#d8e9fb] bg-[#eef5fe] px-4 py-2.5 text-left text-[12px] font-bold text-[#101b69]";
const tdc = "border-b border-[#e3eefc] px-4 py-2.5 text-[13px] text-[#17245e]";
const RT = { ATT: { label: "Attendance Summary", cols: ["ATTENDANCE", "STATUS"] }, ACA: { label: "Academic Performance", cols: ["AVG_MARKS", "GRADE", "ASSIGNMENT_AVG", "ATTENDANCE"] } } as const;
const csvOf = (t: TcReportTable) => [t.heads, ...t.rows].map((r) => r.map((x) => `"${x.replace(/"/g, '""')}"`).join(",")).join("\n");

function TermSelect({ terms, value, onChange }: { terms: TcTerm[]; value: number | null; onChange: (v: number | null) => void }) {
  return <select value={value ?? ""} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} className={controlClass}><option value="">All terms</option>{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>;
}

export function Detail({ c, id, termId, onClose }: { c: TCtx; id: number; termId: number | null; onClose: () => void }) {
  const [d, setD] = useState<TcStudentDetail | null>(null);
  useEffect(() => { api.teacher.studentProgress(id, termId).then(setD).catch((e) => c.onError(errText(e))); }, [id, termId]); // eslint-disable-line react-hooks/exhaustive-deps
  const stat = (label: string, v: string, tone = "") => <div className="rounded-lg border border-[#d8e9fb] bg-[#f8fbff] px-4 py-3"><div className={`text-[20px] font-extrabold text-[#101b69] ${tone}`}>{v}</div><div className="text-[11px] text-slate-500">{label}</div></div>;
  return (
    <Modal title={d ? `${d.name} · ${d.section}` : "Progress"} wide onClose={onClose}>
      {!d ? <p className="py-6 text-center text-[13px] text-slate-500">Loading…</p> : (
        <>
          <p className="text-[12px] text-slate-500">{d.admissionNo ? `Admission no. ${d.admissionNo}` : ""}{d.guardian ? ` · Guardian: ${d.guardian}` : ""}</p>
          <div className="grid gap-3 sm:grid-cols-4">
            {stat("Attendance", pctText(d.attendancePct), d.attendancePct !== null && d.attendancePct < d.minAttendance ? "!text-rose-600" : "")}
            {stat("Avg. marks", pctText(d.examPct))}{stat("Grade", d.grade ?? "—")}{stat("Assignment avg.", pctText(d.assignmentPct))}
          </div>
          <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full border-collapse"><thead><tr><th className={th}>Subject</th><th className={th}>Avg. marks</th><th className={th}>Assignments</th><th className={th}>Assignment avg.</th></tr></thead>
            <tbody>{d.subjects.map((s) => <tr key={s.subject}><td className={tdc}>{s.subject}</td><td className={tdc}>{pctText(s.examPct)}</td><td className={tdc}>{s.total === 0 ? "—" : `${s.done} / ${s.total}`}</td><td className={tdc}>{pctText(s.assignmentPct)}</td></tr>)}
              {d.subjects.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-[13px] text-slate-500">No subjects to show.</td></tr>}</tbody></table></div>
          <div className="max-h-52 overflow-auto rounded-lg border border-[#d8e9fb]"><table className="w-full border-collapse"><thead><tr><th className={th}>Exam</th><th className={th}>Subject</th><th className={th}>Date</th><th className={th}>Marks</th></tr></thead>
            <tbody>{d.exams.map((e, i) => <tr key={i}><td className={tdc}>{e.exam}</td><td className={tdc}>{e.subject}</td><td className={tdc}>{e.date}</td><td className={tdc}>{e.absent ? "Absent" : `${e.marks} / ${e.max}`}</td></tr>)}
              {d.exams.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-[13px] text-slate-500">No approved exam results yet.</td></tr>}</tbody></table></div>
          <div className="flex items-center justify-between"><p className="text-[11px] text-slate-500">Exam figures use approved results only. Attendance {termId ? "covers the selected term" : "covers the last 90 days"}.</p><OutlineButton type="button" onClick={onClose}>Close</OutlineButton></div>
        </>
      )}
    </Modal>
  );
}

function Students({ c, terms }: { c: TCtx; terms: TcTerm[] }) {
  const [sid, setSid] = useState<number | null>(c.opts.sections[0]?.sectionId ?? null);
  const [term, setTerm] = useState<number | null>(null);
  const [q, setQ] = useState("");
  const [p, setP] = useState<TcProgress | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    setP(null);
    if (sid === null) return;
    let live = true;
    api.teacher.progress(sid, null, term).then((r) => { if (live) setP(r); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sid, term]); // eslint-disable-line react-hooks/exhaustive-deps
  const needle = q.trim().toLowerCase();
  const rows = (p?.rows ?? []).filter((r) => !needle || r.name.toLowerCase().includes(needle));
  return (
    <section className={`${box} space-y-4`}>
      <h2 className="text-[16px] font-extrabold text-[#101b69]">Student Progress</h2>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Class" className="w-52"><select value={sid ?? ""} onChange={(e) => setSid(Number(e.target.value))} className={controlClass}>{c.opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select></Field>
        <Field label="Term" className="w-52"><TermSelect terms={terms} value={term} onChange={setTerm} /></Field>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block min-w-[240px] flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search students by name…" className={`${controlClass} !pl-9`} /></label>
        <OutlineButton type="button" onClick={() => setQ("")}>Clear</OutlineButton>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[640px] border-collapse"><thead><tr><th className={th}>#</th><th className={th}>Student</th><th className={th}>Attendance</th><th className={th}>Avg. Marks</th><th className={th}>Grade</th><th className={th}>Action</th></tr></thead>
        <tbody>
          {rows.map((r, i) => <tr key={r.studentId}><td className={tdc}>{i + 1}</td><td className={`${tdc} font-semibold`}>{r.name}{r.atRisk && <span className="ml-2 rounded-md bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-700">Needs attention</span>}</td>
            <td className={`${tdc} ${toneFor(r.attendancePct, p?.minAttendance)}`}>{pctText(r.attendancePct)}</td><td className={tdc}>{r.examPct === null ? "—" : Math.round(r.examPct)}</td><td className={tdc}>{r.grade ?? "—"}</td>
            <td className={tdc}><PrimaryButton type="button" onClick={() => setOpen(r.studentId)}>View Progress</PrimaryButton></td></tr>)}
          {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-[13px] text-slate-500">{!p ? "Loading…" : "No students match."}</td></tr>}
        </tbody></table></div>
      <p className="text-[11px] text-slate-500">Avg. Marks is the average of approved exam results across your subjects (or all subjects for a class teacher). Grades follow the school's grading scale. Without a term, attendance covers the last 90 days.</p>
      {open !== null && <Detail c={c} id={open} termId={term} onClose={() => setOpen(null)} />}
    </section>
  );
}

function ReportView({ t }: { t: TcReportTable }) {
  return (
    <div className="space-y-2">
      <p className="text-[12px] text-slate-500">{t.title} · {t.subtitle}</p>
      <div className="max-h-96 overflow-auto rounded-lg border border-[#d8e9fb]"><table className="w-full border-collapse"><thead><tr>{t.heads.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((x, j) => <td key={j} className={tdc}>{x}</td>)}</tr>)}{t.rows.length === 0 && <tr><td colSpan={t.heads.length} className="px-4 py-6 text-center text-[13px] text-slate-500">No active students in this class.</td></tr>}</tbody></table></div>
    </div>
  );
}

function Exports({ t, disabled }: { t: TcReportTable | null; disabled: boolean }) {
  const go = (f: "EXCEL" | "PDF") => { if (t) downloadReport(`${t.title} - ${t.subtitle}`, csvOf(t), f); };
  return <>
    <OutlineButton type="button" disabled={disabled || !t} onClick={() => go("EXCEL")}><FileSpreadsheet size={14} />Export Excel</OutlineButton>
    <OutlineButton type="button" disabled={disabled || !t} onClick={() => go("PDF")}><FileText size={14} />Export PDF</OutlineButton>
  </>;
}

function ClassReports({ c, terms }: { c: TCtx; terms: TcTerm[] }) {
  const [sid, setSid] = useState<number | null>(c.opts.sections[0]?.sectionId ?? null);
  const [term, setTerm] = useState<number | null>(null);
  const [type, setType] = useState<keyof typeof RT>("ATT");
  const [t, setT] = useState<TcReportTable | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    try { setT(await api.teacher.runReport({ sectionId: sid, termId: term, columns: [...RT[type].cols], title: RT[type].label })); } catch (e) { c.onError(errText(e)); } finally { setBusy(false); }
  };
  useEffect(() => { setT(null); }, [sid, term, type]);
  return (
    <section className={`${box} space-y-4`}>
      <h2 className="text-[16px] font-extrabold text-[#101b69]">Class Reports</h2>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Class" className="w-52"><select value={sid ?? ""} onChange={(e) => setSid(Number(e.target.value))} className={controlClass}>{c.opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select></Field>
        <Field label="Term" className="w-52"><TermSelect terms={terms} value={term} onChange={setTerm} /></Field>
        <div><span className="mb-1 block text-[12px] font-bold text-[#101b69]">Report Type</span><div className="flex h-10 items-center gap-5 text-[13px]">
          {(Object.keys(RT) as (keyof typeof RT)[]).map((k) => <label key={k} className="flex cursor-pointer items-center gap-2"><input type="radio" name="rt" className="accent-blue-600" checked={type === k} onChange={() => setType(k)} />{RT[k].label}</label>)}</div></div>
      </div>
      {t ? <ReportView t={t} /> : <p className="rounded-lg border border-dashed border-[#cfe0f6] py-8 text-center text-[13px] text-slate-500">Choose a class, term and report type, then press Generate Report.</p>}
      <div className="flex flex-wrap gap-3"><PrimaryButton type="button" disabled={busy || sid === null} onClick={() => void run()}>{busy ? "Generating…" : "Generate Report"}</PrimaryButton><Exports t={t} disabled={busy} /></div>
    </section>
  );
}

function Custom({ c, terms }: { c: TCtx; terms: TcTerm[] }) {
  const [cols, setCols] = useState<TcColumn[]>([]);
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>(["ATTENDANCE", "AVG_MARKS"]);
  const [sid, setSid] = useState<number | null>(c.opts.sections[0]?.sectionId ?? null);
  const [term, setTerm] = useState<number | null>(null);
  const [t, setT] = useState<TcReportTable | null>(null);
  const [saved, setSaved] = useState<TcSaved[]>([]);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "run" | "save">("");
  const loadSaved = () => { api.teacher.savedReports().then(setSaved).catch(() => undefined); };
  useEffect(() => { api.teacher.reportColumns().then(setCols).catch((e) => c.onError(errText(e))); loadSaved(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const label = (code: string) => cols.find((x) => x.code === code)?.label ?? code;
  const run = async () => {
    setBusy("run"); setErrs({});
    try { setT(await api.teacher.runReport({ sectionId: sid, termId: term, columns: picked, title: name.trim() || "Custom report" })); } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(""); }
  };
  const save = async () => {
    setBusy("save"); setErrs({});
    try { await api.teacher.saveReport({ name, sectionId: sid, termId: term, columns: picked }); c.flash("Report saved."); loadSaved(); } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(""); }
  };
  const load = (r: TcSaved) => { setName(r.name); setPicked(r.columns); setSid(r.sectionId ?? sid); setTerm(r.termId); setT(null); };
  const del = async (r: TcSaved) => { if (!window.confirm(`Delete "${r.name}"?`)) return; try { await api.teacher.deleteReport(r.id); loadSaved(); } catch (e) { c.onError(errText(e)); } };
  return (
    <section className={`${box} space-y-4`}>
      <h2 className="text-[16px] font-extrabold text-[#101b69]">Custom Reports</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Report Name" required><input value={name} maxLength={100} placeholder="Attendance & Average Marks" onChange={(e) => setName(e.target.value)} className={controlClass} /><FieldErr errs={errs} k="name" /></Field>
        <Field label="Data Source"><select className={controlClass} disabled value="S"><option value="S">Student Records</option></select></Field>
        <Field label="Columns" required className="md:col-span-2">
          <div className="flex min-h-10 flex-wrap items-center gap-2 rounded-lg border border-[#cfe0f6] bg-white px-2 py-1.5">
            {picked.map((p) => <span key={p} className="flex items-center gap-1 rounded-md bg-blue-50 px-2.5 py-1 text-[12px] font-semibold text-blue-700">{label(p)}<button type="button" aria-label={`Remove ${label(p)}`} onClick={() => setPicked(picked.filter((x) => x !== p))}><X size={13} /></button></span>)}
            <select value="" onChange={(e) => { if (e.target.value) setPicked([...picked, e.target.value]); }} className="ml-auto h-8 rounded-md border-0 bg-transparent text-[13px] text-slate-600 focus:outline-none"><option value="">Add column…</option>{cols.filter((x) => !picked.includes(x.code)).map((x) => <option key={x.code} value={x.code}>{x.label}</option>)}</select>
          </div><FieldErr errs={errs} k="columns" />
        </Field>
        <Field label="Class" required><select value={sid ?? ""} onChange={(e) => setSid(Number(e.target.value))} className={controlClass}>{c.opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select><FieldErr errs={errs} k="sectionId" /></Field>
        <Field label="Term"><TermSelect terms={terms} value={term} onChange={setTerm} /></Field>
      </div>
      {t && <ReportView t={t} />}
      {saved.length > 0 && <div className="space-y-1.5"><p className="text-[12px] font-bold text-[#101b69]">Saved reports</p><div className="flex flex-wrap gap-2">{saved.map((r) => <span key={r.id} className="flex items-center gap-1 rounded-lg border border-[#cfe0f6] bg-white pl-3 text-[12px] font-semibold text-[#17245e]"><button type="button" onClick={() => load(r)} className="py-1.5 hover:text-blue-700">{r.name}{r.sectionLabel ? ` · ${r.sectionLabel}` : ""}</button><button type="button" aria-label={`Delete ${r.name}`} onClick={() => void del(r)} className="px-2 py-1.5 text-slate-400 hover:text-rose-600"><Trash2 size={13} /></button></span>)}</div></div>}
      <div className="flex flex-wrap justify-end gap-3"><Exports t={t} disabled={busy !== ""} /><OutlineButton type="button" disabled={busy !== ""} onClick={() => void save()}><Save size={14} />{busy === "save" ? "Saving…" : "Save Report"}</OutlineButton><PrimaryButton type="button" disabled={busy !== ""} onClick={() => void run()}><Play size={13} />{busy === "run" ? "Running…" : "Run Report"}</PrimaryButton></div>
    </section>
  );
}

function Body({ c }: { c: TCtx }) {
  const [tab, setTab] = useState<Tab>("Student Progress");
  const [terms, setTerms] = useState<TcTerm[]>([]);
  useEffect(() => { api.teacher.testTerms().then(setTerms).catch(() => undefined); }, []);
  if (c.opts.sections.length === 0) return <div className={`${box} text-center text-[13px] text-slate-500`}>You aren't assigned to any class yet, so there's no progress to show.</div>;
  return (
    <div className="space-y-4">
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      {tab === "Student Progress" && <Students c={c} terms={terms} />}
      {tab === "Class Reports" && <ClassReports c={c} terms={terms} />}
      {tab === "Custom Reports" && <Custom c={c} terms={terms} />}
    </div>
  );
}

export default function TeacherProgress() {
  return <TeacherPage title="Progress & Reports" icon={<TrendingUp size={22} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
