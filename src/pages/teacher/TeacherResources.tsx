import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { BookOpen, Download, Eye, FolderOpen, MoreVertical, Pencil, Plus, Search, Trash2, Upload } from "lucide-react";
import { api } from "../../services/api";
import type { TrBody, TrRow, TrType, TrVisibility } from "../../services/api";
import { Field, OutlineButton, PrimaryButton, controlClass, textareaClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs, shortDay } from "../school/DeskShared";
import { TabBar, TeacherPage, saveBlob } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const TABS = ["My Resources", "School Library", "Shared with Me", "Subject Resources"] as const;
type Tab = (typeof TABS)[number];
const box = "rounded-xl border border-[#d8e9fb] bg-white p-4";
const th = "border-b border-[#d8e9fb] bg-[#eef5fe] px-3 py-2 text-left text-[12px] font-bold text-[#101b69]";
const tdc = "border-b border-[#e3eefc] px-3 py-2 text-[13px] text-[#17245e]";
const link = "inline-flex items-center gap-1.5 rounded-md border border-blue-500 px-3 py-1 text-[12px] font-semibold text-blue-600 hover:bg-blue-50";

const TYPES: { code: TrType; label: string }[] = [{ code: "PDF", label: "PDF" }, { code: "DOC", label: "Document (DOC)" }, { code: "SHEET", label: "Spreadsheet" }, { code: "PPT", label: "Presentation (PPT)" }, { code: "IMAGE", label: "Image" }, { code: "LINK", label: "Web link" }];
const BADGE: Record<TrType, [string, string]> = { PDF: ["PDF", "bg-red-500"], DOC: ["DOC", "bg-blue-600"], SHEET: ["XLS", "bg-emerald-600"], PPT: ["PPT", "bg-orange-500"], IMAGE: ["IMG", "bg-violet-600"], LINK: ["URL", "bg-slate-600"] };
const VIS: Record<TrVisibility, string> = { PRIVATE: "Only Me", TEACHERS: "Selected Teachers", SCHOOL: "School Library" };
const typeOf = (name: string): TrType => {
  const e = name.toLowerCase().split(".").pop() ?? "";
  return e === "pdf" ? "PDF" : e === "xls" || e === "xlsx" ? "SHEET" : e === "ppt" || e === "pptx" ? "PPT" : e === "png" || e === "jpg" || e === "jpeg" ? "IMAGE" : "DOC";
};

function Badge({ t }: { t: TrType }) { const [l, bg] = BADGE[t]; return <span className={`grid h-9 w-8 shrink-0 place-items-center rounded text-[9px] font-extrabold text-white ${bg}`}>{l}</span>; }
function Empty({ cols, text }: { cols: number; text: string }) { return <tr><td colSpan={cols} className="px-4 py-8 text-center text-[13px] text-slate-500">{text}</td></tr>; }
function Table({ heads, children, min = 560 }: { heads: string[]; children: ReactNode; min?: number }) {
  return <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full border-collapse" style={{ minWidth: min }}><thead><tr>{heads.map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>;
}

/** Opens a resource: links in a new tab, PDFs and images in a new tab, anything else is downloaded. Files need the sign-in token, so they are fetched first. */
async function openResource(c: TCtx, r: TrRow, download: boolean) {
  if (r.type === "LINK") { if (r.linkUrl) window.open(r.linkUrl, "_blank", "noopener,noreferrer"); return; }
  if (r.fileId === null) { c.onError("This resource has no file."); return; }
  const preview = !download && (r.type === "PDF" || r.type === "IMAGE");
  const w = preview ? window.open("", "_blank") : null;
  try {
    const blob = await api.teacher.downloadFile(r.fileId);
    if (preview && w) { const url = URL.createObjectURL(blob); w.location.href = url; setTimeout(() => URL.revokeObjectURL(url), 120000); }
    else saveBlob(blob, r.fileName ?? r.title);
  } catch (e) { w?.close(); c.onError(errText(e)); }
}

function OpenButtons({ c, r }: { c: TCtx; r: TrRow }) {
  return (
    <span className="flex flex-wrap gap-2">
      <button type="button" className={link} onClick={() => void openResource(c, r, false)}><Eye size={13} />{r.type === "LINK" ? "Open link" : "Preview"}</button>
      {r.type !== "LINK" && <button type="button" className={link} onClick={() => void openResource(c, r, true)}><Download size={13} />Download</button>}
    </span>
  );
}

