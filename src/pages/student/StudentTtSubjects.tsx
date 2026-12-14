import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays } from "lucide-react";
import { api } from "../../services/api";
import type { TtSubj } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, TabBar, card } from "./StudentShared";
import type { SCtx } from "./StudentShared";
import { TtTabs, subjectDot } from "./StudentTtShared";

function Body({ cid, onError }: SCtx) {
  const nav = useNavigate();
  const [rows, setRows] = useState<TtSubj[] | null>(null);
  const [tab, setTab] = useState<"All" | "Core" | "Elective">("All");
  useEffect(() => { api.student.ttSubjects(cid).then(setRows).catch((e) => onError(errText(e))); }, [cid, onError]);
  const list = rows?.filter((r) => tab === "All" || r.type === tab) ?? [];
  const core = rows?.filter((r) => r.type === "Core").length ?? 0;
  return (
    <div className="space-y-4 text-[13px]">
      <TtTabs />
      <TabBar tabs={["All", "Core", "Elective"] as const} active={tab} onPick={setTab} />
      <div className={`${card} overflow-x-auto`}>
        {!rows ? <p className="text-slate-500">Loading…</p> : list.length === 0 ? <p className="text-slate-500">No subjects here yet.{rows.length === 0 ? " They appear once the school assigns subjects to this class." : ""}</p> : (
          <table className="w-full min-w-[640px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Subject</th><th>Type</th><th>Teacher</th><th>Code</th><th>Periods / week</th><th>Next class</th><th /></tr></thead>
            <tbody className="divide-y divide-slate-100">{list.map((s) => <tr key={s.id}><td className="py-2.5 font-bold text-[#101b69]"><span className={`mr-2 inline-block h-2.5 w-2.5 rounded-full ${subjectDot(s.name)}`} />{s.name}</td><td>{s.type}</td><td>{s.teachers || "—"}</td><td>{s.code || "—"}</td><td>{s.periodsPerWeek || "—"}</td><td>{s.nextClass ?? "—"}</td><td className="text-right"><button type="button" onClick={() => nav(`/student/timetable/subjects/${s.id}`)} className="rounded bg-blue-50 px-3 py-1 font-semibold text-blue-700">View</button></td></tr>)}</tbody></table>
        )}
      </div>
      {rows && <p className="text-[12px] text-slate-500">{rows.length} subjects · Core {core} · Electives {rows.length - core}</p>}
    </div>
  );
}
export default function StudentTtSubjects() { return <StudentPage title="Subjects" icon={<CalendarDays size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
