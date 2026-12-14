import { FileText, HelpCircle, ReceiptText, Trophy } from "lucide-react";
import { Soon, StudentPage } from "./StudentShared";

export function StudentFees() { return <StudentPage title="Fees & Payments" icon={<ReceiptText size={20} />}>{() => <Soon what="Fees & Payments" note="Fee statements and online payment are coming in the next release." />}</StudentPage>; }
export function StudentDocuments() { return <StudentPage title="Documents" icon={<FileText size={20} />}>{() => <Soon what="Documents" note="Certificates and school documents are coming in the next release." />}</StudentPage>; }
export function StudentClubs() { return <StudentPage title="Club & Activities" icon={<Trophy size={20} />}>{() => <Soon what="Club & Activities" note="Clubs and activities are coming in the next release." />}</StudentPage>; }
export function StudentHelp() { return <StudentPage title="Help & Support" icon={<HelpCircle size={20} />}>{() => <Soon what="Help & Support" note="For now, use Messages to write to a teacher or contact the school office." />}</StudentPage>; }
