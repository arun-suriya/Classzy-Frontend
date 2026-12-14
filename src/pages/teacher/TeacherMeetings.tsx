import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { CalendarCheck, CalendarClock, CheckCircle2, Plus, RefreshCw, UsersRound } from "lucide-react";
import { api } from "../../services/api";
import type { TmPage, TmRow, TcRosterRow } from "../../services/api";
import { Field, OutlineButton, PrimaryButton, controlClass, textareaClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs, shortDay, t12, tint } from "../school/DeskShared";
import { Modal } from "../school/SchoolUi";
import { TabBar, TeacherPage, iso } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const TABS = ["Upcoming Meetings", "Past Meetings", "Meeting Requests"] as const;
type Tab = (typeof TABS)[number];
const KEY: Record<Tab, string> = { "Upcoming Meetings": "UPCOMING", "Past Meetings": "PAST", "Meeting Requests": "REQUESTS" };
const box = "rounded-xl border border-[#d8e9fb] bg-white p-4";
const th = "border-b border-[#d8e9fb] bg-[#eef5fe] px-3 py-2 text-left text-[12px] font-bold text-[#101b69]";
const tdc = "border-b border-[#e3eefc] px-3 py-2 text-[13px] text-[#17245e]";
const btn = "inline-flex items-center gap-1.5 rounded-md border border-blue-500 px-3 py-1 text-[12px] font-semibold text-blue-600 hover:bg-blue-50";
const good = "inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1 text-[12px] font-semibold text-white hover:bg-emerald-700";
const bad = "inline-flex items-center gap-1.5 rounded-md border border-rose-400 px-3 py-1 text-[12px] font-semibold text-rose-600 hover:bg-rose-50";

const TOPICS: [string, string][] = [["PROGRESS", "Progress Discussion"], ["BEHAVIOUR", "Behaviour Concern"], ["ATTENDANCE", "Attendance Concern"], ["GENERAL", "General Discussion"], ["OTHER", "Other"]];
const OUTCOMES: [string, string][] = [["ON_TRACK", "On Track"], ["IMPROVING", "Improving"], ["NEEDS_SUPPORT", "Needs Support"], ["CONCERN", "Concern"], ["NO_SHOW", "Parent did not attend"]];
const MODES: [string, string][] = [["IN_PERSON", "In Person"], ["ONLINE", "Online"], ["PHONE", "Phone"]];
const DURATIONS = [15, 20, 30, 45, 60, 90];
const label = (list: [string, string][], k: string | null) => list.find(([c]) => c === k)?.[1] ?? k ?? "—";

const STATUS: Record<string, [string, string]> = {
  SCHEDULED: ["Scheduled", "bg-sky-100 text-sky-700"], COMPLETED: ["Completed", "bg-emerald-100 text-emerald-700"], CANCELLED: ["Cancelled", "bg-slate-200 text-slate-600"],
  REQUESTED: ["Pending", "bg-amber-100 text-amber-800"], PROPOSED: ["New time proposed", "bg-violet-100 text-violet-700"], DECLINED: ["Declined", "bg-rose-100 text-rose-700"], ACCEPTED: ["Accepted", "bg-emerald-100 text-emerald-700"],
  AWAITING: ["Awaiting outcome", "bg-amber-100 text-amber-800"],
};
const FOLLOW: Record<string, [string, string]> = { PENDING: ["Pending", "bg-amber-100 text-amber-800"], OVERDUE: ["Overdue", "bg-rose-100 text-rose-700"], COMPLETED: ["Completed", "bg-emerald-100 text-emerald-700"] };

