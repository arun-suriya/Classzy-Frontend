import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BookOpenCheck, CalendarDays, CheckCircle2, Clock3, House, Megaphone, ClipboardList } from "lucide-react";
import { api } from "../../services/api";
import type { SpHome, SpItem } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { Chip, StudentPage, card, monthOf, pctTone, pretty, prettyShort } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const dot: Record<string, string> = { HOLIDAY: "bg-rose-500", TEST: "bg-amber-500", EVENT: "bg-blue-500", ASSIGNMENT: "bg-violet-500", HOMEWORK: "bg-violet-400", MEETING: "bg-emerald-500" };

function MiniCalendar({ cid, onError }: { cid: number; onError: (m: string) => void }) {
  const [month, setMonth] = useState(() => new Date());
  const [items, setItems] = useState<SpItem[]>([]);
  useEffect(() => { api.student.calendar(cid, monthOf(month)).then(setItems).catch((e) => onError(errText(e))); }, [cid, month, onError]);
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const key = (d: number) => `${monthOf(month)}-${String(d).padStart(2, "0")}`;
  const on = (d: number) => items.filter((i) => i.date <= key(d) && i.endDate >= key(d));
  const todayKey = new Date().toLocaleDateString("en-CA");
  return (
    <div className={card}>
      <div className="mb-2 flex items-center justify-between text-[13px] font-bold text-[#101b69]">
        <button type="button" className="rounded px-2 hover:bg-blue-50" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
        <span>{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</span>
        <button type="button" className="rounded px-2 hover:bg-blue-50" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-y-1 text-center text-[11px]">
        {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className="font-semibold text-slate-400">{d}</span>)}
        {Array.from({ length: lead }).map((_, i) => <span key={`b${i}`} />)}
        {Array.from({ length: days }).map((_, i) => {
          const d = i + 1, ev = on(d);
          return <span key={d} title={ev.map((e) => e.title).join("\n")} className={`mx-auto grid h-8 w-8 place-items-center rounded-full text-[12px] ${key(d) === todayKey ? "bg-blue-600 font-bold text-white" : "text-[#17245e]"}`}>
            <span className="leading-none">{d}</span>
            {ev.length > 0 && <span className={`-mt-1 h-1 w-1 rounded-full ${key(d) === todayKey ? "bg-white" : dot[ev[0].category] ?? "bg-blue-500"}`} />}
          </span>;
        })}
      </div>
    </div>
  );
}

