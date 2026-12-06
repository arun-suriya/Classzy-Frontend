import { useEffect, useRef, useState } from "react";
import { BookOpenCheck, Download, Paperclip, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { api } from "../../services/api";
import type { AcaAsg, AcaHw, AcaSubmission, TcAttach, TcFile, TcQuestion } from "../../services/api";
import { Field, OutlineButton, PrimaryButton, controlClass, textareaClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs, shortDay, tint } from "../school/DeskShared";
import { Modal, Table, td } from "../school/SchoolUi";
import { TabBar, TeacherPage, saveBlob } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const TABS = ["Create Assignment", "View & Grade", "Question Bank"] as const;
const QT: Record<string, string> = { COMPREHENSION: "Comprehension", MCQ: "Multiple choice", SHORT: "Short answer", LONG: "Long answer", TRUE_FALSE: "True / False" };
const box = "rounded-xl border border-[#d8e9fb] bg-white p-5";
const th = "border-b border-[#d8e9fb] bg-[#eef5fe] px-4 py-2.5 text-left text-[12px] font-bold text-[#101b69]";
const tdc = "border-b border-[#e3eefc] px-4 py-2.5 text-[13px] text-[#17245e]";
type Tab = (typeof TABS)[number];
type Kind = "Assignment" | "Homework";
const ST: Record<string, [string, string]> = { PUBLISHED: ["Published", "bg-emerald-100 text-emerald-700"], DRAFT: ["Draft", "bg-slate-100 text-slate-600"] };

export type Form = { kind: Kind; id: number | null; sectionId: string; subjectId: string; title: string; description: string; dueDate: string; maxMarks: string; status: string };

export function FormPanel({ c, init, onClose, onSaved }: { c: TCtx; init: Form; onClose?: () => void; onSaved: () => void }) {
  const [f, setF] = useState(init);
  const kind = f.kind;
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const subjects = c.opts.pairs.filter((p) => String(p.sectionId) === f.sectionId);
  const sections = Array.from(new Map(c.opts.pairs.map((p) => [p.sectionId, p.sectionLabel])).entries());
  const save = async () => {
    setBusy(true); setErrs({});
    const base = { sectionId: f.sectionId ? Number(f.sectionId) : null, subjectId: f.subjectId ? Number(f.subjectId) : null, title: f.title, description: f.description, dueDate: f.dueDate, status: f.status };
    try {
      if (kind === "Assignment") { const b = { ...base, maxMarks: f.maxMarks.trim() ? Number(f.maxMarks) : null }; if (f.id) await api.teacher.updateAssignment(f.id, b); else await api.teacher.createAssignment(b); }
      else if (f.id) await api.teacher.updateHomework(f.id, base); else await api.teacher.createHomework(base);
      onSaved();
    } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {!f.id && <Field label="Type"><select value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value as Kind })} className={controlClass}><option value="Assignment">Assignment</option><option value="Homework">Homework</option></select></Field>}
        <Field label="Class" required><select value={f.sectionId} onChange={(e) => setF({ ...f, sectionId: e.target.value, subjectId: "" })} className={controlClass}><option value="">Choose…</option>{sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select><FieldErr errs={errs} k="sectionId" /></Field>
        <Field label="Subject" required><select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value })} className={controlClass}><option value="">Choose…</option>{subjects.map((p) => <option key={p.subjectId} value={p.subjectId}>{p.subject}</option>)}</select><FieldErr errs={errs} k="subjectId" /></Field>
        <Field label="Title" required className="sm:col-span-2"><input value={f.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="title" /></Field>
        <Field label="Due date" required><input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="dueDate" /></Field>
        {kind === "Assignment" && <Field label="Max marks"><input inputMode="numeric" value={f.maxMarks} onChange={(e) => setF({ ...f, maxMarks: e.target.value.replace(/\D/g, "").slice(0, 4) })} className={controlClass} /><FieldErr errs={errs} k="maxMarks" /></Field>}
        <Field label="Status"><select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className={controlClass}><option value="DRAFT">Draft</option><option value="PUBLISHED">Published</option></select><FieldErr errs={errs} k="status" /></Field>
        <Field label="Instructions" optional className="sm:col-span-2"><textarea value={f.description} maxLength={2000} onChange={(e) => setF({ ...f, description: e.target.value })} className={`${textareaClass} !h-24`} /><FieldErr errs={errs} k="description" /></Field>
      </div>
      <div className="flex justify-end gap-2">{onClose && <OutlineButton type="button" onClick={onClose}>Cancel</OutlineButton>}<PrimaryButton type="button" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save"}</PrimaryButton></div>
    </div>
  );
}

