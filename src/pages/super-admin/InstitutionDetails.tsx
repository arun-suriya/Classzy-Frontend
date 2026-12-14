import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Building2, CalendarDays, GraduationCap, Mail, MapPin, Pencil, Phone, Users } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import { api, type InstitutionDetail, type InstitutionStatus } from "../../services/api";

const card = "overflow-hidden rounded-xl border border-[#d8e9fb] bg-white shadow-[0_1px_6px_rgba(37,99,235,0.05)]";
const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const monthShort = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const ordinals = ["1st", "2nd", "3rd", "4th", "5th"];
const dayName = (d: string) => d[0] + d.slice(1).toLowerCase();
const fmtDate = (v: string | null | undefined) => { if (!v) return "—"; const [y, m, d] = v.slice(0, 10).split("-"); return `${d} ${monthShort[Number(m) - 1]} ${y}`; };
const fmtTime = (v: string | null | undefined) => { if (!v) return "—"; const [h, m] = v.split(":").map(Number); return `${String(h % 12 || 12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`; };
const plan = (p: string | null) => (p ? p[0] + p.slice(1).toLowerCase() : "—");
const gradingLabel: Record<string, string> = { PERCENTAGE: "Percentage", GRADE: "Grade", CGPA: "CGPA", CUSTOM: "Custom" };

const statusLabel: Record<InstitutionStatus, string> = { DRAFT: "Draft", ACTIVE: "Active", TRIAL: "Trial", EXPIRING_SOON: "Expiring Soon", EXPIRED: "Expired", ARCHIVED: "Archived" };
const statusTone: Record<InstitutionStatus, [string, string]> = {
  ACTIVE: ["bg-emerald-50 text-emerald-700", "bg-emerald-500"], TRIAL: ["bg-orange-50 text-orange-700", "bg-orange-500"], EXPIRING_SOON: ["bg-amber-50 text-amber-700", "bg-amber-500"],
  EXPIRED: ["bg-rose-50 text-rose-700", "bg-rose-500"], DRAFT: ["bg-slate-100 text-slate-600", "bg-slate-400"], ARCHIVED: ["bg-slate-100 text-slate-500", "bg-slate-400"],
};
const moduleLabel: Record<string, string> = {
  STUDENT_INFORMATION: "Student Information", ACADEMICS: "Academics", ATTENDANCE: "Attendance", ASSIGNMENTS: "Assignments & Homework", EXAMS_RESULTS: "Exams & Results", FEES_PAYMENTS: "Fees & Payments",
  LEAVE_MANAGEMENT: "Leave Management", CLUBS_ACTIVITIES: "Clubs & Activities", COMMUNICATIONS: "Communications", TRANSPORT: "Transport Management", LIBRARY: "Library Management", HOSTEL: "Hostel Management",
  INVENTORY: "Inventory Management", ALUMNI: "Alumni Management",
};

