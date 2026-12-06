import { useEffect, useState } from "react";
import { ClipboardCheck, Download, FileBarChart, IdCard, ListChecks, Save } from "lucide-react";
import { api } from "../../services/api";
import type { AtDaily, TcAttDaySummary, TcAttReport } from "../../services/api";
import { Field, Notice, OutlineButton, PrimaryButton, controlClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs } from "../school/DeskShared";
import { TeacherPage } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

const TABS = ["Mark Attendance", "Daily Summary", "Reports"] as const;
type Tab = (typeof TABS)[number];
const TAB_ICON = { "Mark Attendance": ClipboardCheck, "Daily Summary": ListChecks, Reports: FileBarChart } as const;
const OPTS = [["PRESENT", "Present"], ["ABSENT", "Absent"], ["LATE", "Late"], ["ON_LEAVE", "On Leave"]] as const;
const LABEL: Record<string, string> = { PRESENT: "Present", ABSENT: "Absent", LATE: "Late", ON_LEAVE: "On Leave" };
const SEL: Record<string, string> = { PRESENT: "border-emerald-300 bg-emerald-50 text-emerald-700", ABSENT: "border-rose-300 bg-rose-50 text-rose-700", LATE: "border-orange-300 bg-orange-50 text-orange-700", ON_LEAVE: "border-violet-300 bg-violet-50 text-violet-700" };

export type Pick = { sid: number | null; date: string; setSid: (n: number | null) => void; setDate: (d: string) => void };

