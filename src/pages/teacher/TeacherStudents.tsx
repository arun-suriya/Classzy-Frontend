import { useEffect, useState } from "react";
import { IdCard } from "lucide-react";
import { api } from "../../services/api";
import type { TcRoster } from "../../services/api";
import { Field, controlClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { Table, td } from "../school/SchoolUi";
import { TeacherPage, card, pctText, toneFor } from "./TeacherShared";
import type { TCtx } from "./TeacherShared";

function Body({ c }: { c: TCtx }) {
  const [sid, setSid] = useState<number | null>(c.opts.sections[0]?.sectionId ?? null);
  const [q, setQ] = useState("");
  const [r, setR] = useState<TcRoster | null>(null);
  useEffect(() => {
    setR(null);
    if (sid === null) return;
    let live = true;
    api.teacher.roster(sid).then((x) => { if (live) setR(x); }).catch((e) => { if (live) c.onError(errText(e)); });
    return () => { live = false; };
  }, [sid]); // eslint-disable-line react-hooks/exhaustive-deps
  const rows = (r?.students ?? []).filter((s) => !q.trim() || `${s.name} ${s.admissionNo}`.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <div className={`${card} space-y-4`}>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Class" className="w-52"><select value={sid ?? ""} onChange={(e) => setSid(Number(e.target.value))} className={controlClass}>{c.opts.sections.map((s) => <option key={s.sectionId} value={s.sectionId}>{s.label}</option>)}</select></Field>
        <Field label="Search" className="w-64"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or admission no." className={controlClass} /></Field>
      </div>
      <Table heads={["Admission No.", "Name", "Guardian", "Guardian phone", "Attendance (90 days)"]} colSpan={5} empty={!r ? "Loading…" : rows.length === 0 ? "No students found." : undefined}>
        {rows.map((s) => <tr key={s.studentId}><td className={td}>{s.admissionNo}</td><td className={td}>{s.name}</td><td className={td}>{s.guardian ?? "—"}</td><td className={td}>{s.guardianPhone ?? "—"}</td><td className={`${td} ${toneFor(s.attendancePct, c.opts.minAttendance)}`}>{pctText(s.attendancePct)}</td></tr>)}
      </Table>
    </div>
  );
}

export default function TeacherStudents() {
  return <TeacherPage title="Students" icon={<IdCard size={26} />}>{(c) => <Body c={c} />}</TeacherPage>;
}
