import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Eye } from "lucide-react";
import { api } from "../../services/api";
import type { SpPDoc, SpProf } from "../../services/api";
import { Notice } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import SchoolLayout from "./SchoolLayout";

const chip: Record<string, string> = { VERIFIED: "bg-emerald-50 text-emerald-700", PENDING: "bg-amber-50 text-amber-700", REJECTED: "bg-rose-50 text-rose-700", EXPIRED: "bg-rose-50 text-rose-700" };
const Row = ({ k, v }: { k: string; v: string | null | undefined }) => <div><p className="text-[11px] font-semibold text-slate-500">{k}</p><p className="font-bold text-[#101b69]">{v || "—"}</p></div>;
const Box = ({ title, children }: { title: string; children: ReactNode }) => <section className="rounded-xl border border-[#d8e9fb] bg-white p-5"><h2 className="mb-3 text-[15px] font-extrabold text-[#101b69]">{title}</h2>{children}</section>;

/** School admin: what the student / parent filled in on My Profile, with document verification. Open at /school/students/:id/portal */
export default function StudentPortalReview() {
  const { id } = useParams();
  const nav = useNavigate();
  const sid = Number(id);
  const [p, setP] = useState<SpProf | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const load = useCallback(() => { api.studentPortal.get(sid).then(setP).catch((e) => setError(errText(e))); }, [sid]);
  useEffect(() => { load(); }, [load]);
  const review = (d: SpPDoc, status: "VERIFIED" | "REJECTED" | "PENDING") => api.studentPortal.review(d.id, status).then(() => { setNotice(`"${d.name}" marked ${status.toLowerCase()}.`); setError(""); load(); }).catch((e) => setError(errText(e)));
  const view = (d: SpPDoc) => api.studentPortal.docFile(d.id).then((b) => { const u = URL.createObjectURL(b); const a = document.createElement("a"); a.href = u; a.download = d.fileName; a.click(); URL.revokeObjectURL(u); }).catch((e) => setError(errText(e)));
  return (
    <SchoolLayout>
      <div className="space-y-4 text-[13px]">
        <button type="button" onClick={() => nav("/school/students")} className="flex items-center gap-1.5 font-semibold text-blue-700"><ArrowLeft size={15} />Students</button>
        {error && <Notice tone="error">{error}</Notice>}
        {notice && <Notice tone="info">{notice}</Notice>}
        {!p ? (!error && <p className="text-slate-500">Loading…</p>) : (
          <>
            <h1 className="text-[22px] font-extrabold text-[#101b69]">{p.school.fullName} <span className="text-[14px] font-semibold text-slate-500">· {p.school.classLabel} · {p.school.admissionNo}</span></h1>
            <p className="text-slate-600">Profile completion {p.completion}%{p.updatedAt ? ` · last updated by ${p.updatedBy ?? "—"}` : ""}. This is the information the student or parent maintains in their portal.</p>
            <Box title="Documents">
              {p.documents.length === 0 ? <p className="text-slate-500">No documents uploaded.</p> : (
                <table className="w-full min-w-[640px] text-left"><thead className="text-[11px] uppercase text-slate-500"><tr><th className="py-2">Document</th><th>Category</th><th>Uploaded</th><th>Expiry</th><th>Status</th><th /></tr></thead>
                  <tbody className="divide-y divide-slate-100">{p.documents.map((d) => (
                    <tr key={d.id}><td className="py-2 font-bold text-[#101b69]">{d.name}</td><td>{d.category}</td><td>{d.uploadedOn}</td><td>{d.expiry ?? "—"}</td><td><span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${chip[d.status]}`}>{d.status.charAt(0) + d.status.slice(1).toLowerCase()}</span></td>
                      <td className="space-x-2 whitespace-nowrap text-right"><button type="button" onClick={() => view(d)} className="inline-flex items-center gap-1 font-semibold text-blue-700"><Eye size={13} />View</button>
                        <button type="button" onClick={() => review(d, "VERIFIED")} className="font-semibold text-emerald-700">Verify</button><button type="button" onClick={() => review(d, "REJECTED")} className="font-semibold text-rose-600">Reject</button><button type="button" onClick={() => review(d, "PENDING")} className="font-semibold text-slate-500">Reset</button></td></tr>
                  ))}</tbody></table>
              )}
            </Box>
            <div className="grid gap-4 xl:grid-cols-2">
              <Box title="Guardians">{p.guardians.length === 0 ? <p className="text-slate-500">None on record.</p> : <div className="space-y-3">{p.guardians.map((g) => <div key={g.id} className="grid grid-cols-2 gap-2 rounded-lg border border-[#e3eefb] p-3"><Row k={g.primary ? "Primary guardian" : "Guardian"} v={`${g.name} (${g.relation})`} /><Row k="Mobile" v={g.mobile} /><Row k="E-mail" v={g.email} /><Row k="Pickup / Notifications" v={`${g.pickup ? "Pickup" : "No pickup"} · ${g.acadNotif ? "Academic" : "—"} · ${g.feeNotif ? "Fees" : "—"}`} /></div>)}</div>}</Box>
              <Box title="Emergency contacts">{p.emergency.length === 0 ? <p className="text-slate-500">None on record.</p> : <div className="space-y-3">{p.emergency.map((x) => <div key={x.id} className="grid grid-cols-2 gap-2 rounded-lg border border-[#e3eefb] p-3"><Row k={`Priority ${x.priority}`} v={`${x.name} (${x.relation})`} /><Row k="Mobile" v={x.mobile} /><Row k="Alternate" v={x.altMobile} /><Row k="Pickup / Medical" v={`${x.pickup ? "Pickup" : "—"} · ${x.medical ? "Medical contact" : "—"}`} /></div>)}</div>}</Box>
              <Box title="Medical"><div className="grid grid-cols-2 gap-3"><Row k="Blood group" v={p.medical.bloodGroup} /><Row k="Height / Weight" v={`${p.medical.heightCm || "—"} cm / ${p.medical.weightKg || "—"} kg`} /><Row k="Allergies" v={p.medical.allergies} /><Row k="Conditions" v={p.medical.conditions} /><Row k="Medication" v={p.medical.medication} /><Row k="Doctor" v={[p.medical.doctorName, p.medical.doctorPhone].filter(Boolean).join(" · ")} /><Row k="Hospital" v={p.medical.hospital} /><Row k="Vaccination" v={p.medical.vaccination} /></div></Box>
              <Box title="Personal"><div className="grid grid-cols-2 gap-3"><Row k="Nationality" v={p.personal.nationality} /><Row k="Mother tongue" v={p.personal.motherTongue} /><Row k="Mobile" v={p.personal.mobile} /><Row k="E-mail" v={p.personal.email} /><Row k="Address" v={[p.personal.addr1, p.personal.addr2, p.personal.city, p.personal.state, p.personal.postal].filter(Boolean).join(", ")} /></div></Box>
            </div>
          </>
        )}
      </div>
    </SchoolLayout>
  );
}
