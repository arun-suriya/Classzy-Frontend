import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Eye, FileText } from "lucide-react";
import { api } from "../../services/api";
import type { SgDetail, SgItem, SgOverview, SgPage } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, TabBar, card } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { AsgStatus, Drawer, TypeChip, dueIn, dueTone, itemKey, kb, longDate, weekday } from "./StudentAsgShared";

const TABS = ["Overview", "Assignments", "Submissions", "Feedback"] as const;
const COLORS = ["#60a5fa", "#f87171", "#4ade80", "#a78bfa", "#fbbf24", "#38bdf8", "#fb923c", "#f472b6"];

function Donut({ a, b, c, total }: { a: number; b: number; c: number; total: number }) {
  const p = (n: number) => (total ? (n * 100) / total : 0);
  const s1 = p(a), s2 = s1 + p(b), s3 = s2 + p(c);
  return <div className="relative h-[150px] w-[150px] shrink-0 rounded-full" style={{ background: total ? `conic-gradient(#fb923c 0 ${s1}%, #22c55e ${s1}% ${s2}%, #3b82f6 ${s2}% ${s3}%)` : "#e2e8f0" }}><div className="absolute inset-[18%] grid place-items-center rounded-full bg-white text-center leading-tight"><b className="text-[22px] text-[#101b69]">{total}</b><span className="text-[11px] text-slate-500">Total</span></div></div>;
}

