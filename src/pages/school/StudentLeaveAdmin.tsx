import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../../services/api";
import type { LaPolicy, LaReq } from "../../services/api";
import { Notice } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import SchoolLayout from "./SchoolLayout";
import { saveBlob } from "../student/StudentShared";

const TABS = ["Requests", "Allowances & rules"] as const;
const chip: Record<string, string> = { PENDING: "bg-amber-50 text-amber-700", APPROVED: "bg-emerald-50 text-emerald-700", REJECTED: "bg-rose-50 text-rose-700", CANCELLED: "bg-slate-100 text-slate-600" };

/** School office: decide the leave requests parents send from the Student Portal and set the yearly allowances. Route /school/student-leave */
export default function StudentLeaveAdmin() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Requests");
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const fail = useCallback((e: unknown) => { setNotice(""); setError(errText(e)); }, []);
  const ok = (m: string) => { setError(""); setNotice(m); };
  const [status, setStatus] = useState("PENDING"); const [q, setQ] = useState(""); const [rows, setRows] = useState<LaReq[] | null>(null);
  const load = useCallback(() => { api.studentLeave.requests(status, q).then(setRows).catch(fail); }, [status, q, fail]);
  useEffect(() => { if (tab === "Requests") load(); }, [tab, load]);
  const decide = (r: LaReq, action: "APPROVE" | "REJECT") => {
    const note = window.prompt(action === "APPROVE" ? "Remark for the parent (optional)" : "Why is this request being rejected? (the parent will see this)", "");
    if (note === null) return;
    api.studentLeave.decide(r.id, action, note).then(() => { ok(action === "APPROVE" ? "Approved. The student is marked On Leave for the school days." : "Rejected."); load(); }).catch(fail);
  };
  const [pol, setPol] = useState<LaPolicy | null>(null); const [errs, setErrs] = useState<Record<string, string>>({});
  useEffect(() => { if (tab === "Allowances & rules") api.studentLeave.policy().then(setPol).catch(fail); }, [tab, fail]);
  const save = async () => {
    if (!pol) return; setErrs({});
    try { setPol(await api.studentLeave.savePolicy(pol)); ok("Saved."); }
    catch (e) { if (e instanceof ApiError && e.fieldErrors && Object.keys(e.fieldErrors).length) setErrs(e.fieldErrors as Record<string, string>); else fail(e); }
  };
  const inp = "rounded-lg border border-[#d8e9fb] px-3 py-2";
  const num = (v: string) => (v === "" ? 0 : Number(v));
  return (
    <SchoolLayout>
      <div className="space-y-4 text-[13px]">
        <div><h1 className="text-[22px] font-extrabold text-[#101b69]">Student Leave</h1><p className="text-slate-600">Decide leave requests from the Student Portal and set yearly allowances.</p></div>
        {error && <Notice tone="error">{error}</Notice>}{notice && <Notice tone="info">{notice}</Notice>}
        <div className="flex gap-2">{TABS.map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-lg border px-4 py-2 font-semibold ${tab === t ? "border-blue-400 bg-blue-50 text-blue-700" : "border-[#d8e9fb] bg-white text-[#17245e]"}`}>{t}</button>)}</div>
        {tab === "Requests" && <div className="rounded-xl border border-[#d8e9fb] bg-white p-5">
          <div className="mb-3 flex flex-wrap gap-2"><select value={status} onChange={(e) => setStatus(e.target.value)} className={inp}><option value="PENDING">Waiting for decision</option><option value="APPROVED">Approved</option><option value="REJECTED">Rejected</option><option value="CANCELLED">Cancelled</option><option value="ALL">All</option></select><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Student name or admission no…" className={`${inp} min-w-[240px]`} /></div>
          {!rows ? <p className="text-slate-500">Loading…</p> : rows.length === 0 ? <p className="text-slate-500">Nothing here.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Student</th><th>Type</th><th>Dates</th><th>Reason</th><th>Document</th><th>Status</th><th /></tr></thead><tbody className="divide-y divide-slate-100">
            {rows.map((r) => <tr key={r.id}><td className="py-2"><b className="text-[#101b69]">{r.student}</b><span className="block text-[11px] text-slate-500">{r.admissionNo} · {r.classLabel}</span></td><td>{r.typeLabel}</td><td>{r.from} → {r.to}<span className="block text-[11px] text-slate-500">{r.days} day(s)</span></td><td className="max-w-[220px] truncate" title={r.reason ?? ""}>{r.reason}</td>
              <td>{r.docId ? <button type="button" onClick={() => api.studentLeave.doc(r.docId!).then((b) => saveBlob(b, r.docName ?? "document")).catch(fail)} className="font-semibold text-blue-700">{r.docName}</button> : "—"}</td>
              <td><span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${chip[r.status] ?? ""}`}>{r.status}</span>{r.note && <span className="block text-[11px] text-slate-500">“{r.note}”</span>}</td>
              <td className="space-x-2 whitespace-nowrap text-right">{r.status === "PENDING" && <><button type="button" onClick={() => decide(r, "APPROVE")} className="font-semibold text-emerald-700">Approve</button><button type="button" onClick={() => decide(r, "REJECT")} className="font-semibold text-rose-600">Reject</button></>}</td></tr>)}</tbody></table></div>}</div>}
        {tab === "Allowances & rules" && (!pol ? <p className="text-slate-500">Loading…</p> : <div className="max-w-[820px] space-y-4 rounded-xl border border-[#d8e9fb] bg-white p-5">
          <table className="w-full text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Leave type</th><th>Days per year</th><th>Document needed after (days)</th><th>Note shown to parents</th></tr></thead><tbody>
            {pol.types.map((t, i) => <tr key={t.code}><td className="py-1.5 font-semibold">{t.label}</td><td><input type="number" min={0} value={t.days} onChange={(e) => setPol({ ...pol, types: pol.types.map((x, j) => (j === i ? { ...x, days: num(e.target.value) } : x)) })} className={`${inp} w-24`} />{errs[`days_${t.code}`] && <span className="block text-[11px] text-rose-600">{errs[`days_${t.code}`]}</span>}</td>
              <td><input type="number" min={0} placeholder="never" value={t.docAfter ?? ""} onChange={(e) => setPol({ ...pol, types: pol.types.map((x, j) => (j === i ? { ...x, docAfter: e.target.value === "" ? null : Number(e.target.value) } : x)) })} className={`${inp} w-28`} /></td>
              <td><input value={t.notes ?? ""} maxLength={300} onChange={(e) => setPol({ ...pol, types: pol.types.map((x, j) => (j === i ? { ...x, notes: e.target.value } : x)) })} className={`${inp} w-full`} /></td></tr>)}</tbody></table>
          <div className="grid gap-3 sm:grid-cols-3">{([["advanceDays", "Apply at least (days) ahead"], ["maxDays", "Longest single request (days)"], ["backdateDays", "Allow back-dating up to (days)"]] as const).map(([k, l]) => <label key={k} className="font-semibold text-slate-600">{l}<input type="number" min={0} value={pol.settings[k]} onChange={(e) => setPol({ ...pol, settings: { ...pol.settings, [k]: num(e.target.value) } })} className={`${inp} mt-1 w-full font-normal`} />{errs[k] && <span className="text-[11px] text-rose-600">{errs[k]}</span>}</label>)}</div>
          <label className="block font-semibold text-slate-600">Guidelines shown to parents (one per line)<textarea rows={5} value={pol.settings.guidelines ?? ""} maxLength={1000} onChange={(e) => setPol({ ...pol, settings: { ...pol.settings, guidelines: e.target.value } })} className={`${inp} mt-1 w-full font-normal`} /></label>
          <button type="button" onClick={save} className="rounded-lg bg-[#0875fb] px-5 py-2 font-semibold text-white">Save</button></div>)}
      </div>
    </SchoolLayout>
  );
}
