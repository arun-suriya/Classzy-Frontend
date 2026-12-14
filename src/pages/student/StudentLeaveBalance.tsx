import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { api } from "../../services/api";
import type { LvBalance } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, card } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const DOT: Record<string, string> = { MEDICAL: "bg-emerald-500", FAMILY: "bg-amber-400", FUNCTION: "bg-violet-500", TRAVEL: "bg-sky-500", OTHER: "bg-rose-500" };

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const [b, setB] = useState<LvBalance | null>(null);
  useEffect(() => { api.student.lvBalance(cid).then(setB).catch((e) => onError(errText(e))); }, [cid, onError]);
  if (!b) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const t = b.total;
  const stats: [string, number, string, string][] = [["Total Leaves", t.allowed, `(for ${b.yearName})`, "border-blue-100 bg-blue-50/50"], ["Used Leaves", t.used, "(till date)", "border-emerald-100 bg-emerald-50/50"], ["Remaining Leaves", t.remaining, "(available)", "border-violet-100 bg-violet-50/50"], ["Pending Requests", t.pendingCount, "(awaiting approval)", "border-rose-100 bg-rose-50/50"]];
  const u = b.usedPct, p = b.pendingPct;
  return (
    <div className="space-y-4 text-[13px]">
      <p className="text-[12px] text-slate-500"><button type="button" onClick={() => nav("/student/leave")} className="text-blue-600">Leave Application</button> › <b className="text-[#101b69]">Leave Balance</b></p>
      <div className={card}><h1 className="text-[20px] font-extrabold text-[#101b69]">Leave Balance</h1><p className="text-slate-600">View your available leaves for the current academic year ({b.yearName}).</p></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{stats.map(([k, v, s, c]) => <div key={k} className={`rounded-xl border p-4 ${c}`}><p className="font-semibold text-[#101b69]">{k}</p><p className="text-[26px] font-extrabold text-[#101b69]">{v}</p><p className="text-[12px] text-slate-500">{s}</p></div>)}</div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className={`${card} !p-0 overflow-hidden`}><h2 className="bg-blue-50/70 px-4 py-2.5 font-extrabold text-[#101b69]">Leave Balance by Leave Type</h2>
          <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="px-4 py-2">Leave Type</th><th>Total Allowed</th><th>Used</th><th>Pending</th><th>Remaining</th><th>Usage</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{b.rows.map((r) => <tr key={r.code}><td className="px-4 py-2.5"><i className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${DOT[r.code] ?? "bg-slate-400"}`} />{r.label}</td><td>{r.allowed}</td><td>{r.used}</td><td className={r.pendingDays ? "font-semibold text-orange-600" : ""}>{r.pendingDays}</td><td className="font-bold">{r.remaining}</td><td className="pr-4"><div className="flex items-center gap-2"><div className="h-2 flex-1 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${r.percentUsed}%` }} /></div><span className="w-9 text-right text-slate-600">{r.percentUsed}%</span></div></td></tr>)}
              <tr className="bg-blue-50/50 font-extrabold text-[#101b69]"><td className="px-4 py-2.5">Total</td><td>{t.allowed}</td><td>{t.used}</td><td>{t.pendingDays}</td><td>{t.remaining}</td><td className="pr-4">{t.percentUsed}%</td></tr></tbody></table></div></div>
        <div className={card}><h2 className="mb-3 font-extrabold text-[#101b69]">Leave Usage Summary</h2><div className="flex flex-wrap items-center gap-5">
          <div className="relative h-[150px] w-[150px] shrink-0 rounded-full" style={{ background: `conic-gradient(#10b981 0 ${u}%, #fbbf24 ${u}% ${u + p}%, #60a5fa ${u + p}% 100%)` }}><div className="absolute inset-[20%] grid place-items-center rounded-full bg-white text-center leading-tight"><b className="text-[24px] text-[#101b69]">{t.allowed}</b><span className="text-[11px] text-slate-500">Total Leaves</span></div></div>
          <ul className="space-y-2"><li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-emerald-500" />Used Leaves<b className="ml-auto pl-4">{t.used} ({b.usedPct}%)</b></li><li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-blue-400" />Remaining Leaves<b className="ml-auto pl-4">{t.remaining} ({b.remainingPct}%)</b></li><li className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-full bg-amber-400" />Pending Requests<b className="ml-auto pl-4">{t.pendingDays} ({b.pendingPct}%)</b></li></ul></div></div>
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/30 p-5"><h2 className="mb-3 font-extrabold text-[#101b69]">Leave Policy Summary</h2><div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{b.rows.map((r) => <div key={r.code}><b className="text-[#101b69]"><i className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${DOT[r.code] ?? "bg-slate-400"}`} />{r.label}</b><p className="text-slate-600">Max {r.allowed} days per year</p><ul className="mt-1 list-disc pl-5 text-slate-600"><li>{r.notes ?? "As per school policy"}</li>{r.docAfterDays != null && <li>Supporting document needed for more than {r.docAfterDays} day{r.docAfterDays === 1 ? "" : "s"}</li>}<li>Requires approval</li></ul></div>)}</div></div>
        <div className="rounded-xl border border-amber-100 bg-amber-50/50 p-5"><h2 className="mb-2 font-extrabold text-[#101b69]">Important Notes</h2><ul className="list-disc space-y-1.5 pl-5 text-slate-700">{b.notes.map((n, i) => <li key={i}>{n}</li>)}</ul></div>
      </div>
    </div>
  );
}
export default function StudentLeaveBalance() { return <StudentPage title="Leave Balance" icon={<CalendarCheck size={20} />} bare>{(c) => <Body {...c} />}</StudentPage>; }
