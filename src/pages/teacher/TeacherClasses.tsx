import { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Search, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { api } from "../../services/api";
import type { AcaAsg, TcClass, TcExamTask, TcProgress, TcRosterRow } from "../../services/api";
import { Field, OutlineButton, PrimaryButton, controlClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { shortDay, tint } from "../school/DeskShared";
import { Modal } from "../school/SchoolUi";
import { Mark } from "./TeacherAttendance";
import { FormPanel, Submissions } from "./TeacherAssignments";
import type { Form } from "./TeacherAssignments";
import { EntryPanel } from "./TeacherExams";
import { TeacherPage, pctText, toneFor } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const SUB = ["Students", "Attendance", "Assignments", "Marks"] as const;
type Sub = (typeof SUB)[number];
const ST: Record<string, [string, string]> = { PUBLISHED: ["Published", "bg-emerald-100 text-emerald-700"], DRAFT: ["Draft", "bg-slate-100 text-slate-600"] };
const box = "rounded-xl border border-[#d8e9fb] bg-white p-5";
const head = "border-b border-[#d8e9fb] bg-[#eef5fe] px-4 py-2.5 text-left text-[12px] font-bold text-[#101b69]";
const cell = "border-b border-[#e3eefc] px-4 py-2.5 text-[13px] text-[#17245e]";

function Segmented({ items, value, onPick }: { items: { id: number; label: string }[]; value: number | null; onPick: (id: number) => void }) {
  return <div className="inline-flex overflow-hidden rounded-lg border border-[#cfe0f6]">{items.map((s) => <button key={s.id} type="button" onClick={() => onPick(s.id)} className={`px-4 py-1.5 text-[12px] font-semibold ${value === s.id ? "bg-[#0875fb] text-white" : "bg-white text-[#101b69] hover:bg-blue-50"}`}>{s.label}</button>)}</div>;
}

function StudentModal({ s, p, min, onClose }: { s: TcRosterRow; p: TcProgress["rows"][number] | undefined; min: number; onClose: () => void }) {
  const row = (k: string, v: string, tone = "") => <div className="flex justify-between gap-4 border-b border-[#e3eefc] py-2 text-[13px]"><span className="text-slate-500">{k}</span><span className={`text-right font-semibold text-[#101b69] ${tone}`}>{v}</span></div>;
  return (
    <Modal title={s.name} onClose={onClose}>
      <div>
        {row("Admission No.", s.admissionNo)}{row("Status", "Active")}{row("Guardian", s.guardian ?? "—")}{row("Guardian phone", s.guardianPhone ?? "—")}
        {row("Attendance (90 days)", pctText(s.attendancePct), toneFor(s.attendancePct, min))}
        {row("Exam average", p ? pctText(p.examPct) : "…")}
        {row("Assignments", p ? `${p.assignmentsDone} of ${p.assignmentsTotal} submitted` : "…")}
        {s.atRisk && <p className="pt-2 text-[12px] font-semibold text-rose-600">Attendance is below the school minimum of {min}%.</p>}
      </div>
      <div className="flex justify-end"><OutlineButton type="button" onClick={onClose}>Close</OutlineButton></div>
    </Modal>
  );
}

function Body({ c }: { c: TCtx }) {
  const nav = useNavigate();
  const detail = useRef<HTMLDivElement>(null);
  const profile = useRef<HTMLDivElement>(null);
  const [classes, setClasses] = useState<TcClass[] | null>(null);
  const [sid, setSid] = useState<number | null>(c.opts.sections[0]?.sectionId ?? null);
  const [sub, setSub] = useState<Sub>("Students");
  const [roster, setRoster] = useState<TcRosterRow[] | null>(null);
  const [prog, setProg] = useState<TcProgress | null>(null);
  const [asg, setAsg] = useState<AcaAsg[] | null>(null);
  const [tasks, setTasks] = useState<TcExamTask[] | null>(null);
  const [q, setQ] = useState("");
  const [view, setView] = useState<TcRosterRow | null>(null);
  const [grade, setGrade] = useState<AcaAsg | null>(null);
  const [create, setCreate] = useState<Form | null>(null);
  const [term, setTerm] = useState("");
  const [taskKey, setTaskKey] = useState("");
  const [nonce, setNonce] = useState(0);

  useEffect(() => { api.teacher.classes().then(setClasses).catch((e) => c.onError(errText(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    setRoster(null); setProg(null); setAsg(null); setQ(""); setTerm(""); setTaskKey("");
    if (sid === null) return;
    let live = true;
    api.teacher.roster(sid).then((r) => { if (live) setRoster(r.students); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sid]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (sid === null) return;
    let live = true;
    if (sub === "Assignments") api.teacher.assignments(sid).then((r) => { if (live) setAsg(r); }).catch((e) => { if (live) c.onError(errText(e)); });
    if (sub === "Students" && !prog) api.teacher.progress(sid, null).then((r) => { if (live) setProg(r); }).catch(() => undefined);
    if (sub === "Marks" && !tasks) api.teacher.exams().then((r) => { if (live) setTasks(r); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sid, sub, nonce]); // eslint-disable-line react-hooks/exhaustive-deps

  const cur = classes?.find((k) => k.sectionId === sid) ?? null;
  const items = c.opts.sections.map((s) => ({ id: s.sectionId, label: s.label }));
  const mine = useMemo(() => (tasks ?? []).filter((t) => t.sectionId === sid), [tasks, sid]);
  const terms = useMemo(() => Array.from(new Set(mine.map((t) => t.examType))), [mine]);
  const shownTasks = mine.filter((t) => !term || t.examType === term);
  const task = shownTasks.find((t) => `${t.examId}-${t.subjectId}` === taskKey) ?? null;
  const pick = (id: number, to?: Sub) => { setSid(id); if (to) setSub(to); };
  const open = (id: number) => { pick(id, "Students"); setTimeout(() => detail.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50); };
  const list = (roster ?? []).filter((s) => !q.trim() || s.name.toLowerCase().includes(q.trim().toLowerCase()) || s.admissionNo.toLowerCase().includes(q.trim().toLowerCase()));

  if (c.opts.sections.length === 0) return <p className={`${box} text-center text-[13px] text-slate-500`}>You have no classes assigned this year.</p>;
  return (
    <div className="space-y-4">
      <section className={box}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[16px] font-extrabold text-[#101b69]">Class Selection</h2><Segmented items={items} value={sid} onPick={(id) => pick(id)} /></div>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {c.opts.sections.map((s) => { const k = classes?.find((x) => x.sectionId === s.sectionId); return (
            <div key={s.sectionId} className={`overflow-hidden rounded-xl border bg-white ${sid === s.sectionId ? "border-blue-400" : "border-[#cfe0f6]"}`}>
              <div className="bg-[#dbeafe] px-4 py-2.5 text-[16px] font-extrabold text-[#101b69]">{s.label}</div>
              <div className="space-y-1 px-4 py-3 text-[13px] text-[#17245e]"><p><span className="font-bold text-[#101b69]">Subject:</span> {k ? (k.subjects.join(", ") || (k.classTeacher ? "Class teacher" : "—")) : "…"}</p><p><span className="font-bold text-[#101b69]">Students:</span> {k?.students ?? "…"}</p></div>
              <div className="px-4 pb-4"><PrimaryButton type="button" className="w-full justify-center" onClick={() => open(s.sectionId)}>View Class Profile</PrimaryButton></div>
            </div>); })}
        </div>
      </section>

      <div ref={detail} className="grid scroll-mt-24 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <section className={`${box} min-w-0`}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-[16px] font-extrabold text-[#101b69]">{cur?.label ?? "…"} ({cur?.students ?? "…"} Students)</h2><Segmented items={items} value={sid} onPick={(id) => pick(id)} /></div>
          <div className="mb-4 flex flex-wrap gap-6 border-b border-[#e3eefc]">
            {SUB.map((t) => <button key={t} type="button" onClick={() => setSub(t)} className={`-mb-px border-b-2 px-1 pb-2 text-[13px] font-semibold ${sub === t ? "border-blue-600 text-blue-700" : "border-transparent text-slate-600 hover:text-[#101b69]"}`}>{t}</button>)}
          </div>

          {sub === "Students" && (
            <div className="space-y-3">
              <label className="relative block max-w-sm"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or admission no." className={`${controlClass} !pl-9`} /></label>
              <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[460px] border-collapse"><thead><tr><th className={head}>Adm. No.</th><th className={head}>Name</th><th className={head}>Status</th><th className={head}>Action</th></tr></thead>
                <tbody>{list.map((s) => <tr key={s.studentId}><td className={cell}>{s.admissionNo}</td><td className={cell}>{s.name}</td><td className={cell}><span className="rounded-md bg-emerald-100 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">Active</span></td><td className={cell}><PrimaryButton type="button" onClick={() => setView(s)}>View Student</PrimaryButton></td></tr>)}
                  {(!roster || list.length === 0) && <tr><td colSpan={4} className="px-4 py-8 text-center text-[13px] text-slate-500">{!roster ? "Loading…" : roster.length === 0 ? "No active students in this class." : "No student matches your search."}</td></tr>}</tbody></table></div>
            </div>
          )}

          {sub === "Attendance" && sid !== null && <Mark c={c} fixedSection={sid} />}

          {sub === "Assignments" && (
            <div className="space-y-3">
              <div className="flex justify-end"><PrimaryButton type="button" disabled={!c.opts.pairs.some((p) => p.sectionId === sid)} onClick={() => setCreate({ kind: "Assignment", id: null, sectionId: String(sid), subjectId: "", title: "", description: "", dueDate: "", maxMarks: "100", status: "PUBLISHED" })}><Plus size={13} />Create Assignment</PrimaryButton></div>
              <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[560px] border-collapse"><thead><tr><th className={head}>Title</th><th className={head}>Due Date</th><th className={head}>Submitted</th><th className={head}>Status</th><th className={head}>Action</th></tr></thead>
                <tbody>{asg?.map((a) => <tr key={a.id}><td className={cell}>{a.title}<span className="block text-[11px] text-slate-500">{a.subject}</span></td><td className={cell}>{shortDay(a.dueDate)}</td><td className={cell}>{a.submitted}/{a.total}</td><td className={cell}>{tint(ST, a.status)}</td><td className={cell}><PrimaryButton type="button" onClick={() => setGrade(a)}>View & Grade</PrimaryButton></td></tr>)}
                  {(!asg || asg.length === 0) && <tr><td colSpan={5} className="px-4 py-8 text-center text-[13px] text-slate-500">{!asg ? "Loading…" : "No assignments for this class yet."}</td></tr>}</tbody></table></div>
            </div>
          )}

          {sub === "Marks" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end gap-4">
                <Field label="Term" className="w-44"><select value={term} onChange={(e) => { setTerm(e.target.value); setTaskKey(""); }} className={controlClass}><option value="">All</option>{terms.map((t) => <option key={t} value={t}>{t}</option>)}</select></Field>
                <Field label="Assessment" className="w-72"><select value={taskKey} onChange={(e) => setTaskKey(e.target.value)} className={controlClass}><option value="">Choose…</option>{shownTasks.map((t) => <option key={`${t.examId}-${t.subjectId}`} value={`${t.examId}-${t.subjectId}`}>{t.exam} · {t.subject}</option>)}</select></Field>
              </div>
              {!tasks && <p className="text-[13px] text-slate-500">Loading…</p>}
              {tasks && mine.length === 0 && <p className="rounded-lg border border-dashed border-[#cfe0f6] px-4 py-8 text-center text-[13px] text-slate-500">No exams are scheduled for the subjects you teach in this class yet.</p>}
              {tasks && mine.length > 0 && !task && <p className="text-[13px] text-slate-500">Choose an assessment to enter or review marks.</p>}
              {task && <EntryPanel key={taskKey} c={c} t={task} onClose={() => setTaskKey("")} onChanged={() => { setTasks(null); setNonce((n) => n + 1); }} />}
            </div>
          )}
        </section>

        <div ref={profile} className={`${box} h-fit`}>
          <h2 className="mb-3 text-[16px] font-extrabold text-[#101b69]">Class Profile</h2>
          {cur && (
            <div className="overflow-hidden rounded-xl border border-[#cfe0f6]">
              <div className="bg-[#dbeafe] px-4 py-2.5 text-[16px] font-extrabold text-[#101b69]">{cur.label}</div>
              <dl className="grid grid-cols-[120px_1fr] gap-y-2 px-4 py-3 text-[13px] text-[#17245e]">
                <dt className="font-bold text-[#101b69]">Academic Year</dt><dd>{cur.yearName ?? c.opts.yearName ?? "—"}</dd>
                <dt className="font-bold text-[#101b69]">Class Teacher</dt><dd>{cur.classTeacherName ?? "—"}</dd>
                <dt className="font-bold text-[#101b69]">Students</dt><dd>{cur.students}</dd>
                <dt className="font-bold text-[#101b69]">Room</dt><dd>{cur.room ?? "—"}</dd>
                <dt className="font-bold text-[#101b69]">Subject</dt><dd>{cur.subjects.join(", ") || "—"}</dd>
                <dt className="font-bold text-[#101b69]">Attendance</dt><dd className={toneFor(cur.attendancePct, c.opts.minAttendance)}>{pctText(cur.attendancePct)}{cur.atRisk > 0 ? ` · ${cur.atRisk} below ${c.opts.minAttendance}%` : ""}</dd>
              </dl>
            </div>
          )}
          <PrimaryButton type="button" className="mt-4 w-full justify-center" onClick={() => nav("/teacher/timetable")}>View Timetable</PrimaryButton>
        </div>
      </div>

      {view && <StudentModal s={view} p={prog?.rows.find((r) => r.studentId === view.studentId)} min={c.opts.minAttendance} onClose={() => setView(null)} />}
      {grade && <Submissions c={c} a={grade} onClose={() => setGrade(null)} onChanged={() => setNonce((n) => n + 1)} />}
      {create && <Modal title="Create Assignment" wide onClose={() => setCreate(null)}><FormPanel c={c} init={create} onClose={() => setCreate(null)} onSaved={() => { setCreate(null); c.flash("Assignment saved."); setNonce((n) => n + 1); }} /></Modal>}
    </div>
  );
}

export default function TeacherClasses() {
  return <TeacherPage title="My Classes" icon={<Users size={22} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
