import { useEffect, useState } from "react";
import { BookOpen } from "lucide-react";
import { api } from "../../services/api";
import type { SpAcademics } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, card, pctTone } from "./StudentShared";
import type { SCtx } from "./StudentShared";

function Body({ cid, onError }: SCtx) {
  const [a, setA] = useState<SpAcademics | null>(null);
  useEffect(() => { setA(null); api.student.academics(cid).then(setA).catch((e) => onError(errText(e))); }, [cid, onError]);
  if (!a) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const facts = [["Class", a.classLabel], ["Class Teacher", a.classTeacher ?? "—"], ["Room", a.room || "—"], ["Classmates", String(a.classmates)]];
  return (
    <div className="space-y-4 text-[13px]">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{facts.map(([k, v]) => <div key={k} className="rounded-xl border border-[#d8e9fb] bg-white p-4"><p className="text-[11px] font-semibold uppercase text-slate-500">{k}</p><p className="mt-1 text-[16px] font-extrabold text-[#101b69]">{v}</p></div>)}</div>
      <div className={`${card} overflow-x-auto`}>
        <h2 className="mb-3 text-[14px] font-extrabold text-[#101b69]">Subjects</h2>
        {a.subjects.length === 0 ? <p className="text-slate-500">No subjects have been assigned to this class yet.</p> : (
          <table className="w-full min-w-[640px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Subject</th><th>Teacher(s)</th><th>Periods / week</th><th>Exam average</th><th>Grade</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{a.subjects.map((s) => <tr key={s.id}><td className="py-2 font-bold text-[#101b69]">{s.name}</td><td>{s.teachers ?? "—"}</td><td>{s.periodsPerWeek || "—"}</td><td className={pctTone(s.examPct, 40)}>{s.examPct === null ? "—" : `${s.examPct}%`}</td><td className="font-bold">{s.grade ?? "—"}</td></tr>)}</tbody></table>
        )}
      </div>
    </div>
  );
}
export default function StudentAcademics() { return <StudentPage title="Academics" icon={<BookOpen size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