export function Submissions({ c, a, onClose, onChanged }: { c: TCtx; a: AcaAsg; onClose: () => void; onChanged: () => void }) {
  const [rows, setRows] = useState<AcaSubmission[] | null>(null);
  const [edit, setEdit] = useState<Record<number, { submitted: boolean; marks: string }>>({});
  const [errs, setErrs] = useState<Record<string, string>>({});
  const load = () => { api.teacher.submissions(a.id).then((r) => { setRows(r); setEdit(Object.fromEntries(r.map((x) => [x.studentId, { submitted: x.submitted, marks: x.marks === null ? "" : String(x.marks) }]))); }).catch((e) => c.onError(errText(e))); };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (s: AcaSubmission) => {
    const v = edit[s.studentId]; if (!v) return;
    setErrs((x) => ({ ...x, [`r${s.studentId}`]: "" }));
    try { await api.teacher.saveSubmission(a.id, s.studentId, { submitted: v.submitted, marks: v.submitted && v.marks.trim() ? Number(v.marks) : null }); load(); onChanged(); }
    catch (e) { const fe = fieldErrs(e); setErrs((x) => ({ ...x, [`r${s.studentId}`]: fe?.marks ?? errText(e) })); }
  };
  return (
    <Modal title={`${a.title} · ${a.grade} – ${a.section}`} wide onClose={onClose}>
      {!rows ? <p className="text-[13px] text-slate-500">Loading…</p> : (
        <Table heads={["Student", "Submitted", `Marks (of ${a.maxMarks})`, ""]} colSpan={4} empty={rows.length === 0 ? "No active students in this class." : undefined}>
          {rows.map((s) => { const v = edit[s.studentId] ?? { submitted: false, marks: "" }; const e = errs[`r${s.studentId}`]; return (
            <tr key={s.studentId}><td className={td}>{s.name}<span className="block text-[11px] text-slate-500">{s.admissionNo}</span></td>
              <td className={td}><input type="checkbox" aria-label={`${s.name} submitted`} checked={v.submitted} onChange={(x) => setEdit({ ...edit, [s.studentId]: { ...v, submitted: x.target.checked } })} /></td>
              <td className={td}><input aria-label={`Marks for ${s.name}`} disabled={!v.submitted} inputMode="decimal" value={v.marks} onChange={(x) => setEdit({ ...edit, [s.studentId]: { ...v, marks: x.target.value.replace(/[^\d.]/g, "").slice(0, 6) } })} className={`${controlClass} !w-24`} />{e && <p className="mt-1 text-[10px] text-rose-600">{e}</p>}</td>
              <td className={td}><OutlineButton type="button" onClick={() => void save(s)}>Save</OutlineButton></td></tr>
          ); })}
        </Table>
      )}
    </Modal>
  );
}

type Item = (AcaHw | AcaAsg) & { kind: Kind };
type Append = { text: string; n: number } | null;
const KEY = (k: Kind) => (k === "Assignment" ? "assignments" : "homework") as "assignments" | "homework";
const fmtSize = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
const asLine = (q: { text: string; marks: number }, n: number) => `${n}. ${q.text} (${q.marks} ${q.marks === 1 ? "mark" : "marks"})`;

