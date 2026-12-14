import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, ChevronRight, Download, Link2, Lock, Monitor, Settings, Smartphone, UserRound, Users } from "lucide-react";
import { api } from "../../services/api";
import type { TcNotif, TcPrefs, TcProfile, TsExtras } from "../../services/api";
import { Field, OutlineButton, PrimaryButton, controlClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs } from "../school/DeskShared";
import { Modal } from "../school/SchoolUi";
import { TabBar, TeacherPage, card, saveBlob } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const TABS = ["Profile", "Notifications", "Display & Preferences", "Privacy & Security", "Integrations"] as const;
type Tab = (typeof TABS)[number];
const LANGS = ["English", "Hindi", "Tamil"];
const ZONES: [string, string][] = [["Asia/Kolkata", "IST (UTC+05:30)"], ["Asia/Dubai", "GST (UTC+04:00)"], ["Asia/Singapore", "SGT (UTC+08:00)"], ["Europe/London", "UK (UTC+00:00)"], ["America/New_York", "US Eastern (UTC−05:00)"]];
const DATES = ["DD MMM YYYY", "DD/MM/YYYY", "MM/DD/YYYY", "YYYY-MM-DD"];
const THEMES: [string, string][] = [["SYSTEM", "System"], ["LIGHT", "Light"], ["DARK", "Dark"]];
const head = "border-b border-[#d8e9fb] bg-[#eef5fe] px-3 py-2.5 text-left text-[12px] font-bold text-[#101b69]";
const cell = "border-b border-[#e3eefc] px-3 py-2.5 text-[13px] text-[#17245e]";
const readOnly = `${controlClass} cursor-not-allowed bg-[#f1f4f9] text-slate-600`;

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div className="grid items-start gap-1 sm:grid-cols-[170px_minmax(0,420px)] sm:gap-4"><div className="pt-2 text-[13px] font-bold text-[#101b69]">{label}</div><div>{children}</div></div>;
}
function Check({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return <input type="checkbox" checked={on} aria-label={label} onChange={(e) => set(e.target.checked)} className="h-4 w-4 cursor-pointer accent-blue-600" />;
}
const browser = () => {
  const u = navigator.userAgent;
  const b = /Edg\//.test(u) ? "Microsoft Edge" : /OPR\//.test(u) ? "Opera" : /Chrome\//.test(u) ? "Chrome" : /Firefox\//.test(u) ? "Firefox" : /Safari\//.test(u) ? "Safari" : "Web browser";
  const os = /Windows/.test(u) ? "Windows" : /Android/.test(u) ? "Android" : /iPhone|iPad/.test(u) ? "iOS" : /Mac OS/.test(u) ? "macOS" : /Linux/.test(u) ? "Linux" : "";
  return `${b}${os ? ` on ${os}` : ""}`;
};

function PasswordModal({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [other, setOther] = useState("");
  const [busy, setBusy] = useState(false);
  const save = async () => {
    setBusy(true); setErrs({}); setOther("");
    try { await api.teacher.changePassword(f); onDone(); }
    catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else setOther(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title="Change Password" onClose={onClose}>
      <div className="space-y-3">
        <Field label="Current password" required><input type="password" autoComplete="current-password" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="current" /></Field>
        <Field label="New password" required><input type="password" autoComplete="new-password" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="next" /></Field>
        <Field label="Confirm new password" required><input type="password" autoComplete="new-password" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="confirm" /></Field>
        <p className="text-[11px] text-slate-500">At least 8 characters, with a letter and a number.</p>
        {other && <p className="text-[12px] font-semibold text-rose-600">{other}</p>}
      </div>
      <div className="flex justify-end gap-2"><OutlineButton type="button" onClick={onClose}>Cancel</OutlineButton><PrimaryButton type="button" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Change Password"}</PrimaryButton></div>
    </Modal>
  );
}

function Body({ c }: { c: TCtx }) {
  const nav = useNavigate();
  const [tab, setTab] = useState<Tab>("Profile");
  const [p, setP] = useState<TcProfile | null>(null);
  const [ex, setEx] = useState<TsExtras | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [nt, setNt] = useState<TcNotif | null>(null);
  const [meet, setMeet] = useState({ email: true, app: true });
  const [pf, setPf] = useState<TcPrefs | null>(null);
  const [theme, setTheme] = useState("SYSTEM");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const [pwd, setPwd] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const pick = useRef<HTMLInputElement>(null);

  const adopt = useCallback((x: TcProfile) => { setP(x); setName(x.name ?? ""); setPhone(x.phone ?? ""); setNt(x.notif); setPf(x.prefs); }, []);
  const adoptEx = useCallback((x: TsExtras) => { setEx(x); setMeet({ email: x.meetEmail, app: x.meetApp }); setTheme(x.theme); }, []);
  useEffect(() => {
    api.teacher.profile().then(adopt).catch((e) => c.onError(errText(e)));
    api.teacher.setExtras().then(adoptEx).catch((e) => c.onError(errText(e)));
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!ex?.photoFileId) { setPhotoUrl(null); return; }
    let url = ""; let live = true;
    api.teacher.downloadFile(ex.photoFileId).then((b) => { if (live) { url = URL.createObjectURL(b); setPhotoUrl(url); } }).catch(() => { if (live) setPhotoUrl(null); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [ex?.photoFileId]);

  const run = async (key: string, work: () => Promise<void>) => { setBusy(key); setErrs({}); try { await work(); } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(""); } };

  const saveProfile = () => run("profile", async () => {
    if (!p) return;
    const t = name.trim().split(/\s+/).filter(Boolean);
    if (t.length < 2) { setErrs({ name: "Enter your first and last name." }); return; }
    const x = await api.teacher.saveProfile({ firstName: t[0], lastName: t.slice(1).join(" "), phone, about: p.about ?? "" });
    adopt(x); c.flash("Profile saved.");
  });
  const saveNotif = () => run("notif", async () => {
    if (!nt) return;
    adopt(await api.teacher.saveNotifications(nt));
    adoptEx(await api.teacher.saveSetExtras({ meetEmail: meet.email, meetApp: meet.app, theme }));
    c.flash("Notification settings saved.");
  });
  const savePrefs = () => run("prefs", async () => {
    if (!pf) return;
    adopt(await api.teacher.savePreferences(pf));
    adoptEx(await api.teacher.saveSetExtras({ meetEmail: meet.email, meetApp: meet.app, theme }));
    c.flash("Preferences saved.");
  });
  const changePhoto = (file: File | undefined) => {
    if (!file) return;
    void run("photo", async () => {
      if (!/^image\/(png|jpeg|webp|gif)$/.test(file.type)) throw new Error("Use a PNG, JPG, WebP or GIF image.");
      if (file.size > 2 * 1024 * 1024) throw new Error("The photo must be 2 MB or smaller.");
      const up = await api.teacher.uploadFile(file);
      adoptEx(await api.teacher.setPhoto(up.id)); c.flash("Photo updated.");
    });
  };
  const exportData = () => run("export", async () => { saveBlob(await api.teacher.exportData(), "my-classzy-data.json"); c.flash("Your data was downloaded."); });
  const calendar = () => run("ics", async () => { saveBlob(await api.teacher.calendarIcs(), "classzy-calendar.ics"); c.flash("Calendar file downloaded. Import it in Google Calendar, Outlook or Apple Calendar."); });

  if (!p || !nt || !pf || !ex) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const initials = (p.name ?? "T").split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const links: [string, ReactNode, () => void][] = [
    ["Change Password", <Lock size={18} />, () => { setTab("Privacy & Security"); setPwd(true); }],
    ["Update Contact Details", <UserRound size={18} />, () => setTab("Profile")],
    ["View Connected Devices", <Monitor size={18} />, () => setTab("Privacy & Security")],
    ["Download My Data", <Download size={18} />, () => void exportData()],
  ];

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
      <div className="space-y-3">
        <TabBar tabs={TABS} active={tab} onPick={setTab} />

        {tab === "Profile" && (
          <section className={`${card} space-y-4`}>
            <div className="grid gap-6 md:grid-cols-[180px_minmax(0,1fr)]">
              <div className="flex flex-col items-center gap-3">
                {photoUrl ? <img src={photoUrl} alt="" className="h-24 w-24 rounded-full border border-blue-100 object-cover" /> : <span className="grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-violet-700 to-blue-600 text-[26px] font-bold text-white">{initials || <Users size={36} />}</span>}
                <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => { changePhoto(e.target.files?.[0]); e.target.value = ""; }} />
                <OutlineButton type="button" disabled={busy === "photo"} onClick={() => pick.current?.click()}>{busy === "photo" ? "Uploading…" : "Change Photo"}</OutlineButton>
                {ex.photoFileId && <button type="button" className="text-[12px] font-semibold text-rose-600 hover:underline" onClick={() => void run("photo", async () => { adoptEx(await api.teacher.removePhoto()); c.flash("Photo removed."); })}>Remove photo</button>}
              </div>
              <div className="space-y-3">
                <Row label="Full Name"><input value={name} maxLength={200} onChange={(e) => setName(e.target.value)} className={controlClass} /><FieldErr errs={{ ...errs, name: errs.name ?? errs.firstName ?? errs.lastName ?? "" }} k="name" /></Row>
                <Row label="Work Email"><input value={p.email ?? ""} readOnly className={readOnly} /></Row>
                <Row label="Phone Number"><input value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} className={controlClass} /><FieldErr errs={errs} k="phone" /></Row>
                <Row label="Department"><input value={p.department ?? "—"} readOnly className={readOnly} /></Row>
                <Row label="Assigned Classes"><input value={p.classes.length ? p.classes.join(", ") : "—"} readOnly className={readOnly} /></Row>
                <p className="text-[11px] text-slate-500">Email, department and classes are set by your school administrator. Qualifications and subjects are on My Profile.</p>
              </div>
            </div>
            <div className="flex justify-end"><PrimaryButton type="button" disabled={busy === "profile"} onClick={() => void saveProfile()}>{busy === "profile" ? "Saving…" : "Save Changes"}</PrimaryButton></div>
          </section>
        )}

        {tab === "Notifications" && (
          <section className={`${card} space-y-4`}>
            <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]">
              <table className="w-full min-w-[420px] border-collapse"><thead><tr><th className={head}>Notification Type</th><th className={`${head} text-center`}>Email</th><th className={`${head} text-center`}>In-app</th></tr></thead><tbody>
                {([["Parent Messages", nt.parentEmail, nt.parentApp, (v: boolean) => setNt({ ...nt, parentEmail: v }), (v: boolean) => setNt({ ...nt, parentApp: v })],
                  ["Assignments", nt.assignEmail, nt.assignApp, (v: boolean) => setNt({ ...nt, assignEmail: v }), (v: boolean) => setNt({ ...nt, assignApp: v })],
                  ["Announcements", nt.announceEmail, nt.announceApp, (v: boolean) => setNt({ ...nt, announceEmail: v }), (v: boolean) => setNt({ ...nt, announceApp: v })],
                  ["Meeting Reminders", meet.email, meet.app, (v: boolean) => setMeet({ ...meet, email: v }), (v: boolean) => setMeet({ ...meet, app: v })]] as [string, boolean, boolean, (v: boolean) => void, (v: boolean) => void][]).map(([l, e, a, se, sa]) => (
                  <tr key={l}><td className={`${cell} font-semibold`}>{l}</td><td className={`${cell} text-center`}><Check on={e} set={se} label={`${l} by email`} /></td><td className={`${cell} text-center`}><Check on={a} set={sa} label={`${l} in-app`} /></td></tr>))}
              </tbody></table>
            </div>
            <p className="text-[11px] text-slate-500">The bell at the top counts new announcements and parent meetings (today, tomorrow or waiting for an answer) when their In-app box is ticked. E-mail choices are saved, but the portal doesn't send e-mail yet.</p>
            <div className="flex justify-end"><PrimaryButton type="button" disabled={busy === "notif"} onClick={() => void saveNotif()}>{busy === "notif" ? "Saving…" : "Save Changes"}</PrimaryButton></div>
          </section>
        )}

        {tab === "Display & Preferences" && (
          <section className={`${card} space-y-4`}>
            <Row label="Language"><select value={pf.language} onChange={(e) => setPf({ ...pf, language: e.target.value })} className={controlClass}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select><FieldErr errs={errs} k="language" /></Row>
            <Row label="Time Zone"><select value={pf.timeZone} onChange={(e) => setPf({ ...pf, timeZone: e.target.value })} className={controlClass}>{ZONES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><FieldErr errs={errs} k="timeZone" /></Row>
            <Row label="Date Format"><select value={pf.dateFormat} onChange={(e) => setPf({ ...pf, dateFormat: e.target.value })} className={controlClass}>{DATES.map((d) => <option key={d}>{d}</option>)}</select><FieldErr errs={errs} k="dateFormat" /></Row>
            <Row label="Theme"><select value={theme} onChange={(e) => setTheme(e.target.value)} className={controlClass}>{THEMES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><p className="mt-1 text-[11px] text-slate-500">Your choice is saved. Dark colours aren't designed yet, so the portal stays light for now.</p></Row>
            <Row label="Default Class"><select value={pf.defaultSectionId ?? ""} onChange={(e) => setPf({ ...pf, defaultSectionId: e.target.value ? Number(e.target.value) : null })} className={controlClass}><option value="">No default</option>{p.sectionOptions.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select><FieldErr errs={errs} k="defaultSectionId" /><p className="mt-1 text-[11px] text-slate-500">Pre-selected on pages with a class picker.</p></Row>
            <div className="flex justify-end"><PrimaryButton type="button" disabled={busy === "prefs"} onClick={() => void savePrefs()}>{busy === "prefs" ? "Saving…" : "Save Changes"}</PrimaryButton></div>
          </section>
        )}

        {tab === "Privacy & Security" && (
          <section className={`${card} space-y-5`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3eefc] pb-4"><div><p className="text-[13px] font-bold text-[#101b69]">Change Password</p><p className="text-[12px] text-slate-500">Use a password you don't use anywhere else.</p></div><PrimaryButton type="button" onClick={() => setPwd(true)}>Change Password</PrimaryButton></div>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3eefc] pb-4"><div><p className="text-[13px] font-bold text-[#101b69]">Two-Step Verification</p><p className="text-[12px] text-slate-500">Turned on or off for your account by your school administrator.</p></div></div>
            <div className="grid gap-3 border-b border-[#e3eefc] pb-4 md:grid-cols-[170px_minmax(0,1fr)_auto] md:items-start">
              <p className="text-[13px] font-bold text-[#101b69]">Connected Devices</p>
              <div className="rounded-lg border border-[#d8e9fb]">
                <div className="flex items-center gap-2 border-b border-[#e3eefc] px-3 py-2.5 text-[13px]"><Monitor size={16} className="text-slate-500" />{browser()}<span className="rounded bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">Current Session</span></div>
                <div className="flex items-center gap-2 px-3 py-2.5 text-[12px] text-slate-500"><Smartphone size={16} />Other devices can't be listed yet.</div>
              </div>
              <OutlineButton type="button" onClick={() => { api.auth.logout(); nav("/login", { replace: true }); }}>Sign Out This Device</OutlineButton>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[13px] font-bold text-[#101b69]">Download My Data</p><p className="text-[12px] text-slate-500">Your profile, settings, announcements, student notes, parent meetings, messages sent and resources, as one JSON file.</p></div>
              <PrimaryButton type="button" disabled={busy === "export"} onClick={() => void exportData()}><Download size={14} />{busy === "export" ? "Preparing…" : "Download My Data"}</PrimaryButton></div>
          </section>
        )}

        {tab === "Integrations" && (
          <section className={`${card} space-y-3`}>
            <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]">
              <table className="w-full min-w-[520px] border-collapse"><thead><tr><th className={head}>Service</th><th className={head}>Status</th><th className={head}>Action</th></tr></thead><tbody>
                <tr><td className={`${cell} font-semibold`}><span className="inline-flex items-center gap-2"><CalendarDays size={18} className="text-blue-600" />Calendar file (.ics)<span className="text-[11px] font-normal text-slate-500">Google Calendar, Outlook, Apple</span></span></td><td className={cell}><span className="rounded bg-emerald-50 px-2.5 py-1 text-[12px] font-semibold text-emerald-700">Available</span></td><td className={cell}><PrimaryButton type="button" disabled={busy === "ics"} onClick={() => void calendar()}><Download size={14} />{busy === "ics" ? "Preparing…" : "Download"}</PrimaryButton></td></tr>
                {["Google Calendar", "Microsoft Teams"].map((s) => <tr key={s}><td className={`${cell} font-semibold`}><span className="inline-flex items-center gap-2"><Link2 size={18} className="text-slate-500" />{s}</span></td><td className={cell}><span className="rounded bg-rose-50 px-2.5 py-1 text-[12px] font-semibold text-rose-600">Not Connected</span></td><td className={cell}><button type="button" disabled title="Needs a sign-in setup by your school. Not available yet." className="cursor-not-allowed rounded-md bg-blue-300 px-4 py-2 text-[13px] font-semibold text-white">Connect</button></td></tr>)}
              </tbody></table>
            </div>
            <p className="text-[11px] text-slate-500">The calendar file holds your school events, holidays and scheduled parent meetings from last month to a year ahead. Import it once, or download it again to refresh. Live connections to Google and Microsoft need a sign-in setup that isn't in place yet.</p>
          </section>
        )}
      </div>

      <aside className={`${card} h-fit !p-0`}>
        <h2 className="flex items-center gap-2 border-b border-[#e3eefc] px-4 py-3 text-[15px] font-extrabold text-[#101b69]"><Link2 size={18} className="text-blue-600" />Quick Links</h2>
        <ul>{links.map(([l, icon, go]) => <li key={l}><button type="button" onClick={go} className="flex w-full items-center gap-3 border-b border-[#eef4fd] px-4 py-3 text-left text-[13px] font-semibold text-[#17245e] last:border-0 hover:bg-blue-50/60"><span className="text-slate-600">{icon}</span><span className="flex-1">{l}</span><ChevronRight size={16} className="text-slate-400" /></button></li>)}</ul>
      </aside>
      {pwd && <PasswordModal onClose={() => setPwd(false)} onDone={() => { setPwd(false); c.flash("Password changed."); }} />}
    </div>
  );
}

export default function TeacherSettings() {
  return <TeacherPage title="Settings" icon={<Settings size={24} />} needsLink={false}>{(c) => <Body c={c} />}</TeacherPage>;
}
