import { useCallback, useEffect, useState } from "react";
import { Copy, KeyRound, Power, UserPlus } from "lucide-react";
import { api } from "../../services/api";
import type { AcIssued, AcLoginRow, AcSlot } from "../../services/api";
import { Field, Notice, OutlineButton, PrimaryButton, controlClass } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import { FieldErr, fieldErrs } from "./DeskShared";
import { Modal } from "./SchoolUi";

const TONE: Record<string, string> = { ACTIVE: "bg-emerald-100 text-emerald-700", DISABLED: "bg-slate-200 text-slate-600", NONE: "bg-amber-50 text-amber-700" };
const TEXT: Record<string, string> = { ACTIVE: "Login active", DISABLED: "Login disabled", NONE: "No login" };
const ROLE_LABEL: Record<string, string> = { LIBRARIAN: "Librarian", TRANSPORT_STAFF: "Transport staff", ACCOUNTANT: "Accountant" };

export const LoginBadge = ({ state, prefix }: { state: string | null | undefined; prefix?: string }) =>
  state ? <span className={`inline-block whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-semibold ${TONE[state] ?? TONE.NONE}`}>{prefix ? `${prefix}: ` : ""}{TEXT[state] ?? state}</span> : null;

/** Login state of every person of a kind in this school, for the "Login" column of the lists. */
export function useLoginStates(kind: "staff" | "student", onError: (m: string) => void) {
  const [rows, setRows] = useState<Record<number, AcLoginRow>>({});
  const reload = useCallback(() => {
    api.schoolAccess.states(kind).then((r) => setRows(Object.fromEntries(r.map((x) => [x.id, x])))).catch((e) => onError(errText(e)));
  }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(reload, [reload]);
  return { rows, reload };
}

function Credentials({ issued, onDone }: { issued: AcIssued; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const pw = issued.temporaryPassword;
  const email = issued.slot.email ?? "";
  const text = `Sign-in e-mail: ${email}\nTemporary password: ${pw ?? ""}`;
  const copy = async () => { try { await navigator.clipboard.writeText(text); setCopied(true); } catch { setCopied(false); } };
  return (
    <div className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-[13px]">
      <p className="font-bold text-emerald-800">{issued.slot.label} {issued.reused ? "linked" : pw ? "ready" : "updated"} for {issued.slot.person}</p>
      {issued.reused && <p className="text-emerald-800">This e-mail already belongs to a parent account in your school (a sibling), so the child was linked to it. Their existing password still works.</p>}
      {pw && (
        <>
          <dl className="grid grid-cols-[130px_1fr] gap-y-1"><dt className="text-slate-600">Sign-in e-mail</dt><dd className="font-semibold">{email}</dd><dt className="text-slate-600">Temporary password</dt><dd className="select-all font-mono font-bold">{pw}</dd></dl>
          <p className="text-[11px] text-slate-600">This password is shown only once. Share it securely and ask them to change it after signing in. Nothing is e-mailed automatically.</p>
          <div className="flex gap-2"><OutlineButton type="button" onClick={() => void copy()}><Copy size={14} />{copied ? "Copied" : "Copy details"}</OutlineButton></div>
        </>
      )}
      <div className="flex justify-end"><PrimaryButton type="button" onClick={onDone}>Done</PrimaryButton></div>
    </div>
  );
}

function SlotCard({ s, id, onChanged, onError, onIssued }: { s: AcSlot; id: number; onChanged: () => void; onError: (m: string) => void; onIssued: (i: AcIssued) => void }) {
  const [email, setEmail] = useState(s.suggestedEmail ?? "");
  const [role, setRole] = useState("");
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<void>) => { setBusy(true); setErrs({}); try { await fn(); } catch (e) { const fe = fieldErrs(e); if (fe) setErrs(fe); else onError(errText(e)); } finally { setBusy(false); } };
  return (
    <div className="space-y-3 rounded-lg border border-[#d8e9fb] p-4">
      <div className="flex flex-wrap items-center justify-between gap-2"><div><p className="text-[14px] font-extrabold text-[#101b69]">{s.label}</p><p className="text-[12px] text-slate-500">{s.person}</p></div><LoginBadge state={s.state} /></div>
      {s.state === "NONE" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Sign-in e-mail" required><input type="email" value={email} maxLength={200} onChange={(e) => setEmail(e.target.value)} className={controlClass} /><FieldErr errs={errs} k="email" /></Field>
          {s.roleOptions.length > 0 && <Field label="Role" required><select value={role} onChange={(e) => setRole(e.target.value)} className={controlClass}><option value="">Select role</option>{s.roleOptions.map((r) => <option key={r} value={r}>{ROLE_LABEL[r] ?? r}</option>)}</select><FieldErr errs={errs} k="roleCode" /></Field>}
          <div className="flex items-end sm:col-span-2 sm:justify-end"><PrimaryButton type="button" disabled={busy} onClick={() => void run(async () => { const r = await api.schoolAccess.create(s.slot, id, { email, roleCode: role }); onIssued(r); onChanged(); })}><UserPlus size={14} />{busy ? "Creating…" : "Create login"}</PrimaryButton></div>
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-[13px]"><span className="text-slate-500">Sign-in e-mail: </span><span className="font-semibold">{s.email}</span></p>
          {s.sharedChildren > 1 && <p className="text-[11px] text-slate-500">This parent account is shared by {s.sharedChildren} children, so disabling it affects all of them.</p>}
          <div className="flex flex-wrap gap-2">
            <OutlineButton type="button" disabled={busy} onClick={() => { if (window.confirm(`Reset the password for ${s.person}? The old password stops working.`)) void run(async () => { onIssued(await api.schoolAccess.reset(s.slot, id)); }); }}><KeyRound size={14} />Reset password</OutlineButton>
            <OutlineButton type="button" disabled={busy} onClick={() => { if (s.state === "DISABLED" || window.confirm(`Disable the login for ${s.person}? They won't be able to sign in until you enable it again.`)) void run(async () => { await api.schoolAccess.setActive(s.slot, id, s.state === "DISABLED"); onChanged(); }); }}><Power size={14} />{s.state === "DISABLED" ? "Enable login" : "Disable login"}</OutlineButton>
          </div>
        </div>
      )}
      {s.note && <p className="text-[11px] text-slate-500">{s.note}</p>}
    </div>
  );
}

