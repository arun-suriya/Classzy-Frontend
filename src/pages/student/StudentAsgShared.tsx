import type { ReactNode } from "react";
import { X } from "lucide-react";
import type { SgItem } from "../../services/api";

export const STATUS: Record<string, { label: string; cls: string }> = {
  PENDING: { label: "Pending", cls: "bg-orange-100 text-orange-700" },
  OVERDUE: { label: "Overdue", cls: "bg-rose-100 text-rose-700" },
  DRAFT: { label: "Draft", cls: "bg-slate-100 text-slate-600" },
  SUBMITTED: { label: "Submitted", cls: "bg-emerald-100 text-emerald-700" },
  GRADED: { label: "Graded", cls: "bg-violet-100 text-violet-700" },
};
export const TYPE_CLS: Record<string, string> = { Homework: "bg-sky-100 text-sky-700", Project: "bg-violet-100 text-violet-700", Assignment: "bg-emerald-100 text-emerald-700", Quiz: "bg-orange-100 text-orange-700" };
export const AsgStatus = ({ s, big }: { s: string; big?: boolean }) => { const x = STATUS[s] ?? { label: s, cls: "bg-slate-100 text-slate-600" }; return <span className={`inline-block rounded-md font-semibold ${big ? "px-4 py-1.5 text-[13px]" : "px-2.5 py-0.5 text-[12px]"} ${x.cls}`}>{x.label}</span>; };
export const TypeChip = ({ t }: { t: string }) => <span className={`inline-block rounded px-2 py-0.5 text-[12px] font-medium ${TYPE_CLS[t] ?? "bg-slate-100 text-slate-600"}`}>{t}</span>;
export const kb = (n: number) => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
export const dueIn = (due: string) => { const t = new Date(); t.setHours(0, 0, 0, 0); const n = Math.round((new Date(`${due}T00:00:00`).getTime() - t.getTime()) / 86400000); return n === 0 ? "Due Today" : n === 1 ? "Due Tomorrow" : n > 1 ? `Due in ${n} days` : `${-n} day${n === -1 ? "" : "s"} overdue`; };
export const dueTone = (due: string) => { const t = new Date(); t.setHours(0, 0, 0, 0); const n = Math.round((new Date(`${due}T00:00:00`).getTime() - t.getTime()) / 86400000); return n < 0 ? "bg-rose-100 text-rose-700" : n <= 1 ? "bg-rose-50 text-rose-600" : "bg-orange-50 text-orange-600"; };
export const longDate = (s: string | null) => (s ? new Date(`${s.slice(0, 10)}T00:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const weekday = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString("en-IN", { weekday: "long" });

export function Drawer({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40" onClick={onClose}>
      <div className="h-full w-full max-w-[640px] overflow-y-auto bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between"><h2 className="text-[17px] font-extrabold text-[#101b69]">{title}</h2><button type="button" aria-label="Close" onClick={onClose} className="rounded p-1.5 hover:bg-slate-100"><X size={18} /></button></div>
        {children}
      </div>
    </div>
  );
}
export const itemKey = (i: Pick<SgItem, "kind" | "id">) => `${i.kind}${i.id}`;
