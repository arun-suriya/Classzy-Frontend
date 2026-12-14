import { useCallback, useEffect, useState } from "react";
import { api, ApiError } from "../../services/api";
import type { FaItem, FaItemBody, FaOpen, FaOpt, FaPay, FaStudent, FaSummary } from "../../services/api";
import { Notice } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import SchoolLayout from "./SchoolLayout";

const TABS = ["Verify payments", "Fee structure", "Record payment", "Settings"] as const;
const inr = (n: number) => `₹ ${n.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const blank: FaItemBody = { classId: null, termId: null, name: "", description: "", amount: null, dueDate: "", optional: false, remarks: "", active: true };
const chip: Record<string, string> = { PENDING: "bg-amber-50 text-amber-700", PAID: "bg-emerald-50 text-emerald-700", REJECTED: "bg-rose-50 text-rose-700" };

/** School office: fees parents see in the Student Portal. Open at /school/student-fees */
export default function StudentFeesAdmin() {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Verify payments");
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const [sum, setSum] = useState<FaSummary | null>(null);
  const [opts, setOpts] = useState<{ classes: FaOpt[]; terms: FaOpt[]; methods: string[] } | null>(null);
  const fail = useCallback((e: unknown) => { setNotice(""); setError(errText(e)); }, []);
  const ok = (m: string) => { setError(""); setNotice(m); };
  const loadSum = useCallback(() => { api.studentFees.summary().then(setSum).catch(fail); }, [fail]);
  useEffect(() => { loadSum(); api.studentFees.options().then(setOpts).catch(fail); }, [loadSum, fail]);

  // verify
  const [status, setStatus] = useState("PENDING"); const [q, setQ] = useState(""); const [pays, setPays] = useState<FaPay[] | null>(null);
  const loadPays = useCallback(() => { api.studentFees.payments(status, q || undefined).then(setPays).catch(fail); }, [status, q, fail]);
  useEffect(() => { if (tab === "Verify payments") loadPays(); }, [tab, loadPays]);
  const verify = (p: FaPay) => api.studentFees.verify(p.id).then((r) => { ok(`Verified. Receipt ${r.receiptNo} issued.`); loadPays(); loadSum(); }).catch(fail);
  const reject = (p: FaPay) => { const reason = window.prompt(`Why is this payment being rejected? (the parent will see this)`); if (reason) api.studentFees.reject(p.id, reason).then(() => { ok("Payment rejected."); loadPays(); loadSum(); }).catch(fail); };

  // structure
  const [items, setItems] = useState<FaItem[] | null>(null); const [ft, setFt] = useState<number | null>(null); const [fc, setFc] = useState<number | null>(null);
  const [form, setForm] = useState<FaItemBody>(blank); const [editing, setEditing] = useState<number | null>(null); const [fe, setFe] = useState<Record<string, string>>({});
  const loadItems = useCallback(() => { api.studentFees.items(ft, fc).then(setItems).catch(fail); }, [ft, fc, fail]);
  useEffect(() => { if (tab === "Fee structure") loadItems(); }, [tab, loadItems]);
  const saveItem = async () => {
    setFe({});
    try { if (editing) await api.studentFees.updateItem(editing, form); else await api.studentFees.createItem(form); ok(editing ? "Fee updated." : "Fee added."); setForm(blank); setEditing(null); loadItems(); loadSum(); }
    catch (e) { if (e instanceof ApiError && e.fieldErrors && Object.keys(e.fieldErrors).length) setFe(e.fieldErrors as Record<string, string>); else fail(e); }
  };
  const edit = (i: FaItem) => { setEditing(i.id); setFe({}); setForm({ classId: i.classId, termId: i.termId, name: i.name, description: i.description ?? "", amount: i.amount, dueDate: i.dueDate, optional: i.optional, remarks: i.remarks ?? "", active: i.active }); };

  // record
  const [sq, setSq] = useState(""); const [stu, setStu] = useState<FaStudent[]>([]); const [pick, setPick] = useState<FaStudent | null>(null); const [open, setOpen] = useState<FaOpen[]>([]); const [sel, setSel] = useState<number[]>([]);
  const [rec, setRec] = useState({ method: "CASH", reference: "", note: "" });
  useEffect(() => { if (tab === "Record payment" && sq.trim().length >= 2) api.studentFees.students(sq).then(setStu).catch(fail); else setStu([]); }, [tab, sq, fail]);
  const choose = (s: FaStudent) => { setPick(s); setStu([]); setSq(""); setSel([]); api.studentFees.open(s.id).then(setOpen).catch(fail); };
  const record = () => pick && api.studentFees.offline({ studentId: pick.id, itemIds: sel, ...rec }).then((r) => { ok(`Payment recorded. Receipt ${r.receiptNo}.`); setPick(null); setOpen([]); setSel([]); loadSum(); }).catch(fail);

  // settings
  const [st, setSt] = useState({ instructions: "", upiId: "" });
  useEffect(() => { if (tab === "Settings") api.studentFees.settings().then((s) => setSt({ instructions: s.instructions ?? "", upiId: s.upiId ?? "" })).catch(fail); }, [tab, fail]);

  const inp = "rounded-lg border border-[#d8e9fb] px-3 py-2";
  return (
    <SchoolLayout>
      <div className="space-y-4 text-[13px]">
        <div><h1 className="text-[22px] font-extrabold text-[#101b69]">Student Fees</h1><p className="text-slate-600">Set up the fees parents see in the Student Portal and verify the payments they submit.</p></div>
        {error && <Notice tone="error">{error}</Notice>}{notice && <Notice tone="info">{notice}</Notice>}
        {sum && <div className="grid gap-3 sm:grid-cols-4">{[["Expected (mandatory fees)", inr(sum.expected)], ["Collected", inr(sum.collected)], ["Outstanding", inr(sum.outstanding)], ["Waiting for verification", `${sum.pendingCount} · ${inr(sum.pendingAmount)}`]].map(([k, v]) => <div key={k} className="rounded-xl border border-[#d8e9fb] bg-white p-4"><p className="text-[12px] text-slate-500">{k}</p><p className="text-[18px] font-extrabold text-[#101b69]">{v}</p></div>)}</div>}
        <div className="flex flex-wrap gap-2">{TABS.map((t) => <button key={t} type="button" onClick={() => setTab(t)} className={`rounded-lg border px-4 py-2 font-semibold ${tab === t ? "border-blue-400 bg-blue-50 text-blue-700" : "border-[#d8e9fb] bg-white text-[#17245e]"}`}>{t}</button>)}</div>

        {tab === "Verify payments" && <div className="rounded-xl border border-[#d8e9fb] bg-white p-5">
          <div className="mb-3 flex flex-wrap gap-2"><select value={status} onChange={(e) => setStatus(e.target.value)} className={inp}><option value="PENDING">Waiting for verification</option><option value="PAID">Paid</option><option value="REJECTED">Rejected</option><option value="ALL">All</option></select><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Student, admission no, reference or receipt…" className={`${inp} min-w-[260px]`} /></div>
          {!pays ? <p className="text-slate-500">Loading…</p> : pays.length === 0 ? <p className="text-slate-500">Nothing here.</p> : <div className="overflow-x-auto"><table className="w-full min-w-[820px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Student</th><th>Fees</th><th>Amount</th><th>Method / Ref</th><th>Submitted</th><th>Status</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">{pays.map((p) => <tr key={p.id}><td className="py-2"><b className="text-[#101b69]">{p.student}</b><span className="block text-[11px] text-slate-500">{p.admissionNo} · {p.classLabel}</span></td><td className="max-w-[200px] truncate" title={p.items ?? ""}>{p.items}</td><td className="font-semibold">{inr(p.amount)}</td><td>{p.method.replace("_", " ")}<span className="block text-[11px] text-slate-500">{p.reference ?? "—"}{p.payerRef ? ` · ${p.payerRef}` : ""}</span></td><td>{p.createdAt}<span className="block text-[11px] text-slate-500">{p.source === "OFFICE" ? "Recorded by office" : "Parent portal"}</span></td><td><span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${chip[p.status]}`}>{p.status === "PENDING" ? "Waiting" : p.status === "PAID" ? `Paid · ${p.receiptNo}` : "Rejected"}</span>{p.rejectReason && <span className="block text-[11px] text-rose-600">{p.rejectReason}</span>}</td>
              <td className="space-x-2 whitespace-nowrap text-right">{p.status === "PENDING" && <><button type="button" onClick={() => verify(p)} className="font-semibold text-emerald-700">Verify</button><button type="button" onClick={() => reject(p)} className="font-semibold text-rose-600">Reject</button></>}</td></tr>)}</tbody></table></div>}</div>}

        {tab === "Fee structure" && <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
          <div className="rounded-xl border border-[#d8e9fb] bg-white p-5">
            <div className="mb-3 flex gap-2"><select value={ft ?? ""} onChange={(e) => setFt(e.target.value ? Number(e.target.value) : null)} className={inp}><option value="">All terms</option>{opts?.terms.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select><select value={fc ?? ""} onChange={(e) => setFc(e.target.value ? Number(e.target.value) : null)} className={inp}><option value="">All classes</option>{opts?.classes.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></div>
            {!items ? <p className="text-slate-500">Loading…</p> : items.length === 0 ? <p className="text-slate-500">No fees yet. Add the first one →</p> : <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Fee</th><th>Class</th><th>Term</th><th>Amount</th><th>Due</th><th /></tr></thead><tbody className="divide-y divide-slate-100">{items.map((i) => <tr key={i.id} className={i.active ? "" : "text-slate-400"}><td className="py-2 font-bold">{i.name}{i.optional && <span className="ml-1 text-[11px] font-normal">(optional)</span>}{!i.active && <span className="ml-1 text-[11px] font-normal">(inactive)</span>}</td><td>{i.className ?? "All"}</td><td>{i.termName ?? "—"}</td><td>{inr(i.amount)}</td><td>{i.dueDate}</td><td className="space-x-2 whitespace-nowrap text-right"><button type="button" onClick={() => edit(i)} className="font-semibold text-blue-700">Edit</button><button type="button" onClick={() => { if (window.confirm(i.used ? "Payments exist for this fee, so it will be deactivated instead of deleted. Continue?" : "Delete this fee?")) api.studentFees.deleteItem(i.id).then(() => { ok("Fee removed."); loadItems(); loadSum(); }).catch(fail); }} className="font-semibold text-rose-600">Remove</button></td></tr>)}</tbody></table></div>}
          </div>
          <div className="space-y-2 rounded-xl border border-[#d8e9fb] bg-white p-5"><h2 className="font-extrabold text-[#101b69]">{editing ? "Edit fee" : "Add fee"}</h2>
            {([["name", "Fee name"], ["description", "Description (optional)"], ["remarks", "Remarks (optional)"]] as const).map(([k, l]) => <label key={k} className="block font-semibold text-slate-600">{l}<input value={form[k]} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className={`${inp} mt-1 w-full font-normal`} />{fe[k] && <span className="text-[12px] text-rose-600">{fe[k]}</span>}</label>)}
            <label className="block font-semibold text-slate-600">Amount (₹)<input type="number" min={0} value={form.amount ?? ""} onChange={(e) => setForm({ ...form, amount: e.target.value === "" ? null : Number(e.target.value) })} className={`${inp} mt-1 w-full font-normal`} />{fe.amount && <span className="text-[12px] text-rose-600">{fe.amount}</span>}</label>
            <label className="block font-semibold text-slate-600">Due date<input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className={`${inp} mt-1 w-full font-normal`} />{fe.dueDate && <span className="text-[12px] text-rose-600">{fe.dueDate}</span>}</label>
            <label className="block font-semibold text-slate-600">Class<select value={form.classId ?? ""} onChange={(e) => setForm({ ...form, classId: e.target.value ? Number(e.target.value) : null })} className={`${inp} mt-1 w-full font-normal`}><option value="">All classes</option>{opts?.classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="block font-semibold text-slate-600">Term<select value={form.termId ?? ""} onChange={(e) => setForm({ ...form, termId: e.target.value ? Number(e.target.value) : null })} className={`${inp} mt-1 w-full font-normal`}><option value="">No term (one-time)</option>{opts?.terms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="flex items-center gap-2 font-semibold text-slate-600"><input type="checkbox" checked={form.optional} onChange={(e) => setForm({ ...form, optional: e.target.checked })} />Optional (e.g. transport) — counts only once paid</label>
            {editing && <label className="flex items-center gap-2 font-semibold text-slate-600"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />Active</label>}
            <div className="flex gap-2 pt-1"><button type="button" onClick={saveItem} className="flex-1 rounded-lg bg-[#0875fb] py-2 font-semibold text-white">{editing ? "Save" : "Add fee"}</button>{editing && <button type="button" onClick={() => { setEditing(null); setForm(blank); setFe({}); }} className="rounded-lg border border-blue-200 px-4 py-2 font-semibold text-blue-700">Cancel</button>}</div></div>
        </div>}

        {tab === "Record payment" && <div className="max-w-[720px] space-y-3 rounded-xl border border-[#d8e9fb] bg-white p-5">
          <p className="text-slate-600">Use this for fees paid at the counter (cash, cheque, etc.). The payment is recorded as already verified and a receipt is issued.</p>
          {!pick ? <><input value={sq} onChange={(e) => setSq(e.target.value)} placeholder="Search student by name or admission number…" className={`${inp} w-full`} />{stu.map((s) => <button key={s.id} type="button" onClick={() => choose(s)} className="block w-full rounded-lg border border-[#e3eefb] px-3 py-2 text-left hover:bg-blue-50"><b>{s.name}</b> <span className="text-slate-500">· {s.admissionNo} · {s.classLabel}</span></button>)}</> : <>
            <p><b className="text-[#101b69]">{pick.name}</b> <span className="text-slate-500">· {pick.admissionNo} · {pick.classLabel}</span> <button type="button" onClick={() => { setPick(null); setOpen([]); }} className="ml-2 font-semibold text-blue-700">Change</button></p>
            {open.length === 0 ? <p className="text-slate-500">No unpaid fees for this student.</p> : <table className="w-full text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="w-8" /><th className="py-1.5">Fee</th><th>Term</th><th>Due</th><th>Amount</th></tr></thead><tbody className="divide-y divide-slate-100">{open.map((o) => <tr key={o.id}><td className="py-1.5"><input type="checkbox" aria-label={`Select ${o.name}`} checked={sel.includes(o.id)} onChange={(e) => setSel(e.target.checked ? [...sel, o.id] : sel.filter((x) => x !== o.id))} /></td><td>{o.name}</td><td>{o.term ?? "—"}</td><td>{o.dueDate}</td><td>{inr(o.amount)}</td></tr>)}</tbody></table>}
            <div className="grid gap-2 sm:grid-cols-3"><select value={rec.method} onChange={(e) => setRec({ ...rec, method: e.target.value })} className={inp}>{opts?.methods.map((m) => <option key={m} value={m}>{m.replace("_", " ")}</option>)}</select><input value={rec.reference} onChange={(e) => setRec({ ...rec, reference: e.target.value })} placeholder="Reference / cheque no. (optional)" className={inp} /><input value={rec.note} onChange={(e) => setRec({ ...rec, note: e.target.value })} placeholder="Note (optional)" className={inp} /></div>
            <button type="button" disabled={sel.length === 0} onClick={record} className="rounded-lg bg-[#0875fb] px-5 py-2 font-semibold text-white disabled:opacity-50">Record payment of {inr(open.filter((o) => sel.includes(o.id)).reduce((a, b) => a + b.amount, 0))}</button></>}
        </div>}

        {tab === "Settings" && <div className="max-w-[640px] space-y-3 rounded-xl border border-[#d8e9fb] bg-white p-5">
          <label className="block font-semibold text-slate-600">School UPI ID (shown to parents)<input value={st.upiId} onChange={(e) => setSt({ ...st, upiId: e.target.value })} placeholder="school@bank" className={`${inp} mt-1 w-full font-normal`} /></label>
          <label className="block font-semibold text-slate-600">Payment instructions (shown on the parent's Make Payment page)<textarea rows={5} maxLength={1000} value={st.instructions} onChange={(e) => setSt({ ...st, instructions: e.target.value })} className={`${inp} mt-1 w-full font-normal`} /></label>
          <button type="button" onClick={() => api.studentFees.saveSettings(st).then(() => ok("Settings saved.")).catch(fail)} className="rounded-lg bg-[#0875fb] px-5 py-2 font-semibold text-white">Save settings</button></div>}
      </div>
    </SchoolLayout>
  );
}