function Body({ me, cid, onError }: SCtx) {
  const nav = useNavigate();
  const [h, setH] = useState<SpHome | null>(null);
  useEffect(() => { setH(null); api.student.home(cid).then(setH).catch((e) => onError(errText(e))); }, [cid, onError]);
  if (!h) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const first = h.child.name.split(" ")[0];
  const kpi = [
    { label: "Classes Today", value: h.schoolDay ? `${h.classesDone}/${h.classesTotal}` : "—", sub: h.schoolDay ? "completed" : "No classes today", icon: Clock3, to: "/student/timetable" },
    { label: "Attendance", value: h.attendancePct === null ? "—" : `${h.attendancePct}%`, sub: `school minimum ${h.minAttendance}%`, icon: CheckCircle2, to: "/student/attendance", tone: pctTone(h.attendancePct, h.minAttendance) },
    { label: "Assignments Due", value: String(h.assignmentsPending), sub: "pending", icon: BookOpenCheck, to: "/student/assignments" },
    { label: "Tests Next 7 Days", value: String(h.testsNextWeek), sub: "scheduled", icon: ClipboardList, to: "/student/timetable" },
    { label: "Leave", value: h.leaveNote ? "•" : "None", sub: h.leaveNote ?? "No requests pending", icon: CalendarDays, to: "/student/leave" },
  ];
  return (
    <div className="space-y-4 text-[13px]">
      <div className="rounded-xl bg-gradient-to-r from-[#0b2a8f] to-[#2b6cf6] p-5 text-white">
        <p className="text-[12px] opacity-80">{pretty(h.date)}{h.yearName ? ` · ${h.yearName}` : ""}</p>
        <h1 className="mt-1 text-[22px] font-extrabold">{me.viewer === "PARENT" ? `${first}'s dashboard` : `Welcome back, ${first}!`}</h1>
        <p className="mt-1 opacity-90">{h.child.className ? `${h.child.className}${h.child.sectionName ? ` – ${h.child.sectionName}` : ""}` : ""}{h.child.admissionNo ? ` · ID ${h.child.admissionNo}` : ""}</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {kpi.map(({ label, value, sub, icon: Icon, to, tone }) => (
          <button key={label} type="button" onClick={() => nav(to)} className="rounded-xl border border-[#d8e9fb] bg-white p-4 text-left transition hover:border-blue-300">
            <div className="flex items-center justify-between text-slate-500"><span className="text-[12px] font-semibold">{label}</span><Icon size={16} className="text-blue-500" /></div>
            <p className={`mt-1 text-[22px] font-extrabold text-[#101b69] ${tone ?? ""}`}>{value}</p><p className="truncate text-[11px] text-slate-500">{sub}</p>
          </button>
        ))}
      </div>
      <div className="grid gap-4 xl:grid-cols-[1.3fr_1fr]">
        <div className="space-y-4">
          <div className={card}>
            <h2 className="mb-3 text-[14px] font-extrabold text-[#101b69]">Today's Schedule</h2>
            {h.today.length === 0 ? <p className="text-slate-500">{h.schoolDay ? "The timetable for this class isn't published yet." : "No classes today."}</p> : (
              <ul className="divide-y divide-slate-100">
                {h.today.map((p, i) => (
                  <li key={i} className="flex items-center gap-3 py-2">
                    <span className="w-[92px] shrink-0 font-semibold text-slate-600">{p.start} – {p.end}</span>
                    <span className="min-w-0 flex-1"><span className="block truncate font-bold text-[#101b69]">{p.subject}</span><span className="block truncate text-[11px] text-slate-500">{[p.teacher, p.room].filter(Boolean).join(" · ")}</span></span>
                    <Chip s={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className={card}>
            <h2 className="mb-3 text-[14px] font-extrabold text-[#101b69]">Upcoming Tasks</h2>
            {h.tasks.length === 0 ? <p className="text-slate-500">Nothing due in the next two weeks.</p> : (
              <ul className="divide-y divide-slate-100">
                {h.tasks.map((t, i) => (
                  <li key={i} className="flex items-center gap-3 py-2">
                    <span className="min-w-0 flex-1"><span className="block truncate font-bold text-[#101b69]">{t.title}</span><span className="block truncate text-[11px] text-slate-500">{t.kind.charAt(0) + t.kind.slice(1).toLowerCase()}{t.subtitle ? ` · ${t.subtitle}` : ""}</span></span>
                    <span className="shrink-0 text-[12px] font-semibold text-slate-600">{prettyShort(t.date)}{t.time ? ` · ${t.time}` : ""}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="space-y-4">
          <MiniCalendar cid={cid} onError={onError} />
          {h.todayItems.length > 0 && <div className={card}><h2 className="mb-2 text-[14px] font-extrabold text-[#101b69]">Today at School</h2><ul className="space-y-1">{h.todayItems.map((i, k) => <li key={k} className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${dot[i.category] ?? "bg-blue-500"}`} /><span className="truncate">{i.title}</span></li>)}</ul></div>}
          <div className={card}>
            <div className="mb-3 flex items-center justify-between"><h2 className="flex items-center gap-2 text-[14px] font-extrabold text-[#101b69]"><Megaphone size={15} className="text-blue-600" />Announcements</h2><button type="button" onClick={() => nav("/student/announcements")} className="text-[12px] font-semibold text-blue-600">View all</button></div>
            {h.announcements.length === 0 ? <p className="text-slate-500">No announcements yet.</p> : (
              <ul className="space-y-3">{h.announcements.map((a) => <li key={a.id}><button type="button" onClick={() => nav("/student/announcements")} className="w-full text-left"><span className="flex items-center gap-2 font-bold text-[#101b69]">{a.unread && <span className="h-2 w-2 rounded-full bg-rose-500" />}<span className="truncate">{a.title}</span></span><span className="block text-[11px] text-slate-500">{pretty(a.date)} · {a.by}</span></button></li>)}</ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function StudentHome() {
  return <StudentPage title="" icon={<House size={20} />} bare>{(c) => <Body {...c} />}</StudentPage>;
}
