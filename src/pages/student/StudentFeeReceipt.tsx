import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Printer } from "lucide-react";
import { api } from "../../services/api";
import type { FeReceipt } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const inr = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const Sec = ({ n, title, children, tone }: { n: number; title: string; children: ReactNode; tone: string }) => <section className="overflow-hidden rounded-lg border border-[#d8e9fb]"><h2 className={`px-4 py-2 font-extrabold text-[#101b69] ${tone}`}><span className="mr-2 inline-grid h-5 w-5 place-items-center rounded-full bg-[#0b1a6b] text-[11px] text-white print:hidden">{n}</span>{title}</h2><div className="p-4">{children}</div></section>;
const KV = ({ k, v }: { k: string; v: string | null | undefined }) => <div className="flex py-0.5"><dt className="w-44 text-slate-600">{k}</dt><dd className="font-semibold">: {v || "—"}</dd></div>;

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const { id } = useParams();
  const [r, setR] = useState<FeReceipt | null>(null);
  const [logo, setLogo] = useState(true);
  useEffect(() => { api.student.feReceipt(cid, Number(id)).then(setR).catch((e) => onError(errText(e))); }, [cid, id, onError]);
  if (!r) return <p className="text-[13px] text-slate-500">Loading…</p>;
  return (
    <div className="mx-auto max-w-[900px] space-y-4 text-[13px]">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden"><p className="text-[12px] text-slate-500"><button type="button" onClick={() => nav("/student/fees")} className="text-blue-600">Fees & Payments</button> › Receipts › <b className="text-[#101b69]">View Receipt</b></p>
        <div className="flex gap-2"><button type="button" onClick={() => window.print()} className="rounded-lg bg-[#0875fb] px-4 py-2 font-semibold text-white">Download PDF</button><button type="button" onClick={() => window.print()} className="flex items-center gap-1.5 rounded-lg border border-blue-300 px-4 py-2 font-semibold text-blue-700"><Printer size={14} />Print</button></div></div>
      <div className="space-y-3 rounded-xl border border-[#d8e9fb] bg-white p-5">
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-200 pb-4">
          {r.institutionId && logo && <img src={api.institutions.imageUrl(r.institutionId, "logo")} alt="" onError={() => setLogo(false)} className="h-16 w-16 object-contain" />}
          <div className="flex-1"><p className="text-[20px] font-extrabold text-[#101b69]">{r.schoolName}</p>{r.address && <p className="text-slate-600">{r.address}</p>}<p className="text-slate-600">{[r.phone && `Phone: ${r.phone}`, r.email && `Email: ${r.email}`, r.website].filter(Boolean).join(" | ")}</p></div>
          <div><div className="mb-2 flex items-center gap-3"><b className="text-[16px] text-[#101b69]">Fee Payment Receipt</b><span className="rounded-md bg-emerald-100 px-3 py-1 text-[15px] font-extrabold text-emerald-700">PAID</span></div><dl><KV k="Receipt No" v={r.receiptNo} /><KV k="Receipt Date" v={r.receiptDate} /><KV k="Payment Mode" v={r.mode} /></dl></div>
        </div>
        <Sec n={2} title="Student Details" tone="bg-blue-50"><dl className="grid gap-x-8 sm:grid-cols-2"><div><KV k="Student Name" v={r.studentName} /><KV k="Admission No" v={r.admissionNo} /><KV k="Class & Section" v={r.classLabel} /></div><div><KV k="Parent/Guardian Name" v={r.guardian} /><KV k="Academic Year" v={r.yearName} /><KV k="Term" v={r.term} /></div></dl></Sec>
        <Sec n={3} title="Payment Details" tone="bg-emerald-50"><dl className="grid gap-x-8 sm:grid-cols-2"><div><KV k="Transaction / Reference" v={r.txn} /><KV k="Payment Date & Time" v={r.paidAt} /><KV k="Payment Method" v={r.method} /></div><div><KV k="Amount Paid" v={`₹ ${inr(r.amount)}`} /><KV k="Payment Status" v="Successful" /><KV k="Paid From" v={r.payerRef} /></div></dl></Sec>
        <Sec n={4} title="Fee Components" tone="bg-violet-50"><table className="w-full text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-1.5">#</th><th>Fee Component</th><th>Description</th><th>Period</th><th className="text-right">Amount (₹)</th></tr></thead><tbody className="divide-y divide-slate-100">{r.lines.map((l, i) => <tr key={i}><td className="py-1.5">{i + 1}</td><td>{l.name}</td><td>{l.description ?? "—"}</td><td>{l.period}</td><td className="text-right">{inr(l.amount)}</td></tr>)}<tr className="bg-blue-50/60 font-extrabold"><td colSpan={4} className="py-2 text-right">Total Amount Paid</td><td className="text-right">₹ {inr(r.amount)}</td></tr></tbody></table></Sec>
        <Sec n={5} title="Additional Information" tone="bg-amber-50"><div className="flex items-end justify-between gap-4"><dl><KV k="Amount in Words" v={r.words} /><KV k="Remarks" v={r.remarks ?? r.lines.map((l) => l.name).join(", ")} /></dl><div className="grid h-24 w-24 shrink-0 rotate-[-12deg] place-items-center rounded-full border-4 border-double border-emerald-600 text-center text-[18px] font-black leading-none text-emerald-700 opacity-80">PAID</div></div>
          <p className="mt-3 border-t border-slate-200 pt-2 text-[11px] text-slate-500">This is a computer generated receipt and does not require a signature.{r.email || r.phone ? ` For any queries, please contact the accounts department${r.email ? ` at ${r.email}` : ""}${r.phone ? ` or ${r.phone}` : ""}.` : ""}</p></Sec>
      </div>
    </div>
  );
}
export default function StudentFeeReceipt() { return <StudentPage title="Fee Payment Receipt" icon={<Printer size={20} />} bare>{(c) => <Body {...c} />}</StudentPage>; }
