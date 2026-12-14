import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { ApiError, api } from "../../services/api";
import type { LvBal, LvOptions, LvOverview, LvPage, LvRow } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { Chip, StudentPage, TabBar, card, iso, pretty } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const TABS = ["Overview", "Leave Application", "My Leave", "Leave History"] as const;
type Tab = (typeof TABS)[number];
const days = (n: number) => `${n} Day${n === 1 ? "" : "s"}`;
const dayCount = (a: string, b: string) => (a && b ? Math.round((new Date(`${b}T00:00:00`).getTime() - new Date(`${a}T00:00:00`).getTime()) / 86400000) + 1 : 0);
const DOT: Record<string, string> = { MEDICAL: "bg-emerald-500", FAMILY: "bg-amber-400", FUNCTION: "bg-violet-500", TRAVEL: "bg-sky-500", OTHER: "bg-rose-500" };

function Donut({ used, pend, total }: { used: number; pend: number; total: number }) {
  const u = total ? (used * 100) / total : 0, p = total ? (pend * 100) / total : 0;
  return <div className="relative h-[130px] w-[130px] shrink-0 rounded-full" style={{ background: `conic-gradient(#0875fb 0 ${u}%, #fb923c ${u}% ${u + p}%, #22c55e ${u + p}% 100%)` }}><div className="absolute inset-[20%] grid place-items-center rounded-full bg-white text-center leading-tight"><b className="text-[22px] text-[#101b69]">{total}</b><span className="text-[11px] text-slate-500">Total Days</span></div></div>;
}

