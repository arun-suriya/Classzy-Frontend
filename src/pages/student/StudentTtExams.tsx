import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import { api } from "../../services/api";
import type { TtExam } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { Chip, StudentPage, TabBar, card, pretty } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { TtTabs, when } from "./StudentTtShared";

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const [rows, setRows] = useState<TtExam[] | null>(null);
  const [tab, setTab] = useState<"Upcoming" | "Past">("Upcoming");
  useEffect(() => { api.student.ttExams(cid).then(setRows).catch((e) => onError(errText(e))); }, [cid, onError]);
  const list = (rows ?? []).filter((e) => (tab === "Past") === e.past);
  if (tab === "Past") list.reverse();
  return (
    <div className="space-y-4 text-[13px]">
      <TtTabs />
      <TabBar tabs={["Upcoming", "Past"] as const} active={tab} onPick={setTab} />
      <div className={`${card} overflow-x-auto`}>
        {!rows ? <p className="text-slate-500">Loading…</p> : list.length === 0 ? <p className="text-slate-500">No {tab.toLowerCase()} exams.</p> : (
          <table className="w-full min-w-[640px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Date</th><th>Exam</th><th>Subject</th><th>Time</th><th>Max marks</th><th>Status</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">{list.map((e) => <tr key={`${e.examId}-${e.subjectId}`}><td className="py-2.5 font-semibold">{pretty(e.date)}<span className="block text-[11px] font-normal text-slate-500">{when(e.date)}</span></td><td>{e.exam}</td><td className="font-bold text-[#101b69]">{e.subject}</td><td>{e.start ? `${e.start}${e.end ? ` - ${e.end}` : ""}` : "—"}</td><td>{e.maxMarks}</td><td><Chip s={e.past ? "COMPLETED" : "UPCOMING"} label={e.status} /></td><td className="text-right"><button type="button" onClick={() => nav(`/student/timetable/exams/${e.examId}/${e.subjectId}`)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td></tr>)}</tbody></table>
        )}
      </div>
    </div>
  );
}
export default function StudentTtExams() { return <StudentPage title="Exam Schedule" icon={<CalendarDays size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
