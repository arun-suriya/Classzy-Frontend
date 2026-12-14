import { useCallback, useEffect, useMemo, useState } from "react";
import { BellRing, CalendarOff, IdCard, Pencil, Phone, Plus, Search, Trash2, UserPlus, Users, LifeBuoy } from "lucide-react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import type { TcRosterRow, TcTerm, TsGuardian, TsHistory, TsNote, TsOverview } from "../../services/api";
import { Field, OutlineButton, PrimaryButton, controlClass, textareaClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs, shortDay, tint } from "../school/DeskShared";
import { Modal } from "../school/SchoolUi";
import { TabBar, TeacherPage, iso, pctText, toneFor } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";
import { ThreadModal } from "./TeacherComm";
import { Detail } from "./TeacherProgress";

const TABS = ["All Students", "Attendance", "Academic Performance", "Behaviour", "Parent Details"] as const;
type Tab = (typeof TABS)[number];
const box = "rounded-xl border border-[#d8e9fb] bg-white p-4";
const th = "border-b border-[#d8e9fb] bg-[#eef5fe] px-3 py-2 text-left text-[12px] font-bold text-[#101b69]";
const tdc = "border-b border-[#e3eefc] px-3 py-2 text-[13px] text-[#17245e]";
const link = "rounded-md border border-blue-500 px-3 py-1 text-[12px] font-semibold text-blue-600 hover:bg-blue-50";
const solid = "rounded-md bg-blue-600 px-3 py-1 text-[12px] font-semibold text-white hover:bg-blue-700";

const STATUS: Record<string, [string, string]> = { ACTIVE: ["Active", "bg-emerald-100 text-emerald-700"], ON_LEAVE: ["On Leave", "bg-orange-100 text-orange-700"] };
const DAY: Record<string, [string, string]> = { PRESENT: ["Present", "bg-emerald-100 text-emerald-700"], ABSENT: ["Absent", "bg-rose-100 text-rose-700"], LATE: ["Late", "bg-amber-100 text-amber-800"], ON_LEAVE: ["On leave", "bg-orange-100 text-orange-700"] };
const FOLLOW: Record<string, [string, string]> = { PENDING: ["Pending", "bg-amber-100 text-amber-800"], OVERDUE: ["Overdue", "bg-rose-100 text-rose-700"], COMPLETED: ["Completed", "bg-emerald-100 text-emerald-700"] };

const firstOfMonth = (today: string) => `${today.slice(0, 8)}01`;