// ---------------------------------------------------------------- upload / edit form

type Teacher = { id: number; name: string };
type Form = { title: string; sectionId: string; subjectId: string; type: TrType; visibility: TrVisibility; topic: string; description: string; linkUrl: string; shareWith: number[] };

function UploadForm({ c, edit, onClose, onSaved }: { c: TCtx; edit: TrRow | null; onClose: () => void; onSaved: () => void }) {
  const sections = useMemo(() => { const m = new Map<number, string>(); c.opts.pairs.forEach((p) => m.set(p.sectionId, p.sectionLabel)); return [...m.entries()]; }, [c.opts.pairs]);
  const [f, setF] = useState<Form>({ title: edit?.title ?? "", sectionId: edit?.sectionId ? String(edit.sectionId) : sections[0] ? String(sections[0][0]) : "", subjectId: edit?.subjectId ? String(edit.subjectId) : "", type: edit?.type ?? "PDF", visibility: edit?.visibility ?? "PRIVATE",
    topic: edit?.topic ?? "", description: edit?.description ?? "", linkUrl: edit?.linkUrl ?? "", shareWith: edit?.shareIds ?? [] });
  const [file, setFile] = useState<File | null>(null);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const pick = useRef<HTMLInputElement>(null);
  const subjects = c.opts.pairs.filter((p) => String(p.sectionId) === f.sectionId);
  useEffect(() => { api.teacher.recipients().then((r) => setTeachers(r.filter((x) => x.kind === "TEACHER" && x.id !== null).map((x) => ({ id: x.id as number, name: x.label })))).catch(() => undefined); }, []);
  useEffect(() => { if (!subjects.some((s) => String(s.subjectId) === f.subjectId)) setF((x) => ({ ...x, subjectId: subjects[0] ? String(subjects[0].subjectId) : "" })); }, [f.sectionId]); // eslint-disable-line react-hooks/exhaustive-deps
  const isLink = f.type === "LINK";
  const choose = (x: File | null) => {
    if (x && x.size > 5 * 1024 * 1024) { setErrs({ fileId: "A file can be up to 5 MB." }); return; }
    setFile(x); setErrs({});
    if (x) setF((o) => ({ ...o, type: typeOf(x.name), title: o.title || x.name.replace(/\.[^.]+$/, "") }));
  };
  const save = async () => {
    setBusy(true); setErrs({});
    try {
      let fileId: number | null = null;
      if (!edit && !isLink) {
        if (!file) { setErrs({ fileId: "Choose a file." }); return; }
        fileId = (await api.teacher.uploadFile(file)).id;
      }
      const body: TrBody = { title: f.title, sectionId: f.sectionId ? Number(f.sectionId) : null, subjectId: f.subjectId ? Number(f.subjectId) : null, topic: f.topic || null, type: f.type, visibility: f.visibility, description: f.description || null,
        fileId, linkUrl: isLink ? f.linkUrl : null, shareWith: f.visibility === "TEACHERS" ? f.shareWith : [] };
      if (edit) await api.teacher.updateResource(edit.id, body); else await api.teacher.addResource(body);
      c.flash(edit ? "Resource updated." : "Resource uploaded."); onSaved(); onClose();
    } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <section className="overflow-hidden rounded-xl border border-[#d8e9fb] bg-white">
      <h2 className="border-b border-[#d8e9fb] bg-[#e3effd] px-4 py-2.5 text-[16px] font-extrabold text-[#101b69]">{edit ? "Edit Resource" : "Upload Resource"}</h2>
      <div className="space-y-3 p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <Field label="Title" required><input value={f.title} maxLength={200} placeholder="Enter title" onChange={(e) => setF({ ...f, title: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="title" /></Field>
          <Field label="Class" required><select value={f.sectionId} onChange={(e) => setF({ ...f, sectionId: e.target.value })} className={controlClass}>{sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select><FieldErr errs={errs} k="sectionId" /></Field>
          <Field label="Subject" required><select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value })} className={controlClass}>{subjects.map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subject}</option>)}</select><FieldErr errs={errs} k="subjectId" /></Field>
          <Field label="Resource Type" required><select value={f.type} disabled={!!edit} onChange={(e) => setF({ ...f, type: e.target.value as TrType })} className={controlClass}>{TYPES.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}</select><FieldErr errs={errs} k="type" /></Field>
          <Field label="Visibility" required><select value={f.visibility} onChange={(e) => setF({ ...f, visibility: e.target.value as TrVisibility })} className={controlClass}>{(Object.keys(VIS) as TrVisibility[]).map((v) => <option key={v} value={v}>{VIS[v]}</option>)}</select><FieldErr errs={errs} k="visibility" /></Field>
        </div>
        {f.visibility === "TEACHERS" && (
          <Field label="Share with" required>
            <div className="flex max-h-28 flex-wrap gap-2 overflow-y-auto rounded-lg border border-[#d8e9fb] bg-[#f8fbff] p-2">
              {teachers.map((t) => <label key={t.id} className={`flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-[12px] ${f.shareWith.includes(t.id) ? "border-blue-500 bg-blue-50 font-semibold text-blue-700" : "border-[#d8e9fb] bg-white"}`}>
                <input type="checkbox" className="accent-blue-600" checked={f.shareWith.includes(t.id)} onChange={() => setF({ ...f, shareWith: f.shareWith.includes(t.id) ? f.shareWith.filter((x) => x !== t.id) : [...f.shareWith, t.id] })} />{t.name}</label>)}
              {teachers.length === 0 && <span className="text-[12px] text-slate-500">No other teachers found.</span>}
            </div>
            <FieldErr errs={errs} k="shareWith" />
          </Field>
        )}
        <div className="grid gap-3 lg:grid-cols-[1fr_1fr]">
          <div className="space-y-3">
            {isLink
              ? <Field label="Link" required><input value={f.linkUrl} disabled={!!edit} maxLength={500} placeholder="https://…" onChange={(e) => setF({ ...f, linkUrl: e.target.value })} className={controlClass} /><FieldErr errs={errs} k="linkUrl" /></Field>
              : <Field label="Choose File" required={!edit}>
                {edit ? <p className="rounded-lg border border-[#d8e9fb] bg-[#f8fbff] px-3 py-2 text-[12px] text-slate-600">{edit.fileName ?? "File"} (the file can't be replaced; upload a new resource instead)</p> : (
                  <div className="flex overflow-hidden rounded-lg border border-[#d8e9fb]">
                    <button type="button" onClick={() => pick.current?.click()} className="inline-flex items-center gap-1.5 bg-blue-600 px-3 py-2 text-[12px] font-semibold text-white hover:bg-blue-700"><Upload size={14} />Choose File</button>
                    <span className="min-w-0 flex-1 truncate px-3 py-2 text-[12px] text-slate-600">{file ? file.name : "No file chosen"}</span>
                    <input ref={pick} type="file" className="hidden" accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt,.png,.jpg,.jpeg" onChange={(e) => { choose(e.target.files?.[0] ?? null); e.target.value = ""; }} />
                  </div>)}
                <FieldErr errs={errs} k="fileId" />
              </Field>}
            <Field label="Topic" optional><input value={f.topic} maxLength={120} placeholder="e.g. Grammar" onChange={(e) => setF({ ...f, topic: e.target.value })} className={controlClass} /></Field>
          </div>
          <Field label="Description" optional><textarea value={f.description} maxLength={1000} placeholder="Enter description (optional)" onChange={(e) => setF({ ...f, description: e.target.value })} className={`${textareaClass} !h-[112px]`} /></Field>
        </div>
        <div className="flex items-center justify-between gap-3"><p className="text-[11px] text-slate-500">PDF, Word, Excel, PowerPoint, text, PNG or JPG up to 5 MB, or a web link. Choosing Selected Teachers sends each of them a message with the file.</p>
          <span className="flex gap-2"><OutlineButton type="button" onClick={onClose} disabled={busy}>Cancel</OutlineButton><PrimaryButton type="button" onClick={() => void save()} disabled={busy}>{busy ? "Saving…" : edit ? "Save Changes" : "Upload Resource"}</PrimaryButton></span></div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- tabs

