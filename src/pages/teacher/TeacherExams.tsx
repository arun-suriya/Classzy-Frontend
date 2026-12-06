import { useEffect, useRef, useState } from "react";
import { ClipboardCheck, Download, Paperclip, Pencil, Plus, Save, Send, Trash2, X } from "lucide-react";
import { api } from "../../services/api";
import type { ExEntry, TcExamTask, TcTerm, TcTest } from "../../services/api";
import { Field, Notice, OutlineButton, PrimaryButton, controlClass, textareaClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs, shortDay, tint } from "../school/DeskShared";
import { Modal, Table, td } from "../school/SchoolUi";
import { TabBar, TeacherPage, saveBlob } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const ST: Record<string, [string, string]> = { DRAFT: ["Draft", "bg-slate-100 text-slate-600"], SUBMITTED: ["Submitted", "bg-amber-100 text-amber-800"], APPROVED: ["Approved", "bg-emerald-100 text-emerald-700"] };

export function EntryPanel({ c, t, onClose, onChanged }: { c: TCtx; t: TcExamTask; onClose: () => void; onChanged: () => void }) {
  const [e, setE] = useState<ExEntry | null>(null);
  const [vals, setVals] = useState<Record<number, { marks: string; absent: boolean }>>({});
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const apply = (x: ExEntry) => { setE(x); setDirty(false); setVals(Object.fromEntries(x.rows.map((r) => [r.studentId, { marks: r.marks === null ? "" : String(r.marks), absent: r.absent }]))); };
  useEffect(() => { api.teacher.entry(t.examId, t.subjectId, t.sectionId).then(apply).catch((x) => c.onError(errText(x))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = () => (e ? e.rows.map((r) => { const v = vals[r.studentId] ?? { marks: "", absent: false }; return { studentId: r.studentId, marks: v.absent || !v.marks.trim() ? null : Number(v.marks), absent: v.absent }; }) : []);
  const save = async (): Promise<boolean> => {
    setBusy(true); setErrs({});
    try { apply(await api.teacher.saveMarks(t.examId, { subjectId: t.subjectId, sectionId: t.sectionId, rows: rows() })); return true; }
    catch (x) { const fe = fieldErrs(x); if (fe) setErrs(fe); else c.onError(errText(x)); return false; } finally { setBusy(false); }
  };
  const submit = async () => {
    if (!window.confirm("Submit these marks for review? You won't be able to edit them afterwards unless the school office returns them to draft.")) return;
    if (dirty && !(await save())) return;
    setBusy(true);
    try { apply(await api.teacher.submitMarks(t.examId, { subjectId: t.subjectId, sectionId: t.sectionId })); c.flash("Marks submitted for review."); onChanged(); onClose(); }
    catch (x) { c.onError(errText(x)); onClose(); } finally { setBusy(false); }
  };
  const set = (id: number, p: Partial<{ marks: string; absent: boolean }>) => { setDirty(true); setVals((v) => ({ ...v, [id]: { marks: v[id]?.marks ?? "", absent: v[id]?.absent ?? false, ...p } })); };
  return (
    <>
      {!e ? <p className="text-[13px] text-slate-500">Loading…</p> : (
        <div className="space-y-3">
          <p className="text-[12px] text-slate-600">Maximum marks: <b>{e.maxMarks}</b> · Pass mark: <b>{e.passPercent}%</b> · Status: {tint(ST, e.status)}</p>
          {!e.editable && <Notice tone="info">These marks are {e.status === "APPROVED" ? "approved" : "submitted for review"} and can't be edited. Ask the school office to return them to draft if something needs changing.</Notice>}
          <Table heads={["Admission No.", "Student", `Marks (of ${e.maxMarks})`, "Absent"]} colSpan={4} empty={e.rows.length === 0 ? "No active students." : undefined}>
            {e.rows.map((r) => { const v = vals[r.studentId] ?? { marks: "", absent: false }; return (
              <tr key={r.studentId}><td className={td}>{r.admissionNo}</td><td className={td}>{r.name}</td>
                <td className={td}><input aria-label={`Marks for ${r.name}`} disabled={!e.editable || v.absent} inputMode="decimal" value={v.marks} onChange={(x) => set(r.studentId, { marks: x.target.value.replace(/[^\d.]/g, "").slice(0, 6) })} className={`${controlClass} !w-24 ${errs[`row${r.studentId}`] ? "!border-rose-400" : ""}`} />{errs[`row${r.studentId}`] && <p className="mt-1 text-[10px] text-rose-600">{errs[`row${r.studentId}`]}</p>}</td>
                <td className={td}><input type="checkbox" aria-label={`${r.name} absent`} disabled={!e.editable} checked={v.absent} onChange={(x) => set(r.studentId, { absent: x.target.checked, marks: x.target.checked ? "" : v.marks })} /></td></tr>
            ); })}
          </Table>
          {e.editable && (
            <div className="flex justify-end gap-2">
              <OutlineButton type="button" disabled={busy || !dirty} onClick={() => void save().then((ok) => { if (ok) { c.flash("Draft saved."); onChanged(); } })}><Save size={14} />Save draft</OutlineButton>
              <PrimaryButton type="button" disabled={busy} onClick={() => void submit()}><Send size={14} />Submit for review</PrimaryButton>
            </div>
          )}
        </div>
      )}
    </>
  );
}

const TABS = ["Create Test", "Manage Exams", "Results Entry"] as const;
type Tab = (typeof TABS)[number];
const PHASE: Record<string, [string, string]> = { Draft: ["Draft", "bg-slate-100 text-slate-600"], Scheduled: ["Scheduled", "bg-blue-100 text-blue-700"], Completed: ["Completed", "bg-emerald-100 text-emerald-700"] };
const box = "rounded-xl border border-[#d8e9fb] bg-white p-5";
type TForm = { sectionId: string; termId: string; subjectId: string; name: string; date: string; startTime: string; endTime: string; maxMarks: string; instructions: string; fileId: number | null; fileName: string | null };
const blankForm = (c: TCtx): TForm => ({ sectionId: c.opts.sections[0] ? String(c.opts.sections[0].sectionId) : "", termId: "", subjectId: "", name: "", date: "", startTime: "09:00", endTime: "10:00", maxMarks: "50", instructions: "", fileId: null, fileName: null });
const key = (t: { examId: number; sectionId: number; subjectId: number }) => `${t.examId}-${t.sectionId}-${t.subjectId}`;

function Create({ c, terms, edit, onDone, onCancel }: { c: TCtx; terms: TcTerm[]; edit: TcTest | null; onDone: () => void; onCancel: () => void }) {
  const [f, setF] = useState<TForm>(edit ? { sectionId: String(edit.sectionId), termId: edit.termId ? String(edit.termId) : "", subjectId: String(edit.subjectId), name: edit.name, date: edit.date, startTime: edit.startTime?.slice(0, 5) ?? "09:00", endTime: edit.endTime?.slice(0, 5) ?? "10:00", maxMarks: String(edit.maxMarks), instructions: edit.instructions ?? "", fileId: edit.fileId, fileName: edit.fileName } : blankForm(c));
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "DRAFT" | "PUBLISHED" | "up">("");
  const input = useRef<HTMLInputElement>(null);
  const sections = Array.from(new Map(c.opts.pairs.map((p) => [p.sectionId, p.sectionLabel])).entries());
  const subjects = c.opts.pairs.filter((p) => String(p.sectionId) === f.sectionId);
  const up = async (file: File | undefined) => {
    if (!file) return;
    setBusy("up");
    try { const r = await api.teacher.uploadFile(file); setF((x) => ({ ...x, fileId: r.id, fileName: r.name })); } catch (e) { c.onError(errText(e)); } finally { setBusy(""); if (input.current) input.current.value = ""; }
  };
  const save = async (status: "DRAFT" | "PUBLISHED") => {
    setBusy(status); setErrs({});
    const b = { sectionId: f.sectionId ? Number(f.sectionId) : null, subjectId: f.subjectId ? Number(f.subjectId) : null, termId: f.termId ? Number(f.termId) : null, name: f.name, date: f.date, startTime: f.startTime, endTime: f.endTime, maxMarks: f.maxMarks.trim() ? Number(f.maxMarks) : null, instructions: f.instructions, fileId: f.fileId, status };
    try { if (edit) await api.teacher.updateTest(edit, b); else await api.teacher.createTest(b); c.flash(status === "PUBLISHED" ? "Test scheduled." : "Saved as a draft."); onDone(); }
    catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(""); }
  };
  const locked = !!edit;
  return (
    <section className={box}>
      <h2 className="mb-4 text-[16px] font-extrabold text-[#101b69]">{edit ? "Edit Test" : "Create Test"}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Class" required><select value={f.sectionId} disabled={locked} onChange={(e) => setF({ ...f, sectionId: e.target.value, subjectId: "" })} className={controlClass}><option value="">Choose…</option>{sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select><FieldErr errs={errs} k="sectionId" /></Field>
        <Field label="Term" optional><select value={f.termId} onChange={(e) => setF({ ...f, termId: e.target.value })} className={controlClass}><option value="">No term</option>{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select><FieldErr errs={errs} k="termId" /></Field>
        <Field label="Subject" required><select value={f.subjectId} disabled={locked} onChange={(e) => setF({ ...f, subjectId: e.target.value })} className={controlClass}><option value="">Choose…</option>{subjects.map((p) => <option key={p.subjectId} value={p.subjectId}>{p.subject}</option>)}</select><FieldErr errs={errs} k="subjectId" /></Field>
        <Field label="Test Name" required><input value={f.name} maxLength={120} onChange={(e) => setF({ ...f, name: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="name" /></Field>
        <Field label="Date" required><input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="date" /></Field>
        <Field label="Total Marks" required><input inputMode="numeric" value={f.maxMarks} onChange={(e) => setF({ ...f, maxMarks: e.target.value.replace(/\D/g, "").slice(0, 4) })} className={controlClass} /><FieldErr errs={errs} k="maxMarks" /></Field>
        <Field label="Start time" optional><input type="time" value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} className={controlClass} /></Field>
        <Field label="End time" optional><input type="time" value={f.endTime} onChange={(e) => setF({ ...f, endTime: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="endTime" /></Field>
        <Field label="Instructions" optional className="md:col-span-2"><textarea value={f.instructions} maxLength={2000} onChange={(e) => setF({ ...f, instructions: e.target.value })} className={`${textareaClass} !h-28`} /><FieldErr errs={errs} k="instructions" /></Field>
        <Field label="Attach Question Paper" optional className="md:col-span-2">
          <input ref={input} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg" onChange={(e) => void up(e.target.files?.[0])} />
          {f.fileId ? <div className="flex h-10 items-center justify-between gap-2 rounded-lg border border-[#cfe0f6] bg-white px-3 text-[13px]"><span className="flex min-w-0 items-center gap-2"><Paperclip size={14} className="shrink-0 text-blue-600" /><span className="truncate">{f.fileName}</span></span><button type="button" aria-label="Remove file" onClick={() => setF({ ...f, fileId: null, fileName: null })} className="text-slate-400 hover:text-rose-600"><X size={15} /></button></div>
            : <button type="button" disabled={busy === "up"} onClick={() => input.current?.click()} className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#cfe0f6] bg-white px-3 text-[13px] text-[#17245e] hover:bg-blue-50"><Paperclip size={14} className="text-blue-600" />{busy === "up" ? "Uploading…" : "Attach Question Paper"}</button>}
          <FieldErr errs={errs} k="fileId" />
          <p className="mt-1 text-[11px] text-slate-500">PDF, Word, Excel, PowerPoint, text, PNG or JPG, up to 5 MB.</p>
        </Field>
      </div>
      <p className="mt-3 text-[11px] text-slate-500">Scheduled tests appear in School Admin &gt; Examinations as unit tests. Drafts stay private to you.</p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        {edit && <OutlineButton type="button" onClick={onCancel}>Cancel</OutlineButton>}
        <PrimaryButton type="button" disabled={busy !== ""} onClick={() => void save("DRAFT")}>{busy === "DRAFT" ? "Saving…" : "Save Draft"}</PrimaryButton>
        <PrimaryButton type="button" disabled={busy !== ""} onClick={() => void save("PUBLISHED")}>{busy === "PUBLISHED" ? "Scheduling…" : "Schedule Test"}</PrimaryButton>
      </div>
    </section>
  );
}

function Manage({ c, terms, onCreate, onEdit, onEnter }: { c: TCtx; terms: TcTerm[]; onCreate: () => void; onEdit: (t: TcTest) => void; onEnter: (t: TcTest) => void }) {
  const [sec, setSec] = useState<number | null>(null);
  const [term, setTerm] = useState<number | null>(null);
  const [sub, setSub] = useState<number | null>(null);
  const [list, setList] = useState<TcTest[] | null>(null);
  const [view, setView] = useState<TcTest | null>(null);
  const sections = Array.from(new Map(c.opts.pairs.map((p) => [p.sectionId, p.sectionLabel])).entries());
  const subjects = Array.from(new Map(c.opts.pairs.filter((p) => sec === null || p.sectionId === sec).map((p) => [p.subjectId, p.subject])).entries());
  const load = () => { api.teacher.tests({ sectionId: sec, termId: term, subjectId: sub }).then(setList).catch((e) => c.onError(errText(e))); };
  useEffect(load, [sec, term, sub]); // eslint-disable-line react-hooks/exhaustive-deps
  const remove = async (t: TcTest) => { if (!window.confirm(`Remove "${t.name}" for ${t.sectionLabel}?`)) return; try { await api.teacher.removeTest(t); c.flash("Test removed."); load(); } catch (e) { c.onError(errText(e)); } };
  const dl = async (t: TcTest) => { if (t.fileId === null) return; try { saveBlob(await api.teacher.downloadFile(t.fileId), t.fileName ?? "question-paper"); } catch (e) { c.onError(errText(e)); } };
  return (
    <section className={`${box} space-y-4`}>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Class" className="w-48"><select value={sec ?? ""} onChange={(e) => { setSec(e.target.value ? Number(e.target.value) : null); setSub(null); }} className={controlClass}><option value="">All</option>{sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></Field>
        <Field label="Term" className="w-44"><select value={term ?? ""} onChange={(e) => setTerm(e.target.value ? Number(e.target.value) : null)} className={controlClass}><option value="">All</option>{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
        <Field label="Subject" className="w-44"><select value={sub ?? ""} onChange={(e) => setSub(e.target.value ? Number(e.target.value) : null)} className={controlClass}><option value="">All</option>{subjects.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></Field>
        <PrimaryButton type="button" className="ml-auto" onClick={onCreate}><Plus size={13} />Create Exam</PrimaryButton>
      </div>
      <Table heads={["Test Name", "Class", "Date", "Total Marks", "Status", "Action"]} colSpan={6} empty={!list ? "Loading…" : list.length === 0 ? "No tests yet. Use Create Exam to schedule one." : undefined}>
        {list?.map((t) => <tr key={key(t)}><td className={td}><span className="font-semibold">{t.name}</span><span className="block text-[11px] text-slate-500">{t.subject}{t.term ? ` · ${t.term}` : ""}{!t.mine ? " · set by school" : ""}</span></td><td className={td}>{t.sectionLabel}</td><td className={td}>{shortDay(t.date)}</td><td className={td}>{t.maxMarks}</td><td className={td}>{tint(PHASE, t.phase)}</td>
          <td className={td}><span className="flex flex-wrap gap-2"><OutlineButton type="button" onClick={() => setView(t)}>View</OutlineButton>{t.mine && t.canEdit && <OutlineButton type="button" onClick={() => onEdit(t)}><Pencil size={13} />Edit</OutlineButton>}{t.mine && t.canEdit && t.phase === "Draft" && <OutlineButton type="button" aria-label="Remove" onClick={() => void remove(t)}><Trash2 size={13} /></OutlineButton>}</span></td></tr>)}
      </Table>
      {view && (
        <Modal title={view.name} onClose={() => setView(null)}>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[13px]">
            <dt className="text-slate-500">Class</dt><dd>{view.sectionLabel}</dd><dt className="text-slate-500">Subject</dt><dd>{view.subject}</dd><dt className="text-slate-500">Term</dt><dd>{view.term ?? "—"}</dd>
            <dt className="text-slate-500">Date</dt><dd>{shortDay(view.date)}{view.startTime ? ` · ${view.startTime.slice(0, 5)}${view.endTime ? `–${view.endTime.slice(0, 5)}` : ""}` : ""}</dd><dt className="text-slate-500">Total marks</dt><dd>{view.maxMarks}</dd>
            <dt className="text-slate-500">Status</dt><dd>{view.phase}</dd><dt className="text-slate-500">Marks entered</dt><dd>{view.entered} / {view.total}</dd>
          </dl>
          {view.instructions && <p className="whitespace-pre-wrap rounded-lg bg-[#f4f9ff] p-3 text-[13px]">{view.instructions}</p>}
          <div className="flex flex-wrap justify-end gap-2">{view.fileId !== null && <OutlineButton type="button" onClick={() => void dl(view)}><Download size={13} />Question paper</OutlineButton>}{view.examStatus === "PUBLISHED" && <PrimaryButton type="button" onClick={() => { const v = view; setView(null); onEnter(v); }}>Enter results</PrimaryButton>}</div>
        </Modal>
      )}
    </section>
  );
}

function Results({ c, pre }: { c: TCtx; pre: TcTest | null }) {
  const [tasks, setTasks] = useState<TcExamTask[] | null>(null);
  const [sec, setSec] = useState<string>(pre ? String(pre.sectionId) : "");
  const [pick, setPick] = useState<string>(pre ? key(pre) : "");
  const load = () => { api.teacher.exams().then(setTasks).catch((e) => c.onError(errText(e))); };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps
  const sections = Array.from(new Map((tasks ?? []).map((t) => [t.sectionId, t.sectionLabel])).entries());
  const avail = (tasks ?? []).filter((t) => !sec || String(t.sectionId) === sec);
  const cur = (tasks ?? []).find((t) => key(t) === pick) ?? null;
  return (
    <section className={`${box} space-y-4`}>
      <h2 className="text-[16px] font-extrabold text-[#101b69]">Results Entry</h2>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Class" className="w-52"><select value={sec} onChange={(e) => { setSec(e.target.value); setPick(""); }} className={controlClass}><option value="">All my classes</option>{sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></Field>
        <Field label="Test" className="w-72"><select value={pick} onChange={(e) => setPick(e.target.value)} className={controlClass}><option value="">{tasks ? "Choose a test…" : "Loading…"}</option>{avail.map((t) => <option key={key(t)} value={key(t)}>{t.exam} · {t.subject}{sec ? "" : ` · ${t.sectionLabel}`}</option>)}</select></Field>
      </div>
      {cur ? <EntryPanel key={key(cur)} c={c} t={cur} onClose={() => setPick("")} onChanged={load} /> : <p className="py-6 text-center text-[13px] text-slate-500">{tasks && tasks.length === 0 ? "No scheduled tests yet. Schedule one in Create Test, or wait for the school to publish an exam." : "Choose a class and test to enter marks."}</p>}
      <p className="text-[11px] text-slate-500">Submitted marks go to the school office for approval, and only approved results count toward student progress.</p>
    </section>
  );
}

function Body({ c }: { c: TCtx }) {
  const [tab, setTab] = useState<Tab>("Manage Exams");
  const [terms, setTerms] = useState<TcTerm[]>([]);
  const [edit, setEdit] = useState<TcTest | null>(null);
  const [pre, setPre] = useState<TcTest | null>(null);
  const [n, setN] = useState(0);
  useEffect(() => { api.teacher.testTerms().then(setTerms).catch(() => undefined); }, []);
  if (c.opts.pairs.length === 0) return <div className={`${box} text-center text-[13px] text-slate-500`}>You aren't timetabled to teach any class yet, so there's nothing to schedule. Your school sets this up in the timetable.</div>;
  const go = (t: Tab) => { setTab(t); if (t !== "Create Test") setEdit(null); };
  return (
    <div className="space-y-4">
      <TabBar tabs={TABS} active={tab} onPick={go} />
      {tab === "Create Test" && <Create key={`${edit ? key(edit) : "new"}-${n}`} c={c} terms={terms} edit={edit} onCancel={() => { setEdit(null); setTab("Manage Exams"); }} onDone={() => { setEdit(null); setN((x) => x + 1); setTab("Manage Exams"); }} />}
      {tab === "Manage Exams" && <Manage c={c} terms={terms} onCreate={() => { setEdit(null); setTab("Create Test"); }} onEdit={(t) => { setEdit(t); setTab("Create Test"); }} onEnter={(t) => { setPre(t); setTab("Results Entry"); }} />}
      {tab === "Results Entry" && <Results key={pre ? key(pre) : "r"} c={c} pre={pre} />}
    </div>
  );
}

export default function TeacherExams() {
  return <TeacherPage title="Examinations" icon={<ClipboardCheck size={22} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