const plus = (d: string, days: number) => { const x = new Date(`${d}T00:00:00`); x.setDate(x.getDate() + days); return iso(x); };
const slot = (r: TmRow) => `${shortDay(r.date)}, ${t12(r.start)} – ${t12(r.end)}`;
const started = (r: TmRow, today: string, nowHm: string) => r.date < today || (r.date === today && r.start <= nowHm);
function Empty({ cols, text }: { cols: number; text: string }) { return <tr><td colSpan={cols} className="px-4 py-8 text-center text-[13px] text-slate-500">{text}</td></tr>; }
function Table({ heads, children, min = 640 }: { heads: string[]; children: ReactNode; min?: number }) {
  return <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full border-collapse" style={{ minWidth: min }}><thead><tr>{heads.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}
function Chip({ icon, value, label: l, tone }: { icon: ReactNode; value: number; label: string; tone: string }) {
  return <div className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 ${tone}`}><span className="shrink-0">{icon}</span><div className="leading-tight"><div className="text-[18px] font-extrabold text-[#101b69]">{value}</div><div className="text-[11px] text-[#17245e]">{l}</div></div></div>;
}

// ---------------------------------------------------------------- schedule / request / accept / reschedule / propose

type Kind = "new" | "request" | "accept" | "reschedule" | "propose";
const TITLE: Record<Kind, [string, string]> = { new: ["Schedule Meeting", "Send Invitation"], request: ["Log a Parent Request", "Save Request"], accept: ["Confirm Meeting", "Confirm Meeting"], reschedule: ["Reschedule Meeting", "Save and Notify Parent"], propose: ["Propose a New Time", "Send Proposal"] };

function MeetingModal({ c, kind, row, sections, onClose, onSaved }: { c: TCtx; kind: Kind; row: TmRow | null; sections: { id: number; label: string }[]; onClose: () => void; onSaved: (m: string) => void }) {
  const fixed = kind !== "new" && kind !== "request"; // the student and topic come from the existing meeting
  const [sid, setSid] = useState(sections[0] ? String(sections[0].id) : "");
  const [students, setStudents] = useState<TcRosterRow[]>([]);
  const [guardians, setGuardians] = useState<Record<number, string>>({});
  const [f, setF] = useState({
    studentId: row ? String(row.studentId) : "", topic: row?.topic ?? "PROGRESS", date: row?.date ?? plus(c.opts.today, 1), startTime: row?.start ?? "16:00", duration: String(row?.duration ?? 30),
    mode: row?.mode ?? "IN_PERSON", place: row?.place ?? "", agenda: row?.agenda ?? "",
  });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (fixed || !sid) return;
    let live = true;
    api.teacher.roster(Number(sid)).then((r) => { if (live) { setStudents(r.students); setF((o) => ({ ...o, studentId: r.students.some((s) => String(s.studentId) === o.studentId) ? o.studentId : "" })); } }).catch((e) => { if (live) c.onError(errText(e)); });
    api.teacher.guardians(Number(sid)).then((g) => { if (live) setGuardians(Object.fromEntries(g.map((x) => [x.studentId, x.guardianName ? `${x.guardianName}${x.relationship ? ` (${x.relationship})` : ""}` : "Not recorded"]))); }).catch(() => undefined);
    return () => { live = false; };
  }, [sid, fixed]); // eslint-disable-line react-hooks/exhaustive-deps
  const needPlace = kind !== "request" && kind !== "propose" && f.mode !== "PHONE";
  const placeLabel = f.mode === "ONLINE" ? "Meeting Link" : "Location";
  const save = async () => {
    setBusy(true); setErrs({});
    const slotBody = { date: f.date, startTime: f.startTime, duration: Number(f.duration), mode: f.mode, place: f.place || null };
    try {
      if (kind === "new" || kind === "request") {
        const b = { studentId: f.studentId ? Number(f.studentId) : null, topic: f.topic, ...slotBody, agenda: f.agenda || null };
        if (kind === "new") await api.teacher.scheduleMeeting(b); else await api.teacher.logMeetingRequest(b);
        onSaved(kind === "new" ? "Meeting scheduled and the invitation recorded in the parent's thread." : "Parent request logged.");
      } else if (kind === "accept" && row) { await api.teacher.acceptMeeting(row.id, slotBody); onSaved("Meeting confirmed and the parent has been told."); }
      else if (kind === "reschedule" && row) { await api.teacher.rescheduleMeeting(row.id, slotBody); onSaved("Meeting rescheduled and the parent has been told."); }
      else if (kind === "propose" && row) { await api.teacher.proposeMeeting(row.id, { date: f.date, startTime: f.startTime, duration: Number(f.duration) }); onSaved("New time proposed to the parent."); }
      onClose();
    } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={TITLE[kind][0]} wide onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        {fixed ? <>
          <Field label="Student"><input readOnly value={`${row?.student ?? ""}${row?.classLabel ? ` · ${row.classLabel}` : ""}`} className={`${controlClass} bg-slate-50`} /></Field>
          <Field label="Parent / Guardian"><input readOnly value={row?.guardian ? `${row.guardian}${row.relation ? ` (${row.relation})` : ""}` : "Not recorded"} className={`${controlClass} bg-slate-50`} /></Field>
        </> : <>
          <Field label="Class" required><select value={sid} onChange={(e) => setSid(e.target.value)} className={controlClass}>{sections.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></Field>
          <Field label="Student" required><select value={f.studentId} onChange={(e) => setF({ ...f, studentId: e.target.value })} className={controlClass}><option value="">Select student</option>{students.map((s) => <option key={s.studentId} value={s.studentId}>{s.name}</option>)}</select><FieldErr errs={errs} k="studentId" /></Field>
          <Field label="Parent / Guardian"><input readOnly value={f.studentId ? guardians[Number(f.studentId)] ?? "…" : "Choose a student"} className={`${controlClass} bg-slate-50`} /></Field>
          <Field label="Meeting Type" required><select value={f.topic} onChange={(e) => setF({ ...f, topic: e.target.value })} className={controlClass}>{TOPICS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><FieldErr errs={errs} k="topic" /></Field>
        </>}
        {kind === "propose" && <p className="text-[12px] text-slate-500 sm:col-span-2">The parent asked for {row ? `${shortDay(row.requestedDate ?? row.date)}, ${t12(row.requestedTime ?? row.start)}` : "a slot"}. Choose the time you can offer instead.</p>}
        <Field label="Date" required><input type="date" min={c.opts.today} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="date" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Start Time" required><input type="time" step={300} value={f.startTime} onChange={(e) => setF({ ...f, startTime: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="startTime" /></Field>
          <Field label="Duration" required><select value={f.duration} onChange={(e) => setF({ ...f, duration: e.target.value })} className={controlClass}>{DURATIONS.map((d) => <option key={d} value={d}>{d} min</option>)}</select><FieldErr errs={errs} k="duration" /></Field>
        </div>
        {kind !== "propose" && <Field label="Mode" required><select value={f.mode} onChange={(e) => setF({ ...f, mode: e.target.value })} className={controlClass}>{MODES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><FieldErr errs={errs} k="mode" /></Field>}
        {needPlace && <Field label={placeLabel} required><input value={f.place} maxLength={300} placeholder={f.mode === "ONLINE" ? "https://…" : "e.g. Staff room 2"} onChange={(e) => setF({ ...f, place: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="place" /></Field>}
      </div>
      {(kind === "new" || kind === "request") && <Field label={kind === "request" ? "What the parent asked for" : "Agenda"} optional><textarea value={f.agenda} maxLength={1000} placeholder="Discuss recent assessment results and next steps." onChange={(e) => setF({ ...f, agenda: e.target.value })} className={`${textareaClass} !h-20`} /></Field>}
      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-slate-500">{kind === "request" ? "Parents can't log in yet, so record a request they made by phone or in writing." : "The message is recorded in the parent's thread under Communication. It isn't sent by SMS or e-mail."}</p>
        <span className="flex gap-2"><OutlineButton type="button" onClick={onClose} disabled={busy}>Cancel</OutlineButton><PrimaryButton type="button" onClick={() => void save()} disabled={busy}>{busy ? "Saving…" : TITLE[kind][1]}</PrimaryButton></span>
      </div>
    </Modal>
  );
}

function ReasonModal({ c, title, ask, action, onClose, onDone }: { c: TCtx; title: string; ask: string; action: (reason: string) => Promise<unknown>; onClose: () => void; onDone: () => void }) {
  const [why, setWhy] = useState("");
  const [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); try { await action(why); onDone(); onClose(); } catch (e) { c.onError(errText(e)); } finally { setBusy(false); } };
  return (
    <Modal title={title} onClose={onClose}>
      <Field label={ask} optional><textarea value={why} maxLength={300} onChange={(e) => setWhy(e.target.value)} className={`${textareaClass} !h-20`} /></Field>
      <p className="text-[11px] text-slate-500">The parent is told in their message thread.</p>
      <div className="flex justify-end gap-2"><OutlineButton type="button" onClick={onClose} disabled={busy}>Back</OutlineButton><PrimaryButton type="button" onClick={() => void go()} disabled={busy}>{busy ? "Saving…" : title}</PrimaryButton></div>
    </Modal>
  );
}

function OutcomeModal({ c, row, onClose, onSaved }: { c: TCtx; row: TmRow; onClose: () => void; onSaved: () => void }) {
  const [outcome, setOutcome] = useState("");
  const [notes, setNotes] = useState("");
  const [fu, setFu] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); setErrs({});
    try { await api.teacher.completeMeeting(row.id, { outcome, notes, followUpDate: fu || null }); c.flash("Outcome recorded and added to the student's notes."); onSaved(); onClose(); }
    catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title="Record Outcome" onClose={onClose}>
      <p className="text-[12px] text-slate-500">{row.student} · {slot(row)} · {label(TOPICS, row.topic)}</p>
      <Field label="Outcome" required><select value={outcome} onChange={(e) => setOutcome(e.target.value)} className={controlClass}><option value="">Select outcome</option>{OUTCOMES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select><FieldErr errs={errs} k="outcome" /></Field>
      <Field label="Notes" optional><textarea value={notes} maxLength={2000} placeholder="What was discussed and agreed" onChange={(e) => setNotes(e.target.value)} className={`${textareaClass} !h-24`} /></Field>
      <Field label="Follow-up Date" optional className="w-48"><input type="date" min={row.date} value={fu} onChange={(e) => setFu(e.target.value)} className={controlClass} /><FieldErr errs={errs} k="followUpDate" /></Field>
      <p className="text-[11px] text-slate-500">A short note is also added to the student's Behaviour notes so the other teachers of the class can see it.</p>
      <div className="flex justify-end gap-2"><OutlineButton type="button" onClick={onClose} disabled={busy}>Cancel</OutlineButton><PrimaryButton type="button" onClick={() => void save()} disabled={busy}>{busy ? "Saving…" : "Save Outcome"}</PrimaryButton></div>
    </Modal>
  );
}

function NotesModal({ c, row, onClose, onChanged }: { c: TCtx; row: TmRow; onClose: () => void; onChanged: () => void }) {
  const [r, setR] = useState(row);
  const done = async () => { try { setR(await api.teacher.meetingFollowUp(r.id)); c.flash("Follow-up marked as completed."); onChanged(); } catch (e) { c.onError(errText(e)); } };
  const overdue = r.followUpStatus === "PENDING" && !!r.followUpDate && r.followUpDate < c.opts.today;
  const line = (k: string, v: ReactNode) => <div className="grid grid-cols-[120px_1fr] gap-2"><dt className="text-slate-500">{k}</dt><dd className="font-medium text-[#17245e]">{v}</dd></div>;
  return (
    <Modal title="Meeting notes" wide onClose={onClose}>
      <dl className="space-y-2 text-[13px]">
        {line("Student", `${r.student}${r.classLabel ? ` · ${r.classLabel}` : ""}`)}{line("Guardian", r.guardian ? `${r.guardian}${r.relation ? ` (${r.relation})` : ""}` : "Not recorded")}
        {line("When", slot(r))}{line("Type", label(TOPICS, r.topic))}{line("Mode", `${label(MODES, r.mode)}${r.place ? ` – ${r.place}` : ""}`)}
        {line("Agenda", r.agenda ?? "—")}{line("Outcome", r.outcome ? label(OUTCOMES, r.outcome) : "—")}{line("Notes", <span className="whitespace-pre-wrap">{r.outcomeNotes ?? "—"}</span>)}
        {r.statusNote && line("Note", r.statusNote)}
        {line("Follow-up", r.followUpStatus === "NONE" ? "—" : <span className="inline-flex items-center gap-2">{tint(FOLLOW, overdue ? "OVERDUE" : r.followUpStatus)}{r.followUpDate ? `by ${shortDay(r.followUpDate)}` : ""}</span>)}
      </dl>
      <div className="flex justify-end gap-2">{r.followUpStatus === "PENDING" && <PrimaryButton type="button" onClick={() => void done()}>Mark follow-up completed</PrimaryButton>}<OutlineButton type="button" onClick={onClose}>Close</OutlineButton></div>
    </Modal>
  );
}

// ---------------------------------------------------------------- page

type Dlg = { kind: Kind; row: TmRow | null } | { kind: "outcome" | "notes" | "decline" | "cancel"; row: TmRow };

function Body({ c }: { c: TCtx }) {
  const today = c.opts.today;
  const nowHm = new Date().toTimeString().slice(0, 5);
  const [tab, setTab] = useState<Tab>("Upcoming Meetings");
  const [sec, setSec] = useState("");
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  const [data, setData] = useState<TmPage | null>(null);
  const [dlg, setDlg] = useState<Dlg | null>(null);
  const [tick, setTick] = useState(0);
  const sections = useMemo(() => c.opts.sections.map((s) => ({ id: s.sectionId, label: s.label })), [c.opts.sections]);
  const pick = (t: Tab) => { setTab(t); setStatus(""); if (t === "Upcoming Meetings") { setFrom(today); setTo(""); } else if (t === "Past Meetings") { setFrom(plus(today, -30)); setTo(today); } else { setFrom(""); setTo(""); } };
  useEffect(() => {
    setData(null);
    let live = true;
    api.teacher.meetings({ tab: KEY[tab], sectionId: sec ? Number(sec) : null, from: from || undefined, to: to || undefined, status: status || undefined }).then((x) => { if (live) setData(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [tab, sec, from, to, status, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const refresh = () => setTick((t) => t + 1);
  const saved = (m: string) => { c.flash(m); refresh(); };
  if (sections.length === 0) return <div className={box}><p className="text-[13px] text-slate-500">You have no classes assigned yet, so there are no parents to meet.</p></div>;
  const s = data?.summary;
  const rows = data?.rows ?? [];
  return (
    <div className="space-y-3">
      <TabBar tabs={TABS} active={tab} onPick={pick} />
      {tab === "Upcoming Meetings" && (
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          <Chip icon={<CalendarClock size={22} className="text-blue-600" />} value={s?.upcoming ?? 0} label="Upcoming" tone="border-blue-200 bg-blue-50/60" />
          <Chip icon={<UsersRound size={22} className="text-violet-600" />} value={s?.requests ?? 0} label="Requests" tone="border-violet-200 bg-violet-50/60" />
          <Chip icon={<CheckCircle2 size={22} className="text-emerald-600" />} value={s?.completed ?? 0} label="Completed (last 90 days)" tone="border-emerald-200 bg-emerald-50/60" />
          <Chip icon={<RefreshCw size={22} className="text-amber-600" />} value={s?.followUps ?? 0} label="Follow-ups" tone="border-amber-200 bg-amber-50/60" />
        </div>
      )}
      <div className={`${box} space-y-3`}>
        <div className="flex flex-wrap items-end gap-3">
          <Field label="Class" className="w-44"><select value={sec} onChange={(e) => setSec(e.target.value)} className={controlClass}><option value="">All classes</option>{sections.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select></Field>
          {tab === "Meeting Requests"
            ? <Field label="Status" className="w-48"><select value={status} onChange={(e) => setStatus(e.target.value)} className={controlClass}><option value="">All Statuses</option><option value="REQUESTED">Pending</option><option value="PROPOSED">New time proposed</option><option value="ACCEPTED">Accepted</option><option value="DECLINED">Declined</option></select></Field>
            : <>
              <Field label="From" className="w-40"><input type="date" max={to || undefined} value={from} onChange={(e) => setFrom(e.target.value)} className={controlClass} /></Field>
              <Field label="To" className="w-40"><input type="date" min={from || undefined} value={to} onChange={(e) => setTo(e.target.value)} className={controlClass} /></Field>
            </>}
          <span className="ml-auto flex gap-2">
            {tab === "Meeting Requests" && <OutlineButton type="button" onClick={() => setDlg({ kind: "request", row: null })}><Plus size={14} />Log Parent Request</OutlineButton>}
            <PrimaryButton type="button" onClick={() => setDlg({ kind: "new", row: null })}><Plus size={14} />Schedule Meeting</PrimaryButton>
          </span>
        </div>

        {tab === "Upcoming Meetings" && (
          <Table heads={["Date & Time", "Student", "Mode", "Status", "Action"]} min={720}>
            {rows.map((r) => <tr key={r.id}>
              <td className={tdc}><span className="flex items-center gap-2"><CalendarCheck size={16} className="shrink-0 text-blue-600" /><span><span className="block font-semibold">{shortDay(r.date)}</span><span className="block text-[11px] text-slate-500">{t12(r.start)} – {t12(r.end)}</span></span></span></td>
              <td className={tdc}>{r.student}<span className="block text-[11px] text-slate-500">{r.classLabel} · {label(TOPICS, r.topic)}</span></td>
              <td className={tdc}>{label(MODES, r.mode)}{r.place && <span className="block max-w-[200px] truncate text-[11px] text-slate-500">{r.place}</span>}</td>
              <td className={tdc}>{tint(STATUS, "SCHEDULED")}</td>
              <td className={tdc}><span className="flex flex-wrap gap-2">
                {started(r, today, nowHm) ? <button type="button" className={good} onClick={() => setDlg({ kind: "outcome", row: r })}>Record outcome</button> : <button type="button" className={btn} onClick={() => setDlg({ kind: "reschedule", row: r })}><CalendarClock size={13} />Reschedule</button>}
                <button type="button" className={bad} onClick={() => setDlg({ kind: "cancel", row: r })}>Cancel</button></span></td>
            </tr>)}
            {rows.length === 0 && <Empty cols={5} text={!data ? "Loading…" : "No upcoming meetings. Use Schedule Meeting to invite a parent."} />}
          </Table>
        )}

        {tab === "Past Meetings" && (
          <Table heads={["Date", "Student", "Outcome", "Follow-up", "Action"]} min={720}>
            {rows.map((r) => {
              const wait = r.status === "SCHEDULED";
              const overdue = r.followUpStatus === "PENDING" && !!r.followUpDate && r.followUpDate < today;
              return <tr key={r.id}>
                <td className={tdc}><span className="block font-semibold">{shortDay(r.date)}</span><span className="block text-[11px] text-slate-500">{t12(r.start)} – {t12(r.end)}</span></td>
                <td className={tdc}>{r.student}<span className="block text-[11px] text-slate-500">{r.classLabel}</span></td>
                <td className={tdc}>{r.status === "CANCELLED" ? tint(STATUS, "CANCELLED") : wait ? tint(STATUS, "AWAITING") : label(OUTCOMES, r.outcome)}</td>
                <td className={tdc}>{r.followUpStatus === "NONE" ? "—" : tint(FOLLOW, overdue ? "OVERDUE" : r.followUpStatus)}</td>
                <td className={tdc}>{wait ? <button type="button" className={good} onClick={() => setDlg({ kind: "outcome", row: r })}>Record outcome</button> : <button type="button" className={btn} onClick={() => setDlg({ kind: "notes", row: r })}>View Notes</button>}</td>
              </tr>;
            })}
            {rows.length === 0 && <Empty cols={5} text={!data ? "Loading…" : "No past meetings in this range."} />}
          </Table>
        )}

        {tab === "Meeting Requests" && (
          <Table heads={["Student", "Requested Slot", "Topic", "Status", "Action"]} min={820}>
            {rows.map((r) => {
              const open = r.status === "REQUESTED" || r.status === "PROPOSED";
              const key = r.status === "SCHEDULED" || r.status === "COMPLETED" ? "ACCEPTED" : r.status;
              return <tr key={r.id}>
                <td className={`${tdc} font-semibold`}>{r.student}<span className="block text-[11px] font-normal text-slate-500">{r.classLabel}{r.guardian ? ` · ${r.guardian}` : ""}</span></td>
                <td className={tdc}><span className="block">{shortDay(r.requestedDate ?? r.date)}, {t12(r.requestedTime ?? r.start)}</span>{r.status === "PROPOSED" && <span className="block text-[11px] text-violet-700">Offered: {slot(r)}</span>}{r.status === "SCHEDULED" && <span className="block text-[11px] text-emerald-700">Meeting: {slot(r)}</span>}</td>
                <td className={tdc}>{label(TOPICS, r.topic)}{r.agenda && <span className="block max-w-[220px] truncate text-[11px] text-slate-500">{r.agenda}</span>}</td>
                <td className={tdc}>{tint(STATUS, key)}</td>
                <td className={tdc}>{open ? <span className="flex flex-wrap gap-2">
                  <button type="button" className={good} onClick={() => setDlg({ kind: "accept", row: r })}>Accept</button>
                  <button type="button" className={btn} onClick={() => setDlg({ kind: "propose", row: r })}><CalendarClock size={13} />Propose New Time</button>
                  <button type="button" className={bad} onClick={() => setDlg({ kind: "decline", row: r })}>Decline</button></span> : <span className="text-[12px] text-slate-400">—</span>}</td>
              </tr>;
            })}
            {rows.length === 0 && <Empty cols={5} text={!data ? "Loading…" : "No meeting requests. When a parent asks for a meeting, log it here with Log Parent Request."} />}
          </Table>
        )}
      </div>

      {dlg && (dlg.kind === "new" || dlg.kind === "request" || dlg.kind === "accept" || dlg.kind === "reschedule" || dlg.kind === "propose") && <MeetingModal c={c} kind={dlg.kind} row={dlg.row} sections={sections} onClose={() => setDlg(null)} onSaved={saved} />}
      {dlg && dlg.kind === "outcome" && <OutcomeModal c={c} row={dlg.row} onClose={() => setDlg(null)} onSaved={refresh} />}
      {dlg && dlg.kind === "notes" && <NotesModal c={c} row={dlg.row} onClose={() => setDlg(null)} onChanged={refresh} />}
      {dlg && dlg.kind === "decline" && <ReasonModal c={c} title="Decline Request" ask="Reason" action={(why) => api.teacher.declineMeeting(dlg.row.id, why)} onClose={() => setDlg(null)} onDone={() => saved("Request declined and the parent has been told.")} />}
      {dlg && dlg.kind === "cancel" && <ReasonModal c={c} title="Cancel Meeting" ask="Reason" action={(why) => api.teacher.cancelMeeting(dlg.row.id, why)} onClose={() => setDlg(null)} onDone={() => saved("Meeting cancelled and the parent has been told.")} />}
    </div>
  );
}

export default function TeacherMeetings() {
  return <TeacherPage title="Parent Meetings" icon={<UsersRound size={26} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
