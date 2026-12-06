import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BookOpen, CircleUser, ExternalLink, GraduationCap, IdCard, Pencil, Plus, SlidersHorizontal, Trash2, User } from "lucide-react";
import { api } from "../../services/api";
import type { TcNotif, TcPrefs, TcProfile } from "../../services/api";
import { Field, OutlineButton, PrimaryButton, controlClass, textareaClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs } from "../school/DeskShared";
import { Modal } from "../school/SchoolUi";
import { TeacherPage } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const NAV = [["overview", "Overview", User], ["personal", "Personal Details", IdCard], ["subjects", "Subjects & Classes", BookOpen], ["quals", "Qualifications", GraduationCap], ["notif", "Notifications", Bell], ["prefs", "Preferences", SlidersHorizontal]] as const;
const LANGS = ["English", "Hindi", "Tamil"];
const ZONES: [string, string][] = [["Asia/Kolkata", "IST (UTC+05:30)"], ["Asia/Dubai", "GST (UTC+04:00)"], ["Asia/Singapore", "SGT (UTC+08:00)"], ["Europe/London", "UK (UTC+00:00)"], ["America/New_York", "US Eastern (UTC−05:00)"]];
const DATES = ["DD MMM YYYY", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];
const head = "border-b border-[#d8e9fb] bg-[#eef5fe] px-3 py-2.5 text-left text-[12px] font-bold text-[#101b69]";
const cell = "border-b border-[#e3eefc] px-3 py-2.5 text-[13px] text-[#17245e]";