function Row({ i, n, onView, cols }: { i: SgItem; n: number; onView: (i: SgItem) => void; cols: "all" | "sub" | "fb" }) {
  return (
    <tr className="border-b border-slate-100 last:border-0">
      <td className="py-2.5 pr-2 text-slate-500">{n}</td>
      <td><b className="block text-[#101b69]">{i.title}</b></td>
      <td>{i.subject}</td>
      {cols === "all" && <><td><TypeChip t={i.type} /></td><td>{longDate(i.assigned)}</td><td>{longDate(i.due)}</td><td><AsgStatus s={i.status} /></td></>}
      {cols === "sub" && <><td>{i.submittedAt ?? "—"}</td><td><AsgStatus s={i.status} /></td></>}
      {cols === "fb" && <><td>{i.marks !== null ? <span className="rounded bg-emerald-50 px-2 py-0.5 font-bold text-emerald-700">{i.grade ?? `${i.marks}/${i.maxMarks}`}{i.grade ? ` (${i.marks}/${i.maxMarks})` : ""}</span> : <span className="text-amber-600">Pending</span>}</td><td className="max-w-[260px] text-slate-600">{i.feedback ?? (i.status === "GRADED" ? "—" : "Review in progress.")}</td></>}
      <td className="text-right"><button type="button" onClick={() => onView(i)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td>
    </tr>
  );
}

function QuickView({ cid, i, tab, onClose, onError }: { cid: number; i: SgItem; tab: string; onClose: () => void; onError: (m: string) => void }) {
  const nav = useNavigate();
  const [d, setD] = useState<SgDetail | null>(null);
  useEffect(() => { api.student.sgDetail(cid, i.kind, i.id).then(setD).catch((e) => onError(errText(e))); }, [cid, i, onError]);
  const get = (id: number, inline: boolean, name: string) => api.student.sgFile(cid, id, inline).then((b) => { const u = URL.createObjectURL(b); if (inline) window.open(u, "_blank"); else { const a = document.createElement("a"); a.href = u; a.download = name; a.click(); } setTimeout(() => URL.revokeObjectURL(u), 60000); }).catch((e) => onError(errText(e)));
  const title = tab === "Submissions" ? "My Submission" : tab === "Feedback" ? "Feedback Details" : "Assignment Details";
  const rows: [string, string][] = d ? [["Subject", i.subject], ["Type", i.type], ["Issued On", d.assignedAt ? `${longDate(d.assignedAt)} (${weekday(d.assignedAt).slice(0, 3)})` : "—"], ["Due Date", `${longDate(i.due)} (${weekday(i.due).slice(0, 3)})`], ["Points / Marks", i.maxMarks === null ? "—" : String(i.maxMarks)]] : [];
  return (
    <Drawer title={title} onClose={onClose}>
      {!d ? <p className="text-[13px] text-slate-500">Loading…</p> : (
        <div className="space-y-4 text-[13px]">
          <div className="flex items-center justify-between rounded-xl border border-[#d8e9fb] p-4"><div className="flex items-center gap-3"><FileText className="text-orange-500" /><b className="text-[15px] text-[#101b69]">{i.title}</b></div>{tab === "Feedback" && i.marks !== null ? <span className="rounded bg-emerald-100 px-3 py-1 font-bold text-emerald-700">{i.marks} / {i.maxMarks}</span> : <AsgStatus s={i.status} big />}</div>
          <dl className="space-y-1.5 [&_dt]:w-36 [&_dt]:text-slate-500 [&_dd]:font-semibold">{rows.map(([k, v]) => <div key={k} className="flex"><dt>{k}</dt><dd>{v}</dd></div>)}
            {tab === "Submissions" && <div className="flex"><dt>Submitted On</dt><dd>{d.submission?.submittedAt ?? "—"}</dd></div>}
            {tab === "Feedback" && <div className="flex"><dt>Teacher</dt><dd>{d.teacher?.name ?? "—"}</dd></div>}
          </dl>
          {tab === "Assignments" && <><div><h3 className="mb-1 font-extrabold text-[#101b69]">Instructions</h3><p className="whitespace-pre-line text-slate-700">{d.instructions ?? d.description ?? "No instructions were added."}</p></div>
            <div><h3 className="mb-2 font-extrabold text-[#101b69]">Attachments</h3>{d.attachmentId ? <div className="flex items-center justify-between rounded-lg border border-[#d8e9fb] p-3"><span className="font-semibold">{d.attachmentName}</span><button type="button" onClick={() => get(d.attachmentId!, false, d.attachmentName ?? "file")} className="rounded border border-blue-200 px-4 py-1.5 font-semibold text-blue-700">Download</button></div> : <p className="text-slate-500">No attachments.</p>}</div></>}
          {tab === "Submissions" && <div><h3 className="mb-2 font-extrabold text-[#101b69]">Submitted Files</h3>{(d.submission?.files.length ?? 0) === 0 ? <p className="text-slate-500">No files were attached.</p> : d.submission!.files.map((f) => <div key={f.id} className="mb-2 flex items-center justify-between rounded-lg border border-[#d8e9fb] p-3"><span><b>{f.name}</b><span className="block text-[11px] text-slate-500">{kb(f.size)}</span></span><span className="flex gap-2"><button type="button" onClick={() => get(f.id, false, f.name)} className="rounded border border-blue-200 px-3 py-1.5 font-semibold text-blue-700">Download</button><button type="button" onClick={() => get(f.id, true, f.name)} className="flex items-center gap-1 rounded border border-blue-200 px-3 py-1.5 font-semibold text-blue-700"><Eye size={13} />Preview</button></span></div>)}
            <h3 className="mb-2 mt-4 font-extrabold text-[#101b69]">Submission History</h3><ul className="space-y-2">{d.timeline.map((s) => <li key={s.label} className="flex items-center gap-3"><span className={`h-3.5 w-3.5 rounded-full ${s.done ? "bg-emerald-500" : "bg-slate-300"}`} /><b>{s.label}</b><span className="text-slate-500">{s.at ?? ""}</span></li>)}</ul></div>}
          {tab === "Feedback" && <div><h3 className="mb-1 font-extrabold text-[#101b69]">Feedback</h3>{d.feedback ? <><p className="rounded-lg bg-emerald-50 p-3">{d.feedback.remarks ?? "No written feedback."}</p><p className="mt-2 text-slate-600">Grade / Marks: <b>{d.feedback.grade ? `${d.feedback.grade} · ` : ""}{d.feedback.marks} / {d.feedback.maxMarks}{d.feedback.percent !== null ? ` (${d.feedback.percent}%)` : ""}</b></p></> : <p className="text-slate-500">Your teacher is still reviewing this work.</p>}</div>}
          <div className="flex items-center justify-between pt-2"><button type="button" onClick={onClose} className="rounded-lg border border-blue-200 px-5 py-2 font-semibold text-blue-700">Back</button>
            <span className="flex gap-2"><button type="button" onClick={() => nav(`/student/assignments/${i.kind}/${i.id}`)} className="rounded-lg border border-blue-200 px-4 py-2 font-semibold text-blue-700">Open full details</button>{i.status === "GRADED" && i.unread && <button type="button" onClick={() => api.student.sgRead(cid, i.kind, i.id).then(onClose).catch((e) => onError(errText(e)))} className="rounded-lg bg-[#0875fb] px-5 py-2 font-semibold text-white">Mark as Read</button>}</span></div>
        </div>
      )}
    </Drawer>
  );
}

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [ov, setOv] = useState<SgOverview | null>(null);
  const [pg, setPg] = useState<SgPage | null>(null);
  const [page, setPage] = useState(1), [size, setSize] = useState(6);
  const [f, setF] = useState({ subject: "ALL", type: "ALL", status: "ALL", from: "", to: "", q: "" });
  const [applied, setApplied] = useState(f);
  const [view, setView] = useState<SgItem | null>(null);
  useEffect(() => { api.student.sgOverview(cid).then(setOv).catch((e) => onError(errText(e))); }, [cid, onError]);
  const load = useCallback(() => { if (tab === "Overview") return; api.student.sgList(cid, { view: tab === "Assignments" ? "ALL" : tab === "Submissions" ? "SUBMISSIONS" : "FEEDBACK", ...applied, from: applied.from || undefined, to: applied.to || undefined, q: applied.q || undefined, page, size }).then(setPg).catch((e) => onError(errText(e))); }, [cid, tab, applied, page, size, onError]);
  useEffect(() => { load(); }, [load]);
  const pick = (t: (typeof TABS)[number]) => { setTab(t); setPage(1); setPg(null); };
  const pages = pg ? Math.max(1, Math.ceil(pg.total / pg.size)) : 1;
  const filters = (
    <div className="flex flex-wrap items-end gap-2">
      <select value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} className="rounded-lg border border-[#d8e9fb] bg-white px-3 py-2"><option value="ALL">All Subjects</option>{pg?.subjects.map((s) => <option key={s}>{s}</option>)}</select>
      <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} className="rounded-lg border border-[#d8e9fb] bg-white px-3 py-2"><option value="ALL">All Types</option>{pg?.types.map((s) => <option key={s}>{s}</option>)}</select>
      <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })} className="rounded-lg border border-[#d8e9fb] bg-white px-3 py-2"><option value="ALL">All Status</option>{(tab === "Assignments" ? ["PENDING", "SUBMITTED", "GRADED", "OVERDUE", "DRAFT"] : ["SUBMITTED", "GRADED"]).map((s) => <option key={s} value={s}>{s[0] + s.slice(1).toLowerCase()}</option>)}</select>
      {tab === "Assignments" && <><input type="date" aria-label="Due from" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} className="rounded-lg border border-[#d8e9fb] px-2 py-2" /><input type="date" aria-label="Due to" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} className="rounded-lg border border-[#d8e9fb] px-2 py-2" /></>}
      <input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} onKeyDown={(e) => e.key === "Enter" && (setPage(1), setApplied(f))} placeholder="Search by title or subject…" className="min-w-[180px] flex-1 rounded-lg border border-[#d8e9fb] px-3 py-2" />
      <button type="button" onClick={() => { setPage(1); setApplied(f); }} className="rounded-lg bg-[#0875fb] px-4 py-2 font-semibold text-white">Apply</button>
      <button type="button" onClick={() => { const r = { subject: "ALL", type: "ALL", status: "ALL", from: "", to: "", q: "" }; setF(r); setApplied(r); setPage(1); }} className="rounded-lg border border-blue-200 px-4 py-2 font-semibold text-blue-700">Reset</button>
    </div>
  );
  return (
    <div className="space-y-4 text-[13px]">
      <div className="flex flex-wrap items-center gap-3"><div className="flex-1"><TabBar tabs={TABS} active={tab} onPick={pick} /></div>
        {[["Academic Year", ov?.yearName], ["Term", ov?.termName], ["Class", ov?.classLabel]].map(([k, v]) => <label key={k} className="text-[11px] font-semibold text-slate-500">{k}<span className="mt-0.5 block rounded-lg border border-[#d8e9fb] bg-white px-3 py-1.5 text-[13px] text-[#101b69]">{v ?? "—"}</span></label>)}</div>

      {tab === "Overview" && (!ov ? <p className="text-slate-500">Loading…</p> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Total Assignments", ov.total, "text-[#101b69]"], ["Pending", ov.pending, "text-rose-600"], ["Submitted", ov.submitted, "text-emerald-600"], ["Graded", ov.graded, "text-amber-600"]].map(([k, v, c]) => <div key={String(k)} className="rounded-xl border border-[#d8e9fb] bg-white p-4"><p className="text-[12px] font-semibold text-slate-600">{k}</p><p className={`text-[26px] font-extrabold ${c}`}>{v}</p></div>)}</div>
          <div className="grid gap-4 xl:grid-cols-[1fr_1.2fr_1fr]">
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Assignment Status</h2><div className="flex items-center gap-4"><Donut a={ov.pending} b={ov.submitted} c={ov.graded} total={ov.total} /><ul className="space-y-1.5">{[["Pending", ov.pending, "bg-orange-400"], ["Submitted", ov.submitted, "bg-green-500"], ["Graded", ov.graded, "bg-blue-500"]].map(([k, n, c]) => <li key={String(k)} className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-full ${c}`} />{k}<b className="ml-auto pl-3">{n} ({ov.total ? Math.round((Number(n) * 100) / ov.total) : 0}%)</b></li>)}</ul></div></div>
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Subject-wise Distribution</h2>{ov.subjects.length === 0 ? <p className="text-slate-500">No assignments yet.</p> : <div className="flex h-[150px] items-end gap-3">{ov.subjects.map((s, x) => { const max = Math.max(...ov.subjects.map((y) => y.count)); return <div key={s.subject} className="flex flex-1 flex-col items-center justify-end gap-1"><b className="text-[11px]">{s.count}</b><div className="w-full rounded-t" style={{ height: `${(s.count / max) * 100}px`, background: COLORS[x % COLORS.length] }} /><span className="w-full truncate text-center text-[10px] text-slate-500" title={s.subject}>{s.subject}</span></div>; })}</div>}</div>
            <div className={card}><div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Upcoming Assignments</h2><button type="button" onClick={() => pick("Assignments")} className="text-[12px] font-semibold text-blue-600">View All</button></div>{ov.upcoming.length === 0 ? <p className="text-slate-500">Nothing due soon.</p> : <ul className="space-y-2">{ov.upcoming.map((i) => <li key={itemKey(i)} className="flex items-center gap-3 rounded-lg border border-[#e3eefb] p-2"><span className="w-10 text-center leading-tight"><b className="block text-[15px]">{i.due.slice(8)}</b><span className="text-[10px] text-slate-500">{new Date(`${i.due}T00:00:00`).toLocaleDateString("en-IN", { month: "short" })}</span></span><span className="min-w-0 flex-1"><b className="block truncate text-[#101b69]">{i.title}</b><span className="text-[11px] text-slate-500">{i.subject}</span></span><span className={`shrink-0 rounded px-2 py-0.5 text-[11px] font-semibold ${dueTone(i.due)}`}>{dueIn(i.due)}</span></li>)}</ul>}</div>
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <div className={`${card} overflow-x-auto`}><div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Recent Assignments</h2><button type="button" onClick={() => pick("Assignments")} className="text-[12px] font-semibold text-blue-600">View All</button></div>
              {ov.recent.length === 0 ? <p className="text-slate-500">Your teachers haven't assigned any work yet.</p> : <table className="w-full min-w-[620px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">#</th><th>Assignment Title</th><th>Subject</th><th>Type</th><th>Assigned</th><th>Due</th><th>Status</th><th /></tr></thead><tbody>{ov.recent.map((i, n) => <Row key={itemKey(i)} i={i} n={n + 1} cols="all" onView={(x) => nav(`/student/assignments/${x.kind}/${x.id}`)} />)}</tbody></table>}</div>
            <div className="space-y-4">
              <div className={card}><div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">My Submission Status</h2><button type="button" onClick={() => pick("Submissions")} className="text-[12px] font-semibold text-blue-600">View All</button></div>{ov.mySubmissions.length === 0 ? <p className="text-slate-500">You haven't submitted anything yet.</p> : <ul className="space-y-2">{ov.mySubmissions.map((i) => <li key={itemKey(i)} className="flex items-center gap-2"><span className="min-w-0 flex-1"><b className="block truncate text-[#101b69]">{i.title}</b><span className="text-[11px] text-slate-500">Submitted on {i.submittedAt ?? "—"}</span></span><AsgStatus s={i.status} /></li>)}</ul>}</div>
              <div className={card}><div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Recent Feedback</h2><button type="button" onClick={() => pick("Feedback")} className="text-[12px] font-semibold text-blue-600">View All</button></div>{ov.feedback.length === 0 ? <p className="text-slate-500">No feedback yet.</p> : <ul className="space-y-2">{ov.feedback.map((i) => <li key={itemKey(i)} className="flex items-center gap-2"><span className="min-w-0 flex-1"><b className="block truncate text-[#101b69]">{i.title}</b><span className="block truncate text-[12px] text-slate-600">{i.feedback ? `“${i.feedback}”` : `${i.marks}/${i.maxMarks}`}</span></span><span className="rounded bg-violet-100 px-2.5 py-1 font-bold text-violet-700">{i.grade ?? `${i.marks}/${i.maxMarks}`}</span></li>)}</ul>}</div>
            </div>
          </div>
        </>
      ))}

      {tab !== "Overview" && (
        <div className={card}>
          <div className="mb-3">{filters}</div>
          <h2 className="mb-2 font-extrabold text-[#101b69]">{tab === "Assignments" ? "Assignments" : tab === "Submissions" ? "My Submissions" : "Feedback Received"} ({pg?.total ?? 0})</h2>
          {!pg ? <p className="text-slate-500">Loading…</p> : pg.rows.length === 0 ? <p className="text-slate-500">Nothing here{tab === "Assignments" ? " yet" : " — submit your work to see it here"}.</p> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">#</th><th>{tab === "Assignments" ? "Title" : "Assignment Title"}</th><th>Subject</th>{tab === "Assignments" && <><th>Type</th><th>Assigned</th><th>Due Date</th><th>Status</th></>}{tab === "Submissions" && <><th>Submitted On</th><th>Status</th></>}{tab === "Feedback" && <><th>Grade / Marks</th><th>Teacher Feedback</th></>}<th>Action</th></tr></thead>
              <tbody>{pg.rows.map((i, n) => <Row key={itemKey(i)} i={i} n={(pg.page - 1) * pg.size + n + 1} cols={tab === "Assignments" ? "all" : tab === "Submissions" ? "sub" : "fb"} onView={setView} />)}</tbody></table></div>
          )}
          {pg && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-500"><span>Showing {pg.total === 0 ? 0 : (pg.page - 1) * pg.size + 1} - {Math.min(pg.page * pg.size, pg.total)} of {pg.total}</span>
            <div className="flex items-center gap-1"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border border-[#d8e9fb] px-2 py-1 disabled:opacity-40">‹</button>{Array.from({ length: Math.min(pages, 7) }, (_, x) => x + 1).map((p) => <button key={p} type="button" onClick={() => setPage(p)} className={`rounded border px-2.5 py-1 ${p === page ? "border-blue-600 bg-blue-600 text-white" : "border-[#d8e9fb]"}`}>{p}</button>)}<button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded border border-[#d8e9fb] px-2 py-1 disabled:opacity-40">›</button>
              <select value={size} onChange={(e) => { setPage(1); setSize(Number(e.target.value)); }} className="ml-2 rounded border border-[#d8e9fb] px-2 py-1">{[6, 10, 20].map((n) => <option key={n} value={n}>{n} per page</option>)}</select></div></div>}
        </div>
      )}
      {view && <QuickView cid={cid} i={view} tab={tab} onClose={() => { setView(null); load(); }} onError={onError} />}
    </div>
  );
}
export default function StudentAssignments() { return <StudentPage title="Assignments" icon={<FileText size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