function Overview({ cid, onError, go }: SCtx & { go: (t: Tab) => void }) {
  const nav = useNavigate();
  const [o, setO] = useState<LvOverview | null>(null);
  useEffect(() => { api.student.lvOverview(cid).then(setO).catch((e) => onError(errText(e))); }, [cid, onError]);
  if (!o) return <p className="text-slate-500">Loading…</p>;
  const stats: [string, string, string, string][] = [["Total Leaves", days(o.total), "per academic year", "border-blue-100 bg-blue-50/50"], ["Used Leaves", days(o.used), "so far this year", "border-emerald-100 bg-emerald-50/50"], ["Remaining Leaves", days(o.remaining), "for this year", "border-orange-100 bg-orange-50/50"], ["Pending Requests", String(o.pendingCount), "awaiting approval", "border-violet-100 bg-violet-50/50"]];
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([k, v, s, c]) => <div key={k} className={`rounded-xl border p-4 ${c}`}><p className="font-semibold text-[#101b69]">{k}</p><p className="text-[22px] font-extrabold text-[#101b69]">{v}</p><p className="text-[12px] text-slate-500">{s}</p></div>)}</div>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Leave Overview</h2><p className="mb-3 text-slate-600">View your leave summary, recent requests and important information.</p>
          <div className="grid gap-3 md:grid-cols-[1fr_auto]"><dl className="space-y-1">{[["Academic Year", o.yearName], ["Class & Section", o.classLabel], ["Parent / Guardian", o.guardian], ["Contact Number", o.guardianPhone]].map(([k, v]) => <div key={k} className="flex"><dt className="w-36 text-slate-600">{k}</dt><dd className="font-semibold">: {v || "—"}</dd></div>)}</dl>
            <div className="grid place-items-center rounded-xl bg-emerald-50 px-6 py-4 text-center font-semibold text-emerald-800">You are eligible for<br />{o.remaining} more leave day{o.remaining === 1 ? "" : "s"} this year.</div></div></div>
        <div className="rounded-xl border border-violet-100 bg-violet-50/40 p-5"><h2 className="mb-2 font-extrabold text-[#101b69]">Important Information</h2><ul className="space-y-1.5">{o.guidelines.map((g, i) => <li key={i} className="flex gap-2"><span className="text-emerald-600">✔</span>{g}</li>)}</ul></div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className={card}><div className="mb-2 flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Recent Leave Requests</h2><button type="button" onClick={() => go("My Leave")} className="font-semibold text-blue-700">View All →</button></div>
          {o.recent.length === 0 ? <p className="text-slate-500">No leave requests yet.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[520px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">#</th><th>Leave Type</th><th>From</th><th>To</th><th>Duration</th><th>Status</th><th>Action</th></tr></thead><tbody className="divide-y divide-slate-100">{o.recent.map((r, i) => <tr key={r.id}><td className="py-2">{i + 1}</td><td>{r.typeLabel}</td><td>{pretty(r.from)}</td><td>{pretty(r.to)}</td><td>{days(r.days)}</td><td><Chip s={r.status} /></td><td><button type="button" onClick={() => nav(`/student/leave/${r.id}`, { state: { tab: "Overview" } })} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td></tr>)}</tbody></table></div>}</div>
        <div className="rounded-xl border border-amber-100 bg-amber-50/40 p-5"><div className="flex items-center justify-between"><h2 className="font-extrabold text-[#101b69]">Leave Balance</h2><button type="button" onClick={() => nav("/student/leave/balance")} className="font-semibold text-blue-700">Details →</button></div>
          <div className="mt-3 flex items-center gap-5"><Donut used={o.used} pend={o.total - o.used - o.remaining} total={o.total} /><ul className="min-w-0 flex-1 space-y-2"><li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-blue-600" />Used<b className="ml-auto">{days(o.used)}</b></li><li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-orange-400" />Pending<b className="ml-auto">{days(o.total - o.used - o.remaining)}</b></li><li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-green-500" />Remaining<b className="ml-auto">{days(o.remaining)}</b></li></ul></div></div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="rounded-xl border border-violet-100 bg-violet-50/30 p-5"><h2 className="mb-3 font-extrabold text-[#101b69]">Quick Actions</h2><div className="grid gap-3 sm:grid-cols-3">{([["Apply for Leave", "Leave Application"], ["View My Leaves", "My Leave"], ["View Leave History", "Leave History"]] as const).map(([l, t]) => <button key={l} type="button" onClick={() => go(t)} className="rounded-xl border border-violet-200 bg-white py-5 font-semibold text-blue-700">{l}</button>)}</div></div>
        <div className="rounded-xl border border-sky-100 bg-sky-50/50 p-5"><h2 className="mb-1 font-extrabold text-[#101b69]">Need Help?</h2><p className="text-slate-600">For any queries related to leave, please contact your class teacher{o.teacher ? ` (${o.teacher})` : ""}.</p><button type="button" onClick={() => nav("/student/messages")} className="mt-3 rounded-lg border border-blue-300 bg-white px-4 py-2 font-semibold text-blue-700">Contact Teacher</button></div>
      </div>
    </div>
  );
}

function Apply({ cid, flash, onError, done }: SCtx & { done: () => void }) {
  const [o, setO] = useState<LvOptions | null>(null);
  const today = iso(new Date());
  const [f, setF] = useState({ type: "MEDICAL", from: today, to: today, reason: "" });
  const [file, setFile] = useState<File | null>(null);
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.student.lvOptions(cid).then((x) => { setO(x); if (x.types[0]) setF((p) => ({ ...p, type: x.types[0].code })); }).catch((e) => onError(errText(e))); }, [cid, onError]);
  const n = dayCount(f.from, f.to);
  const sel: LvBal | undefined = o?.types.find((t) => t.code === f.type);
  const pick = (x: File | null) => { if (x && x.size > 5 * 1024 * 1024) { setErrs({ ...errs, file: "The file must be 5 MB or smaller." }); return; } setErrs({ ...errs, file: "" }); setFile(x); };
  const submit = async () => {
    setBusy(true); setErrs({});
    try { await api.student.lvApply(cid, f, file); flash("Leave request sent to the school."); setF({ ...f, reason: "" }); setFile(null); done(); }
    catch (e) { if (e instanceof ApiError && e.fieldErrors && Object.keys(e.fieldErrors).length) setErrs(e.fieldErrors as Record<string, string>); else onError(errText(e)); } finally { setBusy(false); }
  };
  if (!o) return <p className="text-slate-500">Loading…</p>;
  const inp = (k: string) => `mt-1 w-full rounded-lg border px-3 py-2 font-normal ${errs[k] ? "border-rose-400" : "border-[#d8e9fb]"}`;
  const E = ({ k }: { k: string }) => (errs[k] ? <p className="text-[12px] font-normal text-rose-600">{errs[k]}</p> : null);
  return (
    <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
      <div className={card}><h2 className="mb-3 rounded-lg bg-blue-50 px-3 py-2 font-extrabold text-[#101b69]">Leave Application Form</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="font-semibold text-slate-600">Leave Type *<select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })} className={inp("type")}>{o.types.map((t) => <option key={t.code} value={t.code}>{t.label} ({t.remaining} left)</option>)}</select><E k="type" /></label>
          <label className="font-semibold text-slate-600">From Date *<input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value, to: e.target.value > f.to ? e.target.value : f.to })} className={inp("from")} /><E k="from" /></label>
          <label className="font-semibold text-slate-600">To Date *<input type="date" min={f.from} value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} className={inp("to")} /><E k="to" /></label>
        </div>
        <label className="mt-3 block font-semibold text-slate-600">No. of Days<input readOnly value={n > 0 ? n : ""} className="mt-1 w-32 rounded-lg border border-[#d8e9fb] bg-slate-50 px-3 py-2 font-normal" /></label>
        <label className="mt-3 block font-semibold text-slate-600">Reason for Leave *<textarea rows={4} maxLength={500} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} className={inp("reason")} /><span className="block text-right text-[11px] font-normal text-slate-400">{f.reason.length}/500</span><E k="reason" /></label>
        <div className="mt-2 font-semibold text-slate-600">Attach Supporting Document{sel?.docAfterDays != null ? ` (needed if more than ${sel.docAfterDays} day${sel.docAfterDays === 1 ? "" : "s"})` : " (Optional)"}
          <div className="mt-1 grid gap-3 sm:grid-cols-2">
            <div className="flex items-center gap-2 rounded-lg border border-[#d8e9fb] px-3 py-3 font-normal">{file ? <><span className="min-w-0 flex-1 truncate">{file.name} <span className="text-[11px] text-slate-500">({(file.size / 1048576).toFixed(1)} MB)</span></span><button type="button" aria-label="Remove file" onClick={() => setFile(null)} className="font-bold text-slate-500">✕</button></> : <span className="text-slate-400">No file chosen</span>}</div>
            <label className="cursor-pointer rounded-lg border border-dashed border-blue-300 px-3 py-3 text-center font-normal text-blue-700">Click to upload<span className="block text-[11px] text-slate-500">PDF, JPG, PNG – Max 5 MB</span><input type="file" accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/png,image/jpeg" className="hidden" onChange={(e) => { pick(e.target.files?.[0] ?? null); e.target.value = ""; }} /></label>
          </div><E k="file" /></div>
        <div className="mt-4 flex justify-end gap-2"><button type="button" onClick={done} className="rounded-lg border border-blue-300 px-6 py-2.5 font-semibold text-blue-700">Cancel</button><button type="button" disabled={busy} onClick={submit} className="rounded-lg bg-[#0875fb] px-6 py-2.5 font-bold text-white disabled:opacity-50">{busy ? "Submitting…" : "Submit Request"}</button></div>
      </div>
      <div className="space-y-4">
        <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-5"><h2 className="mb-2 font-extrabold text-[#101b69]">Leave Guidelines</h2><ul className="list-disc space-y-1 pl-5 text-slate-700">{o.guidelines.map((g, i) => <li key={i}>{g}</li>)}</ul><p className="mt-2 text-[12px] text-slate-500">Up to {o.rules.maxDays} days per request{o.rules.advanceDays > 0 ? `; apply at least ${o.rules.advanceDays} day(s) ahead` : ""}.</p></div>
        <div className={card}><h2 className="mb-2 font-extrabold text-[#101b69]">Leave Balance</h2><ul className="space-y-1.5">{o.types.map((t) => <li key={t.code} className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-full ${DOT[t.code] ?? "bg-slate-400"}`} />{t.label}<b className="ml-auto">{t.remaining}</b></li>)}<li className="flex border-t border-slate-100 pt-1.5 font-extrabold text-[#101b69]">Total<span className="ml-auto">{o.types.reduce((a, b) => a + b.remaining, 0)}</span></li></ul></div>
      </div>
    </div>
  );
}

function Table({ cid, onError, history, tab }: SCtx & { history: boolean; tab: Tab }) {
  const nav = useNavigate();
  const [data, setData] = useState<LvPage | null>(null);
  const [year, setYear] = useState<string>(history ? "ALL" : "CUR");
  const [type, setType] = useState("ALL"); const [status, setStatus] = useState("ALL"); const [q, setQ] = useState("");
  const [page, setPage] = useState(1); const [size, setSize] = useState(5);
  const load = useCallback(() => {
    api.student.lvList(cid, { year, type, status, q, page, size }).then((x) => { setData(x); }).catch((e) => onError(errText(e)));
  }, [cid, year, type, status, q, page, size, onError]);
  useEffect(() => { load(); }, [load]);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;
  const sel = "rounded-lg border border-[#d8e9fb] bg-white px-3 py-2";
  return (
    <div className={card}>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select aria-label="Academic year" value={year} onChange={(e) => { setYear(e.target.value); setPage(1); }} className={sel}>{!history && <option value="CUR">Current year</option>}<option value="ALL">All Years</option>{data?.years.map((y) => <option key={y.id} value={y.id}>{y.name}</option>)}</select>
        <select aria-label="Leave type" value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={sel}><option value="ALL">All types</option>{["MEDICAL", "FAMILY", "FUNCTION", "TRAVEL", "OTHER"].map((t) => <option key={t} value={t}>{t.charAt(0) + t.slice(1).toLowerCase()}</option>)}</select>
        <select aria-label="Status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={sel}><option value="ALL">All status</option><option value="APPROVED">Approved</option><option value="PENDING">Pending</option><option value="REJECTED">Rejected</option><option value="CANCELLED">Cancelled</option></select>
        <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} placeholder="Search reason, leave type…" className={`${sel} min-w-[220px] flex-1`} />
      </div>
      {!data ? <p className="text-slate-500">Loading…</p> : data.rows.length === 0 ? <p className="text-slate-500">No leave requests found.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">#</th>{history && <th>Academic Year</th>}<th>Leave Type</th><th>From Date</th><th>To Date</th><th>No. of Days</th><th>Reason</th><th>Status</th>{history && <th>Applied On</th>}<th>Action</th></tr></thead>
        <tbody className="divide-y divide-slate-100">{data.rows.map((r: LvRow, i) => <tr key={r.id}><td className="py-2.5">{(data.page - 1) * data.size + i + 1}</td>{history && <td>{r.year}</td>}<td>{r.typeLabel}</td><td>{pretty(r.from)}</td><td>{pretty(r.to)}</td><td>{r.days}</td><td className="max-w-[200px] truncate" title={r.reason ?? ""}>{r.reason}</td><td><Chip s={r.status} /></td>{history && <td>{r.appliedOn?.slice(0, 11)}</td>}<td><button type="button" onClick={() => nav(`/student/leave/${r.id}`, { state: { tab } })} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td></tr>)}</tbody></table></div>}
      {data && <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[12px] text-slate-500"><span>Showing {data.total === 0 ? 0 : (data.page - 1) * data.size + 1} - {Math.min(data.page * data.size, data.total)} of {data.total} requests</span>
        <div className="flex items-center gap-1"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border border-[#d8e9fb] px-2 py-1 disabled:opacity-40">‹</button><span className="rounded bg-blue-600 px-2.5 py-1 text-white">{page}</span><button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded border border-[#d8e9fb] px-2 py-1 disabled:opacity-40">›</button>
          <select aria-label="Per page" value={size} onChange={(e) => { setSize(Number(e.target.value)); setPage(1); }} className="ml-2 rounded border border-[#d8e9fb] px-2 py-1">{[5, 10, 20].map((n) => <option key={n} value={n}>{n} per page</option>)}</select></div></div>}
    </div>
  );
}

function Body(c: SCtx) {
  const loc = useLocation();
  const [tab, setTab] = useState<Tab>(((loc.state as { tab?: Tab } | null)?.tab) ?? "Overview");
  return (
    <div className="space-y-4 text-[13px]">
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      {tab === "Overview" && <Overview {...c} go={setTab} />}
      {tab === "Leave Application" && <Apply {...c} done={() => setTab("My Leave")} />}
      {tab === "My Leave" && <Table {...c} history={false} tab="My Leave" />}
      {tab === "Leave History" && <Table {...c} history tab="Leave History" />}
    </div>
  );
}
export default function StudentLeave() { return <StudentPage title="Leave Application" icon={<CalendarCheck size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
