import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { Eye, FileText, Pencil, Plus, Trash2, Upload, User, X } from "lucide-react";
import { ApiError, api } from "../../services/api";
import type { SpEmergency, SpEmergencyBody, SpGuardian, SpGuardianBody, SpPDoc, SpProf } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, pretty, saveBlob, stamp } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const inp = "mt-1 h-9 w-full rounded-lg border border-[#d8e9fb] bg-white px-2 text-[13px] outline-none focus:border-blue-400 disabled:bg-slate-50 disabled:text-slate-500";
const BLOOD = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
type Errs = Record<string, string>;
const fieldErrs = (e: unknown): Errs | null => (e instanceof ApiError && e.fieldErrors && Object.keys(e.fieldErrors).length ? (e.fieldErrors as Errs) : null);
const docChip: Record<string, string> = { VERIFIED: "bg-emerald-50 text-emerald-700", PENDING: "bg-amber-50 text-amber-700", REJECTED: "bg-rose-50 text-rose-700", EXPIRED: "bg-rose-50 text-rose-700" };

function Card({ n, title, sub, tint, badge, action, children }: { n: number; title: string; sub: string; tint: string; badge: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl border border-[#d8e9fb] bg-white">
      <header className={`flex items-center gap-3 px-4 py-3 ${tint}`}>
        <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-[16px] font-extrabold text-white ${badge}`}>{n}</span>
        <div className="min-w-0 flex-1"><h2 className="text-[15px] font-extrabold text-[#101b69]">{title}</h2><p className="truncate text-[11px] text-slate-600">{sub}</p></div>
        {action}
      </header>
      <div className="p-4 text-[13px]">{children}</div>
    </section>
  );
}
const Btn = ({ onClick, children, solid = false, disabled = false }: { onClick: () => void; children: ReactNode; solid?: boolean; disabled?: boolean }) => (
  <button type="button" disabled={disabled} onClick={onClick} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-[12px] font-semibold disabled:opacity-60 ${solid ? "bg-[#0875fb] text-white" : "border border-blue-200 bg-white text-blue-700 hover:bg-blue-50"}`}>{children}</button>
);
function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4" onClick={onClose}>
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white p-5" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between"><h3 className="text-[16px] font-extrabold text-[#101b69]">{title}</h3><button type="button" onClick={onClose} aria-label="Close" className="rounded p-1 hover:bg-slate-100"><X size={16} /></button></div>
        <div className="space-y-3 text-[13px]">{children}</div>
        <div className="mt-4 flex justify-end gap-2">{footer}</div>
      </div>
    </div>
  );
}
function Fld({ label, err, children, req = false }: { label: string; err?: string; children: ReactNode; req?: boolean }) {
  return <label className="block text-[12px] font-semibold text-[#17245e]">{label}{req && <span className="text-rose-500"> *</span>}{children}{err && <span className="mt-0.5 block text-[11px] font-semibold text-rose-600">{err}</span>}</label>;
}
const Ro = ({ label, value }: { label: string; value: string | null | undefined }) => <div><p className="text-[11px] font-semibold text-slate-500">{label}</p><p className="mt-0.5 min-h-[20px] break-words font-bold text-[#101b69]">{value || "—"}</p></div>;
const Check = ({ ok, label }: { ok: boolean; label: string }) => <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${ok ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{ok ? "✓" : "–"} {label}</span>;

type Spec = { key: string; label: string; kind?: "blood" | "area"; req?: boolean; ph?: string };
const PERSONAL: Spec[] = [
  { key: "preferredName", label: "Preferred name" }, { key: "middleName", label: "Middle name" }, { key: "nationality", label: "Nationality" }, { key: "motherTongue", label: "Mother tongue" },
  { key: "languages", label: "Other languages known", ph: "English, Kannada" }, { key: "bloodGroup", label: "Blood group", kind: "blood" }, { key: "birthCertNo", label: "Birth certificate no." }, { key: "nationalId", label: "National ID / passport no." },
  { key: "email", label: "Student e-mail (optional)" }, { key: "mobile", label: "Student mobile (optional)" }, { key: "addr1", label: "Address line 1" }, { key: "addr2", label: "Address line 2" },
  { key: "city", label: "City" }, { key: "state", label: "State" }, { key: "country", label: "Country" }, { key: "postal", label: "Postal code" },
];
const MEDICAL: Spec[] = [
  { key: "bloodGroup", label: "Blood group", kind: "blood" }, { key: "heightCm", label: "Height (cm)" }, { key: "weightKg", label: "Weight (kg)" },
  { key: "allergies", label: "Allergies", ph: "Peanuts, Dust" }, { key: "allergyDetails", label: "Allergy details", kind: "area" }, { key: "conditions", label: "Medical conditions", kind: "area" },
  { key: "medication", label: "Current medication", kind: "area" }, { key: "dietary", label: "Dietary restrictions" }, { key: "disabilities", label: "Physical disabilities / support needs" },
  { key: "learningSupport", label: "Learning support requirements" }, { key: "doctorName", label: "Doctor name" }, { key: "doctorPhone", label: "Doctor contact number" },
  { key: "hospital", label: "Hospital name" }, { key: "vaccination", label: "Vaccination status" }, { key: "insuranceProvider", label: "Insurance provider" }, { key: "policyNo", label: "Policy number" },
];

function SpecForm({ specs, values, editing, draft, setDraft, errs }: { specs: Spec[]; values: Record<string, string>; editing: boolean; draft: Record<string, string>; setDraft: (d: Record<string, string>) => void; errs: Errs }) {
  return (
    <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
      {specs.map((s) => editing ? (
        <Fld key={s.key} label={s.label} err={errs[s.key]}>
          {s.kind === "blood" ? <select value={draft[s.key] ?? ""} onChange={(e) => setDraft({ ...draft, [s.key]: e.target.value })} className={inp}><option value="">Select</option>{BLOOD.map((b) => <option key={b}>{b}</option>)}</select>
            : s.kind === "area" ? <textarea rows={2} value={draft[s.key] ?? ""} onChange={(e) => setDraft({ ...draft, [s.key]: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d8e9fb] p-2" />
            : <input value={draft[s.key] ?? ""} placeholder={s.ph} onChange={(e) => setDraft({ ...draft, [s.key]: e.target.value })} className={inp} />}
        </Fld>
      ) : <Ro key={s.key} label={s.label} value={values[s.key]} />)}
    </div>
  );
}

function Body({ me, child, cid, flash, onError }: SCtx) {
  const [p, setP] = useState<SpProf | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [edit, setEdit] = useState<"" | "personal" | "medical">("");
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [errs, setErrs] = useState<Errs>({});
  const [busy, setBusy] = useState(false);
  const [gd, setGd] = useState<{ id: number | null; b: SpGuardianBody } | null>(null);
  const [em, setEm] = useState<{ id: number | null; b: SpEmergencyBody } | null>(null);
  const [dc, setDc] = useState<{ name: string; category: string; expiry: string; file: File | null } | null>(null);

  const loadPhoto = useCallback((has: boolean) => {
    setPhoto((old) => { if (old) URL.revokeObjectURL(old); return null; });
    if (has) api.student.photo(cid).then((b) => setPhoto(URL.createObjectURL(b))).catch(() => undefined);
  }, [cid]);
  useEffect(() => { setP(null); setEdit(""); api.student.prof(cid).then((x) => { setP(x); loadPhoto(x.hasPhoto); }).catch((e) => onError(errText(e))); }, [cid, onError, loadPhoto]);

  if (!p) return <p className="text-[13px] text-slate-500">Loading…</p>;
  const s = p.school;

  const run = async (fn: () => Promise<SpProf>, ok: string, after?: () => void): Promise<boolean> => {
    setBusy(true); setErrs({});
    try { const x = await fn(); setP(x); flash(ok); after?.(); return true; }
    catch (e) { const f = fieldErrs(e); if (f) setErrs(f); else onError(errText(e)); return false; }
    finally { setBusy(false); }
  };
  const startEdit = (which: "personal" | "medical") => { setErrs({}); setDraft({ ...(which === "personal" ? p.personal : p.medical) }); setEdit(which); };
  const saveEdit = () => {
    const which = edit; if (!which) return;
    const keys = (which === "personal" ? PERSONAL : MEDICAL).map((x) => x.key);
    const body: Record<string, string> = {}; keys.forEach((k) => { body[k] = draft[k] ?? ""; });
    run(() => (which === "personal" ? api.student.savePersonal(cid, body) : api.student.saveMedical(cid, body)), "Saved.", () => setEdit(""));
  };
  const open = (blob: Blob, name: string) => saveBlob(blob, name);
  const completion = p.completion;

  const editBar = (which: "personal" | "medical") => edit === which
    ? <div className="flex gap-2"><Btn onClick={() => { setEdit(""); setErrs({}); }}>Cancel</Btn><Btn solid disabled={busy} onClick={saveEdit}>{busy ? "Saving…" : "Save"}</Btn></div>
    : <Btn onClick={() => startEdit(which)}><Pencil size={13} />Edit</Btn>;

  const emptyG = (): SpGuardianBody => ({ name: "", relation: "", primary: p.guardians.length === 0, mobile: "", email: "", occupation: "", organization: "", workPhone: "", address: "", pickup: true, acadNotif: true, feeNotif: true });
  const usedPriority = new Set(p.emergency.map((x) => x.priority));
  const emptyE = (): SpEmergencyBody => ({ name: "", relation: "", priority: [1, 2, 3, 4, 5].find((n) => !usedPriority.has(n)) ?? 1, mobile: "", altMobile: "", email: "", address: "", pickup: false, medical: false, availability: "" });
  const gOf = (g: SpGuardian): SpGuardianBody => ({ name: g.name, relation: g.relation, primary: g.primary, mobile: g.mobile ?? "", email: g.email ?? "", occupation: g.occupation ?? "", organization: g.organization ?? "", workPhone: g.workPhone ?? "", address: g.address ?? "", pickup: g.pickup, acadNotif: g.acadNotif, feeNotif: g.feeNotif });
  const eOf = (e: SpEmergency): SpEmergencyBody => ({ name: e.name, relation: e.relation, priority: e.priority, mobile: e.mobile, altMobile: e.altMobile ?? "", email: e.email ?? "", address: e.address ?? "", pickup: e.pickup, medical: e.medical, availability: e.availability ?? "" });
  const removeG = (g: SpGuardian) => { if (window.confirm(`Remove ${g.name}?`)) run(() => api.student.removeGuardian(cid, g.id), "Guardian removed."); };
  const removeE = (x: SpEmergency) => { if (window.confirm(`Remove ${x.name}?`)) run(() => api.student.removeEmergency(cid, x.id), "Contact removed."); };
  const removeD = (d: SpPDoc) => { if (window.confirm(`Remove "${d.name}"?`)) run(() => api.student.removeDoc(cid, d.id), "Document removed."); };
  const pickPhoto = (f: File | undefined) => { if (f) run(() => api.student.setPhoto(cid, f), "Photo updated.", () => loadPhoto(true)); };
  const initials = child.name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const gset = (patch: Partial<SpGuardianBody>) => gd && setGd({ ...gd, b: { ...gd.b, ...patch } });
  const eset = (patch: Partial<SpEmergencyBody>) => em && setEm({ ...em, b: { ...em.b, ...patch } });
  const allergyChips = (p.medical.allergies ?? "").split(",").map((x) => x.trim()).filter(Boolean);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="min-w-0 flex-1"><h1 className="flex items-center gap-2 text-[22px] font-extrabold tracking-[-0.3px] text-[#101b69]"><span className="text-blue-600"><User size={22} /></span>My Profile</h1><p className="text-[12px] text-slate-600">View and manage {me.viewer === "PARENT" ? `${child.name}'s` : "your"} personal information, contacts and documents.</p></div>
        <div className="w-[260px] rounded-lg border border-[#d8e9fb] bg-white px-4 py-2"><p className="text-[12px] font-semibold text-slate-600">Profile Completion <span className="float-right font-extrabold text-[#101b69]">{completion}%</span></p><div className="mt-1 h-2 rounded-full bg-slate-100"><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${completion}%` }} /></div></div>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <Card n={1} title="Overview" sub="Summary of key information at a glance" tint="bg-[#e3efff]" badge="bg-blue-700">
          <div className="flex gap-4">
            <div className="shrink-0 text-center">
              {photo ? <img src={photo} alt="" className="h-[104px] w-[88px] rounded-lg object-cover" /> : <span className="grid h-[104px] w-[88px] place-items-center rounded-lg bg-gradient-to-br from-violet-700 to-blue-600 text-[26px] font-bold text-white">{initials}</span>}
              <label className="mt-2 block cursor-pointer rounded-lg border border-blue-200 px-2 py-1 text-[11px] font-semibold text-blue-700 hover:bg-blue-50">Edit Photo<input type="file" accept="image/png,image/jpeg" className="hidden" onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ""; }} /></label>
            </div>
            <div className="min-w-0 space-y-1"><p className="text-[17px] font-extrabold text-[#101b69]">{s.fullName}</p><span className="inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Active Student</span>
              <p>Student ID: <b>{s.admissionNo ?? "—"}</b></p><p>{s.classLabel}{s.rollNo ? ` · Roll No. ${s.rollNo}` : ""}</p></div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {[["Academic Year", s.yearName], ["Attendance (YTD)", s.attendancePct === null ? null : `${s.attendancePct}%`], ["Class Teacher", s.classTeacher], ["House", p.personal.house], ["Admission Date", s.admissionDate ? pretty(s.admissionDate) : null], ["Profile Completion", `${completion}%`]].map(([k, v]) => (
              <div key={k as string} className="rounded-lg border border-[#e3eefb] p-2.5"><p className="text-[11px] text-slate-500">{k}</p><p className="font-extrabold text-[#101b69]">{v || "—"}</p></div>
            ))}
          </div>
          <div className="mt-3 rounded-lg bg-[#f1f7ff] p-3 text-[12px]"><p className="font-bold text-[#101b69]">Quick Information</p><p className="mt-1">DOB: {s.dob ? pretty(s.dob) : "—"} · Gender: {s.gender ?? "—"} · Blood Group: {p.personal.bloodGroup || "—"}</p><p>Nationality: {p.personal.nationality || "—"} · Mother Tongue: {p.personal.motherTongue || "—"}</p></div>
        </Card>

        <Card n={2} title="Personal Details" sub="Basic personal and contact information" tint="bg-[#e3f7e9]" badge="bg-emerald-600" action={editBar("personal")}>
          <p className="mb-2 text-[12px] font-extrabold text-blue-700">Basic Information</p>
          <div className="mb-4 grid gap-x-4 gap-y-3 sm:grid-cols-2"><Ro label="First name" value={s.firstName} /><Ro label="Last name" value={s.lastName} /><Ro label="Date of birth" value={s.dob ? pretty(s.dob) : null} /><Ro label="Gender" value={s.gender} /></div>
          <SpecForm specs={PERSONAL} values={p.personal} editing={edit === "personal"} draft={draft} setDraft={setDraft} errs={errs} />
          <p className="mt-3 text-[11px] text-slate-500">Name, date of birth, gender and class are kept by the school. Ask the school office to change them.</p>
        </Card>

        <Card n={3} title="Parent / Guardian Details" sub="Information about parents or legal guardians" tint="bg-[#fff0dc]" badge="bg-orange-500" action={<Btn solid onClick={() => { setErrs({}); setGd({ id: null, b: emptyG() }); }}><Plus size={13} />Add</Btn>}>
          {p.guardians.length === 0 ? <p className="text-slate-500">No guardian is on record yet.</p> : <div className="space-y-4">{p.guardians.map((g) => (
            <div key={g.id} className="rounded-lg border border-[#e3eefb] p-3">
              <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><p className="font-extrabold text-[#101b69]">{g.name} {g.primary && <span className="ml-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">Primary Guardian</span>}</p><p className="text-[12px] text-slate-500">{g.relation}</p></div>
                <Btn onClick={() => { setErrs({}); setGd({ id: g.id, b: gOf(g) }); }}><Pencil size={12} />Edit</Btn><button type="button" aria-label="Remove" onClick={() => removeG(g)} className="rounded p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button></div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]"><Ro label="Mobile" value={g.mobile} /><Ro label="E-mail" value={g.email} /><Ro label="Occupation" value={g.occupation} /><Ro label="Organization" value={g.organization} /><Ro label="Work phone" value={g.workPhone} /></div>
              {g.address && <p className="mt-2 rounded border border-[#e3eefb] p-2 text-[12px]"><span className="text-slate-500">Address </span>{g.address}</p>}
              <div className="mt-2 flex flex-wrap gap-1.5"><Check ok={g.pickup} label="Authorized for Pickup" /><Check ok={g.acadNotif} label="Academic Notifications" /><Check ok={g.feeNotif} label="Fee Notifications" /></div>
            </div>))}</div>}
        </Card>
      </div>

      <div className="grid items-start gap-4 xl:grid-cols-3">
        <Card n={4} title="Medical Information" sub="Health information to ensure student safety" tint="bg-[#efe6ff]" badge="bg-violet-700" action={editBar("medical")}>
          {edit !== "medical" && allergyChips.length > 0 && <div className="mb-3 flex flex-wrap gap-1.5">{allergyChips.map((a) => <span key={a} className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">{a}</span>)}</div>}
          <SpecForm specs={MEDICAL} values={p.medical} editing={edit === "medical"} draft={draft} setDraft={setDraft} errs={errs} />
          <p className="mt-3 text-[11px] text-slate-500">Last updated {p.updatedAt ? stamp(p.updatedAt) : "—"}{p.updatedBy ? ` by ${p.updatedBy}` : ""}</p>
        </Card>

        <Card n={5} title="Emergency Contacts" sub="People to contact in case of an emergency" tint="bg-[#ffe3e3]" badge="bg-red-600" action={<Btn solid onClick={() => { setErrs({}); setEm({ id: null, b: emptyE() }); }}><Plus size={13} />Add</Btn>}>
          {p.emergency.length === 0 ? <p className="text-slate-500">No emergency contact has been added yet.</p> : <div className="space-y-4">{p.emergency.map((x) => (
            <div key={x.id} className="rounded-lg border border-[#e3eefb] p-3">
              <div className="flex items-start gap-2"><div className="min-w-0 flex-1"><p className="font-extrabold text-[#101b69]">{x.name} <span className="ml-1 rounded-md bg-rose-50 px-2 py-0.5 text-[10px] font-semibold text-rose-700">Priority {x.priority}</span></p><p className="text-[12px] text-slate-500">{x.relation}</p></div>
                <Btn onClick={() => { setErrs({}); setEm({ id: x.id, b: eOf(x) }); }}><Pencil size={12} />Edit</Btn><button type="button" aria-label="Remove" onClick={() => removeE(x)} className="rounded p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button></div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-[12px]"><Ro label="Mobile" value={x.mobile} /><Ro label="Alternate mobile" value={x.altMobile} /><Ro label="E-mail" value={x.email} /><Ro label="Address" value={x.address} /></div>
              <div className="mt-2 flex flex-wrap gap-1.5"><Check ok={x.pickup} label="Authorized for Pickup" /><Check ok={x.medical} label="Medical Contact" />{x.availability && <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">Available: {x.availability}</span>}</div>
            </div>))}</div>}
        </Card>

        <Card n={6} title="Documents" sub="Important documents related to the student" tint="bg-[#fff4cc]" badge="bg-amber-500" action={<Btn solid onClick={() => { setErrs({}); setDc({ name: "", category: p.categories[0] ?? "Other", expiry: "", file: null }); }}><Upload size={13} />Upload</Btn>}>
          {p.documents.length === 0 ? <p className="text-slate-500">No documents uploaded yet. Upload a PDF, PNG or JPG up to 5 MB; the school office will verify it.</p> : (
            <div className="overflow-x-auto"><table className="w-full min-w-[430px] text-left text-[12px]"><thead className="text-[10px] uppercase text-slate-500"><tr><th className="py-1.5">Document</th><th>Category</th><th>Uploaded</th><th>Expiry</th><th>Status</th><th /></tr></thead>
              <tbody className="divide-y divide-slate-100">{p.documents.map((d) => (
                <tr key={d.id}><td className="py-2 font-bold text-[#101b69]"><FileText size={12} className="mr-1 inline text-blue-600" />{d.name}</td><td>{d.category}</td><td>{pretty(d.uploadedOn)}</td><td>{d.expiry ? pretty(d.expiry) : "—"}</td>
                  <td><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${docChip[d.status]}`}>{d.status.charAt(0) + d.status.slice(1).toLowerCase()}</span></td>
                  <td className="whitespace-nowrap text-right"><button type="button" aria-label="View" title="View / download" onClick={() => api.student.docFile(cid, d.id).then((b) => open(b, d.fileName)).catch((e) => onError(errText(e)))} className="rounded p-1.5 text-blue-600 hover:bg-blue-50"><Eye size={14} /></button>{d.canDelete && <button type="button" aria-label="Remove" onClick={() => removeD(d)} className="rounded p-1.5 text-rose-600 hover:bg-rose-50"><Trash2 size={14} /></button>}</td></tr>
              ))}</tbody></table></div>
          )}
        </Card>
      </div>

      {gd && (
        <Modal title={gd.id ? "Edit guardian" : "Add parent / guardian"} onClose={() => setGd(null)} footer={<><Btn onClick={() => setGd(null)}>Cancel</Btn><Btn solid disabled={busy} onClick={async () => { if (await run(() => (gd.id ? api.student.saveGuardian(cid, gd.id, gd.b) : api.student.addGuardian(cid, gd.b)), "Guardian saved.")) setGd(null); }}>{busy ? "Saving…" : "Save"}</Btn></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Fld label="Full name" req err={errs.name}><input value={gd.b.name} onChange={(e) => gset({ name: e.target.value })} className={inp} /></Fld>
            <Fld label="Relationship" req err={errs.relation}><input value={gd.b.relation} placeholder="Father, Mother, Guardian…" onChange={(e) => gset({ relation: e.target.value })} className={inp} /></Fld>
            <Fld label="Mobile" req err={errs.mobile}><input value={gd.b.mobile} onChange={(e) => gset({ mobile: e.target.value })} className={inp} /></Fld>
            <Fld label="E-mail" err={errs.email}><input value={gd.b.email} onChange={(e) => gset({ email: e.target.value })} className={inp} /></Fld>
            <Fld label="Occupation"><input value={gd.b.occupation} onChange={(e) => gset({ occupation: e.target.value })} className={inp} /></Fld>
            <Fld label="Organization"><input value={gd.b.organization} onChange={(e) => gset({ organization: e.target.value })} className={inp} /></Fld>
            <Fld label="Work phone" err={errs.workPhone}><input value={gd.b.workPhone} onChange={(e) => gset({ workPhone: e.target.value })} className={inp} /></Fld>
          </div>
          <Fld label="Address"><textarea rows={2} value={gd.b.address} onChange={(e) => gset({ address: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d8e9fb] p-2" /></Fld>
          <div className="flex flex-wrap gap-4 font-semibold">
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={gd.b.primary} disabled={p.guardians.length === 0} onChange={(e) => gset({ primary: e.target.checked })} />Primary guardian</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={gd.b.pickup} onChange={(e) => gset({ pickup: e.target.checked })} />Authorized for pickup</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={gd.b.acadNotif} onChange={(e) => gset({ acadNotif: e.target.checked })} />Academic notifications</label>
            <label className="flex items-center gap-1.5"><input type="checkbox" checked={gd.b.feeNotif} onChange={(e) => gset({ feeNotif: e.target.checked })} />Fee notifications</label>
          </div>
          <p className="text-[11px] text-slate-500">The primary guardian's name, mobile and e-mail are also what the school office sees on the student record.</p>
        </Modal>
      )}

      {em && (
        <Modal title={em.id ? "Edit emergency contact" : "Add emergency contact"} onClose={() => setEm(null)} footer={<><Btn onClick={() => setEm(null)}>Cancel</Btn><Btn solid disabled={busy} onClick={async () => { if (await run(() => (em.id ? api.student.saveEmergency(cid, em.id, em.b) : api.student.addEmergency(cid, em.b)), "Contact saved.")) setEm(null); }}>{busy ? "Saving…" : "Save"}</Btn></>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Fld label="Full name" req err={errs.name}><input value={em.b.name} onChange={(e) => eset({ name: e.target.value })} className={inp} /></Fld>
            <Fld label="Relationship" req err={errs.relation}><input value={em.b.relation} onChange={(e) => eset({ relation: e.target.value })} className={inp} /></Fld>
            <Fld label="Priority" req err={errs.priority}><select value={em.b.priority} onChange={(e) => eset({ priority: Number(e.target.value) })} className={inp}>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>Priority {n}</option>)}</select></Fld>
            <Fld label="Mobile" req err={errs.mobile}><input value={em.b.mobile} onChange={(e) => eset({ mobile: e.target.value })} className={inp} /></Fld>
            <Fld label="Alternate mobile" err={errs.altMobile}><input value={em.b.altMobile} onChange={(e) => eset({ altMobile: e.target.value })} className={inp} /></Fld>
            <Fld label="E-mail" err={errs.email}><input value={em.b.email} onChange={(e) => eset({ email: e.target.value })} className={inp} /></Fld>
            <Fld label="Availability"><input value={em.b.availability} placeholder="8:00 AM - 8:00 PM" onChange={(e) => eset({ availability: e.target.value })} className={inp} /></Fld>
          </div>
          <Fld label="Address"><textarea rows={2} value={em.b.address} onChange={(e) => eset({ address: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d8e9fb] p-2" /></Fld>
          <div className="flex gap-4 font-semibold"><label className="flex items-center gap-1.5"><input type="checkbox" checked={em.b.pickup} onChange={(e) => eset({ pickup: e.target.checked })} />Authorized for pickup</label><label className="flex items-center gap-1.5"><input type="checkbox" checked={em.b.medical} onChange={(e) => eset({ medical: e.target.checked })} />Medical contact</label></div>
        </Modal>
      )}

      {dc && (
        <Modal title="Upload document" onClose={() => setDc(null)} footer={<><Btn onClick={() => setDc(null)}>Cancel</Btn><Btn solid disabled={busy} onClick={async () => { if (!dc.file) { setErrs({ file: "Choose a file." }); return; } if (await run(() => api.student.addDoc(cid, dc, dc.file as File), "Uploaded. The school office will verify it.")) setDc(null); }}>{busy ? "Uploading…" : "Upload"}</Btn></>}>
          <Fld label="Document name" req err={errs.name}><input value={dc.name} onChange={(e) => setDc({ ...dc, name: e.target.value })} className={inp} placeholder="Birth Certificate" /></Fld>
          <div className="grid gap-3 sm:grid-cols-2">
            <Fld label="Category" req err={errs.category}><select value={dc.category} onChange={(e) => setDc({ ...dc, category: e.target.value })} className={inp}>{p.categories.map((c) => <option key={c}>{c}</option>)}</select></Fld>
            <Fld label="Expiry date (if any)" err={errs.expiry}><input type="date" value={dc.expiry} onChange={(e) => setDc({ ...dc, expiry: e.target.value })} className={inp} /></Fld>
          </div>
          <Fld label="File (PDF, PNG or JPG, up to 5 MB)" req err={errs.file}><input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => setDc({ ...dc, file: e.target.files?.[0] ?? null })} className="mt-1 block w-full text-[12px]" /></Fld>
        </Modal>
      )}
    </div>
  );
}
export default function StudentProfile() { return <StudentPage title="My Profile" icon={<User size={20} />} bare>{(c) => <Body {...c} />}</StudentPage>; }
