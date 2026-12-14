import { useEffect, useRef, useState } from "react";
import { Megaphone, MessageCircle, MessageSquare, Paperclip, Pencil, Plus, Search, Trash2, X, Download } from "lucide-react";
import { api } from "../../services/api";
import type { TcAnn, TcInbox, TcMsgDetail, TcOut, TcParent, TcRecip, TcThread } from "../../services/api";
import { Field, OutlineButton, PrimaryButton, controlClass, textareaClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs, shortDay, tint } from "../school/DeskShared";
import { Modal } from "../school/SchoolUi";
import { TabBar, TeacherPage, saveBlob, stamp } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const TABS = ["Messages", "Announcements", "Parent Communication"] as const;
export type Tab = (typeof TABS)[number];
const box = "rounded-xl border border-[#d8e9fb] bg-white p-5";
const th = "border-b border-[#d8e9fb] bg-[#eef5fe] px-4 py-2.5 text-left text-[12px] font-bold text-[#101b69]";
const tdc = "border-b border-[#e3eefc] px-4 py-2.5 text-[13px] text-[#17245e]";
const ST: Record<string, [string, string]> = { PUBLISHED: ["Published", "bg-emerald-100 text-emerald-700"], DRAFT: ["Draft", "bg-amber-100 text-amber-800"] };

async function download(c: TCtx, id: number | null, name: string | null) {
  if (id === null) return;
  try { saveBlob(await api.teacher.downloadFile(id), name ?? "attachment"); } catch (e) { c.onError(errText(e)); }
}