function Panel({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-[#d8e9fb] bg-white p-5">
      <h2 className="mb-4 flex items-center gap-2.5 text-[16px] font-extrabold text-[#101b69]"><span className="text-blue-600">{icon}</span>{title}</h2>
      {children}
    </section>
  );
}

function QualModal({ onClose, onSaved, onError }: { onClose: () => void; onSaved: (p: TcProfile) => void; onError: (m: string) => void }) {
  const [q, setQ] = useState({ title: "", institute: "", year: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); setErrs({});
    try { onSaved(await api.teacher.addQual({ title: q.title, institute: q.institute, year: q.year.trim() ? Number(q.year) : null })); }
    catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else onError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title="Add Qualification" onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Qualification" required className="sm:col-span-2"><input value={q.title} maxLength={120} onChange={(e) => setQ({ ...q, title: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="title" /></Field>
        <Field label="Institution" optional><input value={q.institute} maxLength={160} onChange={(e) => setQ({ ...q, institute: e.target.value })} className={controlClass} /></Field>
        <Field label="Year" optional><input inputMode="numeric" value={q.year} onChange={(e) => setQ({ ...q, year: e.target.value.replace(/\D/g, "").slice(0, 4) })} className={controlClass} /><FieldErr errs={errs} k="year" /></Field>
      </div>
      <p className="text-[11px] text-slate-500">New qualifications show as "Pending" until your school verifies them.</p>
      <div className="flex justify-end gap-2"><OutlineButton type="button" onClick={onClose}>Cancel</OutlineButton><PrimaryButton type="button" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Add Qualification"}</PrimaryButton></div>
    </Modal>
  );
}

function Body({ c }: { c: TCtx }) {
  const nav = useNavigate();
  const [p, setP] = useState<TcProfile | null>(null);
  const [active, setActive] = useState("overview");
  const [f, setF] = useState({ firstName: "", lastName: "", phone: "", about: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [nt, setNt] = useState<TcNotif | null>(null);
  const [pf, setPf] = useState<TcPrefs | null>(null);
  const [pfErrs, setPfErrs] = useState<Record<string, string>>({});
  const [addQ, setAddQ] = useState(false);
  const [busy, setBusy] = useState("");
  const personal = useRef<HTMLInputElement>(null);
  const apply = (x: TcProfile) => { setP(x); setF({ firstName: x.firstName ?? "", lastName: x.lastName ?? "", phone: x.phone ?? "", about: x.about ?? "" }); setNt(x.notif); setPf(x.prefs); };
  useEffect(() => { api.teacher.profile().then(apply).catch((e) => c.onError(errText(e))); }, [c.onError]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!p || !nt || !pf) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const run = async (key: string, fn: () => Promise<void>, onFields?: (e: Record<string, string>) => void) => {
    setBusy(key);
    try { await fn(); } catch (e) { const fe = fieldErrs(e); if (fe && onFields) onFields(fe); else c.onError(errText(e)); } finally { setBusy(""); }
  };
  const initials = (p.name ?? "T").split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const dirty = f.firstName !== (p.firstName ?? "") || f.lastName !== (p.lastName ?? "") || f.phone !== (p.phone ?? "") || f.about !== (p.about ?? "");
  const yn = (v: boolean, set: (b: boolean) => void, label: string) => <input type="checkbox" aria-label={label} checked={v} onChange={(e) => set(e.target.checked)} className="h-[18px] w-[18px] accent-blue-600" />;
  const rows: [string, keyof TcNotif, keyof TcNotif][] = [["Assignment Updates", "assignEmail", "assignApp"], ["Parent Messages", "parentEmail", "parentApp"], ["School Announcements", "announceEmail", "announceApp"]];

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-6">
        {NAV.map(([id, label, Icon]) => <button key={id} type="button" onClick={() => setActive(id)} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-[13px] font-semibold transition ${active === id ? "border-blue-400 bg-blue-50 text-blue-700 shadow-[0_2px_0_0_#60a5fa]" : "border-[#d8e9fb] bg-white text-[#17245e] hover:bg-blue-50/50"}`}><Icon size={15} />{label}</button>)}
      </div>

      {active === "overview" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <Panel title="Overview" icon={<User size={18} />}>
            <div className="flex flex-wrap gap-5">
              <span className="grid h-24 w-24 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-violet-700 to-blue-600 text-[28px] font-extrabold text-white">{initials}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2"><h3 className="text-[18px] font-extrabold text-[#101b69]">{p.name}</h3><PrimaryButton type="button" onClick={() => { setActive("personal"); setTimeout(() => personal.current?.focus(), 100); }}><Pencil size={13} />Edit Profile</PrimaryButton></div>
                <dl className="mt-2 grid grid-cols-[100px_1fr] gap-y-1.5 text-[13px]"><dt className="font-semibold text-[#101b69]">Teacher ID</dt><dd>{p.staffCode ?? "—"}</dd><dt className="font-semibold text-[#101b69]">Department</dt><dd>{p.department ?? "—"}</dd><dt className="font-semibold text-[#101b69]">Classes</dt><dd>{p.classes.length ? p.classes.join(", ") : "—"}</dd><dt className="font-semibold text-[#101b69]">Work Email</dt><dd className="break-all">{p.email ?? "—"}</dd><dt className="font-semibold text-[#101b69]">Mobile</dt><dd>{p.phone ?? "—"}</dd></dl>
              </div>
            </div>
            <hr className="my-4 border-[#e3eefc]" />
            <h4 className="text-[13px] font-bold text-[#101b69]">About Me</h4>
            <p className="mt-1 text-[13px] text-[#17245e]">{p.about || "Nothing added yet."}</p>
          </Panel>
          <Panel title="At a glance" icon={<BookOpen size={18} />}>
            <dl className="space-y-2 text-[13px]">
              {([["Academic year", p.yearName], ["Subjects", p.subjects.join(", ")], ["Class teacher of", p.classTeacherOf.join(", ")], ["Classes taught", String(p.sectionsTaught)], ["Qualifications", String(p.quals.length)]] as [string, string | null][]).map(([k, v]) => <div key={k} className="flex justify-between gap-3 border-b border-[#e3eefc] pb-2 last:border-0"><dt className="text-slate-500">{k}</dt><dd className="text-right font-semibold text-[#101b69]">{v || "—"}</dd></div>)}
            </dl>
          </Panel>
        </div>
      )}

      {active === "personal" && (
        <Panel title="Personal Details" icon={<IdCard size={18} />}>
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="First Name" required><input ref={personal} value={f.firstName} maxLength={100} onChange={(e) => setF({ ...f, firstName: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="firstName" /></Field>
            <Field label="Last Name" required><input value={f.lastName} maxLength={100} onChange={(e) => setF({ ...f, lastName: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="lastName" /></Field>
            <Field label="Work Email" required><input value={p.email ?? ""} readOnly disabled className={`${controlClass} bg-slate-50 text-slate-500`} /></Field>
            <Field label="Mobile" required><input value={f.phone} maxLength={30} onChange={(e) => setF({ ...f, phone: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="phone" /></Field>
            <Field label="About Me" optional className="md:col-span-2"><textarea value={f.about} maxLength={1000} onChange={(e) => setF({ ...f, about: e.target.value })} className={`${textareaClass} !h-24`} /></Field>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-500">Your work e-mail is your sign-in and can only be changed by your school administrator.</p>
            <div className="flex gap-2">
              <OutlineButton type="button" disabled={!dirty} onClick={() => { apply(p); setErrs({}); }}>Cancel</OutlineButton>
              <PrimaryButton type="button" disabled={busy === "p" || !dirty} onClick={() => void run("p", async () => { setErrs({}); apply(await api.teacher.saveProfile(f)); c.flash("Profile saved."); }, setErrs)}>{busy === "p" ? "Saving…" : "Save Changes"}</PrimaryButton>
            </div>
          </div>
        </Panel>
      )}

      {active === "subjects" && (
        <Panel title="Subjects & Classes" icon={<BookOpen size={18} />}>
          <div className="mb-3 flex items-center gap-3 text-[13px]"><span className="font-bold text-[#101b69]">Academic Year</span><span className="rounded-lg border border-[#cfe0f6] bg-[#f8fbff] px-3 py-1.5 font-semibold">{p.yearName ?? "—"}</span></div>
          <div className="overflow-hidden rounded-lg border border-[#d8e9fb]">
            <table className="w-full border-collapse"><thead><tr><th className={head}>Subject</th><th className={head}>Class</th><th className={head}>Role</th></tr></thead>
              <tbody>{p.assignments.map((a, i) => <tr key={i}><td className={cell}>{a.subject}</td><td className={cell}>{a.classLabel}</td><td className={cell}>{a.role}</td></tr>)}
                {p.assignments.length === 0 && <tr><td colSpan={3} className="px-3 py-8 text-center text-[13px] text-slate-500">No classes assigned yet. Your school assigns these through the class teacher setup and the timetable.</td></tr>}</tbody></table>
          </div>
          <div className="mt-4 flex justify-end"><PrimaryButton type="button" onClick={() => nav("/teacher/classes")}><ExternalLink size={13} />View Class</PrimaryButton></div>
        </Panel>
      )}

      {active === "quals" && (
        <Panel title="Qualifications" icon={<GraduationCap size={18} />}>
          <div className="overflow-hidden rounded-lg border border-[#d8e9fb]">
            <table className="w-full border-collapse"><thead><tr><th className={head}>Qualification</th><th className={head}>Institution</th><th className={head}>Year</th><th className={head}>Status</th><th className={head} /></tr></thead>
              <tbody>{p.quals.map((x) => (
                <tr key={x.id}><td className={cell}>{x.title}</td><td className={cell}>{x.institute ?? "—"}</td><td className={cell}>{x.year ?? "—"}</td>
                  <td className={cell}><span className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${x.status === "VERIFIED" ? "border border-emerald-300 bg-emerald-100 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{x.status === "VERIFIED" ? "Verified" : "Pending"}</span></td>
                  <td className={`${cell} text-right`}><button type="button" aria-label={`Remove ${x.title}`} onClick={() => { if (window.confirm(`Remove "${x.title}"?`)) void run("q", async () => apply(await api.teacher.removeQual(x.id))); }} className="text-slate-400 hover:text-rose-600"><Trash2 size={15} /></button></td></tr>))}
                {p.quals.length === 0 && <tr><td colSpan={5} className="px-3 py-8 text-center text-[13px] text-slate-500">No qualifications added yet.</td></tr>}</tbody></table>
          </div>
          <div className="mt-4 flex justify-end"><PrimaryButton type="button" onClick={() => setAddQ(true)}><Plus size={13} />Add Qualification</PrimaryButton></div>
        </Panel>
      )}

      {active === "notif" && (
        <Panel title="Notifications" icon={<Bell size={18} />}>
          <div className="overflow-hidden rounded-lg border border-[#d8e9fb]">
            <table className="w-full border-collapse"><thead><tr><th className={head}>Notification Category</th><th className={`${head} w-32 text-center`}>Email</th><th className={`${head} w-32 text-center`}>In-app</th></tr></thead>
              <tbody>{rows.map(([label, e, a]) => <tr key={label}><td className={cell}>{label}</td><td className={`${cell} text-center`}>{yn(nt[e], (b) => setNt({ ...nt, [e]: b }), `${label} by e-mail`)}</td><td className={`${cell} text-center`}>{yn(nt[a], (b) => setNt({ ...nt, [a]: b }), `${label} in-app`)}</td></tr>)}</tbody></table>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-[11px] text-slate-500">Your choices are saved; delivery by e-mail isn't switched on in this version.</p><PrimaryButton type="button" disabled={busy === "n"} onClick={() => void run("n", async () => { apply(await api.teacher.saveNotifications(nt)); c.flash("Notification settings saved."); })}>{busy === "n" ? "Saving…" : "Save Changes"}</PrimaryButton></div>
        </Panel>
      )}

      {active === "prefs" && (
        <Panel title="Preferences" icon={<SlidersHorizontal size={18} />}>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field label="Language" required><select value={pf.language} onChange={(e) => setPf({ ...pf, language: e.target.value })} className={controlClass}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select><FieldErr errs={pfErrs} k="language" /></Field>
            <Field label="Time Zone" required><select value={pf.timeZone} onChange={(e) => setPf({ ...pf, timeZone: e.target.value })} className={controlClass}>{ZONES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><FieldErr errs={pfErrs} k="timeZone" /></Field>
            <Field label="Date Format" required><select value={pf.dateFormat} onChange={(e) => setPf({ ...pf, dateFormat: e.target.value })} className={controlClass}>{DATES.map((d) => <option key={d}>{d}</option>)}</select><FieldErr errs={pfErrs} k="dateFormat" /></Field>
            <Field label="Default Class" optional><select value={pf.defaultSectionId ?? ""} onChange={(e) => setPf({ ...pf, defaultSectionId: e.target.value ? Number(e.target.value) : null })} className={controlClass}><option value="">None</option>{p.sectionOptions.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select><FieldErr errs={pfErrs} k="defaultSectionId" /></Field>
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-[11px] text-slate-500">Saved to your profile. Language, time zone and date format don't change the screens yet.</p><PrimaryButton type="button" disabled={busy === "f"} onClick={() => void run("f", async () => { setPfErrs({}); apply(await api.teacher.savePreferences(pf)); c.flash("Preferences saved."); }, setPfErrs)}>{busy === "f" ? "Saving…" : "Save Changes"}</PrimaryButton></div>
        </Panel>
      )}
      {addQ && <QualModal onClose={() => setAddQ(false)} onError={c.onError} onSaved={(x) => { apply(x); setAddQ(false); c.flash("Qualification added."); }} />}
    </div>
  );
}

export default function TeacherProfile() {
  return <TeacherPage title="My Profile" icon={<CircleUser size={26} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
