import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { api } from "../../services/api";
import type { TcOptions } from "../../services/api";
import { Notice } from "../super-admin/AcademicShared";
import { errText } from "../super-admin/SettingsShared";
import TeacherLayout from "./TeacherLayout";

export type TCtx = { opts: TcOptions; flash: (m: string) => void; onError: (m: string) => void };

export const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const pctText = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v}%`);
export const toneFor = (v: number | null | undefined, min = 75) => (v === null || v === undefined ? "text-slate-500" : v < min ? "font-bold text-rose-600" : "font-semibold text-emerald-700");

/**
 * Page frame for every teacher screen: heading, error / notice banners, and a gentle message when the login
 * isn't linked to a staff record yet (nothing else in the portal can work until it is).
 */
export function TeacherPage({ title, icon, children, needsLink = true }: { title: string; icon: ReactNode; children: (c: TCtx) => ReactNode; needsLink?: boolean }) {
  const [opts, setOpts] = useState<TcOptions | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const onError = useCallback((m: string) => { setError(m); setNotice(""); }, []);
  const flash = useCallback((m: string) => { setNotice(m); setError(""); setTimeout(() => setNotice(""), 6000); }, []);
  useEffect(() => { api.teacher.options().then(setOpts).catch((e) => setError(errText(e))); }, []);
  return (
    <TeacherLayout schoolName={opts?.schoolName} role={opts?.designation}>
      <div className="space-y-4">
        {title && <h1 className="flex items-center gap-2 text-[22px] font-extrabold tracking-[-0.3px] text-[#101b69]"><span className="text-blue-600">{icon}</span>{title}</h1>}
        {error && <Notice tone="error">{error}</Notice>}
        {notice && <Notice tone="info">{notice}</Notice>}
        {!opts && !error && <p className="text-[13px] text-slate-500">Loading…</p>}
        {opts && !opts.linked && needsLink && <Notice tone="info">Your login isn't linked to a staff record yet, so there are no classes to show. Ask your school administrator to add your login e-mail to your staff profile.</Notice>}
        {opts && (opts.linked || !needsLink) && children({ opts, flash, onError })}
      </div>
    </TeacherLayout>
  );
}

export function Soon({ what }: { what: string }) {
  return <div className="rounded-lg border border-dashed border-[#cfe0f6] bg-[#f8fbff] px-6 py-10 text-center text-[13px] text-slate-600"><p className="font-bold text-[#101b69]">{what}</p><p className="mt-1">This part isn't available yet.</p></div>;
}

export const card = "rounded-xl border border-[#d8e9fb] bg-white p-5";

/** The tab bar used on teacher pages: separate cards, the active one tinted blue with an underline. */
export function TabBar<T extends string>({ tabs, active, onPick }: { tabs: readonly T[]; active: T; onPick: (t: T) => void }) {
  return (
    <div className={`grid gap-3 ${tabs.length === 3 ? "sm:grid-cols-3" : tabs.length === 5 ? "sm:grid-cols-3 xl:grid-cols-5" : "sm:grid-cols-2 xl:grid-cols-4"}`}>
      {tabs.map((t) => <button key={t} type="button" onClick={() => onPick(t)} className={`rounded-lg border px-3 py-2.5 text-[13px] font-semibold transition ${active === t ? "border-blue-400 bg-blue-50 text-blue-700 shadow-[0_2px_0_0_#60a5fa]" : "border-[#d8e9fb] bg-white text-[#17245e] hover:bg-blue-50/50"}`}>{t}</button>)}
    </div>
  );
}

/** Saves a downloaded file through the browser. */
export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

/** "Today, 10:24 AM" / "Yesterday, 04:30 PM" / "12 Nov 2026, 09:05 AM" */
export function stamp(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  const t = d.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true }).toUpperCase();
  const day = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((day(new Date()) - day(d)) / 86400000);
  if (diff === 0) return `Today, ${t}`;
  if (diff === 1) return `Yesterday, ${t}`;
  return `${d.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}, ${t}`;
}