function Compose({ c, onClose, onSent }: { c: TCtx; onClose: () => void; onSent: () => void }) {
  const [opts, setOpts] = useState<TcRecip[] | null>(null);
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<{ id: number; name: string } | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { api.teacher.recipients().then(setOpts).catch((e) => c.onError(errText(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = opts?.find((o) => `${o.kind}-${o.id ?? 0}` === to) ?? null;
  const send = async () => {
    setBusy(true); setErrs({});
    try {
      const r = await api.teacher.compose({ kind: cur?.kind ?? "", id: cur?.id ?? null, subject, body, fileId: cur?.kind === "CLASS" ? null : file?.id ?? null });
      c.flash(cur?.kind === "CLASS" ? `Message recorded for ${r.recipients ?? 0} parents.` : "Message sent.");
      onSent();
    } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(false); }
  };
  const up = async (f: File | undefined) => {
    if (!f) return;
    try { const r = await api.teacher.uploadFile(f); setFile({ id: r.id, name: r.name }); } catch (e) { c.onError(errText(e)); } finally { if (input.current) input.current.value = ""; }
  };
  const group = (kind: string) => (opts ?? []).filter((o) => o.kind === kind);
  return (
    <Modal title="New Message" wide onClose={onClose}>
      <div className="grid gap-3">
        <Field label="To" required><select value={to} onChange={(e) => setTo(e.target.value)} className={controlClass}><option value="">{opts ? "Select recipients…" : "Loading…"}</option>
          {group("ADMIN").map((o) => <option key="a" value={`ADMIN-0`}>{o.label}</option>)}
          {group("CLASS").length > 0 && <optgroup label="Parents">{group("CLASS").map((o) => <option key={o.id} value={`CLASS-${o.id}`}>{o.label}</option>)}</optgroup>}
          {group("TEACHER").length > 0 && <optgroup label="Colleagues">{group("TEACHER").map((o) => <option key={o.id} value={`TEACHER-${o.id}`}>{o.label}</option>)}</optgroup>}</select><FieldErr errs={errs} k="to" /><FieldErr errs={errs} k="audience" /><FieldErr errs={errs} k="sectionId" /></Field>
        <Field label="Subject" required><input value={subject} maxLength={200} placeholder="Enter subject…" onChange={(e) => setSubject(e.target.value)} className={controlClass} /><FieldErr errs={errs} k="subject" /></Field>
        <Field label="Message" required><textarea value={body} maxLength={5000} placeholder="Type your message here…" onChange={(e) => setBody(e.target.value)} className={`${textareaClass} !h-36`} /><FieldErr errs={errs} k="body" /></Field>
        <input ref={input} type="file" hidden accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg" onChange={(e) => void up(e.target.files?.[0])} />
        <FieldErr errs={errs} k="fileId" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        {file ? <span className="flex items-center gap-2 rounded-lg border border-[#cfe0f6] px-3 py-2 text-[13px]"><Paperclip size={14} className="text-blue-600" />{file.name}<button type="button" aria-label="Remove file" onClick={() => setFile(null)} className="text-slate-400 hover:text-rose-600"><X size={14} /></button></span>
          : <OutlineButton type="button" disabled={cur?.kind === "CLASS"} onClick={() => input.current?.click()}><Paperclip size={14} />Attach File</OutlineButton>}
        <span className="flex gap-2"><OutlineButton type="button" onClick={onClose}>Cancel</OutlineButton><PrimaryButton type="button" disabled={busy || !cur} onClick={() => void send()}>{busy ? "Sending…" : "Send Message"}</PrimaryButton></span>
      </div>
      <p className="text-[11px] text-slate-500">Messages to the school office and colleagues are delivered in the portal (the office sees a notification). Messages to a class are recorded for its guardians; SMS / e-mail delivery depends on the school's messaging setup.</p>
    </Modal>
  );
}

function Messages({ c }: { c: TCtx }) {
  const [box_, setBox] = useState<"All" | "Unread" | "Sent">("All");
  const [q, setQ] = useState("");
  const [inbox, setInbox] = useState<TcInbox[] | null>(null);
  const [out, setOut] = useState<TcOut[] | null>(null);
  const [view, setView] = useState<TcMsgDetail | null>(null);
  const [compose, setCompose] = useState(false);
  const load = () => { api.teacher.inbox().then(setInbox).catch((e) => c.onError(errText(e))); api.teacher.outbox().then(setOut).catch(() => undefined); };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps
  const open = async (source: string, id: number) => { try { setView(await api.teacher.message(source, id)); load(); } catch (e) { c.onError(errText(e)); } };
  const needle = q.trim().toLowerCase();
  const rows = box_ === "Sent" ? null : (inbox ?? []).filter((m) => (box_ === "All" || m.unread) && (!needle || `${m.from} ${m.subject}`.toLowerCase().includes(needle)));
  const sent = box_ === "Sent" ? (out ?? []).filter((m) => !needle || `${m.to} ${m.subject}`.toLowerCase().includes(needle)) : null;
  const unread = (inbox ?? []).filter((m) => m.unread).length;
  const chip = (k: typeof box_) => <button key={k} type="button" onClick={() => setBox(k)} className={`rounded-lg border px-4 py-2 text-[13px] font-semibold ${box_ === k ? "border-blue-600 bg-blue-600 text-white" : "border-[#cfe0f6] bg-white text-[#17245e] hover:bg-blue-50"}`}>{k}{k === "Unread" && unread > 0 ? ` (${unread})` : ""}</button>;
  return (
    <section className={`${box} space-y-4`}>
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative block w-72"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search messages…" className={`${controlClass} !pl-9`} /></label>
        {(["All", "Unread", "Sent"] as const).map(chip)}
        {unread > 0 && box_ !== "Sent" && <button type="button" className="text-[12px] font-semibold text-blue-700 hover:underline" onClick={() => void api.teacher.readAll().then(load)}>Mark all read</button>}
        <PrimaryButton type="button" className="ml-auto" onClick={() => setCompose(true)}><Plus size={14} />New Message</PrimaryButton>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[600px] border-collapse"><thead><tr><th className={th}>{sent ? "To" : "From"}</th><th className={th}>Subject</th><th className={th}>Timestamp</th></tr></thead>
        <tbody>
          {rows?.map((m) => <tr key={`${m.source}${m.id}`} className="cursor-pointer hover:bg-blue-50/40" onClick={() => void open(m.source, m.id)}><td className={tdc}><span className="flex items-center gap-3"><span className={`h-3 w-3 shrink-0 rounded-full border-2 border-blue-600 ${m.unread ? "bg-blue-600" : ""}`} aria-label={m.unread ? "Unread" : "Read"} /><span className={m.unread ? "font-bold" : ""}>{m.from}</span></span></td><td className={`${tdc} ${m.unread ? "font-semibold" : ""}`}>{m.subject}{m.hasFile && <Paperclip size={12} className="ml-1.5 inline text-slate-400" />}</td><td className={tdc}>{stamp(m.when)}</td></tr>)}
          {sent?.map((m) => <tr key={`${m.source}${m.id}`} className="cursor-pointer hover:bg-blue-50/40" onClick={() => void open(m.source, m.id)}><td className={tdc}>{m.to}</td><td className={tdc}>{m.subject}</td><td className={tdc}>{stamp(m.when)}</td></tr>)}
          {((rows && rows.length === 0) || (sent && sent.length === 0) || (!inbox && !sent)) && <tr><td colSpan={3} className="px-4 py-8 text-center text-[13px] text-slate-500">{!inbox ? "Loading…" : sent ? "You haven't sent any messages yet." : box_ === "Unread" ? "No unread messages." : "No messages yet."}</td></tr>}
        </tbody></table></div>
      {view && (
        <Modal title={view.subject} wide onClose={() => setView(null)}>
          <p className="text-[12px] text-slate-500">From <b className="text-[#17245e]">{view.from}</b>{view.to ? <> to <b className="text-[#17245e]">{view.to}</b></> : null} · {stamp(view.when)}</p>
          <p className="whitespace-pre-wrap rounded-lg bg-[#f4f9ff] p-4 text-[13px] text-[#17245e]">{view.body}</p>
          <div className="flex justify-end gap-2">{view.fileId !== null && <OutlineButton type="button" onClick={() => void download(c, view.fileId, view.fileName)}><Download size={13} />{view.fileName}</OutlineButton>}<OutlineButton type="button" onClick={() => setView(null)}>Close</OutlineButton></div>
        </Modal>
      )}
      {compose && <Compose c={c} onClose={() => setCompose(false)} onSent={() => { setCompose(false); setBox("Sent"); load(); }} />}
    </section>
  );
}

function Announcements({ c }: { c: TCtx }) {
  const [sec, setSec] = useState<number | null>(null);
  const [list, setList] = useState<TcAnn[] | null>(null);
  const [form, setForm] = useState<{ id: number | null; sectionId: string; title: string; body: string } | null>(null);
  const [view, setView] = useState<TcAnn | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"" | "DRAFT" | "PUBLISHED">("");
  const load = () => { api.teacher.notices(sec).then(setList).catch((e) => c.onError(errText(e))); };
  useEffect(load, [sec]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = async (status: "DRAFT" | "PUBLISHED") => {
    if (!form) return;
    setBusy(status); setErrs({});
    const b = { sectionId: form.sectionId ? Number(form.sectionId) : null, title: form.title, body: form.body, status };
    try { if (form.id) await api.teacher.updateNotice(form.id, b); else await api.teacher.addNotice(b); setForm(null); c.flash(status === "PUBLISHED" ? "Announcement published." : "Saved as a draft."); load(); }
    catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(""); }
  };
  const remove = async (a: TcAnn) => { if (!window.confirm(`Delete "${a.title}"?`)) return; try { await api.teacher.deleteNotice(a.id); c.flash("Announcement deleted."); load(); } catch (e) { c.onError(errText(e)); } };
  const openNew = () => { setErrs({}); setForm({ id: null, sectionId: String(sec ?? c.opts.sections[0]?.sectionId ?? ""), title: "", body: "" }); };
  return (
    <section className={`${box} space-y-4`}>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Class" className="w-60"><select value={sec ?? ""} onChange={(e) => setSec(e.target.value ? Number(e.target.value) : null)} className={controlClass}><option value="">All Classes</option>{c.opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select></Field>
        <PrimaryButton type="button" className="ml-auto" onClick={openNew}><Plus size={14} />New Announcement</PrimaryButton>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[600px] border-collapse"><thead><tr><th className={th}>Title</th><th className={th}>Class</th><th className={th}>Status</th><th className={th}>Action</th></tr></thead>
        <tbody>
          {list?.map((a) => <tr key={`${a.mine}-${a.id}`}><td className={tdc}><button type="button" onClick={() => setView(a)} className="flex items-center gap-3 text-left font-bold hover:text-blue-700"><Megaphone size={17} className="shrink-0 text-blue-600" />{a.title}</button><span className="ml-8 block text-[11px] text-slate-500">{shortDay(a.publishDate)}{!a.mine ? " · from the school" : ""}</span></td>
            <td className={tdc}>{a.sectionLabel ?? (a.mine ? "—" : "Everyone")}</td><td className={tdc}>{tint(ST, a.status)}</td>
            <td className={tdc}>{a.mine ? <span className="flex gap-2"><OutlineButton type="button" onClick={() => { setErrs({}); setForm({ id: a.id, sectionId: a.sectionId ? String(a.sectionId) : "", title: a.title, body: a.body }); }}><Pencil size={13} />Edit</OutlineButton><OutlineButton type="button" aria-label="Delete" onClick={() => void remove(a)}><Trash2 size={13} /></OutlineButton></span> : <OutlineButton type="button" onClick={() => setView(a)}>View</OutlineButton>}</td></tr>)}
          {(!list || list.length === 0) && <tr><td colSpan={4} className="px-4 py-8 text-center text-[13px] text-slate-500">{!list ? "Loading…" : "No announcements yet. Use New Announcement to post one to a class."}</td></tr>}
        </tbody></table></div>
      <p className="text-[11px] text-slate-500">Published announcements appear in School Admin &gt; Communication &gt; Announcements for the parents audience. Drafts stay with you.</p>
      {view && <Modal title={view.title} wide onClose={() => setView(null)}><p className="text-[12px] text-slate-500">{shortDay(view.publishDate)}{view.sectionLabel ? ` · ${view.sectionLabel}` : ""}</p><p className="whitespace-pre-wrap text-[13px] text-[#17245e]">{view.body}</p><div className="flex justify-end"><OutlineButton type="button" onClick={() => setView(null)}>Close</OutlineButton></div></Modal>}
      {form && (
        <Modal title={form.id ? "Edit Announcement" : "New Announcement"} wide onClose={() => setForm(null)}>
          <div className="grid gap-3">
            <Field label="Class" required><select value={form.sectionId} onChange={(e) => setForm({ ...form, sectionId: e.target.value })} className={controlClass}><option value="">Choose…</option>{c.opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select><FieldErr errs={errs} k="sectionId" /></Field>
            <Field label="Title" required><input value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="title" /></Field>
            <Field label="Message" required><textarea value={form.body} maxLength={4000} onChange={(e) => setForm({ ...form, body: e.target.value })} className={`${textareaClass} !h-36`} /><FieldErr errs={errs} k="body" /></Field>
          </div>
          <div className="flex justify-end gap-2"><OutlineButton type="button" onClick={() => setForm(null)}>Cancel</OutlineButton><OutlineButton type="button" disabled={busy !== ""} onClick={() => void save("DRAFT")}>{busy === "DRAFT" ? "Saving…" : "Save Draft"}</OutlineButton><PrimaryButton type="button" disabled={busy !== ""} onClick={() => void save("PUBLISHED")}>{busy === "PUBLISHED" ? "Publishing…" : "Publish"}</PrimaryButton></div>
        </Modal>
      )}
    </section>
  );
}

export function ThreadModal({ c, studentId, onClose, onChanged }: { c: TCtx; studentId: number; onClose: () => void; onChanged: () => void }) {
  const [t, setT] = useState<TcThread | null>(null);
  const [mode, setMode] = useState<"OUT" | "IN">("OUT");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.teacher.thread(studentId).then(setT).catch((e) => c.onError(errText(e))); }, [studentId]); // eslint-disable-line react-hooks/exhaustive-deps
  const send = async () => {
    setBusy(true); setErrs({});
    try { setT(await api.teacher.postThread(studentId, { direction: mode, subject, body })); setSubject(""); setBody(""); onChanged(); }
    catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <Modal title={t ? `${t.student} · ${t.section}` : "Thread"} wide onClose={onClose}>
      {t && <p className="text-[12px] text-slate-500">Guardian: <b className="text-[#17245e]">{t.guardian ?? "not recorded"}</b>{t.phone ? ` · ${t.phone}` : ""}</p>}
      <div className="max-h-72 space-y-2 overflow-y-auto rounded-lg border border-[#d8e9fb] bg-[#f8fbff] p-3">
        {!t && <p className="text-center text-[13px] text-slate-500">Loading…</p>}
        {t?.messages.length === 0 && <p className="py-6 text-center text-[13px] text-slate-500">No messages yet.</p>}
        {t?.messages.map((m) => <div key={m.id} className={`max-w-[85%] rounded-lg px-3 py-2 text-[13px] ${m.direction === "OUT" ? "ml-auto bg-blue-600 text-white" : "bg-white text-[#17245e] shadow-sm"}`}>
          <p className={`text-[11px] ${m.direction === "OUT" ? "text-blue-100" : "text-slate-500"}`}>{m.author} · {stamp(m.when)}</p><p className="font-semibold">{m.subject}</p><p className="whitespace-pre-wrap">{m.body}</p></div>)}
      </div>
      <div className="flex gap-2 text-[12px]">{([["OUT", "Message parent"], ["IN", "Log parent reply"]] as const).map(([k, l]) => <button key={k} type="button" onClick={() => setMode(k)} className={`rounded-lg border px-3 py-1.5 font-semibold ${mode === k ? "border-blue-600 bg-blue-50 text-blue-700" : "border-[#cfe0f6] text-slate-600"}`}>{l}</button>)}</div>
      <div className="grid gap-3">
        {mode === "OUT" && <Field label="Subject" required><input value={subject} maxLength={200} onChange={(e) => setSubject(e.target.value)} className={controlClass} /><FieldErr errs={errs} k="subject" /></Field>}
        <Field label={mode === "OUT" ? "Message" : "What the parent said"} required><textarea value={body} maxLength={5000} onChange={(e) => setBody(e.target.value)} className={`${textareaClass} !h-24`} /><FieldErr errs={errs} k="body" /></Field>
      </div>
      <div className="flex items-center justify-between gap-3"><p className="text-[11px] text-slate-500">Recorded in the portal only. Parents don't have a login yet, so replies are logged by you after a call or meeting.</p><span className="flex gap-2"><OutlineButton type="button" onClick={onClose}>Close</OutlineButton><PrimaryButton type="button" disabled={busy} onClick={() => void send()}>{busy ? "Saving…" : mode === "OUT" ? "Send Message" : "Log Reply"}</PrimaryButton></span></div>
    </Modal>
  );
}

function Parents({ c }: { c: TCtx }) {
  const [sec, setSec] = useState<number | null>(c.opts.sections[0]?.sectionId ?? null);
  const [stu, setStu] = useState<number | null>(null);
  const [all, setAll] = useState<TcParent[] | null>(null);
  const [open, setOpen] = useState<number | null>(null);
  const load = (keep = true) => { if (sec === null) return; if (!keep) setAll(null); api.teacher.parents(sec, null).then(setAll).catch((e) => c.onError(errText(e))); };
  useEffect(() => { setStu(null); load(false); }, [sec]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = (all ?? []).filter((p) => stu === null || p.studentId === stu);
  return (
    <section className={`${box} space-y-4`}>
      <div className="flex flex-wrap items-end gap-4">
        <Field label="Class" className="w-52"><select value={sec ?? ""} onChange={(e) => setSec(e.target.value ? Number(e.target.value) : null)} className={controlClass}>{c.opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select></Field>
        <Field label="Student" className="w-52"><select value={stu ?? ""} onChange={(e) => setStu(e.target.value ? Number(e.target.value) : null)} className={controlClass}><option value="">All Students</option>{(all ?? []).map((p) => <option key={p.studentId} value={p.studentId}>{p.student}</option>)}</select></Field>
        <PrimaryButton type="button" className="ml-auto" disabled={rows.length === 0} onClick={() => setOpen(stu ?? rows[0]?.studentId ?? null)}><MessageCircle size={14} />Message Parent</PrimaryButton>
      </div>
      <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[640px] border-collapse"><thead><tr><th className={th}>Student</th><th className={th}>Guardian</th><th className={th}>Last Contact</th><th className={th}>Action</th></tr></thead>
        <tbody>
          {rows.map((p) => <tr key={p.studentId}><td className={`${tdc} font-bold`}>{p.student}</td><td className={tdc}>{p.guardian ?? <span className="text-slate-400">Not recorded</span>}{p.phone && <span className="block text-[11px] text-slate-500">{p.phone}</span>}</td><td className={tdc}>{p.lastContact ? stamp(p.lastContact) : "—"}</td><td className={tdc}><OutlineButton type="button" onClick={() => setOpen(p.studentId)}>View Thread</OutlineButton></td></tr>)}
          {rows.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-[13px] text-slate-500">{!all ? "Loading…" : "No active students in this class."}</td></tr>}
        </tbody></table></div>
      {open !== null && <ThreadModal c={c} studentId={open} onClose={() => setOpen(null)} onChanged={() => load()} />}
    </section>
  );
}

function Body({ c, first }: { c: TCtx; first?: Tab }) {
  const [tab, setTab] = useState<Tab>(first ?? "Messages");
  return (
    <div className="space-y-4">
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      {tab === "Messages" && <Messages c={c} />}
      {tab === "Announcements" && <Announcements c={c} />}
      {tab === "Parent Communication" && (c.opts.sections.length === 0 ? <div className={`${box} text-center text-[13px] text-slate-500`}>You aren't assigned to any class yet.</div> : <Parents c={c} />)}
    </div>
  );
}

export default function TeacherComm({ first }: { first?: Tab }) {
  return <TeacherPage title={first === "Announcements" ? "Announcements" : "Communication"} icon={<MessageSquare size={22} />}>{(c) => <Body c={c} first={first} />}</TeacherPage>;
}

// The Announcements sidebar page (wireframe 3.5) lives in its own file; App.tsx keeps importing the name from here.
export { default as TeacherAnnouncements } from "./TeacherAnnouncements";