export function Mark({ c, fixedSection, ctl }: { c: TCtx; fixedSection?: number; ctl?: Pick }) {
  const mine = c.opts.sections.filter((s) => s.classTeacher);
  const [date0, setDate0] = useState(c.opts.today);
  const date = ctl ? ctl.date : date0;
  const setDate = ctl ? ctl.setDate : setDate0;
  const [sid0, setSid0] = useState<number | null>(fixedSection ?? mine[0]?.sectionId ?? null);
  const sid = ctl ? ctl.sid : sid0;
  const setSid = ctl ? ctl.setSid : setSid0;
  useEffect(() => { if (fixedSection !== undefined) setSid(fixedSection); }, [fixedSection]); // eslint-disable-line react-hooks/exhaustive-deps
  const [data, setData] = useState<AtDaily | null>(null);
  const [vals, setVals] = useState<Record<number, { status: string; remarks: string }>>({});
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const apply = (d: AtDaily) => { setData(d); setDirty(false); setVals(Object.fromEntries(d.rows.map((r) => [r.studentId, { status: r.status ?? "", remarks: r.remarks ?? "" }]))); };
  useEffect(() => {
    setData(null); setErrs({});
    if (sid === null) return;
    let live = true;
    api.teacher.daily(date, sid).then((d) => { if (live) apply(d); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [date, sid]); // eslint-disable-line react-hooks/exhaustive-deps
  if (fixedSection !== undefined && !mine.some((x) => x.sectionId === fixedSection)) return <Notice tone="info">Daily attendance is marked by the class teacher of this class. You teach here, but you aren't its class teacher.</Notice>;
  if (!ctl && mine.length === 0) return <Notice tone="info">Daily attendance is marked by each class's class teacher. You aren't set as class teacher of any class — ask your administrator if that should change.</Notice>;
  const set = (id: number, p: Partial<{ status: string; remarks: string }>) => { setDirty(true); setVals((v) => ({ ...v, [id]: { status: v[id]?.status ?? "", remarks: v[id]?.remarks ?? "", ...p } })); };
  const notOwner = !!ctl && sid !== null && !mine.some((x) => x.sectionId === sid);
  const editable = !!data?.editable && !notOwner;
  const marked = data ? data.rows.filter((r) => (vals[r.studentId]?.status ?? "") !== "").length : 0;
  const save = async () => {
    if (!data || sid === null) return;
    setBusy(true); setErrs({});
    try { apply(await api.teacher.saveDaily({ date, sectionId: sid, rows: data.rows.map((r) => ({ studentId: r.studentId, status: vals[r.studentId]?.status || null, remarks: vals[r.studentId]?.remarks ?? "" })) })); c.flash("Attendance saved."); }
    catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else c.onError(errText(e)); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Date" className="w-44"><input type="date" value={date} max={c.opts.today} onChange={(e) => e.target.value && setDate(e.target.value)} className={controlClass} /></Field>
        {fixedSection === undefined && <Field label="Class" className="w-48"><select value={sid ?? ""} onChange={(e) => setSid(Number(e.target.value))} className={controlClass}>{(ctl ? c.opts.sections : mine).map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select></Field>}
      </div>
      {notOwner && <Notice tone="info">Daily attendance is marked by this class's class teacher. You can view it here and in Daily Summary and Reports.</Notice>}
      {data?.lockReason && <Notice tone="info">{data.lockReason}</Notice>}
      <div className="overflow-x-auto rounded-lg border border-[#cfe0f6]"><table className="w-full min-w-[620px] border-collapse text-left text-[13px]">
        <thead><tr className="bg-[#e8f1fd] text-[#13205f]">{["No.", "Adm. No.", "Student", "Status", "Remarks"].map((h) => <th key={h} className="px-4 py-2.5 font-bold">{h}</th>)}</tr></thead>
        <tbody>
          {!data && <tr><td colSpan={5} className="px-4 py-8 text-center text-[12px] text-slate-500">Loading…</td></tr>}
          {data && data.rows.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-[12px] text-slate-500">No active students in this class.</td></tr>}
          {data?.rows.map((r, i) => { const v = vals[r.studentId] ?? { status: "", remarks: "" }; const e = errs[`row${r.studentId}`]; return (
            <tr key={r.studentId} className="border-t border-[#e3eefc]"><td className="px-4 py-2">{i + 1}</td><td className="px-4 py-2">{r.admissionNo}</td><td className="px-4 py-2">{r.name}</td>
              <td className="px-4 py-1.5"><select aria-label={`Status for ${r.name}`} disabled={!editable} value={v.status} onChange={(x) => set(r.studentId, { status: x.target.value })} className={`h-9 w-36 rounded-md border px-2 text-[13px] font-semibold ${SEL[v.status] ?? "border-[#cfe0f6] bg-white text-slate-500"}`}><option value="">Not marked</option>{OPTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></td>
              <td className="px-4 py-1.5"><input aria-label={`Remarks for ${r.name}`} disabled={!editable} maxLength={200} value={v.remarks} placeholder={r.fromLeave ? "Approved leave" : ""} onChange={(x) => set(r.studentId, { remarks: x.target.value })} className={controlClass} />{e && <p className="mt-1 text-[10px] text-rose-600">{e}</p>}</td></tr>
          ); })}
        </tbody></table></div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[12px] text-slate-600">{data ? `${marked} of ${data.rows.length} marked` : ""}{dirty ? " · unsaved changes" : ""}</p>
        <span className="flex gap-2"><PrimaryButton type="button" disabled={!editable || busy || !dirty} onClick={() => void save()}><Save size={14} />{busy ? "Saving…" : "Save Attendance"}</PrimaryButton>
<OutlineButton type="button" disabled={!editable} onClick={() => { if (!data) return; setDirty(true); setVals((v) => Object.fromEntries(data.rows.map((r) => [r.studentId, v[r.studentId]?.status === "ON_LEAVE" ? v[r.studentId] : { status: "PRESENT", remarks: v[r.studentId]?.remarks ?? "" }]))); }}>Mark All Present</OutlineButton></span>
      </div>
      <FieldErr errs={errs} k="rows" />
    </div>
  );
}


const box = "rounded-xl border border-[#d8e9fb] bg-white p-5";
const th = "border-b border-[#d8e9fb] bg-[#eef5fe] px-4 py-2.5 text-left text-[12px] font-bold text-[#101b69]";
const tdc = "border-b border-[#e3eefc] px-4 py-2.5 text-[13px] text-[#17245e]";
const ST_TONE: Record<string, string> = { ABSENT: "text-rose-700", LATE: "text-orange-600", ON_LEAVE: "text-violet-700", PRESENT: "text-emerald-700" };

function Summary({ c, ctl, edit }: { c: TCtx; ctl: Pick; edit: () => void }) {
  const [d, setD] = useState<TcAttDaySummary | null>(null);
  useEffect(() => {
    setD(null);
    if (ctl.sid === null) return;
    let live = true;
    api.teacher.attendanceSummary(ctl.date, ctl.sid).then((x) => { if (live) setD(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [ctl.sid, ctl.date]); // eslint-disable-line react-hooks/exhaustive-deps
  const tile = (label: string, v: number | string) => <div className="rounded-xl bg-[#dbeafe] px-4 py-3 text-center"><p className="text-[13px] font-bold text-[#101b69]">{label}</p><p className="text-[28px] font-extrabold leading-tight text-[#101b69]">{v}</p></div>;
  return (
    <div className="space-y-4">
      {d && !d.schoolDay && <Notice tone="info">{d.offReason ?? "Not a school day."} Attendance isn't marked on this day.</Notice>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{tile("Total", d?.total ?? "…")}{tile("Present", d?.present ?? "…")}{tile("Absent", d?.absent ?? "…")}{tile("Late", d?.late ?? "…")}</div>
      {d && (d.onLeave > 0 || d.marked < d.total) && <p className="text-[12px] text-slate-600">{d.onLeave > 0 ? `${d.onLeave} on approved leave. ` : ""}{d.marked < d.total ? `${d.total - d.marked} of ${d.total} not marked yet.` : ""}</p>}
      <div>
        <h3 className="mb-2 text-[15px] font-extrabold text-[#101b69]">Exceptions</h3>
        <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[480px] border-collapse"><thead><tr><th className={th}>Adm. No.</th><th className={th}>Student</th><th className={th}>Status</th><th className={th}>Remarks</th></tr></thead>
          <tbody>{d?.exceptions.map((x) => <tr key={x.studentId}><td className={tdc}>{x.admissionNo}</td><td className={tdc}>{x.name}</td><td className={`${tdc} font-semibold ${ST_TONE[x.status] ?? ""}`}>{LABEL[x.status] ?? x.status}</td><td className={tdc}>{x.remarks || "—"}</td></tr>)}
            {(!d || d.exceptions.length === 0) && <tr><td colSpan={4} className="px-4 py-8 text-center text-[13px] text-slate-500">{!d ? "Loading…" : d.marked === 0 ? "Attendance hasn't been marked for this day." : "Everyone marked is present."}</td></tr>}</tbody></table></div>
      </div>
      <div className="flex justify-end"><PrimaryButton type="button" disabled={!d?.canEdit} title={d && !d.canEdit ? "Only the class teacher can edit attendance, on days that aren't locked." : undefined} onClick={edit}>Edit Attendance</PrimaryButton></div>
    </div>
  );
}

const monthStart = (today: string) => today.slice(0, 8) + "01";
const csv = (rows: (string | number)[][]) => rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");

function Reports({ c, ctl }: { c: TCtx; ctl: Pick }) {
  const [from, setFrom] = useState(monthStart(c.opts.today));
  const [to, setTo] = useState(c.opts.today);
  const [r, setR] = useState<TcAttReport | null>(null);
  const [busy, setBusy] = useState(false);
  const run = async () => {
    if (ctl.sid === null) return;
    setBusy(true);
    try { setR(await api.teacher.attendanceReport(ctl.sid, from, to)); } catch (e) { c.onError(errText(e)); } finally { setBusy(false); }
  };
  useEffect(() => { setR(null); }, [ctl.sid]);
  const exportCsv = () => {
    if (!r) return;
    const body = [["Admission No.", "Student", "Present", "Absent", "Late", "On Leave", "Attendance %"], ...r.rows.map((x) => [x.admissionNo, x.name, x.present, x.absent, x.late, x.onLeave, x.pct === null ? "" : x.pct])];
    const url = URL.createObjectURL(new Blob(["\ufeff" + csv(body)], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = `attendance-${r.sectionLabel.replace(/[^A-Za-z0-9]+/g, "-")}-${r.from}-to-${r.to}.csv`; a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="From" className="w-44"><input type="date" value={from} max={to} onChange={(e) => e.target.value && setFrom(e.target.value)} className={controlClass} /></Field>
        <Field label="To" className="w-44"><input type="date" value={to} min={from} max={c.opts.today} onChange={(e) => e.target.value && setTo(e.target.value)} className={controlClass} /></Field>
        <PrimaryButton type="button" disabled={busy || ctl.sid === null} onClick={() => void run()}>{busy ? "Generating…" : "Generate Report"}</PrimaryButton>
        <OutlineButton type="button" disabled={!r || r.rows.length === 0} onClick={exportCsv}><Download size={14} />Export Excel</OutlineButton>
      </div>
      {r && <p className="text-[12px] text-slate-600">{r.sectionLabel} · {r.days} {r.days === 1 ? "day" : "days"} marked{r.classPct !== null ? ` · class attendance ${r.classPct}%` : ""} · minimum {r.minPercent}%</p>}
      <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[560px] border-collapse"><thead><tr><th className={th}>Student</th><th className={th}>Present</th><th className={th}>Absent</th><th className={th}>Late</th><th className={th}>On Leave</th><th className={th}>Attendance</th></tr></thead>
        <tbody>{r?.rows.map((x) => <tr key={x.studentId}><td className={tdc}>{x.name}<span className="block text-[11px] text-slate-500">{x.admissionNo}</span></td><td className={tdc}>{x.present}</td><td className={tdc}>{x.absent}</td><td className={tdc}>{x.late}</td><td className={tdc}>{x.onLeave}</td><td className={`${tdc} font-semibold ${x.pct !== null && x.pct < r.minPercent ? "text-rose-600" : "text-emerald-700"}`}>{x.pct === null ? "—" : `${x.pct}%`}</td></tr>)}
          {(!r || r.rows.length === 0) && <tr><td colSpan={6} className="px-4 py-8 text-center text-[13px] text-slate-500">{!r ? "Choose a class and dates, then Generate Report." : "No students in this class."}</td></tr>}</tbody></table></div>
      <p className="text-[11px] text-slate-500">"Export Excel" downloads a .csv file, which Excel opens directly.</p>
    </div>
  );
}

function Body({ c }: { c: TCtx }) {
  const [tab, setTab] = useState<Tab>("Mark Attendance");
  const first = c.opts.sections.find((s) => s.classTeacher) ?? c.opts.sections[0];
  const [sid, setSid] = useState<number | null>(first?.sectionId ?? null);
  const [date, setDate] = useState(c.opts.today);
  const ctl: Pick = { sid, date, setSid, setDate };
  if (c.opts.sections.length === 0) return <p className={`${box} text-center text-[13px] text-slate-500`}>You have no classes assigned this year.</p>;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-3">
        {TABS.map((t) => { const Icon = TAB_ICON[t]; return <button key={t} type="button" onClick={() => setTab(t)} className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-[13px] font-semibold transition ${tab === t ? "border-blue-400 bg-blue-50 text-blue-700 shadow-[0_2px_0_0_#60a5fa]" : "border-[#d8e9fb] bg-white text-[#17245e] hover:bg-blue-50/50"}`}><Icon size={15} />{t}</button>; })}
      </div>
      <section className={box}>
        <h2 className="mb-4 text-[16px] font-extrabold text-[#101b69]">{tab === "Mark Attendance" ? "Mark Attendance" : tab}</h2>
        {tab !== "Mark Attendance" && (
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <Field label="Class" className="w-52"><select value={sid ?? ""} onChange={(e) => setSid(Number(e.target.value))} className={controlClass}>{c.opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select></Field>
            {tab === "Daily Summary" && <Field label="Date" className="w-44"><input type="date" value={date} max={c.opts.today} onChange={(e) => e.target.value && setDate(e.target.value)} className={controlClass} /></Field>}
          </div>
        )}
        {tab === "Mark Attendance" && <Mark c={c} ctl={ctl} />}
        {tab === "Daily Summary" && <Summary c={c} ctl={ctl} edit={() => setTab("Mark Attendance")} />}
        {tab === "Reports" && <Reports c={c} ctl={ctl} />}
      </section>
    </div>
  );
}

export default function TeacherAttendance() {
  return <TeacherPage title="Attendance" icon={<IdCard size={22} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