/** Pick questions from the teacher's own bank; they're added to the instructions as numbered lines. */
function Picker({ c, subjectId, onAdd, onClose }: { c: TCtx; subjectId: number | null; onAdd: (qs: TcQuestion[]) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const [list, setList] = useState<TcQuestion[] | null>(null);
  const [pick, setPick] = useState<Set<number>>(new Set());
  useEffect(() => { const t = setTimeout(() => { api.teacher.questions({ q, subjectId }).then(setList).catch((e) => c.onError(errText(e))); }, 200); return () => clearTimeout(t); }, [q]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Modal title="Add from Question Bank" wide onClose={onClose}>
      <label className="relative block"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions…" className={`${controlClass} !pl-9`} /></label>
      <div className="max-h-80 overflow-y-auto rounded-lg border border-[#d8e9fb]">
        {list === null && <p className="p-6 text-center text-[13px] text-slate-500">Loading…</p>}
        {list?.length === 0 && <p className="p-6 text-center text-[13px] text-slate-500">{subjectId ? "No questions for this subject yet. Add some in the Question Bank tab." : "No questions yet. Add some in the Question Bank tab."}</p>}
        {list?.map((x) => <label key={x.id} className="flex cursor-pointer items-start gap-3 border-b border-[#e3eefc] px-4 py-2.5 text-[13px] last:border-0 hover:bg-blue-50/40"><input type="checkbox" className="mt-1 accent-blue-600" checked={pick.has(x.id)} onChange={(e) => setPick((s) => { const n = new Set(s); if (e.target.checked) n.add(x.id); else n.delete(x.id); return n; })} /><span className="flex-1">{x.text}<span className="mt-0.5 block text-[11px] text-slate-500">{QT[x.qtype]} · {x.marks} {x.marks === 1 ? "mark" : "marks"}{x.topic ? ` · ${x.topic}` : ""}</span></span></label>)}
      </div>
      <div className="flex justify-end gap-2"><OutlineButton type="button" onClick={onClose}>Cancel</OutlineButton><PrimaryButton type="button" disabled={pick.size === 0} onClick={() => onAdd((list ?? []).filter((x) => pick.has(x.id)))}>Add {pick.size || ""} selected</PrimaryButton></div>
    </Modal>
  );
}

function Create({ c, init, attach, append, onDone, onCancel }: { c: TCtx; init: Form; attach: TcAttach | null; append: Append; onDone: () => void; onCancel: () => void }) {
  const [f, setF] = useState(init);
  const [file, setFile] = useState<{ id: number; name: string; size?: number } | null>(attach && attach.fileId ? { id: attach.fileId, name: attach.fileName ?? "Attachment" } : null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "DRAFT" | "PUBLISHED" | "up">("");
  const [bank, setBank] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const seen = useRef(0);
  const subjects = c.opts.pairs.filter((p) => String(p.sectionId) === f.sectionId);
  const sections = Array.from(new Map(c.opts.pairs.map((p) => [p.sectionId, p.sectionLabel])).entries());
  const edit = f.id !== null;
  const addLines = (lines: { text: string; marks: number }[]) => setF((x) => {
    let n = (x.description.match(/^\d+\./gm) ?? []).length;
    const add = lines.map((l) => asLine(l, ++n)).join("\n");
    const next = (x.description.trim() ? x.description.replace(/\s+$/, "") + "\n" : "") + add;
    if (next.length > 2000) c.flash("Some questions were left out: instructions can be 2000 characters.");
    return { ...x, description: next.slice(0, 2000) };
  });
  useEffect(() => { if (append && append.n !== seen.current) { seen.current = append.n; addLines([{ text: append.text, marks: Number(append.text.match(/\((\d+) marks?\)$/)?.[1] ?? 1) }]); } }, [append]); // eslint-disable-line react-hooks/exhaustive-deps
  const pickFile = async (file0: File | undefined) => {
    if (!file0) return;
    setBusy("up");
    try { const r: TcFile = await api.teacher.uploadFile(file0); setFile({ id: r.id, name: r.name, size: r.size }); setErrs((x) => ({ ...x, fileId: "" })); } catch (e) { c.onError(errText(e)); } finally { setBusy(""); if (input.current) input.current.value = ""; }
  };
  const save = async (status: "DRAFT" | "PUBLISHED") => {
    setBusy(status); setErrs({});
    const base = { sectionId: f.sectionId ? Number(f.sectionId) : null, subjectId: f.subjectId ? Number(f.subjectId) : null, title: f.title, description: f.description, dueDate: f.dueDate, status };
    try {
      let id: number;
      if (f.kind === "Assignment") { const b = { ...base, maxMarks: f.maxMarks.trim() ? Number(f.maxMarks) : null }; id = (f.id ? await api.teacher.updateAssignment(f.id, b) : await api.teacher.createAssignment(b)).id; }
      else id = (f.id ? await api.teacher.updateHomework(f.id, base) : await api.teacher.createHomework(base)).id;
      if ((file?.id ?? null) !== (attach?.fileId ?? null)) await api.teacher.attach(KEY(f.kind), id, file?.id ?? null);
      c.flash(status === "PUBLISHED" ? `${f.kind} published.` : "Saved as a draft.");
      onDone();
    } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(""); }
  };
  return (
    <section className={box}>
      <h2 className="mb-4 text-[16px] font-extrabold text-[#101b69]">{edit ? `Edit ${f.kind}` : "Create Assignment"}</h2>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Class" required><select value={f.sectionId} onChange={(e) => setF({ ...f, sectionId: e.target.value, subjectId: "" })} className={controlClass} disabled={edit}><option value="">Choose…</option>{sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select><FieldErr errs={errs} k="sectionId" /></Field>
        <Field label="Subject" required><select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value })} className={controlClass}><option value="">Choose…</option>{subjects.map((p) => <option key={p.subjectId} value={p.subjectId}>{p.subject}</option>)}</select><FieldErr errs={errs} k="subjectId" /></Field>
        <Field label="Title" required className="md:col-span-2"><input value={f.title} maxLength={200} onChange={(e) => setF({ ...f, title: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="title" /></Field>
        <Field label="Type" required><select value={f.kind} disabled={edit} onChange={(e) => setF({ ...f, kind: e.target.value as Kind })} className={controlClass}><option value="Homework">Homework</option><option value="Assignment">Assignment</option></select></Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Due Date" required><input type="date" value={f.dueDate} onChange={(e) => setF({ ...f, dueDate: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="dueDate" /></Field>
          <Field label="Max Marks" required={f.kind === "Assignment"}><input inputMode="numeric" disabled={f.kind === "Homework"} value={f.kind === "Homework" ? "" : f.maxMarks} placeholder={f.kind === "Homework" ? "Not graded" : ""} onChange={(e) => setF({ ...f, maxMarks: e.target.value.replace(/\D/g, "").slice(0, 4) })} className={controlClass} /><FieldErr errs={errs} k="maxMarks" /></Field>
        </div>
        <Field label="Instructions" optional className="md:col-span-2"><textarea value={f.description} maxLength={2000} onChange={(e) => setF({ ...f, description: e.target.value })} className={`${textareaClass} !h-32`} /><FieldErr errs={errs} k="description" /></Field>
        <Field label="Attach File" optional>
          <input ref={input} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg" onChange={(e) => void pickFile(e.target.files?.[0])} />
          {file ? <div className="flex h-10 items-center justify-between gap-2 rounded-lg border border-[#cfe0f6] bg-white px-3 text-[13px]"><span className="flex min-w-0 items-center gap-2"><Paperclip size={14} className="shrink-0 text-blue-600" /><span className="truncate">{file.name}</span>{file.size !== undefined && <span className="shrink-0 text-[11px] text-slate-500">{fmtSize(file.size)}</span>}</span><button type="button" aria-label="Remove attachment" onClick={() => setFile(null)} className="text-slate-400 hover:text-rose-600"><X size={15} /></button></div>
            : <button type="button" disabled={busy === "up"} onClick={() => input.current?.click()} className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#cfe0f6] bg-white px-3 text-[13px] text-[#17245e] hover:bg-blue-50"><Paperclip size={14} className="text-blue-600" />{busy === "up" ? "Uploading…" : "Attach File"}</button>}
          <FieldErr errs={errs} k="fileId" />
          <p className="mt-1 text-[11px] text-slate-500">PDF, Word, Excel, PowerPoint, text, PNG or JPG, up to 5 MB.</p>
        </Field>
        <Field label="Add from Question Bank" optional><button type="button" onClick={() => setBank(true)} className="flex h-10 w-full items-center gap-2 rounded-lg border border-[#cfe0f6] bg-white px-3 text-[13px] text-[#17245e] hover:bg-blue-50"><Plus size={14} className="text-blue-600" />Add from Question Bank</button></Field>
      </div>
      <div className="mt-5 flex flex-wrap justify-center gap-3">
        {edit && <OutlineButton type="button" onClick={onCancel}>Cancel</OutlineButton>}
        <PrimaryButton type="button" disabled={busy !== ""} onClick={() => void save("DRAFT")}>{busy === "DRAFT" ? "Saving…" : "Save Draft"}</PrimaryButton>
        <PrimaryButton type="button" disabled={busy !== ""} onClick={() => void save("PUBLISHED")}>{busy === "PUBLISHED" ? "Publishing…" : `Publish ${f.kind}`}</PrimaryButton>
      </div>
      {bank && <Picker c={c} subjectId={f.subjectId ? Number(f.subjectId) : null} onClose={() => setBank(false)} onAdd={(qs) => { addLines(qs); setBank(false); }} />}
    </section>
  );
}

function Grade({ c, onEdit, files }: { c: TCtx; onEdit: (x: Item) => void; files: Record<string, TcAttach> }) {
  const [sec, setSec] = useState<number | null>(c.opts.sections[0]?.sectionId ?? null);
  const [sub, setSub] = useState<number | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [open, setOpen] = useState<AcaAsg | null>(null);
  const [rows, setRows] = useState<AcaSubmission[] | null>(null);
  const [stu, setStu] = useState("");
  const [marks, setMarks] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const sections = Array.from(new Map(c.opts.pairs.map((p) => [p.sectionId, p.sectionLabel])).entries());
  const subjects = c.opts.pairs.filter((p) => p.sectionId === sec);
  const load = () => {
    setItems(null);
    Promise.all([api.teacher.assignments(sec), api.teacher.homework(sec)]).then(([a, h]) => {
      const all: Item[] = [...a.map((x): Item => ({ ...x, kind: "Assignment" })), ...h.map((x): Item => ({ ...x, kind: "Homework" }))];
      all.sort((x, y) => y.dueDate.localeCompare(x.dueDate) || y.id - x.id);
      setItems(all);
    }).catch((e) => c.onError(errText(e)));
  };
  useEffect(load, [sec]); // eslint-disable-line react-hooks/exhaustive-deps
  const loadRows = (a: AcaAsg, keep?: string) => api.teacher.submissions(a.id).then((r) => { setRows(r); const s = r.find((x) => String(x.studentId) === (keep ?? stu)) ?? r[0]; pickStudent(s ?? null); }).catch((e) => c.onError(errText(e)));
  const pickStudent = (s: AcaSubmission | null) => { setStu(s ? String(s.studentId) : ""); setMarks(s?.marks === null || s?.marks === undefined ? "" : String(s.marks)); setNote(s?.remarks ?? ""); };
  const openGrade = (a: AcaAsg) => { setOpen(a); setRows(null); setStu(""); void loadRows(a, ""); };
  const save = async () => {
    if (!open || !stu) return;
    const cur = rows?.find((x) => String(x.studentId) === stu);
    if (marks.trim() && Number(marks) > open.maxMarks) { c.onError(`Marks can't be more than ${open.maxMarks}.`); return; }
    setBusy(true);
    try { await api.teacher.saveSubmission(open.id, Number(stu), { submitted: marks.trim() ? true : (cur?.submitted ?? false), marks: marks.trim() ? Number(marks) : null, remarks: note }); c.flash("Grade saved."); await loadRows(open, stu); load(); }
    catch (e) { c.onError(errText(e)); } finally { setBusy(false); }
  };
  const download = async (f: TcAttach) => { try { saveBlob(await api.teacher.downloadFile(f.fileId as number), f.fileName ?? "attachment"); } catch (e) { c.onError(errText(e)); } };
  const shown = (items ?? []).filter((x) => sub === null || x.subjectId === sub);
  return (
    <section className={`${box} space-y-4`}>
      <h2 className="text-[16px] font-extrabold text-[#101b69]">View &amp; Grade</h2>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Class" className="w-52"><select value={sec ?? ""} onChange={(e) => { setSec(e.target.value ? Number(e.target.value) : null); setSub(null); setOpen(null); }} className={controlClass}><option value="">All my classes</option>{sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></Field>
        <Field label="Subject" className="w-52"><select value={sub ?? ""} onChange={(e) => setSub(e.target.value ? Number(e.target.value) : null)} className={controlClass}><option value="">All subjects</option>{(sec ? subjects : c.opts.pairs).map((p) => <option key={`${p.sectionId}-${p.subjectId}`} value={p.subjectId}>{p.subject}</option>)}</select></Field>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[720px] border-collapse"><thead><tr><th className={th}>Assignment</th><th className={th}>Due Date</th><th className={th}>Submitted</th><th className={th}>Graded</th><th className={th}>Status</th><th className={th}>Action</th></tr></thead>
        <tbody>{shown.map((x) => { const a = x.kind === "Assignment" ? (x as AcaAsg) : null; const f = files[`${KEY(x.kind)}-${x.id}`]; return (
          <tr key={`${x.kind}-${x.id}`} className={open && a && open.id === a.id ? "bg-blue-50/50" : ""}>
            <td className={tdc}>{x.title}<span className="block text-[11px] text-slate-500">{x.kind} · {x.grade} {x.section} · {x.subject}</span>{f && f.fileId && <button type="button" onClick={() => void download(f)} className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"><Download size={11} />{f.fileName}</button>}</td>
            <td className={tdc}>{shortDay(x.dueDate)}</td>
            <td className={tdc}>{a ? `${a.submitted}/${a.total}` : "—"}</td><td className={tdc}>{a ? `${a.graded}/${a.total}` : "—"}</td>
            <td className={tdc}>{tint(ST, x.status)}</td>
            <td className={tdc}><span className="flex flex-wrap gap-2">{a && <PrimaryButton type="button" onClick={() => openGrade(a)}>{a.total > 0 && a.graded >= a.total ? "View" : "Grade"}</PrimaryButton>}<OutlineButton type="button" onClick={() => onEdit(x)}><Pencil size={13} />Edit</OutlineButton></span></td></tr>); })}
          {(!items || shown.length === 0) && <tr><td colSpan={6} className="px-4 py-8 text-center text-[13px] text-slate-500">{!items ? "Loading…" : "Nothing here yet. Create homework or an assignment in the first tab."}</td></tr>}</tbody></table></div>
      {open && (
        <div className="space-y-3 rounded-xl border border-[#cfe0f6] bg-[#f8fbff] p-4">
          <div className="flex items-center justify-between gap-2"><h3 className="text-[14px] font-extrabold text-[#101b69]">Grade · {open.title}</h3><button type="button" aria-label="Close" onClick={() => setOpen(null)} className="text-slate-400 hover:text-slate-700"><X size={16} /></button></div>
          <div className="grid gap-3 md:grid-cols-[minmax(0,1.2fr)_130px_minmax(0,2fr)_auto] md:items-end">
            <Field label="Student"><select value={stu} onChange={(e) => pickStudent(rows?.find((x) => String(x.studentId) === e.target.value) ?? null)} className={controlClass}>{rows?.map((r) => <option key={r.studentId} value={r.studentId}>{r.name}{r.marks !== null ? " ✓" : r.submitted ? " · submitted" : ""}</option>)}</select></Field>
            <Field label={`Marks / ${open.maxMarks}`}><input inputMode="decimal" value={marks} onChange={(e) => setMarks(e.target.value.replace(/[^\d.]/g, "").slice(0, 6))} className={controlClass} /></Field>
            <Field label="Feedback"><input value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} className={controlClass} /></Field>
            <PrimaryButton type="button" disabled={busy || !stu} onClick={() => void save()}>{busy ? "Saving…" : "Save Grade"}</PrimaryButton>
          </div>
          <div className="max-h-56 overflow-y-auto rounded-lg border border-[#d8e9fb] bg-white"><table className="w-full border-collapse"><thead><tr><th className={th}>Student</th><th className={th}>Submission</th><th className={th}>Marks</th><th className={th}>Feedback</th></tr></thead>
            <tbody>{rows?.map((r) => <tr key={r.studentId} className="cursor-pointer hover:bg-blue-50/40" onClick={() => pickStudent(r)}><td className={tdc}>{r.name}</td><td className={tdc}>{r.submitted ? "Submitted" : "Not submitted"}</td><td className={tdc}>{r.marks === null ? "—" : `${r.marks}/${open.maxMarks}`}</td><td className={tdc}>{r.remarks || "—"}</td></tr>)}
              {!rows && <tr><td colSpan={4} className="px-4 py-6 text-center text-[13px] text-slate-500">Loading…</td></tr>}</tbody></table></div>
        </div>
      )}
    </section>
  );
}

function BankTab({ c, onUse }: { c: TCtx; onUse: (q: TcQuestion) => void }) {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const [type, setType] = useState("");
  const [sub, setSub] = useState<number | null>(null);
  const [all, setAll] = useState<TcQuestion[] | null>(null);
  const [list, setList] = useState<TcQuestion[] | null>(null);
  const [form, setForm] = useState<{ id: number | null; subjectId: string; topic: string; qtype: string; text: string; marks: string } | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const subjects = Array.from(new Map(c.opts.pairs.map((p) => [p.subjectId, p.subject])).entries());
  const load = () => { api.teacher.questions({ q, topic, type, subjectId: sub }).then(setList).catch((e) => c.onError(errText(e))); };
  useEffect(() => { const t = setTimeout(load, 200); return () => clearTimeout(t); }, [q, topic, type, sub]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { api.teacher.questions({}).then(setAll).catch(() => undefined); }, [list?.length]);
  const topics = Array.from(new Set((all ?? []).map((x) => x.topic).filter((x): x is string => !!x))).sort();
  const save = async () => {
    if (!form) return;
    setBusy(true); setErrs({});
    const b = { subjectId: form.subjectId ? Number(form.subjectId) : null, topic: form.topic, qtype: form.qtype, text: form.text, marks: form.marks.trim() ? Number(form.marks) : null };
    try { if (form.id) await api.teacher.updateQuestion(form.id, b); else await api.teacher.addQuestion(b); setForm(null); c.flash("Question saved."); load(); }
    catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(false); }
  };
  const remove = async (x: TcQuestion) => { if (!window.confirm("Delete this question?")) return; try { await api.teacher.deleteQuestion(x.id); c.flash("Question deleted."); load(); } catch (e) { c.onError(errText(e)); } };
  return (
    <section className={`${box} space-y-4`}>
      <h2 className="text-[16px] font-extrabold text-[#101b69]">Question Bank</h2>
      <div className="flex flex-wrap items-end gap-3">
        <label className="relative block w-64"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search questions…" className={`${controlClass} !pl-9`} /></label>
        <Field label="Subject" className="w-44"><select value={sub ?? ""} onChange={(e) => setSub(e.target.value ? Number(e.target.value) : null)} className={controlClass}><option value="">All</option>{subjects.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></Field>
        <Field label="Topic" className="w-44"><select value={topic} onChange={(e) => setTopic(e.target.value)} className={controlClass}><option value="">All</option>{topics.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Type" className="w-44"><select value={type} onChange={(e) => setType(e.target.value)} className={controlClass}><option value="">All</option>{Object.entries(QT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
        <PrimaryButton type="button" className="ml-auto" onClick={() => { setErrs({}); setForm({ id: null, subjectId: sub ? String(sub) : "", topic: topic, qtype: "SHORT", text: "", marks: "1" }); }}><Plus size={13} />Add Question</PrimaryButton>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[640px] border-collapse"><thead><tr><th className={th}>Question</th><th className={th}>Type</th><th className={th}>Marks</th><th className={th}>Action</th></tr></thead>
        <tbody>{list?.map((x) => <tr key={x.id}><td className={tdc}>{x.text}<span className="block text-[11px] text-slate-500">{[x.subject, x.topic].filter(Boolean).join(" · ")}</span></td><td className={tdc}>{QT[x.qtype] ?? x.qtype}</td><td className={tdc}>{x.marks}</td>
          <td className={tdc}><span className="flex flex-wrap gap-2"><PrimaryButton type="button" onClick={() => onUse(x)}>Use Question</PrimaryButton><OutlineButton type="button" onClick={() => { setErrs({}); setForm({ id: x.id, subjectId: x.subjectId ? String(x.subjectId) : "", topic: x.topic ?? "", qtype: x.qtype, text: x.text, marks: String(x.marks) }); }}><Pencil size={13} /></OutlineButton><OutlineButton type="button" onClick={() => void remove(x)}><Trash2 size={13} /></OutlineButton></span></td></tr>)}
          {(!list || list.length === 0) && <tr><td colSpan={4} className="px-4 py-8 text-center text-[13px] text-slate-500">{!list ? "Loading…" : "No questions yet. Use Add Question to start your bank."}</td></tr>}</tbody></table></div>
      <p className="text-[11px] text-slate-500">Your question bank is private to you. "Use Question" adds the question to the instructions of a new assignment.</p>
      {form && (
        <Modal title={form.id ? "Edit Question" : "Add Question"} wide onClose={() => setForm(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Question" required className="sm:col-span-2"><textarea value={form.text} maxLength={2000} onChange={(e) => setForm({ ...form, text: e.target.value })} className={`${textareaClass} !h-24`} /><FieldErr errs={errs} k="text" /></Field>
            <Field label="Subject" optional><select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className={controlClass}><option value="">Any</option>{subjects.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select><FieldErr errs={errs} k="subjectId" /></Field>
            <Field label="Topic" optional><input value={form.topic} maxLength={80} onChange={(e) => setForm({ ...form, topic: e.target.value })} className={controlClass} /></Field>
            <Field label="Type" required><select value={form.qtype} onChange={(e) => setForm({ ...form, qtype: e.target.value })} className={controlClass}>{Object.entries(QT).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><FieldErr errs={errs} k="qtype" /></Field>
            <Field label="Marks" required><input inputMode="numeric" value={form.marks} onChange={(e) => setForm({ ...form, marks: e.target.value.replace(/\D/g, "").slice(0, 3) })} className={controlClass} /><FieldErr errs={errs} k="marks" /></Field>
          </div>
          <div className="flex justify-end gap-2"><OutlineButton type="button" onClick={() => setForm(null)}>Cancel</OutlineButton><PrimaryButton type="button" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save Question"}</PrimaryButton></div>
        </Modal>
      )}
    </section>
  );
}

function Body({ c }: { c: TCtx }) {
  const [tab, setTab] = useState<Tab>("Create Assignment");
  const [form, setForm] = useState<{ init: Form; key: number }>({ init: blank(c), key: 0 });
  const [append, setAppend] = useState<Append>(null);
  const [files, setFiles] = useState<Record<string, TcAttach>>({});
  const [version, setVersion] = useState(0);
  const loadFiles = () => { Promise.all([api.teacher.attachments("assignments"), api.teacher.attachments("homework")]).then(([a, h]) => setFiles(Object.fromEntries([...a.map((x) => [`assignments-${x.id}`, x]), ...h.map((x) => [`homework-${x.id}`, x])]))).catch(() => undefined); };
  useEffect(loadFiles, [version]);
  const edit = (x: Item) => { setForm((s) => ({ init: { kind: x.kind, id: x.id, sectionId: String(x.sectionId), subjectId: String(x.subjectId), title: x.title, description: x.description ?? "", dueDate: x.dueDate, maxMarks: x.kind === "Assignment" ? String((x as AcaAsg).maxMarks) : "100", status: x.status }, key: s.key + 1 })); setTab("Create Assignment"); };
  const fresh = () => setForm((s) => ({ init: blank(c), key: s.key + 1 }));
  const attached = form.init.id ? files[`${KEY(form.init.kind)}-${form.init.id}`] ?? null : null;
  if (c.opts.pairs.length === 0) return <div className={`${box} text-center text-[13px] text-slate-500`}>You aren't timetabled to teach any class yet, so there's nothing to assign. Your school sets this up in the timetable.</div>;
  return (
    <div className="space-y-4">
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      {tab === "Create Assignment" && <Create key={`${form.key}-${attached?.fileId ?? 0}`} c={c} init={form.init} attach={attached} append={append} onCancel={fresh} onDone={() => { fresh(); setVersion((v) => v + 1); setTab("View & Grade"); }} />}
      {tab === "View & Grade" && <Grade key={version} c={c} onEdit={edit} files={files} />}
      {tab === "Question Bank" && <BankTab c={c} onUse={(q) => { setAppend((a) => ({ text: asLine(q, 0).replace(/^0\.\s*/, ""), n: (a?.n ?? 0) + 1 })); setTab("Create Assignment"); c.flash("Question added to the instructions."); }} />}
    </div>
  );
}

const blank = (c: TCtx): Form => ({ kind: "Homework", id: null, sectionId: c.opts.sections[0] ? String(c.opts.sections[0].sectionId) : "", subjectId: "", title: "", description: "", dueDate: "", maxMarks: "20", status: "DRAFT" });

export default function TeacherAssignments() {
  return <TeacherPage title="Assignments" icon={<BookOpenCheck size={22} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
