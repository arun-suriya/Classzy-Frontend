import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ReceiptText } from "lucide-react";
import { api, ApiError } from "../../services/api";
import type { FeDetails, FeItem, FeOverview, FePage, FePayInfo, FeTerm, FeTxn } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, TabBar, card, pretty } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const TABS = ["Overview", "Fee Details", "Make Payment", "Fees & Payments", "Receipts"] as const;
const inr = (n: number) => `₹ ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const ST: Record<string, { label: string; cls: string }> = {
  PAID: { label: "Paid", cls: "bg-emerald-100 text-emerald-700" }, PENDING: { label: "Pending", cls: "bg-orange-100 text-orange-700" }, OVERDUE: { label: "Overdue", cls: "bg-rose-100 text-rose-700" },
  VERIFYING: { label: "Awaiting verification", cls: "bg-sky-100 text-sky-700" }, REJECTED: { label: "Rejected", cls: "bg-rose-100 text-rose-700" },
};
const Chip = ({ s }: { s: string }) => { const x = ST[s] ?? { label: s, cls: "bg-slate-100 text-slate-600" }; return <span className={`inline-block rounded-md px-2.5 py-0.5 text-[12px] font-semibold ${x.cls}`}>{x.label}</span>; };
const METHOD: Record<string, string> = { UPI: "UPI", CARD: "Credit / Debit Card", NET_BANKING: "Net Banking", WALLET: "Wallet", CASH: "Cash", CHEQUE: "Cheque", BANK_TRANSFER: "Bank Transfer" };
const mlabel = (m: string) => METHOD[m] ?? m;

function Body({ cid, onError, flash }: SCtx) {
  const nav = useNavigate();
  const [tab, setTab] = useState<(typeof TABS)[number]>("Overview");
  const [term, setTerm] = useState<number | null>(null);
  const [terms, setTerms] = useState<FeTerm[]>([]);
  const [ov, setOv] = useState<FeOverview | null>(null);
  const [det, setDet] = useState<FeDetails | null>(null);
  const [pay, setPay] = useState<FePayInfo | null>(null);
  const [hist, setHist] = useState<FePage | null>(null);
  const [rec, setRec] = useState<FeTxn[] | null>(null);
  const [sel, setSel] = useState<number[]>([]);
  const [form, setForm] = useState({ method: "UPI", reference: "", payerRef: "", note: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [hf, setHf] = useState({ method: "ALL", status: "ALL", from: "", to: "" });
  const [page, setPage] = useState(1);
  const [q, setQ] = useState("");
  const [allTerms, setAllTerms] = useState(false);
  const tid = allTerms ? null : term;

  const loadOv = useCallback(() => api.student.feOverview(cid, term).then((x) => { setOv(x); setTerms(x.terms); if (term === null && x.termId !== null) setTerm(x.termId); }).catch((e) => onError(errText(e))), [cid, term, onError]);
  useEffect(() => { loadOv(); }, [loadOv]);
  useEffect(() => { if (tab === "Fee Details") api.student.feDetails(cid, tid).then(setDet).catch((e) => onError(errText(e))); }, [cid, tab, tid, onError]);
  const loadPay = useCallback(() => api.student.fePayable(cid, tid).then((x) => { setPay(x); setSel(x.items.filter((i) => !i.optional).map((i) => i.id)); }).catch((e) => onError(errText(e))), [cid, tid, onError]);
  useEffect(() => { if (tab === "Make Payment") loadPay(); }, [tab, loadPay]);
  useEffect(() => { if (tab === "Fees & Payments") api.student.feHistory(cid, { term: tid, method: hf.method, status: hf.status, from: hf.from || undefined, to: hf.to || undefined, page, size: 10 }).then(setHist).catch((e) => onError(errText(e))); }, [cid, tab, tid, hf, page, onError]);
  useEffect(() => { if (tab === "Receipts") api.student.feReceipts(cid, tid, q || undefined).then(setRec).catch((e) => onError(errText(e))); }, [cid, tab, tid, q, onError]);

  const chosen = pay?.items.filter((i) => sel.includes(i.id)) ?? [];
  const total = chosen.reduce((a, b) => a + b.amount, 0);
  const submit = async () => {
    setBusy(true); setErrs({});
    try { await api.student.fePay(cid, { itemIds: sel, ...form }); flash("Payment submitted. The school will verify it and your receipt will appear under Receipts."); setForm({ ...form, reference: "", payerRef: "", note: "" }); loadOv(); loadPay(); setTab("Fees & Payments"); setPage(1); }
    catch (e) { if (e instanceof ApiError && e.fieldErrors && Object.keys(e.fieldErrors).length) setErrs(e.fieldErrors as Record<string, string>); else onError(errText(e)); } finally { setBusy(false); }
  };
  const pages = hist ? Math.max(1, Math.ceil(hist.total / hist.size)) : 1;
  const Txns = ({ rows, receipt }: { rows: FeTxn[]; receipt?: boolean }) => (
    <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">#</th><th>Date</th><th>Transaction ID</th><th>Description</th><th>Term</th><th>Amount (₹)</th><th>Payment Type</th><th>Status</th><th>{receipt ? "Receipt" : "Receipt"}</th></tr></thead>
      <tbody className="divide-y divide-slate-100">{rows.map((t, i) => <tr key={t.id}><td className="py-2.5">{i + 1}</td><td>{pretty(t.date)}</td><td>{t.txn ?? "—"}</td><td>{t.description}</td><td>{t.term ?? "—"}</td><td className="font-semibold">{t.amount.toLocaleString("en-IN")}</td><td>{mlabel(t.method)}</td><td><Chip s={t.status} />{t.reason && <span className="block text-[11px] text-rose-600">{t.reason}</span>}</td><td>{t.status === "PAID" ? <button type="button" onClick={() => nav(`/student/fees/receipt/${t.id}`)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button> : "—"}</td></tr>)}</tbody></table></div>
  );

  return (
    <div className="space-y-4 text-[13px]">
      <div className="flex flex-wrap items-end gap-3"><div className="min-w-[560px] flex-1"><TabBar tabs={TABS} active={tab} onPick={(t) => { setTab(t); setPage(1); }} /></div>
        <label className="text-[11px] font-semibold text-slate-500">Academic Year<span className="mt-0.5 block rounded-lg border border-[#d8e9fb] bg-white px-3 py-1.5 text-[13px] text-[#101b69]">{ov?.yearName ?? "—"}</span></label>
        <label className="text-[11px] font-semibold text-slate-500">Term<select value={allTerms ? "ALL" : term ?? ""} onChange={(e) => { if (e.target.value === "ALL") setAllTerms(true); else { setAllTerms(false); setTerm(Number(e.target.value)); } setPage(1); }} className="mt-0.5 block rounded-lg border border-[#d8e9fb] bg-white px-3 py-1.5 text-[13px] text-[#101b69]">{terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}{tab !== "Overview" && <option value="ALL">All Terms</option>}</select></label></div>

      {tab === "Overview" && (!ov ? <p className="text-slate-500">Loading…</p> : !ov.any ? <div className={`${card} text-slate-600`}>No fees have been set up for {ov.termName ?? "this term"} yet. They will appear here once the school adds them.</div> : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-4"><p className="text-[12px] text-slate-600">Total Fee Amount</p><p className="text-[24px] font-extrabold text-[#101b69]">{inr(ov.total)}</p><p className="text-[11px] text-slate-500">({ov.termName})</p></div>
            <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-4"><p className="text-[12px] text-slate-600">Amount Paid</p><p className="text-[24px] font-extrabold text-[#101b69]">{inr(ov.paid)}</p>{ov.verifying > 0 && <p className="text-[11px] text-sky-600">{inr(ov.verifying)} awaiting verification</p>}</div>
            <div className="rounded-xl border border-rose-100 bg-rose-50/50 p-4"><p className="text-[12px] text-slate-600">Amount Due</p><p className="text-[24px] font-extrabold text-rose-600">{inr(ov.due)}</p>{ov.dates[0] && <p className="text-[11px] text-rose-500">Due on {pretty(ov.dates[0].date)}</p>}</div>
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.2fr_1fr]">
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Payment Status</h2><div className="flex items-center gap-6">{(() => { const p = ov.total ? (ov.paid * 100) / ov.total : 0; const v = ov.total ? (ov.verifying * 100) / ov.total : 0; return <div className="relative h-[150px] w-[150px] shrink-0 rounded-full" style={{ background: `conic-gradient(#22c55e 0 ${p}%, #38bdf8 ${p}% ${p + v}%, #fb923c ${p + v}% 100%)` }}><div className="absolute inset-[18%] grid place-items-center rounded-full bg-white text-center leading-tight"><b className="text-[22px] text-[#101b69]">{p.toFixed(1)}%</b><span className="text-[11px] text-slate-500">Paid</span></div></div>; })()}
              <ul className="space-y-2">{[["Paid", ov.paid, "bg-green-500"], ["Awaiting verification", ov.verifying, "bg-sky-400"], ["Pending", Math.max(0, ov.due - ov.overdue), "bg-orange-400"], ["Overdue", ov.overdue, "bg-rose-500"]].map(([k, v, c]) => <li key={String(k)} className="flex items-center gap-2"><i className={`h-2.5 w-2.5 rounded-full ${c}`} />{k}<b className="ml-auto pl-6">{inr(Number(v))}</b></li>)}</ul></div></div>
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Important Dates</h2>{ov.dates.length === 0 ? <p className="text-slate-500">No upcoming due dates.</p> : <ul className="space-y-2">{ov.dates.map((d, i) => <li key={i} className="flex items-center gap-3 rounded-lg border border-[#e3eefb] p-2"><span className="min-w-0 flex-1"><b className="block text-[#101b69]">{d.name}</b><span className="text-[11px] text-slate-500">{pretty(d.date)}{d.daysLeft >= 0 ? ` (${d.daysLeft} days left)` : " (overdue)"}</span></span></li>)}</ul>}</div>
          </div>
          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Recent Transactions</h2>{ov.recent.length === 0 ? <p className="text-slate-500">No payments yet.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Date</th><th>Description</th><th>Amount</th><th>Status</th><th>Receipt</th></tr></thead><tbody className="divide-y divide-slate-100">{ov.recent.map((t) => <tr key={t.id}><td className="py-2">{pretty(t.date)}</td><td>{t.description}</td><td>{inr(t.amount)}</td><td><Chip s={t.status} /></td><td>{t.status === "PAID" ? <button type="button" onClick={() => nav(`/student/fees/receipt/${t.id}`)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button> : "—"}</td></tr>)}</tbody></table></div>}</div>
            <div className="rounded-xl border border-violet-100 bg-violet-50/50 p-5"><h2 className="mb-3 font-extrabold text-[#101b69]">Quick Actions</h2><div className="space-y-2">{([["Make a Payment", "Make Payment"], ["View Fee Details", "Fee Details"], ["View Payment History", "Fees & Payments"], ["Download Receipt", "Receipts"]] as const).map(([l, t]) => <button key={l} type="button" onClick={() => setTab(t)} className="w-full rounded-lg border border-violet-200 bg-white py-2.5 text-center font-semibold text-blue-700">{l}</button>)}</div></div>
          </div>
        </>
      ))}

      {tab === "Fee Details" && (!det ? <p className="text-slate-500">Loading…</p> : (
        <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Fee Details{det.termName && !allTerms ? ` – ${det.termName}` : ""}</h2>
          {det.items.length === 0 ? <p className="text-slate-500">No fees set up for this selection.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">#</th><th>Fee Component</th><th>Amount (₹)</th><th>Status</th><th>Due Date</th><th>Remarks</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{det.items.map((i, n) => <tr key={i.id}><td className="py-2.5">{n + 1}</td><td className="font-semibold">{i.name}</td><td>{i.amount.toLocaleString("en-IN")}</td><td><Chip s={i.status} /></td><td>{pretty(i.due)}</td><td className="text-[12px] text-slate-500">{i.optional ? `Optional${i.remarks ? ` – ${i.remarks}` : ""}` : i.remarks ?? i.description ?? "—"}</td></tr>)}</tbody></table></div>}
          <div className="mt-4 grid gap-3 rounded-xl bg-blue-50/50 p-4 sm:grid-cols-3"><div><p className="text-[12px] text-slate-500">Total</p><p className="text-[18px] font-extrabold text-[#101b69]">{inr(det.total)}</p></div><div><p className="text-[12px] text-slate-500">Paid</p><p className="text-[18px] font-extrabold text-emerald-700">{inr(det.paid)}</p></div><div><p className="text-[12px] text-slate-500">Due</p><p className="text-[18px] font-extrabold text-rose-600">{inr(det.due)}</p></div></div>
          <p className="mt-2 text-[11px] text-slate-500">Optional fees only count towards the total once you pay them.</p></div>
      ))}

      {tab === "Make Payment" && (!pay ? <p className="text-slate-500">Loading…</p> : pay.items.length === 0 ? <div className={`${card} text-slate-600`}>Nothing is due right now. 🎉 Payments waiting for verification are listed under Fees &amp; Payments.</div> : (
        <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
          <div className={card}>
            <div className="mb-3 rounded-lg bg-amber-50 px-4 py-3"><b className="text-amber-700">Pending Amount: {inr(pay.due)}</b>{pay.firstDue && <span className="ml-2 text-amber-700">Due Date: {pretty(pay.firstDue)}</span>}</div>
            <h2 className="mb-2 font-extrabold text-[#101b69]">Select Fees to Pay</h2>
            <table className="w-full text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="w-8 py-2"><input type="checkbox" aria-label="Select all" checked={sel.length === pay.items.length} onChange={(e) => setSel(e.target.checked ? pay.items.map((i) => i.id) : [])} /></th><th>Fee Component</th><th>Due Amount (₹)</th><th>Due Date</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{pay.items.map((i: FeItem) => <tr key={i.id}><td className="py-2"><input type="checkbox" aria-label={`Select ${i.name}`} checked={sel.includes(i.id)} onChange={(e) => setSel(e.target.checked ? [...sel, i.id] : sel.filter((x) => x !== i.id))} /></td><td>{i.name}{i.optional && <span className="ml-1 text-[11px] text-slate-500">(optional)</span>}{i.status === "OVERDUE" && <span className="ml-1 text-[11px] font-semibold text-rose-600">overdue</span>}</td><td>{i.amount.toLocaleString("en-IN")}</td><td>{pretty(i.due)}</td></tr>)}</tbody></table>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3"><b>Total Amount</b><b className="text-[18px] text-[#101b69]">{inr(total)}</b></div>
          </div>
          <div className={card}>
            <h2 className="mb-2 font-extrabold text-[#101b69]">Payment Method</h2>
            <div className="mb-3 flex flex-wrap gap-2">{pay.methods.map((m) => <button key={m} type="button" onClick={() => setForm({ ...form, method: m })} className={`rounded-lg border px-3 py-2 font-semibold ${form.method === m ? "border-blue-500 bg-blue-50 text-blue-700" : "border-[#d8e9fb] text-slate-600"}`}>{mlabel(m)}</button>)}</div>
            <div className="mb-3 rounded-lg bg-sky-50 p-3 text-[12px] text-slate-700"><b>How it works:</b> pay the school using the method you chose{pay.upiId ? <> (UPI ID: <b>{pay.upiId}</b>)</> : ""}, then enter the transaction / reference number below. The school office verifies it and your receipt appears under Receipts.{pay.instructions && <p className="mt-1 whitespace-pre-line">{pay.instructions}</p>}<p className="mt-1 text-slate-500">Never share card numbers, PINs or OTPs here — this page doesn't ask for them.</p></div>
            <label className="block font-semibold text-slate-600">Transaction / Reference Number<input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} maxLength={60} placeholder="e.g. 512345678901" className={`mt-1 w-full rounded-lg border px-3 py-2 font-normal ${errs.reference ? "border-rose-400" : "border-[#d8e9fb]"}`} /></label>{errs.reference && <p className="text-[12px] text-rose-600">{errs.reference}</p>}
            <label className="mt-3 block font-semibold text-slate-600">{form.method === "UPI" ? "Your UPI ID" : "Paid from (optional)"}<input value={form.payerRef} onChange={(e) => setForm({ ...form, payerRef: e.target.value })} maxLength={100} placeholder={form.method === "UPI" ? "name@bank" : "Bank / wallet name"} className="mt-1 w-full rounded-lg border border-[#d8e9fb] px-3 py-2 font-normal" /></label>
            <label className="mt-3 block font-semibold text-slate-600">Note (optional)<input value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} maxLength={300} className="mt-1 w-full rounded-lg border border-[#d8e9fb] px-3 py-2 font-normal" /></label>
            {errs.itemIds && <p className="mt-2 text-[12px] text-rose-600">{errs.itemIds}</p>}
            <button type="button" disabled={busy || sel.length === 0} onClick={submit} className="mt-4 w-full rounded-lg bg-[#0875fb] py-3 font-bold text-white disabled:opacity-50">{busy ? "Submitting…" : `Submit Payment of ${inr(total)}`}</button>
          </div>
        </div>
      ))}

      {tab === "Fees & Payments" && (
        <div className={card}>
          <div className="mb-3 flex flex-wrap items-end gap-2">
            <select value={hf.method} onChange={(e) => { setPage(1); setHf({ ...hf, method: e.target.value }); }} className="rounded-lg border border-[#d8e9fb] px-3 py-2"><option value="ALL">All payment types</option>{Object.keys(METHOD).map((m) => <option key={m} value={m}>{mlabel(m)}</option>)}</select>
            <select value={hf.status} onChange={(e) => { setPage(1); setHf({ ...hf, status: e.target.value }); }} className="rounded-lg border border-[#d8e9fb] px-3 py-2"><option value="ALL">All status</option><option value="PAID">Paid</option><option value="PENDING">Awaiting verification</option><option value="REJECTED">Rejected</option></select>
            <input type="date" aria-label="From" value={hf.from} onChange={(e) => { setPage(1); setHf({ ...hf, from: e.target.value }); }} className="rounded-lg border border-[#d8e9fb] px-2 py-2" /><input type="date" aria-label="To" value={hf.to} onChange={(e) => { setPage(1); setHf({ ...hf, to: e.target.value }); }} className="rounded-lg border border-[#d8e9fb] px-2 py-2" />
          </div>
          {!hist ? <p className="text-slate-500">Loading…</p> : hist.rows.length === 0 ? <p className="text-slate-500">No payments found.</p> : <Txns rows={hist.rows} />}
          {hist && <div className="mt-3 flex items-center justify-between text-[12px] text-slate-500"><span>Showing {hist.total === 0 ? 0 : (hist.page - 1) * hist.size + 1} - {Math.min(hist.page * hist.size, hist.total)} of {hist.total} transactions</span><div className="flex gap-1"><button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded border border-[#d8e9fb] px-2 py-1 disabled:opacity-40">‹</button><span className="rounded border border-blue-600 bg-blue-600 px-2.5 py-1 text-white">{page}</span><button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)} className="rounded border border-[#d8e9fb] px-2 py-1 disabled:opacity-40">›</button></div></div>}
        </div>
      )}

      {tab === "Receipts" && (
        <div className={card}>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by receipt number or description…" className="mb-3 w-full max-w-md rounded-lg border border-[#d8e9fb] px-3 py-2" />
          {!rec ? <p className="text-slate-500">Loading…</p> : rec.length === 0 ? <p className="text-slate-500">No receipts yet. A receipt is issued once the school verifies your payment.</p> : (
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{rec.map((t) => <li key={t.id}><button type="button" onClick={() => nav(`/student/fees/receipt/${t.id}`)} className="flex w-full items-center gap-3 rounded-xl border border-[#d8e9fb] p-3 text-left hover:border-blue-400"><ReceiptText className="text-blue-500" /><span className="min-w-0 flex-1"><b className="block truncate text-[#101b69]">{t.description}</b><span className="text-[11px] text-slate-500">{t.receiptNo} · {pretty(t.date)} · {inr(t.amount)}</span></span><Chip s="PAID" /></button></li>)}</ul>
          )}
        </div>
      )}
    </div>
  );
}
export default function StudentFees() { return <StudentPage title="Fees & Payments" icon={<ReceiptText size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