/** Create / reset / disable the sign-in account(s) of one staff member, or of one student and their parent. */
export function AccessDialog({ kind, id, title, onClose, onChanged }: { kind: "staff" | "student"; id: number; title: string; onClose: () => void; onChanged: () => void }) {
  const [slots, setSlots] = useState<AcSlot[] | null>(null);
  const [error, setError] = useState("");
  const [issued, setIssued] = useState<AcIssued | null>(null);
  const load = useCallback(() => { api.schoolAccess.slots(kind, id).then(setSlots).catch((e) => setError(errText(e))); }, [kind, id]);
  useEffect(load, [load]);
  const changed = () => { load(); onChanged(); };
  return (
    <Modal title={title} wide onClose={onClose}>
      {error && <Notice tone="error">{error}</Notice>}
      {issued && <Credentials issued={issued} onDone={() => setIssued(null)} />}
      {!slots ? <p className="text-[13px] text-slate-500">Loading…</p> : (
        <div className="space-y-3">{slots.map((s) => <SlotCard key={`${s.slot}-${s.state}-${s.userId ?? 0}`} s={s} id={id} onChanged={changed} onError={setError} onIssued={(i) => { setError(""); setIssued(i); }} />)}</div>
      )}
      <p className="text-[11px] text-slate-500">Accounts appear in Super Admin &gt; Users. Only teacher accounts can sign in today; student, parent and other staff portals aren't available yet.</p>
    </Modal>
  );
}