function Empty({ cols, text }: { cols: number; text: string }) { return <tr><td colSpan={cols} className="px-4 py-8 text-center text-[13px] text-slate-500">{text}</td></tr>; }
function Table({ heads, children, min = 560 }: { heads: string[]; children: ReactNode; min?: number }) {
  return <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full border-collapse" style={{ minWidth: min }}><thead><tr>{heads.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function ClassSelect({ c, value, onChange }: { c: TCtx; value: number | null; onChange: (v: number) => void }) {
  return <Field label="Class" className="w-48"><select value={value ?? ""} onChange={(e) => onChange(Number(e.target.value))} className={controlClass}>{c.opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select></Field>;
}
function Chip({ icon, value, label, tone }: { icon: ReactNode; value: number; label: string; tone: string }) {
  return <div className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${tone}`}><span className="shrink-0">{icon}</span><div className="leading-tight"><div className="text-[18px] font-extrabold text-[#101b69]">{value}</div><div className="text-[11px] text-[#17245e]">{label}</div></div></div>;
}

// ---------------------------------------------------------------- All Students

function AllStudents({ c, sid, onAdd }: { c: TCtx; sid: number; onAdd: () => void }) {
  const [d, setD] = useState<TsOverview | null>(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    setD(null);
    let live = true;
    api.teacher.studentsOverview(sid).then((x) => { if (live) setD(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sid]); // eslint-disable-line react-hooks/exhaustive-deps
  const needle = q.trim().toLowerCase();
  const rows = (d?.rows ?? []).filter((r) => !needle || `${r.name} ${r.rollNo}`.toLowerCase().includes(needle));
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3 xl:grid-cols-5">
        <Chip icon={<Users size={22} className="text-blue-600" />} value={d?.total ?? 0} label="Total" tone="border-blue-200 bg-blue-50/60" />
        <Chip icon={<UserPlus size={22} className="text-emerald-600" />} value={d?.newCount ?? 0} label="New (last 30 days)" tone="border-emerald-200 bg-emerald-50/60" />
        <Chip icon={<CalendarOff size={22} className="text-orange-500" />} value={d?.onLeave ?? 0} label="On Leave today" tone="border-orange-200 bg-orange-50/60" />
        <Chip icon={<BellRing size={22} className="text-rose-500" />} value={d?.alerts ?? 0} label={`Alerts (below ${d?.minAttendance ?? 75}%)`} tone="border-rose-200 bg-rose-50/60" />
        <Chip icon={<LifeBuoy size={22} className="text-teal-600" />} value={d?.needSupport ?? 0} label="Need Support" tone="border-teal-200 bg-teal-50/60" />
      </div>
      <div className="flex flex-wrap items-end gap-3">
        <label className="relative w-72"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or roll no." className={`${controlClass} !pl-8`} /></label>
        <PrimaryButton type="button" className="ml-auto" onClick={onAdd}><Plus size={14} />Add Note</PrimaryButton>
      </div>
      <Table heads={["Roll No.", "Student", "Status", "Attendance", "Avg. Marks"]}>
        {rows.map((r) => <tr key={r.studentId}>
          <td className={tdc}>{r.rollNo}</td>
          <td className={`${tdc} font-semibold`}>{r.name}{r.isNew && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">New</span>}{r.needsSupport && <span className="ml-1 rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-teal-700">Support</span>}</td>
          <td className={tdc}>{tint(STATUS, r.status)}</td>
          <td className={`${tdc} ${toneFor(r.attendancePct, d?.minAttendance)}`}>{pctText(r.attendancePct)}</td>
          <td className={tdc}>{r.avgMarks === null ? "—" : `${r.avgMarks}%`}{r.grade && <span className="ml-2 rounded bg-blue-100 px-1.5 py-0.5 text-[11px] font-bold text-blue-700">{r.grade}</span>}</td>
        </tr>)}
        {rows.length === 0 && <Empty cols={5} text={!d ? "Loading…" : "No students found."} />}
      </Table>
      <p className="text-[11px] text-slate-500">Attendance covers the last 90 days under your school's attendance rules. Avg. marks use approved exam results for the subjects you teach in this class (all subjects if you are the class teacher). "Need Support" means an exam average below 35% or a pending follow-up note.</p>
    </div>
  );
}

// ---------------------------------------------------------------- Attendance

function History({ c, id, from, to, onClose }: { c: TCtx; id: number; from: string; to: string; onClose: () => void }) {
  const [h, setH] = useState<TsHistory | null>(null);
  useEffect(() => { api.teacher.studentAttendance(id, from, to).then(setH).catch((e) => c.onError(errText(e))); }, [id, from, to]); // eslint-disable-line react-hooks/exhaustive-deps
  const stat = (l: string, v: string, t = "") => <div className="rounded-lg border border-[#d8e9fb] bg-[#f8fbff] px-3 py-2"><div className={`text-[18px] font-extrabold text-[#101b69] ${t}`}>{v}</div><div className="text-[11px] text-slate-500">{l}</div></div>;
  return (
    <Modal title={h ? `${h.name} · ${h.section}` : "Attendance history"} wide onClose={onClose}>
      {!h ? <p className="py-6 text-center text-[13px] text-slate-500">Loading…</p> : (
        <>
          <p className="text-[12px] text-slate-500">{shortDay(h.from)} – {shortDay(h.to)}</p>
          <div className="grid gap-2 sm:grid-cols-5">{stat("Present", String(h.present))}{stat("Absent", String(h.absent))}{stat("Late", String(h.late))}{stat("On leave", String(h.onLeave))}{stat("Attendance", pctText(h.pct), h.pct !== null && h.pct < h.minAttendance ? "!text-rose-600" : "")}</div>
          <div className="max-h-72 overflow-auto rounded-lg border border-[#d8e9fb]"><table className="w-full border-collapse"><thead><tr><th className={th}>Date</th><th className={th}>Status</th><th className={th}>Remarks</th></tr></thead>
            <tbody>{h.days.map((d) => <tr key={d.date}><td className={tdc}>{shortDay(d.date)}</td><td className={tdc}>{tint(DAY, d.status)}</td><td className={tdc}>{d.remarks ?? "—"}</td></tr>)}{h.days.length === 0 && <Empty cols={3} text="No attendance was marked in this range." />}</tbody></table></div>
          <div className="flex justify-end"><OutlineButton type="button" onClick={onClose}>Close</OutlineButton></div>
        </>
      )}
    </Modal>
  );
}

function Attendance({ c, sid }: { c: TCtx; sid: number }) {
  const [from, setFrom] = useState(firstOfMonth(c.opts.today));
  const [to, setTo] = useState(c.opts.today);
  const [rep, setRep] = useState<Awaited<ReturnType<typeof api.teacher.attendanceReport>> | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const ok = !!from && !!to && from <= to;
  useEffect(() => {
    if (!ok) return;
    setRep(null);
    let live = true;
    api.teacher.attendanceReport(sid, from, to).then((x) => { if (live) setRep(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sid, from, to]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="From" className="w-40"><input type="date" max={to || undefined} value={from} onChange={(e) => setFrom(e.target.value)} className={controlClass} /></Field>
        <Field label="To" className="w-40"><input type="date" min={from || undefined} value={to} onChange={(e) => setTo(e.target.value)} className={controlClass} /></Field>
        {rep && <p className="pb-1.5 text-[12px] text-slate-600">{rep.days} school day{rep.days === 1 ? "" : "s"} marked · class average <b className={toneFor(rep.classPct, rep.minPercent)}>{pctText(rep.classPct)}</b></p>}
      </div>
      {!ok && <p className="text-[12px] text-rose-600">Choose a start date that is not after the end date.</p>}
      <Table heads={["Student", "Present", "Absent", "Late", "Attendance %", "View History"]}>
        {(rep?.rows ?? []).map((r) => <tr key={r.studentId}>
          <td className={`${tdc} font-semibold`}>{r.name}<span className="block text-[11px] font-normal text-slate-500">{r.admissionNo}</span></td>
          <td className={tdc}>{r.present}</td><td className={tdc}>{r.absent}</td><td className={tdc}>{r.late}</td>
          <td className={`${tdc} ${toneFor(r.pct, rep?.minPercent)}`}>{pctText(r.pct)}</td>
          <td className={tdc}><button type="button" className={link} onClick={() => setOpen(r.studentId)}>View History</button></td>
        </tr>)}
        {(rep?.rows.length ?? 0) === 0 && <Empty cols={6} text={!rep && ok ? "Loading…" : "No students found."} />}
      </Table>
      {open !== null && <History c={c} id={open} from={from} to={to} onClose={() => setOpen(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------- Academic performance

function Performance({ c, sid }: { c: TCtx; sid: number }) {
  const nav = useNavigate();
  const [terms, setTerms] = useState<TcTerm[]>([]);
  const [termId, setTermId] = useState<number | null>(null);
  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [p, setP] = useState<Awaited<ReturnType<typeof api.teacher.progress>> | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const subjects = useMemo(() => c.opts.pairs.filter((x) => x.sectionId === sid), [c.opts.pairs, sid]);
  useEffect(() => { api.teacher.testTerms().then(setTerms).catch((e) => c.onError(errText(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setSubjectId(null); }, [sid]);
  useEffect(() => {
    setP(null);
    let live = true;
    api.teacher.progress(sid, subjectId, termId).then((x) => { if (live) setP(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sid, subjectId, termId]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Term" className="w-44"><select value={termId ?? ""} onChange={(e) => setTermId(e.target.value ? Number(e.target.value) : null)} className={controlClass}><option value="">All terms</option>{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
        <Field label="Subject" className="w-48"><select value={subjectId ?? ""} onChange={(e) => setSubjectId(e.target.value ? Number(e.target.value) : null)} className={controlClass}><option value="">All Subjects</option>{subjects.map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subject}</option>)}</select></Field>
        <PrimaryButton type="button" className="ml-auto" onClick={() => nav("/teacher/progress")}>View Progress</PrimaryButton>
      </div>
      <Table heads={["Student", "Avg. Marks", "Grade", "Action"]} min={480}>
        {(p?.rows ?? []).map((r) => <tr key={r.studentId}>
          <td className={`${tdc} font-semibold`}>{r.name}<span className="block text-[11px] font-normal text-slate-500">{r.admissionNo}</span></td>
          <td className={`${tdc} ${r.examPct !== null && r.examPct < 35 ? "font-bold text-rose-600" : ""}`}>{r.examPct === null ? "—" : `${r.examPct}%`}</td>
          <td className={tdc}>{r.grade ? <span className="rounded bg-blue-100 px-2 py-0.5 text-[12px] font-bold text-blue-700">{r.grade}</span> : "—"}</td>
          <td className={tdc}><button type="button" className={link} onClick={() => setOpen(r.studentId)}>View Progress</button></td>
        </tr>)}
        {(p?.rows.length ?? 0) === 0 && <Empty cols={4} text={!p ? "Loading…" : "No students found."} />}
      </Table>
      <p className="text-[11px] text-slate-500">Only approved exam results are counted. The full class view, reports and exports are on the Progress &amp; Reports page.</p>
      {open !== null && <Detail c={c} id={open} termId={termId} onClose={() => setOpen(null)} />}
    </div>
  );
}

// ---------------------------------------------------------------- Behaviour

type NoteForm = { studentId: string; category: string; date: string; note: string; followUpDate: string };

function NoteModal({ c, sid, today, edit, firstStudent, cats, onClose, onSaved }: { c: TCtx; sid: number; today: string; edit: TsNote | null; firstStudent: number | null; cats: { code: string; label: string }[]; onClose: () => void; onSaved: () => void }) {
  const [students, setStudents] = useState<TcRosterRow[] | null>(null);
  const [f, setF] = useState<NoteForm>({ studentId: edit ? String(edit.studentId) : firstStudent ? String(firstStudent) : "", category: edit?.category ?? "BEHAVIOUR", date: edit?.date ?? today, note: edit?.note ?? "", followUpDate: edit?.followUpDate ?? "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.teacher.roster(sid).then((r) => setStudents(r.students)).catch((e) => c.onError(errText(e))); }, [sid]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async () => {
    setBusy(true); setErrs({});
    const body = { studentId: f.studentId ? Number(f.studentId) : null, category: f.category, date: f.date, note: f.note, followUpDate: f.followUpDate || null };
    try {
      if (edit) await api.teacher.updateStudentNote(edit.id, body); else await api.teacher.addStudentNote(body);
      c.flash(edit ? "Note updated." : "Note saved."); onSaved(); onClose();
    } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={edit ? "Edit Note" : "Add Note"} wide onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label="Student" required><select value={f.studentId} disabled={!!edit} onChange={(e) => setF({ ...f, studentId: e.target.value })} className={controlClass}><option value="">Select student</option>{(students ?? []).map((s) => <option key={s.studentId} value={s.studentId}>{s.name}</option>)}</select><FieldErr errs={errs} k="studentId" /></Field>
        <Field label="Category" required><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={controlClass}>{cats.map((k) => <option key={k.code} value={k.code}>{k.label}</option>)}</select><FieldErr errs={errs} k="category" /></Field>
        <Field label="Date" required><input type="date" max={today} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="date" /></Field>
      </div>
      <Field label="Note" required><textarea value={f.note} maxLength={2000} placeholder="Enter note details..." onChange={(e) => setF({ ...f, note: e.target.value })} className={`${textareaClass} !h-24`} /><FieldErr errs={errs} k="note" /></Field>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <Field label="Follow-up Date" optional className="w-48"><input type="date" min={f.date || undefined} value={f.followUpDate} onChange={(e) => setF({ ...f, followUpDate: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="followUpDate" /></Field>
        <span className="flex gap-2"><OutlineButton type="button" onClick={onClose} disabled={busy}>Cancel</OutlineButton><PrimaryButton type="button" onClick={() => void save()} disabled={busy}>{busy ? "Saving…" : "Save Note"}</PrimaryButton></span>
      </div>
      <p className="text-[11px] text-slate-500">Notes are visible to the other teachers of this class. Only you can edit or delete your own notes.</p>
    </Modal>
  );
}

function Behaviour({ c, sid, cats, reload, onAdd, onEdit }: { c: TCtx; sid: number; cats: { code: string; label: string }[]; reload: number; onAdd: () => void; onEdit: (n: TsNote) => void }) {
  const [cat, setCat] = useState("");
  const [rows, setRows] = useState<TsNote[] | null>(null);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    setRows(null);
    let live = true;
    api.teacher.studentNotes(sid, cat || null).then((x) => { if (live) setRows(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sid, cat, reload, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const done = async (n: TsNote) => { try { await api.teacher.completeStudentNote(n.id); c.flash("Follow-up marked as completed."); setTick((t) => t + 1); } catch (e) { c.onError(errText(e)); } };
  const del = async (n: TsNote) => { if (!window.confirm(`Delete this note about ${n.student}?`)) return; try { await api.teacher.deleteStudentNote(n.id); c.flash("Note deleted."); setTick((t) => t + 1); } catch (e) { c.onError(errText(e)); } };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Category" className="w-48"><select value={cat} onChange={(e) => setCat(e.target.value)} className={controlClass}><option value="">All Categories</option>{cats.map((k) => <option key={k.code} value={k.code}>{k.label}</option>)}</select></Field>
        <PrimaryButton type="button" className="ml-auto" onClick={onAdd}><Plus size={14} />Add Note</PrimaryButton>
      </div>
      <Table heads={["Student", "Date", "Observation", "Follow-up", ""]} min={720}>
        {(rows ?? []).map((n) => <tr key={n.id}>
          <td className={`${tdc} font-semibold`}>{n.student}<span className="block text-[11px] font-normal text-slate-500">{n.categoryLabel}</span></td>
          <td className={`${tdc} whitespace-nowrap`}>{shortDay(n.date)}</td>
          <td className={tdc}><span className="whitespace-pre-wrap">{n.note}</span><span className="block text-[11px] text-slate-500">by {n.mine ? "you" : n.by}</span></td>
          <td className={tdc}>{n.followUpStatus === "NONE" ? "—" : <>{tint(FOLLOW, n.followUpStatus === "PENDING" && n.overdue ? "OVERDUE" : n.followUpStatus)}{n.followUpDate && <span className="mt-0.5 block text-[11px] text-slate-500">{n.followUpStatus === "COMPLETED" ? "was due" : "due"} {shortDay(n.followUpDate)}</span>}</>}</td>
          <td className={`${tdc} whitespace-nowrap text-right`}>{n.mine && <span className="inline-flex items-center gap-2">
            {n.followUpStatus === "PENDING" && <button type="button" className={solid} onClick={() => void done(n)}>Complete</button>}
            <button type="button" aria-label="Edit note" className="text-slate-500 hover:text-blue-600" onClick={() => onEdit(n)}><Pencil size={14} /></button>
            <button type="button" aria-label="Delete note" className="text-slate-500 hover:text-rose-600" onClick={() => void del(n)}><Trash2 size={14} /></button></span>}</td>
        </tr>)}
        {(rows?.length ?? 0) === 0 && <Empty cols={5} text={!rows ? "Loading…" : "No notes yet. Use Add Note to record an observation."} />}
      </Table>
    </div>
  );
}

// ---------------------------------------------------------------- Parent details

function Parents({ c, sid }: { c: TCtx; sid: number }) {
  const [list, setList] = useState<TsGuardian[] | null>(null);
  const [q, setQ] = useState("");
  const [view, setView] = useState<TsGuardian | null>(null);
  const [thread, setThread] = useState<number | null>(null);
  useEffect(() => {
    setList(null);
    let live = true;
    api.teacher.guardians(sid).then((x) => { if (live) setList(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sid]); // eslint-disable-line react-hooks/exhaustive-deps
  const needle = q.trim().toLowerCase();
  const rows = (list ?? []).filter((g) => !needle || `${g.student} ${g.guardianName ?? ""}`.toLowerCase().includes(needle));
  return (
    <div className="space-y-3">
      <label className="relative block max-w-md"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search student name…" className={`${controlClass} !pl-8`} /></label>
      <Table heads={["Student", "Guardian", "Relationship", "Action"]} min={600}>
        {rows.map((g) => <tr key={g.studentId}>
          <td className={`${tdc} font-semibold`}>{g.student}<span className="block text-[11px] font-normal text-slate-500">{g.admissionNo}</span></td>
          <td className={tdc}>{g.guardianName ?? <span className="text-slate-400">Not recorded</span>}</td>
          <td className={tdc}>{g.relationship ?? "—"}</td>
          <td className={tdc}><span className="flex flex-wrap gap-2"><button type="button" className={link} onClick={() => setView(g)}>View Contact</button><button type="button" className={solid} onClick={() => setThread(g.studentId)}>Message Parent</button></span></td>
        </tr>)}
        {rows.length === 0 && <Empty cols={4} text={!list ? "Loading…" : "No students found."} />}
      </Table>
      {view && (
        <Modal title="Guardian contact" onClose={() => setView(null)}>
          <dl className="space-y-2 text-[13px]">
            {([["Student", view.student], ["Guardian", view.guardianName ?? "Not recorded"], ["Relationship", view.relationship ?? "—"]] as const).map(([k, v]) => <div key={k} className="grid grid-cols-[110px_1fr] gap-2"><dt className="text-slate-500">{k}</dt><dd className="font-semibold text-[#17245e]">{v}</dd></div>)}
            <div className="grid grid-cols-[110px_1fr] gap-2"><dt className="text-slate-500">Phone</dt><dd className="font-semibold text-[#17245e]">{view.phone ? <a href={`tel:${view.phone}`} className="inline-flex items-center gap-1.5 text-blue-600 hover:underline"><Phone size={13} />{view.phone}</a> : "Not recorded"}</dd></div>
          </dl>
          <p className="text-[11px] text-slate-500">These details come from the student's record kept by the school office. Ask the office to correct anything that is out of date.</p>
          <div className="flex justify-end gap-2"><OutlineButton type="button" onClick={() => setView(null)}>Close</OutlineButton><PrimaryButton type="button" onClick={() => { setThread(view.studentId); setView(null); }}>Message Parent</PrimaryButton></div>
        </Modal>
      )}
      {thread !== null && <ThreadModal c={c} studentId={thread} onClose={() => setThread(null)} onChanged={() => undefined} />}
    </div>
  );
}

// ---------------------------------------------------------------- page

function Body({ c }: { c: TCtx }) {
  const [tab, setTab] = useState<Tab>("All Students");
  const [sid, setSid] = useState<number | null>(c.opts.sections[0]?.sectionId ?? null);
  const [cats, setCats] = useState<{ code: string; label: string }[]>([]);
  const [modal, setModal] = useState<{ edit: TsNote | null } | null>(null);
  const [reload, setReload] = useState(0);
  useEffect(() => { if (sid !== null) api.teacher.studentsOverview(sid).then((o) => setCats(o.categories)).catch(() => undefined); }, [sid]);
  const saved = useCallback(() => { setReload((n) => n + 1); }, []);
  if (sid === null) return <div className={box}><p className="text-[13px] text-slate-500">You have no classes assigned yet, so there are no students to show.</p></div>;
  return (
    <div className="space-y-3">
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      <div className={`${box} space-y-3`}>
        <div className="flex items-end gap-3"><ClassSelect c={c} value={sid} onChange={setSid} /><span className="pb-1.5 text-[11px] text-slate-500"><IdCard size={13} className="mr-1 inline" />Showing the active students of the selected class.</span></div>
        {tab === "All Students" && <AllStudents c={c} sid={sid} onAdd={() => setModal({ edit: null })} />}
        {tab === "Attendance" && <Attendance c={c} sid={sid} />}
        {tab === "Academic Performance" && <Performance c={c} sid={sid} />}
        {tab === "Behaviour" && <Behaviour c={c} sid={sid} cats={cats} reload={reload} onAdd={() => setModal({ edit: null })} onEdit={(n) => setModal({ edit: n })} />}
        {tab === "Parent Details" && <Parents c={c} sid={sid} />}
      </div>
      {modal && <NoteModal c={c} sid={sid} today={c.opts.today || iso(new Date())} edit={modal.edit} firstStudent={null} cats={cats.length ? cats : [{ code: "BEHAVIOUR", label: "Behaviour" }]} onClose={() => setModal(null)} onSaved={() => { saved(); setTab("Behaviour"); }} />}
    </div>
  );
}

export default function TeacherStudents() {
  return <TeacherPage title="Students" icon={<IdCard size={26} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
