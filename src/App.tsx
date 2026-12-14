import { BrowserRouter, Routes, Route } from "react-router-dom";
import Login from "./pages/Login";
import SuperAdminDashboard from "./pages/super-admin/SuperAdminDashboard";
import AddInstitution from "./pages/super-admin/AddInstitution";
import AcademicYear from "./pages/super-admin/AcademicYear";
import TermsGrading from "./pages/super-admin/TermsGrading";
import Subjects from "./pages/super-admin/Subjects";
import ClassesSections from "./pages/super-admin/ClassesSections";
import PromotionProgression from "./pages/super-admin/PromotionProgression";
import ProtectedRoute from "../src/routes/ProtectedRoute";
import AllInstitutions from "./pages/super-admin/AllInstitutions";
import Subscriptions from "./pages/super-admin/Subscriptions";
import ActivityLogs from "./pages/super-admin/ActivityLogs";
import PlatformUsers from "./pages/super-admin/PlatformUsers";
import InstitutionTypes from "./pages/super-admin/InstitutionTypes";
import Branches from "./pages/super-admin/Branches";
import GeneralSettings from "./pages/super-admin/GeneralSettings";
import AttendanceSettings from "./pages/super-admin/AttendanceSettings";
import ExamGradingSettings from "./pages/super-admin/ExamGradingSettings";
import PeriodConfiguration from "./pages/super-admin/PeriodConfiguration";
import TimetableRules from "./pages/super-admin/TimetableRules";
import BreakRules from "./pages/super-admin/BreakRules";
import { Navigate } from "react-router-dom";
import EmailSettings from "./pages/super-admin/EmailSettings";
import SmsSettings from "./pages/super-admin/SmsSettings";
import PushSettings from "./pages/super-admin/PushSettings";
import MessageTemplates from "./pages/super-admin/MessageTemplates";
import ComingSoon from "./pages/super-admin/ComingSoon";
import TransportSettings from "./pages/super-admin/TransportSettings";
import LibrarySettings from "./pages/super-admin/LibrarySettings";
import SecurityAccess from "./pages/super-admin/SecurityAccess";
import IntegrationsSettings from "./pages/super-admin/IntegrationsSettings";
import BrandingSettings from "./pages/super-admin/BrandingSettings";
import Users from "./pages/super-admin/Users";
import AddUser from "./pages/super-admin/AddUser";
import SubscriptionBilling from "./pages/super-admin/SubscriptionBilling";
import ModulesFeatures from "./pages/super-admin/ModulesFeatures";
import Communications from "./pages/super-admin/Communications";
import ReportsAnalytics from "./pages/super-admin/ReportsAnalytics";
import SupportTickets from "./pages/super-admin/SupportTickets";
import SystemManagement from "./pages/super-admin/SystemManagement";
import PlatformSettings from "./pages/super-admin/PlatformSettings";
import AuditLogs from "./pages/super-admin/AuditLogs";
import SchoolDashboard from "./pages/school/SchoolDashboard";
import Admissions from "./pages/school/Admissions";
import Students from "./pages/school/Students";
import StudentForm from "./pages/school/StudentForm";
import StudentView from "./pages/school/StudentView";
import Academics from "./pages/school/Academics";
import Fees from "./pages/school/Fees";
import Communication from "./pages/school/Communication";
import Calendar from "./pages/school/Calendar";
import Reports from "./pages/school/Reports";
import SchoolSettings from "./pages/school/Settings";
import Examinations from "./pages/school/Examinations";
import AttendanceBoard from "./pages/school/AttendanceBoard";
import TeacherHome from "./pages/teacher/TeacherHome";
import TeacherProfile from "./pages/teacher/TeacherProfile";
import TeacherClasses from "./pages/teacher/TeacherClasses";
import TeacherTimetable from "./pages/teacher/TeacherTimetable";
import TeacherAttendance from "./pages/teacher/TeacherAttendance";
import TeacherAssignments from "./pages/teacher/TeacherAssignments";
import TeacherExams from "./pages/teacher/TeacherExams";
import TeacherProgress from "./pages/teacher/TeacherProgress";
import TeacherComm from "./pages/teacher/TeacherComm";
import TeacherCalendar from "./pages/teacher/TeacherCalendar";
import TeacherStudents from "./pages/teacher/TeacherStudents";
import { TeacherAnnouncements } from "./pages/teacher/TeacherComm";
import { TeacherMeetings, TeacherResources, TeacherSettings } from "./pages/teacher/TeacherSoon";
import StaffDesk from "./pages/school/StaffDesk";
import TransportDesk from "./pages/school/TransportDesk";
import SchoolSection from "./pages/school/SchoolSection";
import StudentPortalReview from "./pages/school/StudentPortalReview";
import InstitutionDetails from "./pages/super-admin/InstitutionDetails";
import StudentHome from "./pages/student/StudentHome";
import StudentProfile from "./pages/student/StudentProfile";
import StudentAcademics from "./pages/student/StudentAcademics";
import StudentTimetable from "./pages/student/StudentTimetable";
import StudentTtSubjects from "./pages/student/StudentTtSubjects";
import StudentTtSubject from "./pages/student/StudentTtSubject";
import StudentTtFull from "./pages/student/StudentTtFull";
import StudentTtHomework from "./pages/student/StudentTtHomework";
import StudentTtExams from "./pages/student/StudentTtExams";
import StudentTtExam from "./pages/student/StudentTtExam";
import StudentCalendar from "./pages/student/StudentCalendar";
import StudentAssignmentDetail from "./pages/student/StudentAssignmentDetail";
import StudentAttendance from "./pages/student/StudentAttendance";
import StudentAssignments from "./pages/student/StudentAssignments";
import StudentReportCard from "./pages/student/StudentReportCard";
import StudentResults from "./pages/student/StudentResults";
import StudentLeave from "./pages/student/StudentLeave";
import StudentLeaveDetail from "./pages/student/StudentLeaveDetail";
import StudentLeaveBalance from "./pages/student/StudentLeaveBalance";
import StudentLeaveAdmin from "./pages/school/StudentLeaveAdmin";
import StudentAnnouncements from "./pages/student/StudentAnnouncements";
import StudentMessages from "./pages/student/StudentMessages";
import { StudentDocuments, StudentClubs, StudentHelp } from "./pages/student/StudentSoon";
import StudentFees from "./pages/student/StudentFees";
import StudentFeeReceipt from "./pages/student/StudentFeeReceipt";
import StudentFeesAdmin from "./pages/school/StudentFeesAdmin";

