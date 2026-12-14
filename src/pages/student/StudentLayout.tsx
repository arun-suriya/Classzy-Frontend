import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, CalendarDays, ChevronDown, Clock3, FileText, GraduationCap, HelpCircle, House, LogOut, Megaphone, Menu, MessageSquare, Palette, ReceiptText, Trophy, User, BookOpen, BookOpenCheck, ClipboardList, X } from "lucide-react";
import { api, session } from "../../services/api";
import type { SpMe } from "../../services/api";

const items = [
  { label: "Home", path: "/student", icon: House },
  { label: "My Profile", path: "/student/profile", icon: User },
  { label: "Academics", path: "/student/academics", icon: BookOpen },
  { label: "Timetable", path: "/student/timetable", icon: CalendarDays },
  { label: "Attendance", path: "/student/attendance", icon: Clock3 },
  { label: "Assignments", path: "/student/assignments", icon: BookOpenCheck },
  { label: "Exams & Results", path: "/student/results", icon: ClipboardList },
  { label: "Fees & Payments", path: "/student/fees", icon: ReceiptText },
  { label: "Leave Application", path: "/student/leave", icon: Palette },
  { label: "Club & Activities", path: "/student/clubs", icon: Trophy },
  { label: "Announcements", path: "/student/announcements", icon: Megaphone },
  { label: "Documents", path: "/student/documents", icon: FileText },
  { label: "Messages", path: "/student/messages", icon: MessageSquare },
  { label: "Help & Support", path: "/student/help", icon: HelpCircle },
] as const;
const ttItems = [["Overview", "/student/timetable"], ["Subjects", "/student/timetable/subjects"], ["Timetable", "/student/timetable/full"], ["Homework Calendar", "/student/timetable/homework"], ["Exam Schedule", "/student/timetable/exams"], ["Calendar", "/student/calendar"]] as const;

