import { useEffect, useState } from "react";
import { Megaphone, Paperclip } from "lucide-react";
import { api } from "../../services/api";
import type { SpAnn, SpAnnDetail } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, card, pretty, saveBlob } from "./StudentShared";
import type { SCtx } from "./StudentShared";

function Body({ cid, onError }: SCtx) {
  const [q, setQ] = useState("");
  const [rows, setRows] = useState<SpAnn[] | null>(null);
  const [open, setOpen] = useState<SpAnnDetail | null>(null);
  useEffect(() => { const t = setTimeout(() => api.student.announcements(cid, q || undefined).then(setRows).catch((e) => onError(errText(e))), 250); return () => clearTimeout(t); }, [cid, q, onError]);
  const read = (a: SpAnn) => api.student.announcement(cid, a.id).then((d) => { setOpen(d); setRows((r) => r && r.map((x) => (x.id === a.id ? { ...x, unread: false } : x))); }).catch((e) => onError(errText(e)));
  const file = (a: SpAnn) => { if (a.fileId) api.student.file(cid, a.fileId).then((b) => saveBlob(b, a.fileName ?? "attachment")).catch((e) => onError(errText(e))); };
  return (
    <div className="grid gap-4 text-[13px] xl:grid-cols-[1fr_1.1fr]">
      <div className={card}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search announcements…" className="mb-3 h-9 w-full rounded-lg border border-[#d8e9fb] px-3" />
        {!rows ? <p className="text-slate-500">Loading…</p> : rows.length === 0 ? <p className="text-slate-500">No announcements.</p> : (
          <ul className="divide-y divide-slate-100">{rows.map((a) => (
            <li key={a.id}><button type="button" onClick={() => read(a)} className={`w-full px-2 py-3 text-left hover:bg-blue-50/40 ${open?.row.id === a.id ? "bg-blue-50/60" : ""}`}>
              <span className="flex items-center gap-2 font-bold text-[#101b69]">{a.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />}<span className="truncate">{a.title}</span>{a.fileId && <Paperclip size={12} className="text-slate-400" />}</span>
              <span className="block truncate text-slate-600">{a.excerpt}</span>
              <span className="text-[11px] text-slate-500">{pretty(a.date)} · {a.by}{a.category ? ` · ${a.category}` : ""}</span>
            </button></li>
          ))}</ul>
        )}
      </div>
      <div className={card}>
        {!open ? <p className="text-slate-500">Pick an announcement to read it.</p> : (
          <>
            <h2 className="text-[16px] font-extrabold text-[#101b69]">{open.row.title}</h2>
            <p className="mb-3 text-[12px] text-slate-500">{pretty(open.row.date)} · {open.row.by}{open.row.category ? ` · ${open.row.category}` : ""}</p>
            <p className="whitespace-pre-wrap leading-relaxed">{open.body}</p>
            {open.row.fileId && <button type="button" onClick={() => file(open.row)} className="mt-4 flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 font-semibold text-blue-700 hover:bg-blue-50"><Paperclip size={14} />{open.row.fileName ?? "Download attachment"}</button>}
          </>
        )}
      </div>
    </div>
  );
}
export default function StudentAnnouncements() { return <StudentPage title="Announcements" icon={<Megaphone size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