function Section({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className={card}>
      <h2 className="flex items-center gap-2 border-b border-blue-50 px-4 py-2.5 text-[13px] font-bold text-[#111b69]"><span className="text-blue-600">{icon}</span>{title}</h2>
      <dl className="grid gap-x-6 gap-y-3 px-4 py-3 sm:grid-cols-2">{children}</dl>
    </section>
  );
}
function Item({ label, children, wide }: { label: string; children: ReactNode; wide?: boolean }) {
  return <div className={`min-w-0 ${wide ? "sm:col-span-2" : ""}`}><dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">{label}</dt><dd className="mt-0.5 break-words text-[12px] text-[#17265f]">{children || "—"}</dd></div>;
}

export default function InstitutionDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [d, setD] = useState<InstitutionDetail | null>(null);
  const [error, setError] = useState("");
  const [logoFailed, setLogoFailed] = useState(false);
  const num = Number(id);

  useEffect(() => {
    if (!Number.isFinite(num) || num <= 0) { setError("That institution doesn't exist."); return; }
    let live = true;
    api.institutions.get(num).then((x) => { if (live) setD(x); }).catch((e) => { if (live) setError(e instanceof Error ? e.message : "Could not load this institution."); });
    return () => { live = false; };
  }, [num]);

  const left = d?.subscriptionEnd ? Math.ceil((new Date(d.subscriptionEnd).getTime() - Date.now()) / 86_400_000) : null;
  const tone = d ? statusTone[d.status] : null;
  const sat = d && d.workingDays.includes("SATURDAY") ? (d.saturdayWeeks && d.saturdayWeeks.length && d.saturdayWeeks.length < 5 ? ` (${d.saturdayWeeks.map((w) => ordinals[w - 1]).join(", ")} only)` : " (every week)") : "";
  const place = d ? [d.city, d.state, d.country].filter(Boolean).join(", ") : "";

  return (
    <AdminLayout activeItem="Institutions">
      <div className="space-y-2.5">
        <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-blue-600 hover:underline"><ArrowLeft size={14} />Back</button>
        {error && <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-[11px] text-rose-700">{error}</div>}
        {!d && !error && <p className="text-[12px] text-slate-500">Loading…</p>}
        {d && tone && (
          <>
            <div className={`${card} flex flex-wrap items-center justify-between gap-3 px-4 py-3`}>
              <div className="flex min-w-0 items-center gap-3">
                {d.hasLogo && !logoFailed
                  ? <img src={api.institutions.imageUrl(d.id, "logo", d.updatedAt)} alt="" onError={() => setLogoFailed(true)} className="h-14 w-14 shrink-0 rounded-lg border border-blue-100 object-contain" />
                  : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-blue-50 text-[18px] font-extrabold text-blue-600">{d.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase()}</span>}
                <div className="min-w-0">
                  <h1 className="truncate text-[22px] font-extrabold leading-tight tracking-[-0.4px] text-[#111b70]">{d.name}</h1>
                  <p className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#425585]">
                    <span>{d.institutionType ? d.institutionType[0] + d.institutionType.slice(1).toLowerCase() : "—"}</span>{place && <span>· {place}</span>}
                    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded px-2 py-0.5 text-[10px] font-medium ${tone[0]}`}><span className={`h-2 w-2 rounded-full ${tone[1]}`} />{statusLabel[d.status]}</span>
                  </p>
                </div>
              </div>
              <button type="button" onClick={() => navigate(`/institutions/${d.id}/edit`)} className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-[#0875fb] px-4 py-2.5 text-[11px] font-semibold text-white shadow-sm hover:bg-blue-700"><Pencil size={14} />Edit Institution</button>
            </div>

            <section className="grid grid-cols-2 gap-2 xl:grid-cols-4">
              {([["Students", String(d.studentCount), "Currently enrolled", GraduationCap, "bg-emerald-50 text-emerald-600"], ["Teachers", String(d.teacherCount), "Staff on record", Users, "bg-orange-50 text-orange-600"],
                ["Plan", plan(d.planType), d.subscriptionEnd ? `Valid till ${fmtDate(d.subscriptionEnd)}` : "No subscription dates", Building2, "bg-purple-50 text-purple-600"],
                ["Days left", left === null ? "—" : left < 0 ? `${-left} overdue` : String(left), "On the subscription", CalendarDays, left !== null && left < 0 ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"]] as const).map(([l, v, sub, Icon, box]) => (
                <div key={l} className="flex min-w-0 items-center gap-2.5 rounded-lg border border-blue-100 bg-white p-2.5">
                  <div className={`grid h-[46px] w-[46px] shrink-0 place-items-center rounded-xl ${box}`}><Icon size={22} /></div>
                  <div className="min-w-0"><p className="truncate text-[10px] text-[#25356b]">{l}</p><p className="truncate text-[18px] font-extrabold leading-tight text-[#0d195d]">{v}</p><p className="truncate text-[9px] text-slate-500">{sub}</p></div>
                </div>))}
            </section>

            <div className="grid grid-cols-1 gap-2.5 xl:grid-cols-2">
              <Section icon={<Building2 size={16} />} title="Basic Information">
                <Item label="Institution Name">{d.name}</Item><Item label="Type">{d.institutionType}</Item>
                <Item label="Affiliation / Board">{d.affiliation}</Item><Item label="Established">{d.establishmentYear ? String(d.establishmentYear) : null}</Item>
                <Item label="Description" wide>{d.description}</Item>
              </Section>
              <Section icon={<Phone size={16} />} title="Contact">
                <Item label="Contact Person">{[d.contactName, d.designation].filter(Boolean).join(" · ")}</Item>
                <Item label="Email">{d.email ? <a href={`mailto:${d.email}`} className="inline-flex items-center gap-1 text-blue-600 hover:underline"><Mail size={12} />{d.email}</a> : null}</Item>
                <Item label="Phone">{d.phone ? `${d.phoneCode ?? ""} ${d.phone}`.trim() : null}</Item><Item label="Alternate Contact">{[d.altContactName, d.altDesignation].filter(Boolean).join(" · ")}</Item>
                <Item label="Alternate Email">{d.altEmail}</Item><Item label="Alternate Phone">{d.altPhone ? `${d.altPhoneCode ?? ""} ${d.altPhone}`.trim() : null}</Item>
              </Section>
              <Section icon={<MapPin size={16} />} title="Address">
                <Item label="Address" wide>{d.address}</Item><Item label="City">{d.city}</Item><Item label="State">{d.state}</Item><Item label="Country">{d.country}</Item><Item label="PIN Code">{d.pinCode}</Item>
              </Section>
              <Section icon={<CalendarDays size={16} />} title="Academic & School Settings">
                <Item label="Academic Year Starts">{months[(d.academicStartMonth || 4) - 1]}</Item><Item label="Grading System">{d.gradingSystem ? gradingLabel[d.gradingSystem] ?? d.gradingSystem : null}</Item>
                <Item label="Working Days" wide>{d.workingDays.length ? `${d.workingDays.map(dayName).join(", ")}${sat}` : null}</Item>
                <Item label="School Hours">{d.startTime && d.endTime ? `${fmtTime(d.startTime)} – ${fmtTime(d.endTime)}` : null}</Item><Item label="Time Zone">{d.timeZone}</Item>
                <Item label="Date Format">{d.dateFormat}</Item><Item label="Language">{d.language}</Item><Item label="Currency">{d.currency}</Item>
              </Section>
              <Section icon={<Building2 size={16} />} title="Subscription">
                <Item label="Plan">{plan(d.planType)}</Item><Item label="Status">{statusLabel[d.status]}</Item>
                <Item label="Start Date">{fmtDate(d.subscriptionStart)}</Item><Item label="End Date">{fmtDate(d.subscriptionEnd)}</Item>
                <Item label="Expected Students">{d.expectedStudents !== null ? String(d.expectedStudents) : null}</Item><Item label="Expected Teachers">{d.expectedTeachers !== null ? String(d.expectedTeachers) : null}</Item>
              </Section>
              <section className={card}>
                <h2 className="flex items-center gap-2 border-b border-blue-50 px-4 py-2.5 text-[13px] font-bold text-[#111b69]"><span className="text-blue-600"><Building2 size={16} /></span>Enabled Modules <span className="text-[10px] font-medium text-slate-500">({d.modules.length})</span></h2>
                <div className="flex flex-wrap gap-1.5 px-4 py-3">
                  {d.modules.map((m) => <span key={m} className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-medium text-blue-700">{moduleLabel[m] ?? m}</span>)}
                  {d.modules.length === 0 && <span className="text-[12px] text-slate-500">No modules enabled.</span>}
                </div>
                <p className="border-t border-blue-50 px-4 py-2 text-[10px] text-slate-500">Created {fmtDate(d.createdAt)} · Last updated {fmtDate(d.updatedAt)}</p>
              </section>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