/** Shell for every Student / Parent Portal page. Parents with more than one child get a child switcher in the top bar. */
export default function StudentLayout({ children, me, childId, onPick }: { children: ReactNode; me: SpMe | null; childId: number | null; onPick: (id: number) => void }) {
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const [ttOpen, setTt] = useState(false);
  const user = session.user();
  const instId = session.institutionId();
  const [logoFailed, setLogoFailed] = useState(false);
  const [alerts, setAlerts] = useState(0);
  useEffect(() => { if (me?.linked && childId !== null) api.student.alerts(childId).then((x) => setAlerts(x.total)).catch(() => undefined); }, [pathname, me, childId]);
  const display = user?.fullName ?? "Student";
  const initials = display.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "S";
  const parent = me?.viewer === "PARENT";
  const signOut = () => { api.auth.logout(); nav("/login", { replace: true }); };
  const go = (p: string) => { setOpen(false); if (p !== pathname) nav(p); };

  const sidebar = (
    <nav className="flex-1 space-y-1 overflow-y-auto px-2 py-2">
      {items.map(({ label, path, icon: Icon }) => {
        const active = path === "/student" ? pathname === "/student" : pathname.startsWith(path);
        if (path === "/student/timetable") {
          const group = pathname.startsWith("/student/timetable") || pathname.startsWith("/student/calendar");
          return (
            <div key={path}>
              <button type="button" onClick={() => { setTt(!ttOpen); if (!group) go(path); }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition ${group ? "bg-[#0875fb] text-white shadow-sm" : "text-[#17245e] hover:bg-blue-50"}`}>
                <Icon size={18} /><span className="flex-1">{label}</span><ChevronDown size={15} className={ttOpen || group ? "rotate-180" : ""} />
              </button>
              {(ttOpen || group) && (
                <div className="ml-4 mt-1 space-y-0.5 border-l border-blue-100 pl-2">
                  {ttItems.map(([l, p]) => {
                    const on = p === "/student/timetable" ? pathname === p : pathname.startsWith(p);
                    return <button key={p} type="button" onClick={() => go(p)} className={`block w-full rounded-md px-3 py-2 text-left text-[12.5px] font-medium ${on ? "bg-blue-50 text-blue-700" : "text-[#17245e] hover:bg-blue-50"}`}>{l}</button>;
                  })}
                </div>
              )}
            </div>
          );
        }
        return (
          <button key={path} type="button" onClick={() => go(path)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-[13px] font-medium transition ${active ? "bg-[#0875fb] text-white shadow-sm" : "text-[#17245e] hover:bg-blue-50"}`}>
            <Icon size={18} />{label}
          </button>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen bg-[#f2f7ff] text-[#17245e]">
      <header className="sticky top-0 z-40 print:hidden flex h-16 items-center gap-3 border-b border-blue-100 bg-white/95 px-3 backdrop-blur sm:px-5">
        <button type="button" className="rounded-lg p-2 hover:bg-blue-50 lg:hidden" aria-label="Open navigation" onClick={() => setOpen(true)}><Menu size={20} /></button>
        <div className="flex w-[230px] shrink-0 items-center gap-2.5">
          {instId && !logoFailed ? <img src={api.institutions.imageUrl(instId, "logo")} alt="" onError={() => setLogoFailed(true)} className="h-9 w-9 rounded object-contain" /> : <span className="grid h-9 w-9 place-items-center rounded bg-blue-600 text-white"><GraduationCap size={20} /></span>}
          <span className="min-w-0 leading-tight"><span className="block truncate text-[15px] font-extrabold text-[#101b69]">{me?.schoolName ?? "Student Portal"}</span><span className="block truncate text-[10px] text-slate-500">{parent ? "Parent Portal" : "Student Portal"}</span></span>
        </div>
        {me && me.children.length > 1 && (
          <label className="hidden items-center gap-2 text-[12px] font-semibold text-slate-600 md:flex">Child
            <select value={childId ?? ""} onChange={(e) => onPick(Number(e.target.value))} className="h-9 rounded-lg border border-blue-100 bg-white px-2 text-[12px] font-semibold text-[#101b69] outline-none">
              {me.children.map((c) => <option key={c.id} value={c.id}>{c.name}{c.className ? ` · ${c.className}` : ""}</option>)}
            </select>
          </label>
        )}
        <div className="relative ml-auto flex items-center gap-2 sm:gap-3">
          <button type="button" onClick={() => nav("/student/announcements")} className="relative rounded-lg p-2 hover:bg-blue-50" aria-label={alerts > 0 ? `${alerts} new` : "Announcements"} title={alerts > 0 ? `${alerts} new` : "Announcements"}><Bell size={20} />{alerts > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">{alerts > 9 ? "9+" : alerts}</span>}</button>
          <button type="button" onClick={() => setMenu(!menu)} className="flex items-center gap-2 rounded-xl px-1.5 py-1 hover:bg-blue-50">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-violet-700 to-blue-600 text-[12px] font-bold text-white">{initials}</span>
            <span className="hidden text-left leading-tight sm:block"><span className="block text-[12px] font-bold text-[#101b59]">{display}</span><span className="block text-[10px] text-slate-500">{parent ? "Parent" : "Student"}</span></span>
            <ChevronDown size={15} className="hidden sm:block" />
          </button>
          {menu && (
            <div className="absolute right-0 top-12 z-50 w-48 rounded-xl border border-blue-100 bg-white p-2 shadow-xl">
              <div className="px-3 py-2"><p className="truncate text-[11px] font-bold">{display}</p>{user && <p className="truncate text-[10px] text-slate-500">{user.email}</p>}</div>
              <button type="button" onClick={signOut} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"><LogOut size={14} />Sign out</button>
            </div>
          )}
        </div>
      </header>
      <div className="flex">
        <aside className="sticky top-16 print:hidden hidden h-[calc(100vh-4rem)] w-[230px] shrink-0 flex-col border-r border-blue-100 bg-white lg:flex">{sidebar}</aside>
        {open && (
          <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-slate-900/40" onClick={() => setOpen(false)} />
            <aside className="relative flex h-full w-[250px] flex-col bg-white"><button type="button" className="absolute right-2 top-2 rounded-lg p-2 hover:bg-slate-100" aria-label="Close navigation" onClick={() => setOpen(false)}><X size={18} /></button><div className="h-10" />{sidebar}</aside></div>
        )}
        <main className="min-w-0 flex-1 p-4 sm:p-5">{children}</main>
      </div>
    </div>
  );
}
