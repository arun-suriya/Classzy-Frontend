import { useCallback, useEffect, useRef, useState } from "react";
import { CalendarDays, Check, Clock3, Download, FileText, Megaphone, Paperclip, Pencil, Plus, Search, Send, Trash2, X } from "lucide-react";
import { api } from "../../services/api";
import type { TaBody, TaOptions, TaRow, TaStatus } from "../../services/api";
import { Field, OutlineButton, PrimaryButton, controlClass, textareaClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs } from "../school/DeskShared";
import { Modal } from "../school/SchoolUi";
import { TabBar, TeacherPage, card, iso, saveBlob } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const TABS = ["All Announcements", "My Announcements", "Drafts"] as const;
type Tab = (typeof TABS)[number];
const KEY: Record<Tab, "ALL" | "MINE" | "DRAFTS"> = { "All Announcements": "ALL", "My Announcements": "MINE", Drafts: "DRAFTS" };
const head = "border-b border-[#d8e9fb] bg-[#eef5fe] px-3 py-2.5 text-left text-[12px] font-bold text-[#101b69]";
const cell = "border-b border-[#e3eefc] px-3 py-2.5 text-[13px] text-[#17245e]";
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const day = (v: string) => { const [y, m, d] = v.split("-"); return `${d} ${MON[Number(m) - 1]} ${y}`; };
const pill: Record<TaStatus, string> = { PUBLISHED: "bg-emerald-50 text-emerald-700", SCHEDULED: "bg-blue-50 text-blue-700", DRAFT: "bg-slate-100 text-slate-600" };
const pillText: Record<TaStatus, string> = { PUBLISHED: "Published", SCHEDULED: "Scheduled", DRAFT: "Draft" };

type Form = { id: number | null; title: string; category: string; target: string; sectionId: string; body: string; file: { id: number; name: string } | null; publishDate: string };
const blank = (sec: string): Form => ({ id: null, title: "", category: "", target: "", sectionId: sec, body: "", file: null, publishDate: "" });
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return iso(d); };

function Status({ s }: { s: TaStatus }) {
  return <span className={`inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold ${pill[s]}`}>{s === "PUBLISHED" ? <Check size={12} /> : s === "SCHEDULED" ? <CalendarDays size={12} /> : <FileText size={12} />}{pillText[s]}</span>;
}