function Mine({ c, reload, onEdit, onUpload }: { c: TCtx; reload: number; onEdit: (r: TrRow) => void; onUpload: () => void }) {
  const [sec, setSec] = useState("");
  const [sub, setSub] = useState("");
  const [type, setType] = useState("");
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<TrRow[] | null>(null);
  const [menu, setMenu] = useState<number | null>(null);
  const [tick, setTick] = useState(0);
  const sections = useMemo(() => { const m = new Map<number, string>(); c.opts.pairs.forEach((p) => m.set(p.sectionId, p.sectionLabel)); return [...m.entries()]; }, [c.opts.pairs]);
  const subjects = useMemo(() => { const m = new Map<number, string>(); c.opts.pairs.filter((p) => !sec || String(p.sectionId) === sec).forEach((p) => m.set(p.subjectId, p.subject)); return [...m.entries()]; }, [c.opts.pairs, sec]);
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => {
      api.teacher.resMine({ q: q.trim() || undefined, sectionId: sec ? Number(sec) : null, subjectId: sub ? Number(sub) : null, type: type || undefined }).then((x) => { if (live) setRows(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    }, q ? 250 : 0);
    return () => { live = false; clearTimeout(t); };
  }, [sec, sub, type, q, reload, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  const del = async (r: TrRow) => { setMenu(null); if (!window.confirm(`Delete "${r.title}"? Colleagues it was shared with will lose access.`)) return; try { await api.teacher.deleteResource(r.id); c.flash("Resource deleted."); setTick((t) => t + 1); } catch (e) { c.onError(errText(e)); } };
  return (
    <div className="space-y-3" onClick={() => setMenu(null)}>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Class" className="w-40"><select value={sec} onChange={(e) => { setSec(e.target.value); setSub(""); }} className={controlClass}><option value="">All classes</option>{sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></Field>
        <Field label="Subject" className="w-40"><select value={sub} onChange={(e) => setSub(e.target.value)} className={controlClass}><option value="">All subjects</option>{subjects.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></Field>
        <Field label="Resource Type" className="w-44"><select value={type} onChange={(e) => setType(e.target.value)} className={controlClass}><option value="">All types</option>{TYPES.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}</select></Field>
        <label className="relative w-60"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search resources" className={`${controlClass} !pl-8`} /></label>
        <PrimaryButton type="button" className="ml-auto" onClick={onUpload}><Plus size={14} />Upload Resource</PrimaryButton>
      </div>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {(rows ?? []).map((r) => (
          <div key={r.id} className="relative flex items-center gap-3 rounded-xl border border-[#d8e9fb] bg-white p-3">
            <Badge t={r.type} />
            <button type="button" className="min-w-0 flex-1 text-left" onClick={() => void openResource(c, r, false)}>
              <span className="block truncate text-[14px] font-bold text-[#101b69]">{r.title}</span>
              <span className="block truncate text-[12px] text-slate-500">{r.type === "LINK" ? "Web link" : r.type} · {r.classLabel ?? "—"} · {r.subject ?? "—"}</span>
              <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-bold ${r.visibility === "SCHOOL" ? "bg-emerald-100 text-emerald-700" : r.visibility === "TEACHERS" ? "bg-violet-100 text-violet-700" : "bg-slate-100 text-slate-600"}`}>{VIS[r.visibility]}{r.visibility === "TEACHERS" && r.sharedWith.length > 0 ? ` · ${r.sharedWith.length}` : ""}</span>
            </button>
            <button type="button" aria-label="More actions" className="rounded p-1 text-slate-500 hover:bg-blue-50" onClick={(e) => { e.stopPropagation(); setMenu(menu === r.id ? null : r.id); }}><MoreVertical size={16} /></button>
            {menu === r.id && (
              <div className="absolute right-3 top-11 z-10 w-36 rounded-lg border border-[#d8e9fb] bg-white py-1 text-[12px] shadow-lg" onClick={(e) => e.stopPropagation()}>
                <button type="button" className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-blue-50" onClick={() => { setMenu(null); void openResource(c, r, false); }}><FolderOpen size={13} />Open</button>
                {r.type !== "LINK" && <button type="button" className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-blue-50" onClick={() => { setMenu(null); void openResource(c, r, true); }}><Download size={13} />Download</button>}
                <button type="button" className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-blue-50" onClick={() => { setMenu(null); onEdit(r); }}><Pencil size={13} />Edit / Share</button>
                <button type="button" className="flex w-full items-center gap-2 px-3 py-1.5 text-rose-600 hover:bg-rose-50" onClick={() => void del(r)}><Trash2 size={13} />Delete</button>
              </div>
            )}
          </div>
        ))}
      </div>
      {(rows?.length ?? 0) === 0 && <p className="rounded-lg border border-dashed border-[#cfe0f6] bg-[#f8fbff] px-6 py-8 text-center text-[13px] text-slate-500">{!rows ? "Loading…" : "No resources yet. Use Upload Resource to add your first one."}</p>}
    </div>
  );
}

function Library({ c }: { c: TCtx }) {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [type, setType] = useState("");
  const [all, setAll] = useState<TrRow[] | null>(null);
  useEffect(() => {
    let live = true;
    api.teacher.resLibrary({ type: type || undefined }).then((x) => { if (live) setAll(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [type]); // eslint-disable-line react-hooks/exhaustive-deps
  const cats = useMemo(() => [...new Set((all ?? []).map((r) => r.subject).filter((x): x is string => !!x))].sort(), [all]);
  const needle = q.trim().toLowerCase();
  const rows = (all ?? []).filter((r) => (!cat || r.subject === cat) && (!needle || `${r.title} ${r.topic ?? ""}`.toLowerCase().includes(needle)));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <label className="relative w-72"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search library" className={`${controlClass} !pl-8`} /></label>
        <Field label="Category" className="w-44"><select value={cat} onChange={(e) => setCat(e.target.value)} className={controlClass}><option value="">All categories</option>{cats.map((x) => <option key={x}>{x}</option>)}</select></Field>
        <Field label="File Type" className="w-44"><select value={type} onChange={(e) => setType(e.target.value)} className={controlClass}><option value="">All types</option>{TYPES.map((t) => <option key={t.code} value={t.code}>{t.label}</option>)}</select></Field>
      </div>
      <Table heads={["Title", "Type", "Action"]} min={600}>
        {rows.map((r) => <tr key={r.id}>
          <td className={tdc}><span className="flex items-center gap-3"><Badge t={r.type} /><span><span className="block font-semibold">{r.title}</span><span className="block text-[11px] text-slate-500">{[r.subject, r.classLabel, `by ${r.mine ? "you" : r.sharedBy}`, shortDay(r.date)].filter(Boolean).join(" · ")}</span></span></span></td>
          <td className={tdc}>{r.type}</td>
          <td className={tdc}><OpenButtons c={c} r={r} /></td>
        </tr>)}
        {rows.length === 0 && <Empty cols={3} text={!all ? "Loading…" : "Nothing in the school library yet. Set a resource's visibility to School Library to add it here."} />}
      </Table>
    </div>
  );
}

function Shared({ c }: { c: TCtx }) {
  const [by, setBy] = useState("");
  const [all, setAll] = useState<TrRow[] | null>(null);
  useEffect(() => {
    let live = true;
    api.teacher.resShared(null).then((x) => { if (live) setAll(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const people = useMemo(() => [...new Set((all ?? []).map((r) => r.sharedBy))].sort(), [all]);
  const rows = (all ?? []).filter((r) => !by || r.sharedBy === by);
  return (
    <div className="space-y-3">
      <div className="flex items-end gap-3"><Field label="Shared By" className="w-56"><select value={by} onChange={(e) => setBy(e.target.value)} className={controlClass}><option value="">All Teachers</option>{people.map((x) => <option key={x}>{x}</option>)}</select></Field></div>
      <Table heads={["Resource", "Shared By", "Date", "Action"]} min={620}>
        {rows.map((r) => <tr key={r.id}>
          <td className={tdc}><span className="flex items-center gap-3"><Badge t={r.type} /><span><span className="block font-semibold">{r.title}</span><span className="block text-[11px] text-slate-500">{[r.subject, r.classLabel].filter(Boolean).join(" · ")}</span></span></span></td>
          <td className={tdc}>{r.sharedBy}</td><td className={`${tdc} whitespace-nowrap`}>{shortDay(r.date)}</td>
          <td className={tdc}><button type="button" className={link} onClick={() => void openResource(c, r, false)}><FolderOpen size={13} />Open</button></td>
        </tr>)}
        {rows.length === 0 && <Empty cols={4} text={!all ? "Loading…" : "Nothing has been shared with you yet."} />}
      </Table>
    </div>
  );
}

function Subject({ c }: { c: TCtx }) {
  const sections = useMemo(() => { const m = new Map<number, string>(); c.opts.pairs.forEach((p) => m.set(p.sectionId, p.sectionLabel)); return [...m.entries()]; }, [c.opts.pairs]);
  const [sec, setSec] = useState(sections[0] ? String(sections[0][0]) : "");
  const subjects = c.opts.pairs.filter((p) => String(p.sectionId) === sec);
  const [sub, setSub] = useState(subjects[0] ? String(subjects[0].subjectId) : "");
  const [rows, setRows] = useState<TrRow[] | null>(null);
  useEffect(() => { if (!subjects.some((s) => String(s.subjectId) === sub)) setSub(subjects[0] ? String(subjects[0].subjectId) : ""); }, [sec]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!sec || !sub) { setRows([]); return; }
    setRows(null);
    let live = true;
    api.teacher.resSubject(Number(sec), Number(sub)).then((x) => { if (live) setRows(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sec, sub]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Class" className="w-44"><select value={sec} onChange={(e) => setSec(e.target.value)} className={controlClass}>{sections.map(([id, l]) => <option key={id} value={id}>{l}</option>)}</select></Field>
        <Field label="Subject" className="w-48"><select value={sub} onChange={(e) => setSub(e.target.value)} className={controlClass}>{subjects.map((s) => <option key={s.subjectId} value={s.subjectId}>{s.subject}</option>)}</select></Field>
      </div>
      <Table heads={["Topic", "Resource", "Type", "Action"]} min={620}>
        {(rows ?? []).map((r) => <tr key={r.id}>
          <td className={`${tdc} font-bold`}>{r.topic ?? "—"}</td>
          <td className={tdc}>{r.title}<span className="block text-[11px] text-slate-500">{r.mine ? "Yours" : `by ${r.sharedBy}`}</span></td>
          <td className={tdc}>{r.type}</td>
          <td className={tdc}><button type="button" className={link} onClick={() => void openResource(c, r, false)}><FolderOpen size={13} />Open</button></td>
        </tr>)}
        {(rows?.length ?? 0) === 0 && <Empty cols={4} text={!rows ? "Loading…" : "No resources for this class and subject yet."} />}
      </Table>
      <p className="text-[11px] text-slate-500">Shows your own resources, the school library and what colleagues shared with you for this class and subject, grouped by topic.</p>
    </div>
  );
}

// ---------------------------------------------------------------- page

function Body({ c }: { c: TCtx }) {
  const [tab, setTab] = useState<Tab>("My Resources");
  const [form, setForm] = useState<{ edit: TrRow | null } | null>(null);
  const [reload, setReload] = useState(0);
  if (c.opts.pairs.length === 0) return <div className={box}><p className="text-[13px] text-slate-500">Resources are tied to the classes and subjects you teach. Once you have timetable periods, you can upload them here.</p></div>;
  return (
    <div className="space-y-3">
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      {form && <UploadForm key={form.edit?.id ?? "new"} c={c} edit={form.edit} onClose={() => setForm(null)} onSaved={() => { setReload((n) => n + 1); setTab("My Resources"); }} />}
      <div className={box}>
        {tab === "My Resources" && <Mine c={c} reload={reload} onEdit={(r) => { setForm({ edit: r }); window.scrollTo({ top: 0, behavior: "smooth" }); }} onUpload={() => { setForm({ edit: null }); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}
        {tab === "School Library" && <Library c={c} />}
        {tab === "Shared with Me" && <Shared c={c} />}
        {tab === "Subject Resources" && <Subject c={c} />}
      </div>
    </div>
  );
}

export default function TeacherResources() {
  return <TeacherPage title="Learning Resources" icon={<BookOpen size={26} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
