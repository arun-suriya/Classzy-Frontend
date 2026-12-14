import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../../services/api";
import type { SpChild, SpMe } from "../../services/api";
import { Notice } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import StudentLayout from "./StudentLayout";

export type SCtx = { me: SpMe; child: SpChild; cid: number; flash: (m: string) => void; onError: (m: string) => void };

export const card = "rounded-xl border border-[#d8e9fb] bg-white p-5";
export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const monthOf = (d: Date) => iso(d).slice(0, 7);
export const pretty = (s: string | null | undefined) => (s ? new Date(`${s.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const prettyShort = (s: string) => new Date(`${s.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
export const pctTone = (v: number | null | undefined, min = 75) => (v === null || v === undefined ? "text-slate-500" : v < min ? "font-bold text-rose-600" : "font-semibold text-emerald-700");
export const statusChip: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-700", OVERDUE: "bg-rose-50 text-rose-700", SUBMITTED: "bg-blue-50 text-blue-700", GRADED: "bg-emerald-50 text-emerald-700",
  APPROVED: "bg-emerald-50 text-emerald-700", REJECTED: "bg-rose-50 text-rose-700", CANCELLED: "bg-slate-100 text-slate-600",
  COMPLETED: "bg-emerald-50 text-emerald-700", ONGOING: "bg-blue-50 text-blue-700", UPCOMING: "bg-slate-100 text-slate-600",
  PRESENT: "bg-emerald-50 text-emerald-700", ABSENT: "bg-rose-50 text-rose-700", LATE: "bg-amber-50 text-amber-700", ON_LEAVE: "bg-violet-50 text-violet-700",
};
export const Chip = ({ s, label }: { s: string; label?: string }) => <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${statusChip[s] ?? "bg-slate-100 text-slate-600"}`}>{label ?? s.charAt(0) + s.slice(1).toLowerCase().replace("_", " ")}</span>;

export function Soon({ what, note }: { what: string; note?: string }) {
  return <div className="rounded-lg border border-dashed border-[#cfe0f6] bg-[#f8fbff] px-6 py-10 text-center text-[13px] text-slate-600"><p className="font-bold text-[#101b69]">{what}</p><p className="mt-1">{note ?? "This part isn't available yet."}</p></div>;
}

export function TabBar<T extends string>({ tabs, active, onPick }: { tabs: readonly T[]; active: T; onPick: (t: T) => void }) {
  return (
    <div className={`grid gap-3 ${tabs.length === 3 ? "sm:grid-cols-3" : tabs.length === 5 ? "grid-cols-2 lg:grid-cols-5" : "sm:grid-cols-2 xl:grid-cols-4"}`}>
      {tabs.map((t) => <button key={t} type="button" onClick={() => onPick(t)} className={`rounded-lg border px-3 py-2.5 text-[13px] font-semibold transition ${active === t ? "border-blue-400 bg-blue-50 text-blue-700 shadow-[0_2px_0_0_#60a5fa]" : "border-[#d8e9fb] bg-white text-[#17245e] hover:bg-blue-50/50"}`}>{t}</button>)}
    </div>
  );
}

const KEY = "classzy.student.child";

/** Page frame for every student / parent screen: loads who is signed in, remembers the chosen child, shows errors. */
export function StudentPage({ title, icon, children, bare = false }: { title: string; icon: ReactNode; children: (c: SCtx) => ReactNode; bare?: boolean }) {
  const [me, setMe] = useState<SpMe | null>(null);
  const [cid, setCid] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const onError = useCallback((m: string) => { setError(m); setNotice(""); }, []);
  const flash = useCallback((m: string) => { setNotice(m); setError(""); setTimeout(() => setNotice(""), 6000); }, []);
  useEffect(() => {
    api.student.me().then((m) => {
      setMe(m);
      let saved: number | null = null;
      try { saved = Number(sessionStorage.getItem(KEY)) || null; } catch { /* storage unavailable */ }
      setCid(m.children.find((c) => c.id === saved)?.id ?? m.children[0]?.id ?? null);
    }).catch((e) => setError(errText(e)));
  }, []);
  const pick = (id: number) => { setCid(id); try { sessionStorage.setItem(KEY, String(id)); } catch { /* ignore */ } };
  const child = me && cid !== null ? me.children.find((c) => c.id === cid) ?? null : null;
  return (
    <StudentLayout me={me} childId={cid} onPick={pick}>
      <div className="space-y-4">
        {title && !bare && <h1 className="flex items-center gap-2 text-[22px] font-extrabold tracking-[-0.3px] text-[#101b69]"><span className="text-blue-600">{icon}</span>{title}</h1>}
        {error && <Notice tone="error">{error}</Notice>}
        {notice && <Notice tone="info">{notice}</Notice>}
        {!me && !error && <p className="text-[13px] text-slate-500">Loading…</p>}
        {me && !me.linked && <Notice tone="info">Your login isn't linked to a student record yet. Ask the school office to link your login e-mail to the student profile.</Notice>}
        {me && child && cid !== null && children({ me, child, cid, flash, onError })}
      </div>
    </StudentLayout>
  );
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export function stamp(s: string) {
  const d = new Date(s);
  return `${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}, ${d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase()}`;
}
