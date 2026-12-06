import { BookOpen, Settings, UsersRound } from "lucide-react";
import { Soon, TeacherPage, card } from "./TeacherShared";

export function TeacherResources() { return <TeacherPage title="Learning Resources" icon={<BookOpen size={26} />} needsLink={false}>{() => <div className={card}><Soon what="Learning Resources" /></div>}</TeacherPage>; }
export function TeacherMeetings() { return <TeacherPage title="Parent Meetings" icon={<UsersRound size={26} />} needsLink={false}>{() => <div className={card}><Soon what="Parent Meetings" /></div>}</TeacherPage>; }
export function TeacherSettings() { return <TeacherPage title="Settings" icon={<Settings size={26} />} needsLink={false}>{() => <div className={card}><Soon what="Teacher Settings" /></div>}</TeacherPage>; }
