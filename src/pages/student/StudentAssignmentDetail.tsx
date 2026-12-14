import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Download, ExternalLink, FileText, MessageSquare, Upload } from "lucide-react";
import { api } from "../../services/api";
import type { SgDetail, TtRes } from "../../services/api";
import { ApiError } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, TabBar, card, saveBlob } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { AsgStatus, TypeChip, kb, longDate, weekday } from "./StudentAsgShared";

const TABS = ["Overview", "Instructions", "Resources", "Submission", "Feedback"] as const;

function Body({ cid, onError, flash }: SCtx) {
  const nav = useNavigate();
  const { kind, id } = useParams();
  const [d, setD] = useState<SgDetail | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [note, setNote] = useState("");
  const [add, setAdd] = useState<File[]>([]);
  const [drop, setDrop] = useState<number[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const pick = useRef<HTMLInputElement>(null);
  const load = useCallback(() => api.student.sgDetail(cid, kind ?? "", Number(id)).then((x) => { setD(x); setNote(x.submission?.note ?? ""); setAdd([]); setDrop([]); }).catch((e) => onError(errText(e))), [cid, kind, id, onError]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const it = d.item;
  const kept = (d.submission?.files ?? []).filter((f) => !drop.includes(f.id));
  const total = kept.length + add.length;
  const get = (fid: number, name: string, inline = false) => api.student.sgFile(cid, fid, inline).then((b) => { if (inline) window.open(URL.createObjectURL(b), "_blank"); else saveBlob(b, name); }).catch((e) => onError(errText(e)));
  const res = (r: TtRes) => { if (r.link) window.open(r.link, "_blank", "noopener"); else if (r.fileId) api.student.ttResource(cid, r.id).then((b) => saveBlob(b, r.fileName ?? r.title)).catch((e) => onError(errText(e))); };
  const onFiles = (list: FileList | null) => {
    if (!list) return;
    const ok: File[] = []; let bad = "";
    Array.from(list).forEach((f) => { if (!/\.(pdf|jpe?g|png)$/i.test(f.name)) bad = "Only PDF, JPG and PNG files are allowed."; else if (f.size > d.maxFileMb * 1048576) bad = `Each file must be ${d.maxFileMb} MB or smaller.`; else ok.push(f); });
    if (kept.length + add.length + ok.length > d.maxFiles) bad = `You can attach up to ${d.maxFiles} files.`;
    setErr(bad); if (!bad) setAdd([...add, ...ok]);
    if (pick.current) pick.current.value = "";
  };
  const save = async (action: "DRAFT" | "SUBMIT") => {
    setBusy(true); setErr("");
    try { const x = await api.student.sgSubmit(cid, it.kind, it.id, { action, note, remove: drop, files: add }); setD(x); setNote(x.submission?.note ?? ""); setAdd([]); setDrop([]); flash(action === "SUBMIT" ? "Submitted successfully." : "Draft saved."); }
    catch (e) { setErr(e instanceof ApiError ? e.message : errText(e)); } finally { setBusy(false); }
  };
  const left = d.daysRemaining;
  const info: [string, string][] = [["Assignment Title", it.title], ["Subject", it.subject], ["Assignment Type", it.type], ["Class & Section", d.classLabel], ["Academic Year", `${d.yearName ?? "—"}${d.termName ? ` (${d.termName})` : ""}`]];
  const submitted = it.status === "SUBMITTED" || it.status === "GRADED";
  return (
    <div className="space-y-4 text-[13px]">
      <p className="text-[12px] text-slate-500"><button type="button" onClick={() => nav("/student/assignments")} className="text-blue-600">Assignments</button> › <b className="text-[#101b69]">Assignment Details</b></p>
      <div className={`${card} flex flex-wrap items-center gap-4`}><span className="grid h-14 w-14 place-items-center rounded-xl bg-orange-50 text-orange-500"><FileText /></span><div className="flex-1"><h1 className="text-[21px] font-extrabold text-[#101b69]">{it.title}</h1><p className="text-slate-500">{it.subject} · <TypeChip t={it.type} /> · {d.classLabel}{d.termName ? ` · ${d.termName}` : ""}{d.yearName ? ` · Academic Year: ${d.yearName}` : ""}</p></div><AsgStatus s={it.status} big /></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">{[["Assigned Date", longDate(d.assignedAt), d.assignedAt ? weekday(d.assignedAt) : ""], ["Due Date", longDate(it.due), weekday(it.due)], ["Due Time", d.dueTime, left === null ? "" : left < 0 ? `${-left} days overdue` : left === 0 ? "Due today" : `${left} day${left === 1 ? "" : "s"} remaining`], ["Maximum Marks", it.maxMarks === null ? "—" : String(it.maxMarks), ""], ["Submission Type", "File Upload", `PDF, JPG, PNG (Max ${d.maxFileMb} MB)`]].map(([k, v, s]) => <div key={k} className="rounded-xl border border-[#d8e9fb] bg-white p-4"><p className="text-[11px] font-semibold text-slate-500">{k}</p><p className="text-[16px] font-extrabold text-[#101b69]">{v}</p><p className={`text-[11px] ${k === "Due Time" && left !== null && left <= 2 ? "font-semibold text-rose-600" : "text-slate-500"}`}>{s}</p></div>)}</div>
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      <div className="grid gap-4 xl:grid-cols-[1.8fr_1fr]">
        <div className="space-y-4">
          {tab === "Overview" && <>
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Assignment Overview</h2><div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]"><dl className="divide-y divide-slate-100">{info.map(([k, v]) => <div key={k} className="flex py-1.5"><dt className="w-40 font-semibold">{k}</dt><dd className="text-slate-600">{v}</dd></div>)}<div className="flex py-1.5"><dt className="w-40 font-semibold">Description</dt><dd className="whitespace-pre-line text-slate-600">{d.description ?? "—"}</dd></div></dl>
              <div className="rounded-xl bg-blue-50/50 p-4"><h3 className="mb-2 font-extrabold text-[#101b69]">Subject Teacher</h3>{d.teacher ? <><p className="font-bold">{d.teacher.name}</p><p className="text-slate-500">{it.subject} Teacher</p>{d.teacher.email && <p className="mt-1 text-blue-700">{d.teacher.email}</p>}<button type="button" onClick={() => nav("/student/messages")} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-blue-300 py-2 font-semibold text-blue-700"><MessageSquare size={14} />Message Teacher</button></> : <p className="text-slate-500">Not assigned yet.</p>}</div></div></div>
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Quick Information</h2><div className="grid gap-3 sm:grid-cols-5">{[["Submission Method", "File Upload"], ["Allowed File Types", d.allowedTypes.replace(/, /g, ", ")], ["Maximum File Size", `${d.maxFileMb} MB per file`], ["Maximum Files", `${d.maxFiles} files`], ["Grading Method", it.maxMarks ? `Marks (out of ${it.maxMarks})` : "Teacher review"]].map(([k, v]) => <div key={k}><p className="text-[11px] text-slate-500">{k}</p><p className="font-semibold text-[#101b69]">{v}</p></div>)}</div></div>
          </>}
          {tab === "Instructions" && <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Instructions</h2><p className="whitespace-pre-line text-slate-700">{d.instructions ?? d.description ?? "No instructions were added for this work."}</p>{d.attachmentId && <div className="mt-4 flex items-center justify-between rounded-lg border border-[#d8e9fb] p-3"><span className="flex items-center gap-2 font-semibold"><FileText size={16} className="text-rose-500" />{d.attachmentName}</span><button type="button" onClick={() => get(d.attachmentId!, d.attachmentName ?? "file")} className="flex items-center gap-1 rounded border border-blue-200 px-3 py-1.5 font-semibold text-blue-700"><Download size={13} />Download</button></div>}</div>}
          {(tab === "Overview" || tab === "Resources") && <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">{tab === "Overview" ? "Recent Resources" : "Resources"}</h2>
            {[...(d.attachmentId ? [{ k: "att", title: d.attachmentName ?? "Attachment", sub: "Attached by your teacher", run: () => get(d.attachmentId!, d.attachmentName ?? "file"), link: false }] : []), ...d.resources.slice(0, tab === "Overview" ? 4 : 20).map((r) => ({ k: `r${r.id}`, title: r.title, sub: r.topic ?? r.type, run: () => res(r), link: !!r.link }))].map((r) => <div key={r.k} className="flex items-center gap-3 border-b border-slate-100 py-2 last:border-0"><FileText size={18} className="text-rose-500" /><span className="min-w-0 flex-1"><b className="block truncate text-[#101b69]">{r.title}</b><span className="text-[11px] text-slate-500">{r.sub}</span></span><button type="button" aria-label="Open" onClick={r.run} className="rounded border border-blue-200 p-2 text-blue-700">{r.link ? <ExternalLink size={14} /> : <Download size={14} />}</button></div>)}
            {!d.attachmentId && d.resources.length === 0 && <p className="text-slate-500">No resources have been shared for this work.</p>}</div>}
          {tab === "Submission" && <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Your Submission</h2>
            {!d.canSubmit && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 font-semibold text-amber-700">{d.lockReason}</p>}
            {d.submission?.submittedAt && <p className="mb-3 text-slate-600">Submitted on <b>{d.submission.submittedAt}</b>.</p>}
            <ul className="mb-3 space-y-2">{kept.map((f) => <li key={f.id} className="flex items-center justify-between rounded-lg border border-[#d8e9fb] p-3"><span><b>{f.name}</b><span className="block text-[11px] text-slate-500">{kb(f.size)}</span></span><span className="flex gap-2"><button type="button" onClick={() => get(f.id, f.name)} className="rounded border border-blue-200 px-3 py-1 font-semibold text-blue-700">Download</button><button type="button" onClick={() => get(f.id, f.name, true)} className="rounded border border-blue-200 px-3 py-1 font-semibold text-blue-700">Preview</button>{d.canSubmit && <button type="button" onClick={() => setDrop([...drop, f.id])} className="rounded border border-rose-200 px-3 py-1 font-semibold text-rose-600">Remove</button>}</span></li>)}
              {add.map((f, i) => <li key={i} className="flex items-center justify-between rounded-lg border border-dashed border-blue-300 bg-blue-50/40 p-3"><span><b>{f.name}</b><span className="block text-[11px] text-slate-500">{kb(f.size)} · not saved yet</span></span><button type="button" onClick={() => setAdd(add.filter((_, x) => x !== i))} className="rounded border border-rose-200 px-3 py-1 font-semibold text-rose-600">Remove</button></li>)}</ul>
            {d.canSubmit && <>
              <input ref={pick} type="file" multiple accept=".pdf,.jpg,.jpeg,.png" className="hidden" onChange={(e) => onFiles(e.target.files)} />
              <button type="button" disabled={total >= d.maxFiles} onClick={() => pick.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-lg border-2 border-dashed border-blue-300 py-6 font-semibold text-blue-700 disabled:opacity-40"><Upload size={16} />Choose files (PDF, JPG, PNG · up to {d.maxFiles} files · {d.maxFileMb} MB each)</button>
              <label className="mt-3 block font-semibold text-slate-600">Note to teacher (optional)<textarea value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} rows={3} className="mt-1 w-full rounded-lg border border-[#d8e9fb] p-2 font-normal" /></label>
              {err && <p className="mt-2 font-semibold text-rose-600">{err}</p>}
              <div className="mt-3 flex gap-3"><button type="button" disabled={busy} onClick={() => save("SUBMIT")} className="flex-1 rounded-lg bg-[#0875fb] py-2.5 font-semibold text-white disabled:opacity-50">{submitted ? "Resubmit Assignment" : "Submit Assignment"}</button>{!submitted && <button type="button" disabled={busy} onClick={() => save("DRAFT")} className="flex-1 rounded-lg border border-blue-300 py-2.5 font-semibold text-blue-700 disabled:opacity-50">Save as Draft</button>}</div></>}
            {!d.canSubmit && d.submission?.note && <p className="text-slate-600">Your note: {d.submission.note}</p>}</div>}
          {tab === "Feedback" && <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Feedback</h2>{d.feedback ? <><div className="mb-3 flex gap-6"><div><p className="text-[11px] uppercase text-slate-500">Marks</p><p className="text-[22px] font-extrabold text-[#101b69]">{d.feedback.marks} / {d.feedback.maxMarks ?? "—"}</p></div>{d.feedback.percent !== null && <div><p className="text-[11px] uppercase text-slate-500">Percentage</p><p className="text-[22px] font-extrabold text-[#101b69]">{d.feedback.percent}%</p></div>}{d.feedback.grade && <div><p className="text-[11px] uppercase text-slate-500">Grade</p><p className="text-[22px] font-extrabold text-emerald-700">{d.feedback.grade}</p></div>}</div><p className="rounded-lg bg-emerald-50 p-3">{d.feedback.remarks ?? "Your teacher didn't add written feedback."}</p></> : <p className="text-slate-500">{submitted ? "Your teacher is reviewing this work. Feedback will appear here." : "Feedback appears after you submit and your teacher grades it."}</p>}</div>}
        </div>
        <div className="space-y-4">
          <div className={card}><div className="mb-3 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Assignment Status</h2><AsgStatus s={it.status} /></div><ul className="space-y-3">{d.timeline.map((s) => <li key={s.label} className="flex items-center gap-3"><span className={`h-4 w-4 rounded-full ${s.done ? "bg-emerald-500" : "bg-slate-300"}`} /><b className="w-28">{s.label}</b><span className="text-slate-500">{s.at ? (s.label === "Assigned" ? longDate(s.at) : s.at) : "–"}</span></li>)}</ul></div>
          <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Important Dates</h2><dl className="divide-y divide-slate-100">{[["Assigned Date", d.assignedAt ? `${longDate(d.assignedAt)} (${weekday(d.assignedAt)})` : "—"], ["Due Date", `${longDate(it.due)} (${weekday(it.due)})`], ["Due Time", d.dueTime], ["Days Remaining", left === null ? "—" : left < 0 ? "Overdue" : `${left} days`]].map(([k, v]) => <div key={k} className="flex justify-between py-2"><dt className="font-semibold">{k}</dt><dd className={k === "Days Remaining" ? "font-bold text-rose-600" : "text-slate-600"}>{v}</dd></div>)}</dl></div>
          <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Actions</h2><div className="space-y-2"><button type="button" onClick={() => setTab("Submission")} className="w-full rounded-lg bg-[#0875fb] py-2.5 font-semibold text-white">{submitted ? "View Submission" : "Submit Assignment"}</button>{!submitted && d.canSubmit && <button type="button" onClick={() => setTab("Submission")} className="w-full rounded-lg border border-blue-300 py-2.5 font-semibold text-blue-700">Save as Draft</button>}
            {(d.attachmentId || d.resources.some((r) => r.fileId)) && <button type="button" onClick={async () => { try { if (d.attachmentId) await get(d.attachmentId, d.attachmentName ?? "file"); for (const r of d.resources.filter((x) => x.fileId)) await api.student.ttResource(cid, r.id).then((b) => saveBlob(b, r.fileName ?? r.title)); } catch (e) { onError(errText(e)); } }} className="w-full rounded-lg border border-blue-300 py-2.5 font-semibold text-blue-700">Download All Resources</button>}</div></div>
        </div>
      </div>
    </div>
  );
}
export default function StudentAssignmentDetail() { return <StudentPage title="Assignment Details" icon={<FileText size={20} />} bare>{(c) => <Body {...c} />}</StudentPage>; }
