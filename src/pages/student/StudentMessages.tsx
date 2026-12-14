import { useCallback, useEffect, useState } from "react";
import { MessageSquare } from "lucide-react";
import { ApiError, api } from "../../services/api";
import type { SpMsg, SpTeacher } from "../../services/api";
import { errText } from "../super-admin/SettingsShared";
import { StudentPage, TabBar, card, stamp } from "./StudentShared";
import type { SCtx } from "./StudentShared";

const TABS = ["Inbox", "Sent", "New message"] as const;

function Body({ cid, flash, onError }: SCtx) {
  const [tab, setTab] = useState<(typeof TABS)[number]>("Inbox");
  const [rows, setRows] = useState<SpMsg[] | null>(null);
  const [open, setOpen] = useState<{ row: SpMsg; body: string } | null>(null);
  const [teachers, setTeachers] = useState<SpTeacher[]>([]);
  const [f, setF] = useState({ teacherId: "", subject: "", body: "" });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const load = useCallback(() => { if (tab !== "New message") api.student.messages(cid, tab === "Sent" ? "SENT" : "INBOX").then(setRows).catch((e) => onError(errText(e))); }, [cid, tab, onError]);
  useEffect(() => { setOpen(null); setRows(null); load(); }, [load]);
  useEffect(() => { api.student.teachers(cid).then(setTeachers).catch((e) => onError(errText(e))); }, [cid, onError]);
  const read = (m: SpMsg) => api.student.message(cid, m.id).then((d) => { setOpen(d); setRows((r) => r && r.map((x) => (x.id === m.id ? { ...x, unread: false } : x))); }).catch((e) => onError(errText(e)));
  const send = async () => {
    setErrs({});
    try { await api.student.send(cid, { teacherId: f.teacherId ? Number(f.teacherId) : null, subject: f.subject, body: f.body }); setF({ teacherId: "", subject: "", body: "" }); flash("Message sent."); setTab("Sent"); }
    catch (e) { if (e instanceof ApiError && e.fieldErrors && Object.keys(e.fieldErrors).length) setErrs(e.fieldErrors as Record<string, string>); else onError(errText(e)); }
  };
  const err = (k: string) => errs[k] && <span className="mt-0.5 block text-[11px] font-semibold text-rose-600">{errs[k]}</span>;
  return (
    <div className="space-y-4 text-[13px]">
      <TabBar tabs={TABS} active={tab} onPick={setTab} />
      {tab === "New message" ? (
        <div className={`${card} max-w-xl space-y-3`}>
          <label className="block font-semibold">To<select value={f.teacherId} onChange={(e) => setF({ ...f, teacherId: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#d8e9fb] px-2"><option value="">Choose a teacher…</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}{t.classTeacher ? " (class teacher)" : t.subjects ? ` – ${t.subjects}` : ""}</option>)}</select>{err("teacherId")}</label>
          <label className="block font-semibold">Subject<input value={f.subject} maxLength={200} onChange={(e) => setF({ ...f, subject: e.target.value })} className="mt-1 h-9 w-full rounded-lg border border-[#d8e9fb] px-2" />{err("subject")}</label>
          <label className="block font-semibold">Message<textarea rows={6} maxLength={2000} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} className="mt-1 w-full rounded-lg border border-[#d8e9fb] p-2" />{err("body")}</label>
          <button type="button" onClick={send} className="rounded-lg bg-[#0875fb] px-5 py-2.5 font-semibold text-white">Send</button>
        </div>
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1fr_1.1fr]">
          <div className={card}>
            {!rows ? <p className="text-slate-500">Loading…</p> : rows.length === 0 ? <p className="text-slate-500">{tab === "Inbox" ? "No messages from teachers yet." : "You haven't sent any messages."}</p> : (
              <ul className="divide-y divide-slate-100">{rows.map((m) => <li key={m.id}><button type="button" onClick={() => read(m)} className={`w-full px-2 py-3 text-left hover:bg-blue-50/40 ${open?.row.id === m.id ? "bg-blue-50/60" : ""}`}>
                <span className="flex items-center gap-2 font-bold text-[#101b69]">{m.unread && <span className="h-2 w-2 shrink-0 rounded-full bg-rose-500" />}<span className="truncate">{m.subject}</span></span>
                <span className="block truncate text-slate-600">{m.excerpt}</span><span className="text-[11px] text-slate-500">{tab === "Sent" ? "To " : "From "}{m.who} · {stamp(m.at)}</span></button></li>)}</ul>
            )}
          </div>
          <div className={card}>
            {!open ? <p className="text-slate-500">Pick a message to read it.</p> : <><h2 className="text-[16px] font-extrabold text-[#101b69]">{open.row.subject}</h2><p className="mb-3 text-[12px] text-slate-500">{open.row.direction === "IN" ? "To" : "From"} {open.row.who} · {stamp(open.row.at)}</p><p className="whitespace-pre-wrap leading-relaxed">{open.body}</p></>}
          </div>
        </div>
      )}
    </div>
  );
}
export default function StudentMessages() { return <StudentPage title="Messages" icon={<MessageSquare size={20} />}>{(c) => <Body {...c} />}</StudentPage>; }