// Keep your existing imports for Dashboard and Schools.

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />

        {/* Keep your existing dashboard routes here. */}
        {/* Example: */}
        <Route element={<ProtectedRoute roles={["SUPER_ADMIN"]} />}>
          <Route path="/dashboard" element={<SuperAdminDashboard />} />
          <Route path="/institutions/new" element={<AddInstitution />} />
          <Route path="/institutions/settings/academic/year" element={<AcademicYear />} />
          <Route path="/institutions/settings/academic/terms" element={<TermsGrading />} />
          <Route path="/institutions/settings/academic/subjects" element={<Subjects />} />
          <Route path="/institutions/settings/academic/classes" element={<ClassesSections />} />
          <Route path="/institutions/settings/academic/promotion" element={<PromotionProgression />} />
          <Route path="/institutions/:id/edit" element={<AddInstitution />} />
          <Route path="/schools" element={<AllInstitutions />} />
          <Route path="/institutions/archive" element={<AllInstitutions archivedView />} />
          <Route path="/subscriptions" element={<Subscriptions />} />
          <Route path="/audit-logs" element={<AuditLogs />} />
          <Route path="/institutions/types" element={<InstitutionTypes />} />
          <Route path="/institutions/branches" element={<Branches />} />
          <Route path="/institutions/settings/general" element={<GeneralSettings />} />
          <Route path="/institutions/settings/attendance" element={<AttendanceSettings />} />
          <Route path="/institutions/settings/exam-grading" element={<ExamGradingSettings />} />
          <Route path="/institutions/settings/timetable/periods" element={<PeriodConfiguration />} />
          <Route path="/institutions/settings/timetable/rules" element={<TimetableRules />} />
          <Route path="/institutions/settings/timetable/breaks" element={<BreakRules />} />
          <Route path="/institutions/settings/timetable" element={<Navigate to="/institutions/settings/timetable/periods" replace />} />
          <Route path="/institutions/settings/timetable" element={<Navigate to="/institutions/settings/timetable/periods" replace />} />
          <Route path="/institutions/settings/timetable/periods" element={<PeriodConfiguration />} />
          <Route path="/institutions/settings/timetable/rules" element={<TimetableRules />} />
          <Route path="/institutions/settings/timetable/breaks" element={<BreakRules />} />
          <Route path="/institutions/settings/timetable/class-allocation" element={<ComingSoon title="Class Allocation" />} />
          <Route path="/institutions/settings/timetable/teacher-allocation" element={<ComingSoon title="Teacher Allocation" />} />
          <Route path="/institutions/settings/timetable/room-resources" element={<ComingSoon title="Room & Resource Allocation" />} />

          <Route path="/institutions/settings/communication" element={<Navigate to="/institutions/settings/communication/email" replace />} />
          <Route path="/institutions/settings/communication/email" element={<EmailSettings />} />
          <Route path="/institutions/settings/communication/sms" element={<SmsSettings />} />
          <Route path="/institutions/settings/communication/push" element={<PushSettings />} />
          <Route path="/institutions/settings/communication/templates" element={<MessageTemplates />} />
          <Route path="/institutions/settings/transport" element={<TransportSettings />} />
          <Route path="/institutions/settings/library" element={<LibrarySettings />} />
          <Route path="/institutions/settings/security" element={<SecurityAccess />} />
          <Route path="/institutions/settings/integrations" element={<IntegrationsSettings />} />
          <Route path="/institutions/settings/branding" element={<BrandingSettings />} />
          <Route path="/users" element={<Users />} />
          <Route path="/users/new" element={<AddUser />} />
          <Route path="/users/:id/edit" element={<AddUser />} />
          <Route path="/subscriptions" element={<SubscriptionBilling />} />
          <Route path="/modules" element={<ModulesFeatures />} />
          <Route path="/communications" element={<Communications />} />
          <Route path="/reports" element={<ReportsAnalytics />} />
          <Route path="/support" element={<SupportTickets />} />
          <Route path="/system" element={<SystemManagement />} />
          <Route path="/settings" element={<PlatformSettings />} />
          <Route path="/institutions/:id" element={<InstitutionDetails />} />

          <Route path="/institutions/approvals" element={<ComingSoon title="Approval Requests" />} />
          <Route path="/content" element={<ComingSoon title="Content Library" />} />
          {/* <Route path="/institutions/settings/library" element={<ComingSoon title="Library Settings" />} />
          <Route path="/institutions/settings/security" element={<ComingSoon title="Security & Access" />} />
          <Route path="/institutions/settings/integrations" element={<ComingSoon title="Integrations" />} />
          <Route path="/institutions/settings/branding" element={<ComingSoon title="Branding & Customization" />} /> */}
          {/* <Route path="/schools" element={<SchoolsPage />} /> */}
        </Route>

        {/* School admin portal: its own layout. School admins land here after login. */}
        <Route element={<ProtectedRoute roles={["INSTITUTION_ADMIN", "SUPER_ADMIN"]} />}>
          <Route path="/school" element={<SchoolDashboard />} />
          <Route path="/school/admissions" element={<Admissions />} />
          <Route path="/school/students" element={<Students />} />
          <Route path="/school/students/new" element={<StudentForm />} />
          <Route path="/school/students/:id" element={<StudentView />} />
          <Route path="/school/students/:id/edit" element={<StudentForm />} />
          <Route path="/school/students/:id/portal" element={<StudentPortalReview />} />
          <Route path="/school/student-fees" element={<StudentFeesAdmin />} />
          <Route path="/school/student-leave" element={<StudentLeaveAdmin />} />
          <Route path="/school/academics" element={<Academics />} />
          <Route path="/school/fees" element={<Fees />} />
          <Route path="/school/communication" element={<Communication />} />
          <Route path="/school/calendar" element={<Calendar />} />
          <Route path="/school/reports" element={<Reports />} />
          <Route path="/school/settings" element={<SchoolSettings />} />
          <Route path="/school/examinations" element={<Examinations />} />
          <Route path="/school/attendance" element={<AttendanceBoard />} />
          <Route path="/school/staff" element={<StaffDesk />} />
          <Route path="/school/transport" element={<TransportDesk />} />
          <Route path="/school/:section" element={<SchoolSection />} />
        </Route>


        {/* Teacher portal: teachers land here after login. Every API behind it is limited to the teacher's own classes. */}
        <Route element={<ProtectedRoute roles={["TEACHER"]} />}>
          <Route path="/teacher" element={<TeacherHome />} />
          <Route path="/teacher/profile" element={<TeacherProfile />} />
          <Route path="/teacher/classes" element={<TeacherClasses />} />
          <Route path="/teacher/timetable" element={<TeacherTimetable />} />
          <Route path="/teacher/attendance" element={<TeacherAttendance />} />
          <Route path="/teacher/assignments" element={<TeacherAssignments />} />
          <Route path="/teacher/exams" element={<TeacherExams />} />
          <Route path="/teacher/progress" element={<TeacherProgress />} />
          <Route path="/teacher/communication" element={<TeacherComm />} />
          <Route path="/teacher/calendar" element={<TeacherCalendar />} />
          <Route path="/teacher/students" element={<TeacherStudents />} />
          <Route path="/teacher/announcements" element={<TeacherAnnouncements />} />
          <Route path="/teacher/resources" element={<TeacherResources />} />
          <Route path="/teacher/meetings" element={<TeacherMeetings />} />
          <Route path="/teacher/settings" element={<TeacherSettings />} />
        </Route>

        {/* Student / Parent portal: one portal, a parent can switch between their children. */}
        <Route element={<ProtectedRoute roles={["STUDENT", "PARENT"]} />}>
          <Route path="/student" element={<StudentHome />} />
          <Route path="/student/profile" element={<StudentProfile />} />
          <Route path="/student/academics" element={<StudentAcademics />} />
          <Route path="/student/timetable" element={<StudentTimetable />} />
          <Route path="/student/timetable/subjects" element={<StudentTtSubjects />} />
          <Route path="/student/timetable/subjects/:id" element={<StudentTtSubject />} />
          <Route path="/student/timetable/full" element={<StudentTtFull />} />
          <Route path="/student/timetable/homework" element={<StudentTtHomework />} />
          <Route path="/student/timetable/exams" element={<StudentTtExams />} />
          <Route path="/student/timetable/exams/:examId/:subjectId" element={<StudentTtExam />} />
          <Route path="/student/calendar" element={<StudentCalendar />} />
          <Route path="/student/attendance" element={<StudentAttendance />} />
          <Route path="/student/assignments" element={<StudentAssignments />} />
          <Route path="/student/assignments/:kind/:id" element={<StudentAssignmentDetail />} />
          <Route path="/student/results" element={<StudentResults />} />
          <Route path="/student/results/card/:term" element={<StudentReportCard />} />
          <Route path="/student/fees" element={<StudentFees />} />
          <Route path="/student/fees/receipt/:id" element={<StudentFeeReceipt />} />
          <Route path="/student/leave" element={<StudentLeave />} />
          <Route path="/student/leave/balance" element={<StudentLeaveBalance />} />
          <Route path="/student/leave/:id" element={<StudentLeaveDetail />} />
          <Route path="/student/clubs" element={<StudentClubs />} />
          <Route path="/student/announcements" element={<StudentAnnouncements />} />
          <Route path="/student/documents" element={<StudentDocuments />} />
          <Route path="/student/messages" element={<StudentMessages />} />
          <Route path="/student/help" element={<StudentHelp />} />
        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;