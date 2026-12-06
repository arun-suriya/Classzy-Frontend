import { useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../../services/api";
import type { TcMonth, TcWeek } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { Notice } from "../super-admin/AcademicShared";
import { t12 } from "../school/DeskShared";
import { TeacherPage, iso } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

type View = "Day" | "Week" | "Month";
const box = "rounded-xl border border-[#d8e9fb] bg-white p-5";
const th = "border-b border-[#d8e9fb] bg-[#eef5fe] px-3 py-2.5 text-left text-[12px] font-bold text-[#101b69]";
const td = "border-b border-[#e3eefc] px-3 py-2.5 text-[13px] text-[#17245e]";
const MON = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dowOf = (d: Date) => (d.getDay() === 0 ? 7 : d.getDay());
const mondayOf = (d: Date) => addDays(d, 1 - dowOf(d));
const ym = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
const fmt = (d: Date, o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-IN", o);

function Frame({ title, view, jump, children }: { title: View; view: View; jump: (v: View) => void; children: ReactNode }) {
  return (
    <section id={`tt-${title}`} className={`${box} scroll-mt-24`}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[18px] font-extrabold text-[#101b69]">{title}</h2>
        <div className="inline-flex overflow-hidden rounded-lg border border-[#cfe0f6]">
          {(["Day", "Week", "Month"] as View[]).map((v) => <button key={v} type="button" onClick={() => jump(v)} className={`px-5 py-1.5 text-[13px] font-semibold ${v === view ? "bg-[#0875fb] text-white" : "bg-white text-[#101b69] hover:bg-blue-50"}`}>{v}</button>)}
        </div>
      </div>
      {children}
    </section>
  );
}

function Nav({ label, prev, next, today, what }: { label: string; prev: () => void; next: () => void; today: () => void; what: string }) {
  return (
    <div className="mb-4 flex items-center gap-2">
      <button type="button" aria-label={`Previous ${what}`} onClick={prev} className="grid h-9 w-10 place-items-center rounded-lg border border-[#cfe0f6] text-[#101b69] hover:bg-blue-50"><ChevronLeft size={16} /></button>
      <div className="flex-1 rounded-lg border border-[#d8e9fb] bg-[#eef5fe] px-3 py-2 text-center text-[14px] font-bold text-[#101b69]">{label}</div>
      <button type="button" aria-label={`Next ${what}`} onClick={next} className="grid h-9 w-10 place-items-center rounded-lg border border-[#cfe0f6] text-[#101b69] hover:bg-blue-50"><ChevronRight size={16} /></button>
      <button type="button" onClick={today} className="h-9 rounded-lg bg-[#0875fb] px-5 text-[13px] font-semibold text-white hover:bg-blue-700">Today</button>
    </div>
  );
}

function Body({ c }: { c: TCtx }) {
  const [w, setW] = useState<TcWeek | null>(null);
  const [months, setMonths] = useState<Record<string, TcMonth>>({});
  const [date, setDate] = useState(c.opts.today);
  const asked = useRef<Set<string>>(new Set());
  const d = new Date(date + "T00:00");
  useEffect(() => { api.teacher.timetable().then(setW).catch((e) => c.onError(errText(e))); }, [c.onError]); // eslint-disable-line react-hooks/exhaustive-deps
  // the month of the chosen date, and of the week's Friday so a week that straddles two months still shows its holidays
  useEffect(() => {
    for (const k of [ym(d), ym(addDays(mondayOf(d), 6))]) {
      if (asked.current.has(k)) continue;
      asked.current.add(k);
      api.teacher.timetableMonth(k).then((m) => setMonths((x) => ({ ...x, [k]: m }))).catch((e) => c.onError(errText(e)));
    }
  }, [date]); // eslint-disable-line react-hooks/exhaustive-deps
  const teaching = useMemo(() => (w ? w.slots.filter((s) => s.type === "TEACHING") : []), [w]);
  if (!w) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const info = (x: Date) => months[ym(x)]?.days.find((m) => m.date === iso(x));
  const cells = (dow: number, slot: number) => w.cells.filter((x) => x.dow === dow && x.slotId === slot);
  const jump = (v: View) => { document.getElementById(`tt-${v}`)?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  const goToday = () => setDate(c.opts.today);

  // ---- day
  const todayInfo = info(d);
  const dayRows = teaching.flatMap((s) => cells(dowOf(d), s.id).map((x) => ({ s, x })));
  // ---- week
  const mon = mondayOf(d);
  const showSat = w.cells.some((x) => x.dow === 6);
  const weekDays = Array.from({ length: showSat ? 6 : 5 }, (_, i) => addDays(mon, i));
  const lastDay = weekDays[weekDays.length - 1];
  const weekLabel = `${mon.getDate()}${mon.getMonth() !== lastDay.getMonth() ? ` ${fmt(mon, { month: "short" })}` : ""} – ${lastDay.getDate()} ${fmt(lastDay, { month: "short", year: "numeric" })}`;
  // ---- month
  const first = new Date(d.getFullYear(), d.getMonth(), 1);
  const lead = dowOf(first) - 1;
  const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const grid: (Date | null)[] = [...Array(lead).fill(null), ...Array.from({ length: dim }, (_, i) => new Date(d.getFullYear(), d.getMonth(), i + 1))];
  while (grid.length % 7) grid.push(null);
  const shiftMonth = (n: number) => { const t = new Date(d.getFullYear(), d.getMonth() + n, 1); const keep = Math.min(d.getDate(), new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate()); setDate(iso(new Date(t.getFullYear(), t.getMonth(), keep))); };

  return (
    <div className="space-y-4">
      {w.unpublishedSections > 0 && <Notice tone="info">{w.unpublishedSections} of your classes {w.unpublishedSections === 1 ? "has" : "have"} a timetable that hasn't been published yet, so those periods aren't shown.</Notice>}
      <div className="grid gap-4 xl:grid-cols-2">
        <Frame title="Day" view="Day" jump={jump}>
          <Nav what="day" label={fmt(d, { weekday: "short", day: "2-digit", month: "short", year: "numeric" })} prev={() => setDate(iso(addDays(d, -1)))} next={() => setDate(iso(addDays(d, 1)))} today={goToday} />
          {todayInfo?.holiday && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-[12px] font-semibold text-amber-800">Holiday · {todayInfo.holiday}</p>}
          <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[420px] border-collapse"><thead><tr><th className={th}>Time</th><th className={th}>Lesson</th><th className={th}>Class</th><th className={th}>Room</th></tr></thead>
            <tbody>{!todayInfo?.holiday && dayRows.map(({ s, x }) => <tr key={`${s.id}-${x.sectionId}`}><td className={`${td} whitespace-nowrap`}>{t12(s.start)} – {t12(s.end)}</td><td className={td}>{x.subject}</td><td className={td}>{x.sectionLabel}</td><td className={td}>{x.room ? `Room ${x.room}` : "—"}</td></tr>)}
              {(todayInfo?.holiday || dayRows.length === 0) && <tr><td colSpan={4} className="px-3 py-8 text-center text-[13px] text-slate-500">{todayInfo?.holiday ? "No lessons on a holiday." : "No lessons this day."}</td></tr>}</tbody></table></div>
        </Frame>

        <Frame title="Week" view="Week" jump={jump}>
          <Nav what="week" label={weekLabel} prev={() => setDate(iso(addDays(d, -7)))} next={() => setDate(iso(addDays(d, 7)))} today={goToday} />
          <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><table className="w-full min-w-[560px] table-fixed border-collapse"><thead><tr><th className={`${th} w-32`}>Time</th>{weekDays.map((x) => <th key={iso(x)} className={`${th} text-center ${iso(x) === c.opts.today ? "!bg-blue-100" : ""}`}>{MON[dowOf(x) - 1]} {x.getDate()}</th>)}</tr></thead>
            <tbody>{teaching.map((s) => (
              <tr key={s.id}><td className={`${td} whitespace-nowrap`}>{t12(s.start)} – {t12(s.end)}</td>
                {weekDays.map((x) => { const hol = info(x)?.holiday; const list = hol ? [] : cells(dowOf(x), s.id); return (
                  <td key={iso(x)} className={`${td} !p-1 align-top`}>{hol ? <span className="block px-1 py-1 text-center text-[10px] text-amber-700">{hol}</span> : list.map((k) => <div key={k.sectionId} className="mb-1 rounded-md bg-blue-100 px-2 py-1.5 text-[11px] leading-tight text-[#101b69]"><b className="block text-[12px]">{k.subject}</b>{k.sectionLabel}{k.room && <span className="block text-slate-600">Room {k.room}</span>}</div>)}</td>); })}
              </tr>))}
              {teaching.length === 0 && <tr><td colSpan={weekDays.length + 1} className="px-3 py-8 text-center text-[13px] text-slate-500">No periods have been set up yet.</td></tr>}</tbody></table></div>
        </Frame>
      </div>

      <Frame title="Month" view="Month" jump={jump}>
        <Nav what="month" label={fmt(d, { month: "long", year: "numeric" })} prev={() => shiftMonth(-1)} next={() => shiftMonth(1)} today={goToday} />
        <div className="overflow-x-auto rounded-lg border border-[#d8e9fb]"><div className="min-w-[640px]">
          <div className="grid grid-cols-7 bg-[#eef5fe]">{MON.map((m) => <div key={m} className="border-b border-[#d8e9fb] px-2 py-2 text-center text-[12px] font-bold text-[#101b69]">{m}</div>)}</div>
          <div className="grid grid-cols-7">{grid.map((x, i) => { const inf = x ? info(x) : undefined; const sel = x && iso(x) === date; return (
            <button key={i} type="button" disabled={!x} onClick={() => x && setDate(iso(x))} className={`min-h-[84px] border-b border-r border-[#e3eefc] p-2 text-left align-top last:border-r-0 ${sel ? "bg-blue-50 outline outline-2 -outline-offset-2 outline-blue-500" : x ? "hover:bg-blue-50/40" : "bg-slate-50/50"}`}>
              {x && <><span className={`text-[13px] font-bold ${iso(x) === c.opts.today ? "rounded-full bg-[#0875fb] px-1.5 py-0.5 text-white" : "text-[#101b69]"}`}>{x.getDate()}</span>
                <div className="mt-1 space-y-1">
                  {inf && inf.lessons > 0 && <span className="block truncate rounded-full bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">{inf.lessons} {inf.lessons === 1 ? "lesson" : "lessons"}</span>}
                  {inf?.holiday && <span className="block truncate rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-800" title={inf.holiday}>{inf.holiday}</span>}
                  {inf?.events.slice(0, 2).map((e) => <span key={e.id} className="block truncate rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800" title={e.title}>{e.title}</span>)}
                  {inf && inf.events.length > 2 && <span className="block text-[10px] text-slate-500">+{inf.events.length - 2} more</span>}
                </div></>}
            </button>); })}</div>
        </div></div>
        <p className="mt-3 text-[11px] text-slate-500">{w.periodsPerWeek} periods a week. Click a date to see it in the Day and Week views. Timetable changes are made by your school administrator.</p>
      </Frame>
    </div>
  );
}

export default function TeacherTimetable() {
  return <TeacherPage title="Timetable" icon={<CalendarDays size={22} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