function Composer({ c, opts, initial, onClose, onDone }: { c: TCtx; opts: TaOptions; initial: Form; onClose: () => void; onDone: (m: string) => void }) {
  const [f, setF] = useState<Form>(initial);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState("");
  const pick = useRef<HTMLInputElement>(null);
  const upload = async (file: File | undefined) => {
    if (!file) return;
    setBusy("file");
    try { const r = await api.teacher.uploadFile(file); setF((x) => ({ ...x, file: { id: r.id, name: r.name } })); }
    catch (e) { c.onError(errText(e)); } finally { setBusy(""); }
  };
  const submit = async (action: TaBody["action"]) => {
    setBusy(action); setErrs({});
    const b: TaBody = { title: f.title, category: f.category, target: f.target, sectionId: f.sectionId ? Number(f.sectionId) : null, body: f.body, fileId: f.file?.id ?? null, publishDate: f.publishDate, action };
    try {
      await api.teacher.annSave(f.id, b);
      onDone(action === "PUBLISH" ? "Announcement published." : action === "SCHEDULE" ? `Announcement scheduled for ${day(f.publishDate)}.` : "Saved as a draft.");
    } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(""); }
  };
  return (
    <Modal title={f.id ? "Edit Announcement" : "Create Announcement"} wide onClose={onClose}>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Title" required><input value={f.title} maxLength={200} placeholder="Enter announcement title" onChange={(e) => setF({ ...f, title: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="title" /></Field>
        <Field label="Category" required><select value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })} className={controlClass}><option value="">Select category</option>{opts.categories.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}</select><FieldErr errs={errs} k="category" /></Field>
        <Field label="Target Audience" required><select value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} className={controlClass}><option value="">Select target audience</option>{opts.targets.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}</select><FieldErr errs={errs} k="target" /></Field>
        <Field label="Class / Section" required><select value={f.sectionId} onChange={(e) => setF({ ...f, sectionId: e.target.value })} className={controlClass}><option value="">Select class / section</option>{opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select><FieldErr errs={errs} k="sectionId" /></Field>
        <Field label="Message" required className="sm:col-span-2"><textarea rows={5} value={f.body} maxLength={4000} placeholder="Type your announcement message here…" onChange={(e) => setF({ ...f, body: e.target.value })} className={textareaClass} /><FieldErr errs={errs} k="body" /></Field>
        <Field label="Attach File" optional>
          <div className="flex flex-wrap items-center gap-2">
            <OutlineButton type="button" disabled={busy === "file"} onClick={() => pick.current?.click()}><Paperclip size={14} />{busy === "file" ? "Uploading…" : "Attach File"}</OutlineButton>
            <input ref={pick} type="file" className="hidden" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
            {f.file ? <span className="inline-flex items-center gap-1 text-[12px] text-[#17245e]">{f.file.name}<button type="button" aria-label="Remove file" onClick={() => setF({ ...f, file: null })} className="text-rose-600"><X size={13} /></button></span> : <span className="text-[12px] text-slate-500">No file selected</span>}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">Up to 5 MB.</p>
        </Field>
        <Field label="Publish Date" optional><input type="date" min={tomorrow()} value={f.publishDate} onChange={(e) => setF({ ...f, publishDate: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="publishDate" /><p className="mt-1 text-[11px] text-slate-500">Only used by Schedule. Publish Now posts today.</p></Field>
      </div>
      <p className="text-[11px] text-slate-500">Published announcements also appear under School Admin &gt; Communication &gt; Announcements. They are recorded for the audience; nothing is sent by e-mail or SMS yet.</p>
      <div className="flex flex-wrap justify-end gap-2">
        <OutlineButton type="button" disabled={!!busy} onClick={() => void submit("DRAFT")}>{busy === "DRAFT" ? "Saving…" : "Save Draft"}</OutlineButton>
        <OutlineButton type="button" disabled={!!busy} onClick={() => void submit("SCHEDULE")}><CalendarDays size={14} />{busy === "SCHEDULE" ? "Scheduling…" : "Schedule"}</OutlineButton>
        <PrimaryButton type="button" disabled={!!busy} onClick={() => void submit("PUBLISH")}><Send size={14} />{busy === "PUBLISH" ? "Publishing…" : "Publish Now"}</PrimaryButton>
      </div>
    </Modal>
  );
}

function Viewer({ c, id, opts, onClose, onEdit, onDeleted }: { c: TCtx; id: number; opts: TaOptions; onClose: () => void; onEdit: (f: Form) => void; onDeleted: () => void }) {
  const [d, setD] = useState<Awaited<ReturnType<typeof api.teacher.annDetail>> | null>(null);
  useEffect(() => { api.teacher.annDetail(id).then(setD).catch((e) => { c.onError(errText(e)); onClose(); }); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d) return <Modal title="Announcement" onClose={onClose}><p className="text-[13px] text-slate-500">Loading…</p></Modal>;
  const r = d.row;
  const editable = r.mine && r.status !== "PUBLISHED";
  const catLabel = opts.categories.find((o) => o.code === r.category)?.label ?? r.category;
  const remove = async () => { if (!window.confirm(`Delete "${r.title}"?`)) return; try { await api.teacher.annDelete(r.id); onDeleted(); } catch (e) { c.onError(errText(e)); } };
  const download = async () => { if (r.fileId) try { saveBlob(await api.teacher.downloadFile(r.fileId), r.fileName ?? "attachment"); } catch (e) { c.onError(errText(e)); } };
  return (
    <Modal title={r.title} wide onClose={onClose}>
      <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#17245e]"><Status s={r.status} /><span className="rounded bg-blue-50 px-2 py-1 font-semibold text-blue-700">{catLabel}</span><span>{r.audienceLabel}</span><span className="text-slate-500">· {r.status === "DRAFT" ? "Last edited" : r.status === "SCHEDULED" ? "Goes out on" : "Published"} {day(r.status === "DRAFT" ? r.updatedOn : r.publishDate)} · by {r.by}</span></div>
      <p className="whitespace-pre-wrap rounded-lg border border-[#e3eefc] bg-[#f8fbff] p-3 text-[13px] text-[#17245e]">{d.body}</p>
      {r.fileId && <button type="button" onClick={() => void download()} className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-blue-600 hover:underline"><Download size={14} />{r.fileName}</button>}
      <div className="flex flex-wrap justify-end gap-2">
        {r.mine && <OutlineButton type="button" onClick={() => void remove()}><Trash2 size={14} />Delete</OutlineButton>}
        {editable && <PrimaryButton type="button" onClick={() => onEdit({ id: r.id, title: r.title, category: r.category, target: r.target, sectionId: r.sectionId ? String(r.sectionId) : "", body: d.body, file: r.fileId ? { id: r.fileId, name: r.fileName ?? "attachment" } : null, publishDate: r.status === "SCHEDULED" ? r.publishDate : "" })}><Pencil size={14} />Edit</PrimaryButton>}
        <OutlineButton type="button" onClick={onClose}>Close</OutlineButton>
      </div>
    </Modal>
  );
}

function Body({ c }: { c: TCtx }) {
  const [tab, setTab] = useState<Tab>("All Announcements");
  const [opts, setOpts] = useState<TaOptions | null>(null);
  const [rows, setRows] = useState<TaRow[] | null>(null);
  const [audience, setAudience] = useState("");
  const [category, setCategory] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [viewId, setViewId] = useState<number | null>(null);
  useEffect(() => { api.teacher.annOptions().then(setOpts).catch((e) => c.onError(errText(e))); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const load = useCallback(() => {
    api.teacher.annList({ tab: KEY[tab], audience: audience || undefined, category: category || undefined, sectionId: sectionId ? Number(sectionId) : null, status: status || undefined, q: q.trim() || undefined })
      .then(setRows).catch((e) => c.onError(errText(e)));
  }, [tab, audience, category, sectionId, status, q]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setRows(null); const t = setTimeout(load, 200); return () => clearTimeout(t); }, [load]);
  const switchTab = (t: Tab) => { setTab(t); setAudience(""); setCategory(""); setSectionId(""); setStatus(""); setQ(""); };
  const cat = (code: string) => opts?.categories.find((o) => o.code === code)?.label ?? code;
  const openNew = () => { if (opts) setForm(blank(opts.sections.length === 1 ? String(opts.sections[0].sectionId) : "")); };
  const done = (m: string) => { setForm(null); setViewId(null); c.flash(m); load(); };
  const editDraft = async (id: number) => {
    try {
      const d = await api.teacher.annDetail(id), r = d.row;
      setForm({ id: r.id, title: r.title, category: r.category, target: r.target, sectionId: r.sectionId ? String(r.sectionId) : "", body: d.body, file: r.fileId ? { id: r.fileId, name: r.fileName ?? "attachment" } : null, publishDate: r.status === "SCHEDULED" ? r.publishDate : "" });
    } catch (e) { c.onError(errText(e)); }
  };
  const remove = async (r: TaRow) => { if (!window.confirm(`Delete "${r.title}"?`)) return; try { await api.teacher.annDelete(r.id); c.flash("Announcement deleted."); load(); } catch (e) { c.onError(errText(e)); } };

  const empty = (cols: number, text: string) => <tr><td colSpan={cols} className="px-4 py-8 text-center text-[13px] text-slate-500">{rows ? text : "Loading…"}</td></tr>;
  const titleCell = (r: TaRow) => (
    <td className={cell}><button type="button" onClick={() => setViewId(r.id)} className="flex items-center gap-2 text-left hover:text-blue-700"><FileText size={16} className="shrink-0 text-blue-500" />
      <span className={r.unread ? "font-extrabold text-[#101b69]" : "font-semibold"}>{r.title}</span>{r.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-blue-600" title="New" />}{r.fileId && <Paperclip size={12} className="shrink-0 text-slate-400" />}
      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">{cat(r.category)}</span></button></td>
  );

  return (
    <div className="space-y-3">
      <TabBar tabs={TABS} active={tab} onPick={switchTab} />
      <div className={`${card} space-y-3`}>
        <div className="flex flex-wrap items-end gap-3">
          {tab === "All Announcements" && <>
            <Field label="Target Audience" className="w-[170px]"><select value={audience} onChange={(e) => setAudience(e.target.value)} className={controlClass}><option value="">All Audiences</option><option value="SCHOOL">School-wide</option><option value="CLASS">Class announcements</option></select></Field>
            <Field label="Category" className="w-[170px]"><select value={category} onChange={(e) => setCategory(e.target.value)} className={controlClass}><option value="">All Categories</option>{opts?.categories.map((o) => <option key={o.code} value={o.code}>{o.label}</option>)}</select></Field>
          </>}
          {tab === "My Announcements" && <>
            <Field label="Class" className="w-[190px]"><select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className={controlClass}><option value="">All Classes</option>{opts?.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select></Field>
            <Field label="Status" className="w-[170px]"><select value={status} onChange={(e) => setStatus(e.target.value)} className={controlClass}><option value="">All Statuses</option><option value="PUBLISHED">Published</option><option value="SCHEDULED">Scheduled</option></select></Field>
          </>}
          <Field label={tab === "Drafts" ? "Search Drafts" : "Search"} className="min-w-[220px] flex-1 sm:max-w-sm"><div className="relative"><Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={tab === "Drafts" ? "Search draft announcements…" : "Search announcements…"} className={`${controlClass} pl-8`} /></div></Field>
          <PrimaryButton type="button" className="ml-auto" onClick={openNew}><Plus size={14} />Create Announcement</PrimaryButton>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]">
          {tab === "All Announcements" && <table className="w-full min-w-[720px] border-collapse"><thead><tr><th className={head}>Title</th><th className={head}>Audience</th><th className={head}>Published On</th><th className={head}>Status</th></tr></thead><tbody>
            {rows && rows.length > 0 ? rows.map((r) => <tr key={r.id}>{titleCell(r)}<td className={cell}>{r.audienceLabel}</td><td className={cell}><span className="inline-flex items-center gap-1.5"><CalendarDays size={14} className="text-slate-400" />{day(r.publishDate)}</span></td><td className={cell}><Status s={r.status} /></td></tr>) : empty(4, "No announcements match.")}</tbody></table>}
          {tab === "My Announcements" && <table className="w-full min-w-[720px] border-collapse"><thead><tr><th className={head}>Title</th><th className={head}>Audience</th><th className={head}>Status</th><th className={head}>Date</th><th className={head}>Action</th></tr></thead><tbody>
            {rows && rows.length > 0 ? rows.map((r) => <tr key={r.id}>{titleCell(r)}<td className={cell}>{r.audienceLabel}</td><td className={cell}><Status s={r.status} /></td><td className={cell}>{day(r.publishDate)}</td>
              <td className={cell}><span className="flex gap-2">{r.status === "SCHEDULED" ? <OutlineButton type="button" onClick={() => void editDraft(r.id)}><Pencil size={13} />Edit</OutlineButton> : <OutlineButton type="button" onClick={() => setViewId(r.id)}>View</OutlineButton>}
                <button type="button" aria-label="Delete" title="Delete" onClick={() => void remove(r)} className="rounded p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button></span></td></tr>) : empty(5, "You haven't published any announcements yet.")}</tbody></table>}
          {tab === "Drafts" && <table className="w-full min-w-[640px] border-collapse"><thead><tr><th className={head}>Title</th><th className={head}>Audience</th><th className={head}>Last Edited</th><th className={head}>Action</th></tr></thead><tbody>
            {rows && rows.length > 0 ? rows.map((r) => <tr key={r.id}>{titleCell(r)}<td className={cell}>{r.audienceLabel}</td><td className={cell}><span className="inline-flex items-center gap-1.5"><Clock3 size={14} className="text-slate-400" />{day(r.updatedOn)}</span></td>
              <td className={cell}><span className="flex gap-2"><OutlineButton type="button" onClick={() => void editDraft(r.id)}><Pencil size={13} />Continue Editing</OutlineButton><button type="button" aria-label="Delete" title="Delete" onClick={() => void remove(r)} className="rounded p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={15} /></button></span></td></tr>) : empty(4, "No drafts.")}</tbody></table>}
        </div>
        {tab === "All Announcements" && <p className="text-[11px] text-slate-500">Shows school-wide notices, your own posts and what colleagues have posted for classes you teach. A blue dot means you haven't opened it yet.</p>}
      </div>
      {form && opts && <Composer c={c} opts={opts} initial={form} onClose={() => setForm(null)} onDone={done} />}
      {viewId !== null && opts && !form && <Viewer c={c} id={viewId} opts={opts} onClose={() => { setViewId(null); load(); }} onEdit={(f) => { setViewId(null); setForm(f); }} onDeleted={() => done("Announcement deleted.")} />}
    </div>
  );
}

export default function TeacherAnnouncements() {
  return <TeacherPage title="Announcements" icon={<Megaphone size={24} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
