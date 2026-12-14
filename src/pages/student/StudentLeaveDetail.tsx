import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { api } from "../../services/api";
import type { LvDetail } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, card, pretty, saveBlob } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const TONE: Record<string, string> = { APPROVED: "bg-emerald-50 text-emerald-700", PENDING: "bg-amber-50 text-amber-700", REJECTED: "bg-rose-50 text-rose-700", CANCELLED: "bg-slate-100 text-slate-600" };
const DOT: Record<string, string> = { done: "bg-emerald-500", wait: "bg-amber-400", bad: "bg-rose-500" };
const Sec = ({ n, title, children }: { n: number; title: string; children: ReactNode }) => <section className={`${card} !p-0 overflow-hidden`}><h2 className="flex items-center gap-2 bg-blue-50/70 px-4 py-2.5 font-extrabold text-[#101b69]"><span className="grid h-5 w-5 place-items-center rounded-full bg-[#0b1a6b] text-[11px] text-white">{n}</span>{title}</h2><div className="p-4">{children}</div></section>;
const KV = ({ k, v }: { k: string; v: ReactNode }) => <div className="flex py-1"><dt className="w-32 shrink-0 text-slate-600">{k}</dt><dd className="font-semibold">: {v || "—"}</dd></div>;

function Body({ cid, flash, onError }: SCtx) {
  const nav = useNavigate();
  const { id } = useParams();
  const tab = (useLocation().state as { tab?: string } | null)?.tab ?? "My Leave";
  const [d, setD] = useState<LvDetail | null>(null);
  const load = useCallback(() => api.student.lvDetail(cid, Number(id)).then(setD).catch((e) => onError(errText(e))), [cid, id, onError]);
  useEffect(() => { load(); }, [load]);
  if (!d) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const r = d.row, hist = tab === "Leave History";
  const back = () => nav("/student/leave", { state: { tab } });
  return (
    <div className="mx-auto max-w-[900px] space-y-4 text-[13px]">
      <p className="text-[12px] text-slate-500"><button type="button" onClick={() => nav("/student/leave")} className="text-blue-600">Leave Application</button> › <button type="button" onClick={back} className="text-blue-600">{tab}</button> › <b className="text-[#101b69]">{hist ? "View Leave Record" : "View Leave Request"}</b></p>
      <div className="flex items-center justify-between gap-3 rounded-xl border border-[#d8e9fb] bg-white p-4"><div><h1 className="text-[20px] font-extrabold text-[#101b69]">{hist ? "Leave History Details" : "Leave Request Details"}</h1><p className="text-slate-600">View complete details of {hist ? "a past" : "your"} leave request.</p></div><span className={`rounded-lg px-6 py-2 text-[14px] font-bold ${TONE[r.status]}`}>{r.status.charAt(0) + r.status.slice(1).toLowerCase()}</span></div>
      <Sec n={1} title="Request Information"><dl className="grid gap-x-8 sm:grid-cols-2"><div><KV k="Request ID" v={r.requestNo} /><KV k="From Date" v={pretty(r.from)} /><KV k="No. of Days" v={r.days} /><KV k="Status" v={r.status.charAt(0) + r.status.slice(1).toLowerCase()} /></div><div><KV k="Leave Type" v={r.typeLabel} /><KV k="To Date" v={pretty(r.to)} /><KV k="Applied On" v={r.appliedOn} /><KV k="Student" v={`${d.child.name}${d.classLabel ? ` (${d.classLabel})` : ""}`} /></div></dl>
        <p className="mt-2 border-t border-slate-100 pt-2"><b className="text-slate-600">Reason:</b> {r.reason}</p>{d.remarks && <p className="mt-1"><b className="text-slate-600">Remarks:</b> {d.remarks}</p>}</Sec>
      {d.doc && <Sec n={2} title="Supporting Document"><div className="flex items-center gap-3 rounded-lg border border-[#d8e9fb] p-3"><span className="grid h-9 w-9 place-items-center rounded bg-rose-50 text-[11px] font-bold text-rose-600">{d.doc.type.includes("pdf") ? "PDF" : "IMG"}</span><div className="min-w-0 flex-1"><b className="block truncate">{d.doc.name}</b><span className="text-[11px] text-slate-500">{(d.doc.size / 1048576).toFixed(1)} MB</span></div><button type="button" onClick={() => api.student.lvFile(cid, d.doc!.id).then((b) => saveBlob(b, d.doc!.name)).catch((e) => onError(errText(e)))} className="rounded-lg bg-[#0875fb] px-4 py-2 font-semibold text-white">Download</button></div></Sec>}
      <Sec n={d.doc ? 3 : 2} title="Approval Details"><ol className="space-y-4">{d.steps.map((s, i) => <li key={i} className="flex gap-3"><i className={`mt-1 h-4 w-4 shrink-0 rounded-full ${DOT[s.tone]}`} /><div className="min-w-0 flex-1"><b className="block text-[#101b69]">{s.label}</b>{s.at && <span className="text-[12px] text-slate-500">{s.at}</span>}<p className="text-slate-700">{s.text}</p>{s.note && <p className={`mt-1 rounded-lg px-3 py-2 ${s.tone === "bad" ? "bg-rose-50 text-rose-700" : "bg-blue-50/60"}`}>“{s.note}”</p>}</div></li>)}</ol></Sec>
      <Sec n={d.doc ? 4 : 3} title={d.afterTitle}><div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{d.after.map((a) => <div key={a.label} className="rounded-xl border border-[#d8e9fb] p-3 text-center"><b className="text-[12px] text-[#101b69]">{a.label}</b><p className="text-[20px] font-extrabold">{a.before} → {a.after}</p><span className="text-[11px] text-slate-500">{a.note}</span></div>)}</div></Sec>
      <div className="flex gap-2"><button type="button" onClick={back} className="rounded-lg border border-blue-300 px-5 py-2 font-semibold text-blue-700">← Back</button>
        {r.status === "PENDING" && <button type="button" onClick={() => { if (window.confirm("Cancel this leave request?")) api.student.lvCancel(cid, r.id).then(() => { flash("Leave request cancelled."); load(); }).catch((e) => onError(errText(e))); }} className="rounded-lg border border-rose-300 px-5 py-2 font-semibold text-rose-600">Cancel Request</button>}</div>
    </div>
  );
}
export default function StudentLeaveDetail() { return <StudentPage title="Leave" icon={<CalendarCheck size={20} />} bare>{(c) => <Body {...c} />}</StudentPage>; }
