/**
 * Classzy API client  ->  put this file at  src/services/api.ts
 *
 * One small wrapper around fetch(). It:
 *   - adds the JWT  (Authorization: Bearer ...)
 *   - adds X-Institution-Id (needed when you are signed in as Super Admin)
 *   - turns every error into a normal JS Error whose .message is the text to show in the UI
 *
 * Base URL: set VITE_API_URL in a .env file in the React project (default http://localhost:8080/api).
 */

const BASE_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8080/api";

const TOKEN_KEY = "classzy.token";
const USER_KEY = "classzy.user";
const INSTITUTION_KEY = "classzy.institutionId";

/* ------------------------------------------------------------------ types (mirror the Java DTOs) */

export type Role = "SUPER_ADMIN" | "INSTITUTION_ADMIN" | "TEACHER" | "STUDENT" | "PARENT";
export type ProgressionStatus = "ELIGIBLE" | "REVIEW" | "RETAIN";
export type CriteriaType = "PERCENTAGE" | "GRADE_POINT" | "PASS_ALL";
export type SubjectScope = "ALL_SUBJECTS" | "CORE_SUBJECTS" | "ANY_SUBJECT";

export type UserInfo = { id: number; email: string; fullName: string; role: Role; institutionId: number | null };
export type LoginResponse = { accessToken: string; tokenType: string; expiresInSeconds: number; user: UserInfo };

/** Code of an institution type (SCHOOL, COLLEGE, ... or one you add under Institution Types). */
export type InstitutionType = string;
export type InstitutionStatus = "DRAFT" | "ACTIVE" | "TRIAL" | "EXPIRING_SOON" | "EXPIRED" | "ARCHIVED";
export type GradingSystemType = "PERCENTAGE" | "GRADE" | "CGPA" | "CUSTOM";
export type PlanType = "TRIAL" | "BASIC" | "STANDARD" | "PREMIUM" | "PROFESSIONAL" | "ENTERPRISE";
export type Weekday = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";
export type ModuleCode =
  | "STUDENT_INFORMATION" | "ACADEMICS" | "ATTENDANCE" | "ASSIGNMENTS" | "EXAMS_RESULTS" | "FEES_PAYMENTS"
  | "LEAVE_MANAGEMENT" | "CLUBS_ACTIVITIES" | "COMMUNICATIONS" | "TRANSPORT" | "LIBRARY" | "HOSTEL"
  | "INVENTORY" | "ALUMNI";

/** One row of the institutions list (also what the Super Admin's institution picker uses). */
export type Institution = {
  id: number; name: string; institutionType: InstitutionType; status: InstitutionStatus;
  contactName: string | null; email: string | null; city: string | null; state: string | null;
  planType: PlanType | null; subscriptionEnd: string | null;
  studentCount: number; teacherCount: number; hasLogo: boolean; createdAt: string; updatedAt: string;
};

/** Body for create / update. draft=true lets you save with only the name filled in. */
export type InstitutionInput = {
  name: string; institutionType: InstitutionType | null; affiliation: string | null; establishmentYear: number | null;
  description: string | null; contactName: string | null; designation: string | null; email: string | null;
  phoneCode: string | null; phone: string | null; altContactName: string | null; altDesignation: string | null;
  altEmail: string | null; altPhoneCode: string | null; altPhone: string | null; address: string | null;
  country: string | null; state: string | null; city: string | null; pinCode: string | null;
  academicStartMonth: number | null; dateFormat: string | null; timeZone: string | null; language: string | null;
  gradingSystem: GradingSystemType | null; currency: string | null; workingDays: Weekday[]; saturdayWeeks?: number[];
  startTime: string | null; endTime: string | null; planType: PlanType | null;
  subscriptionStart: string | null; subscriptionEnd: string | null;
  expectedStudents: number | null; expectedTeachers: number | null; modules: ModuleCode[]; draft: boolean;
};

export type InstitutionDetail = Omit<InstitutionInput, "draft"> & {
  id: number; status: InstitutionStatus; lifecycle: "DRAFT" | "ACTIVE" | "ARCHIVED";
  academicStartMonth: number; hasLogo: boolean; hasBanner: boolean;
  studentCount: number; teacherCount: number; createdAt: string; updatedAt: string;
};
export type InstitutionFilters = { search?: string; type?: InstitutionType; status?: InstitutionStatus | "ALL" };

/* ---- institution types and branches ---- */
export type InstitutionTypeRow = {
  id: number; code: string; name: string; description: string | null; active: boolean; systemType: boolean; institutionCount: number;
};
export type InstitutionTypeInput = { name: string; description?: string | null; active?: boolean };

export type BranchKind = "CAMPUS" | "BRANCH";
export type BranchStatus = "ACTIVE" | "INACTIVE";
export type Branch = {
  id: number; institutionId: number; institutionName: string; name: string; code: string | null; branchType: BranchKind;
  main: boolean; status: BranchStatus; headName: string | null; phone: string | null; email: string | null;
  address: string | null; city: string | null; state: string | null; pinCode: string | null;
  establishmentYear: number | null; notes: string | null; updatedAt: string;
};
export type BranchInput = {
  institutionId?: number; name: string; code: string | null; branchType: BranchKind; main: boolean; status: BranchStatus;
  headName: string | null; phone: string | null; email: string | null; address: string | null; city: string | null;
  state: string | null; pinCode: string | null; establishmentYear: number | null; notes: string | null;
};

/* ---- dashboard, activity, health, billing, users ---- */
export type ActivityEntry = {
  id: number; createdAt: string; actorEmail: string | null; actorRole: string | null; action: string;
  entityType: string | null; entityId: number | null; institutionId: number | null; description: string;
};
export type Paged<T> = { items: T[]; total: number; page: number; size: number };
export type HealthStatus = "OPERATIONAL" | "DEGRADED" | "DOWN" | "NOT_CONFIGURED";
export type HealthCheck = { name: string; status: HealthStatus; detail: string };
export type HealthSnapshot = {
  overall: HealthStatus; checkedAt: string; uptimeSeconds: number; memoryUsedPct: number; diskFreePct: number; checks: HealthCheck[];
};
export type HealthLogRow = {
  id: number; checkedAt: string; overall: HealthStatus; applicationOk: boolean; databaseOk: boolean;
  databaseMs: number | null; storageOk: boolean; memoryUsedPct: number | null; diskFreePct: number | null; detail: string | null;
};
export type RevenueMonth = { month: string; label: string; revenue: number; cumulative: number };
export type RevenueSummary = { annualRevenue: number; financialYear: string; thisMonth: number; paymentCount: number; months: RevenueMonth[] };
export type Payment = {
  id: number; institutionId: number; institutionName: string; amount: number; paidOn: string;
  planType: PlanType | null; method: string; reference: string | null; note: string | null;
  invoiceNo: string | null; invoiceDate: string | null;
};
export type PaymentInput = {
  institutionId: number; amount: number; paidOn: string; planType?: PlanType | null; method?: string; reference?: string | null; note?: string | null;
  invoiceNo: string; invoiceDate: string;
};
export type SuperAdminDashboard = {
  users: { students: number; teachers: number; parents: number | null; staff: number };
  revenue: RevenueSummary; activity: ActivityEntry[]; health: HealthSnapshot;
};
export type PlatformUser = {
  id: number; type: "STUDENT" | "TEACHER" | "STAFF"; name: string; email: string | null; detail: string | null;
  institutionId: number | null; institutionName: string | null; active: boolean;
};

export type AcademicYear = {
  id: number; name: string; shortName: string | null; startDate: string; endDate: string;
  current: boolean; active: boolean; description: string | null;
};
export type AcademicYearInput = Omit<AcademicYear, "id">;

export type Term = {
  id: number; academicYearId: number; name: string; startDate: string; endDate: string;
  weightage: number; active: boolean; description: string | null;
};
export type TermInput = Omit<Term, "id">;

export type Grade = { id: number; grade: string; marksFrom: number; marksTo: number; gradePoint: number; description: string | null };
export type GradeInput = Omit<Grade, "id">;
export type GradeKind = "GRADE_POINT" | "PERCENTAGE" | "CGPA";
export type GradingSystem = {
  id: number; name: string; description: string | null; active: boolean; gradeType: GradeKind; totalMarks: number;
  classFrom: number | null; classTo: number | null; passPercentage: number; grades: Grade[];
};
export type GradingSystemInput = {
  name: string; description: string | null; active: boolean;
  gradeType?: GradeKind; totalMarks?: number; classFrom?: number | null; classTo?: number | null; passPercentage?: number;
};

export type Subject = {
  id: number; academicYearId: number; name: string; code: string; category: string;
  classLevels: number[]; active: boolean; description: string | null;
};
export type SubjectInput = Omit<Subject, "id">;

export type SchoolClass = {
  id: number; academicYearId: number; name: string; gradeLevel: number | null; active: boolean;
  description: string | null; studentCount: number; sectionCount: number;
};
export type SchoolClassInput = { academicYearId: number; name: string; gradeLevel: number | null; active: boolean; description: string | null };

export type Section = {
  id: number; schoolClassId: number; className: string; name: string; teacherId: number | null;
  teacherName: string | null; room: string | null; maxStudents: number | null; active: boolean;
  description: string | null; studentCount: number;
};
export type SectionInput = {
  schoolClassId: number; name: string; teacherId: number | null; room: string | null;
  maxStudents: number | null; active: boolean; description: string | null;
};

export type PromotionRule = {
  id: number; academicYearId: number; name: string; fromClass: string; toClass: string;
  criteriaType: CriteriaType; minValue: number | null; subjectScope: SubjectScope;
  criteria: string; additionalConditions: string | null; active: boolean;
};
export type PromotionRuleInput = Omit<PromotionRule, "id" | "criteria"> & { criteria?: string | null };
export type PreviewRow = {
  studentId: number; admissionNo: string; studentName: string; currentClass: string | null;
  nextClass: string | null; status: ProgressionStatus; remarks: string | null;
};
export type ProgressionOverride = {
  academicYearId: number; studentId: number; status: ProgressionStatus; nextClass: string | null; remarks: string | null;
};

export type Teacher = { id: number; fullName: string; email: string | null; phone: string | null; active: boolean };
export type TeacherInput = Omit<Teacher, "id">;

export type Student = {
  id: number; admissionNo: string; fullName: string; schoolClassId: number | null; className: string | null;
  sectionId: number | null; sectionName: string | null; active: boolean;
};
export type StudentInput = { admissionNo: string; fullName: string; schoolClassId: number | null; sectionId: number | null; active: boolean };


/* ---- attendance settings ---- */
export type AttendanceSettings = {
  attendanceMode: "DAILY" | "PERIOD_WISE" | "BOTH"; defaultMethod: "MANUAL" | "BIOMETRIC" | "RFID" | "MOBILE_APP"; defaultMark: "PRESENT" | "ABSENT";
  lateAfterMinutes: number; halfDayMinutes: number;
  biometric: boolean; rfid: boolean; mobileApp: boolean; gps: boolean; offlineMode: boolean; autoSync: boolean;
  parentView: boolean; studentView: boolean; remarksEnabled: boolean; adjustmentEnabled: boolean;
  minAttendancePct: number; countPresent: boolean; countLate: boolean; countHalfDay: boolean;
  countOnLeave: boolean; countSickLeave: boolean; countExcused: boolean;
  excludeHolidays: boolean; excludeWeekOffs: boolean; gracePeriodMinutes: number; autoAbsentTime: string;
  workingDays: Weekday[]; startTime: string; endTime: string;
};
export type AttendanceCategory = "REGULAR" | "LEAVE" | "NON_WORKING" | "SPECIAL";
export type AttendanceCountsAs = "PRESENT" | "ABSENT" | "PRESENT_LATE" | "PRESENT_HALF" | "LEAVE" | "NON_WORKING" | "EXCUSED";
export type AttendanceTypeBody = {
  name: string; code: string; category: AttendanceCategory; countsAs: AttendanceCountsAs; color: string;
  defaultType: boolean; active: boolean; description: string | null;
};
export type AttendanceType = AttendanceTypeBody & { id: number };
export type AttendanceRuleBody = {
  name: string; description: string | null; appliesTo: "ALL_STUDENTS" | "ALL_STAFF" | "ALL"; priority: number; active: boolean;
  conditionField: string; conditionOperator: string; conditionValue: string; actionTypeCode: string;
  notifyParent: boolean; includeInReports: boolean;
};
export type AttendanceRule = AttendanceRuleBody & { id: number };
export type AttendanceTemplateBody = { name: string; body: string; active: boolean };
export type AttendanceTemplate = AttendanceTemplateBody & { id: number };
export type AttendanceEventBody = {
  name: string; triggerCode: string; recipients: string[]; channels: string[];
  templateId: number | null; customMessage: string | null; active: boolean;
};
export type AttendanceEvent = AttendanceEventBody & { id: number };

/* ---- general settings (stored on the institution profile) ---- */
export type GeneralSettings = {
  name: string; institutionType: string; affiliation: string | null; establishmentYear: number | null; description: string | null;
  email: string | null; phoneCode: string | null; phone: string | null; address: string | null; country: string | null;
  state: string | null; city: string | null; pinCode: string | null;
  dateFormat: string; timeZone: string; language: string; currency: string; academicStartMonth: number;
  workingDays: Weekday[]; startTime: string; endTime: string; gradingSystem: GradingSystemType | null;
};


/* ---- exam & grading settings ---- */
export type ExamCategory = "INTERNAL" | "EXTERNAL" | "PRACTICAL";
export type ExamTypeBody = {
  academicYearId: number; name: string; code: string; description: string | null; classFrom: number | null; classTo: number | null;
  weightage: number; category: ExamCategory; active: boolean;
};
export type ExamType = ExamTypeBody & { id: number };
export type ReportKind = "TERM_WISE" | "ANNUAL" | "PERIODIC" | "CERTIFICATE";
export type ReportTemplateBody = {
  academicYearId: number; name: string; reportType: ReportKind; classFrom: number | null; classTo: number | null; sections: string[]; active: boolean;
};
export type ReportTemplate = ReportTemplateBody & { id: number };
export type ResultTemplateBody = {
  academicYearId: number; name: string; calculationType: "WEIGHTED" | "SUBJECT_BASED" | "BOARD_PATTERN"; classFrom: number | null; classTo: number | null;
  examTypeIds: number[]; roundingRule: string; displayFormat: string; active: boolean;
};
export type ResultTemplate = ResultTemplateBody & { id: number };
export type ExamSettings = {
  publicationMethod: "MANUAL" | "AUTO" | "SCHEDULED"; showSubjectRank: boolean; allowReevaluation: boolean; defaultGradingId: number | null;
  maxMarksPerSubject: number; considerAttendance: boolean;
  teachersEnterMarks: boolean; reviewApproval: boolean; editBeforePublish: boolean; notifyOnPublish: boolean; reevaluationProcess: boolean;
  approvalLevels: string[]; workflowRemarks: string | null;
  showGradeAndMarks: boolean; parentAccess: boolean; showTeacherComments: boolean; autoGeneratePdf: boolean;
  showAttendanceSummary: boolean; pdfTemplate: "DEFAULT" | "DETAILED" | "COMPACT"; includeSchoolLogo: boolean;
};


/* ---- timetable settings ---- */
export type TimetableGeneral = {
  configName: string; academicYearId: number | null; description: string | null; timeFormat: "H12" | "H24"; periodNaming: "PERIOD_N" | "P_N" | "NUMBER";
  defaultDuration: number; allowVariableDuration: boolean; allowZeroPeriod: boolean; allowExtraPeriod: boolean; enableBreaks: boolean;
  enableLunchBreak: boolean; showPeriodNumber: boolean; halfDayEnabled: boolean; halfDayEndTime: string;
  workingDays: Weekday[]; startTime: string; endTime: string;
};
export type SlotType = "TEACHING" | "BREAK" | "LUNCH" | "OTHER";
export type TimetableSlotBody = { name: string; slotType: SlotType; startTime: string; endTime: string; active: boolean };
export type TimetableSlot = TimetableSlotBody & { id: number; durationMinutes: number };
export type HolidayType = "NATIONAL" | "FESTIVAL" | "VACATION" | "SCHOOL_EVENT" | "OTHER";
export type HolidayBody = { name: string; holidayType: HolidayType; startDate: string; endDate: string; active: boolean };
export type Holiday = HolidayBody & { id: number };
export type TimetableRules = {
  maxPeriodsPerDay: number; maxConsecutiveTeacher: number; minBreakBetween: number; maxConsecutiveSubject: number;
  allowDoublePeriods: boolean; allowFreePeriods: boolean; preferMorningCore: boolean;
  genAvoidTeacherConflicts: boolean; genAvoidRoomConflicts: boolean; genDistributeEvenly: boolean; genWeeklyFrequency: boolean;
  genWorkingHours: boolean; genPreferredSlots: boolean; genManualAdjust: boolean; genAvoidConsecutive: boolean;
  genDailyDiversity: boolean; genTeacherWorkload: boolean; genAiSuggestions: boolean; rulesDescription: string | null;
  onTeacherConflict: string; onRoomConflict: string; onSubjectConflict: string; onLimitExceeded: string;
  conflictOrder: string[]; advAutoResolve: boolean; advReport: boolean; advHighlight: boolean; advManualOverride: boolean;
};
export type RulePriority = { id: number; code: string; name: string; position: number; enabled: boolean };
export type BreakTypeBody = { name: string; code: string; defaultDuration: number; color: string; applicableFor: string[]; active: boolean; description: string | null };
export type BreakTypeRow = BreakTypeBody & { id: number };
export type BreakRuleBody = {
  name: string; breakTypeId: number | null; appliesTo: "ALL_CLASSES" | "GRADE_RANGE"; classFrom: number | null; classTo: number | null;
  startTime: string; durationMinutes: number; frequency: "DAILY" | "SELECTED_DAYS"; days: Weekday[]; active: boolean; description: string | null;
};
export type BreakRuleRow = BreakRuleBody & { id: number; breakTypeName: string | null };

/* ---- communication settings */
export type CommSettings = Record<string, string>;
export type CommChannel = "EMAIL" | "SMS" | "PUSH";
export type SenderIdBody = { senderId: string; senderType: "ALPHANUMERIC" | "NUMERIC"; status: "APPROVED" | "PENDING" | "REJECTED"; defaultSender: boolean };
export type SenderIdRow = SenderIdBody & { id: number };
export type CommTemplateBody = { channel: CommChannel; name: string; category: string; title: string | null; body: string; active: boolean };
export type CommTemplateRow = CommTemplateBody & { id: number; updatedAt: string };
export type PushCategoryBody = { name: string; description: string | null; active: boolean; mobile: boolean; web: boolean };
export type PushCategoryRow = PushCategoryBody & { id: number };
export type CommVariable = { name: string; description: string };
export type ConnectionTest = { ok: boolean; message: string };

/* ---- transport */
export type TransportStatus = "ACTIVE" | "INACTIVE";
export type TransportRouteBody = { name: string; code: string; startLocation: string; endLocation: string; distanceKm: number | null; durationMinutes: number | null; status: TransportStatus; description: string | null };
export type TransportRouteRow = TransportRouteBody & { id: number; stopCount: number; vehicleCount: number };
export type StopType = "PICKUP_DROP" | "PICKUP" | "DROP";
export type TransportStopBody = {
  routeId: number; name: string; code: string | null; sequenceNo: number | null; latitude: number | null; longitude: number | null; address: string | null;
  arrivalTime: string | null; departureTime: string | null; radiusMeters: number; stopType: StopType; status: TransportStatus;
};
export type TransportStopRow = TransportStopBody & { id: number; sequenceNo: number };
export type VehicleType = "BUS" | "VAN" | "CAR" | "OTHER";
export type FuelType = "DIESEL" | "PETROL" | "CNG" | "ELECTRIC" | "OTHER";
export type VehicleStatus = "ACTIVE" | "INACTIVE" | "MAINTENANCE";
export type TransportVehicleBody = {
  vehicleNo: string; registrationNo: string; vehicleType: VehicleType; make: string; model: string; manufactureYear: number | null; seatingCapacity: number | null;
  standingCapacity: number | null; fuelType: FuelType; insuranceExpiry: string | null; pucExpiry: string | null; status: VehicleStatus; routeId: number | null; driverId: number | null; remarks: string | null;
};
export type TransportVehicleRow = TransportVehicleBody & { id: number; seatingCapacity: number; routeName: string | null; driverName: string | null };
export type DriverStatus = "ACTIVE" | "ON_LEAVE" | "INACTIVE";
export type LicenseType = "LMV" | "HMV" | "HGMV" | "HPMV";
export type TransportDriverBody = {
  code: string | null; name: string; mobile: string; dateOfBirth: string | null; gender: "MALE" | "FEMALE" | "OTHER" | null; address: string | null; licenseNo: string; licenseExpiry: string;
  licenseType: LicenseType; experienceYears: number | null; emergencyName: string | null; emergencyPhone: string | null; status: DriverStatus; remarks: string | null;
};
export type TransportDriverRow = TransportDriverBody & { id: number; code: string; assignedVehicleNo: string | null; assignedRouteName: string | null };

/* ------------------------------------------------------------------ session helpers */

// "Remember me" ticked  -> localStorage   (stays signed in after the browser closes)
// "Remember me" cleared -> sessionStorage (signed out when the browser/tab closes)
function stores(): Storage[] {
  try { return [sessionStorage, localStorage]; } catch { return []; }
}
function read(key: string): string | null {
  for (const s of stores()) {
    try { const v = s.getItem(key); if (v !== null) return v; } catch { /* storage unavailable */ }
  }
  return null;
}
function remove(key: string) {
  for (const s of stores()) {
    try { s.removeItem(key); } catch { /* storage unavailable */ }
  }
}
function tokenIsInSession(): boolean {
  try { return sessionStorage.getItem(TOKEN_KEY) !== null; } catch { return false; }
}
/** `remember` decides where to store; when omitted, follows wherever the token already lives. */
function write(key: string, value: string | null, remember?: boolean) {
  remove(key);
  if (value === null) return;
  const useSession = remember === undefined ? tokenIsInSession() : !remember;
  try { (useSession ? sessionStorage : localStorage).setItem(key, value); } catch { /* storage unavailable */ }
}

export const session = {
  token: () => read(TOKEN_KEY),
  user: (): UserInfo | null => {
    const raw = read(USER_KEY);
    return raw ? (JSON.parse(raw) as UserInfo) : null;
  },
  /** The institution being managed. Institution Admins use their own; a Super Admin picks one. */
  institutionId: (): number | null => {
    const stored = read(INSTITUTION_KEY);
    return stored ? Number(stored) : (session.user()?.institutionId ?? null);
  },
  setInstitution: (id: number | null) => write(INSTITUTION_KEY, id === null ? null : String(id)),
  isSignedIn: () => Boolean(read(TOKEN_KEY)),
  clear: () => { remove(TOKEN_KEY); remove(USER_KEY); remove(INSTITUTION_KEY); },
};

/* ------------------------------------------------------------------ core request */

export class ApiError extends Error {
  status: number;
  fieldErrors: Record<string, string>;
  constructor(message: string, status: number, fieldErrors: Record<string, string> = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json" };
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;
  if (body !== undefined && !isForm) headers["Content-Type"] = "application/json";   // the browser sets multipart boundaries itself
  const token = session.token();
  if (token) headers.Authorization = `Bearer ${token}`;
  const institutionId = session.institutionId();
  if (institutionId !== null) headers["X-Institution-Id"] = String(institutionId);

  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, { method, headers, body: body === undefined ? undefined : isForm ? (body as FormData) : JSON.stringify(body) });
  } catch {
    throw new ApiError("Can't reach the server. Check that the backend is running.", 0);
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);

  if (!res.ok) {
    if (res.status === 401 && token) session.clear();            // token expired -> sign in again
    const message =
      data?.message ??
      (res.status === 401 ? "Your session has expired. Please sign in again."
        : res.status === 403 ? "You don't have permission to do that."
        : `Request failed (${res.status}).`);
    throw new ApiError(message, res.status, data?.errors ?? {});
  }
  return data as T;
}

const qs = (params: Record<string, string | number | null | undefined>) => {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => { if (v !== null && v !== undefined) q.set(k, String(v)); });
  const s = q.toString();
  return s ? `?${s}` : "";
};

/** create / update / remove for a plain REST resource */
function crud<T, Input>(base: string) {
  return {
    create: (body: Input) => request<T>("POST", base, body),
    update: (id: number, body: Input) => request<T>("PUT", `${base}/${id}`, body),
    remove: (id: number) => request<void>("DELETE", `${base}/${id}`),
  };
}

/* ------------------------------------------------------------------ the API */

/* ---- catalog (library lists, custom fields, integrations) */
export type CatalogKind = "LIB_CATEGORY" | "LIB_STATUS" | "LIB_ISSUE_RULE" | "LIB_FINE_RULE" | "CUSTOM_FIELD" | "INTEGRATION";
export interface CatalogBody { name: string; code: string | null; active: boolean; attrs: Record<string, string>; }
export interface CatalogItem { id: number; name: string; code: string | null; active: boolean; position: number; attrs: Record<string, string>; }

/* ---- user management */
export type UserType = "STUDENT" | "TEACHER" | "PARENT" | "STAFF" | "ADMINISTRATOR";
export type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";
export interface UserBody {
  userType: UserType; firstName: string; lastName: string; email: string; phoneCode: string; phone: string; dateOfBirth: string | null; gender: string | null;
  status: UserStatus; validFrom: string | null; validTo: string | null; notes: string | null;
  passwordMode: "AUTO" | "CUSTOM"; password: string | null; mustChangePassword: boolean; twoFactor: boolean; resetAfterDays: number | null;
  roles: string[]; institutionId: number | null; dataScope: string; academicYearId: number | null;
  employeeId: string | null; department: string | null; designation: string | null; joinedOn: string | null; altEmail: string | null; emergencyContact: string | null;
  address1: string | null; address2: string | null; city: string | null; state: string | null; pinCode: string | null;
  notifyEvents: string[]; language: string; timezone: string; notifyVia: string[];
}
export interface UserRow { id: number; fullName: string; email: string; userType: UserType; roles: string[]; institutionId: number | null; institutionName: string | null; status: UserStatus; lastLogin: string | null; }
export interface UserPage { items: UserRow[]; total: number; page: number; size: number; }
export interface UserDetail extends Omit<UserBody, "passwordMode" | "password" | "institutionId"> {
  id: number; userCode: string; fullName: string; institutionId: number | null; institutionName: string | null; institutionCode: string | null; institutionType: string | null;
  academicYearName: string | null; createdAt: string; lastLogin: string | null;
}
export interface UserSummary { total: number; byType: Record<string, number>; newThisMonth: Record<string, number>; active: number; inactive: number; suspended: number; }
export interface UserRoleView { code: string; name: string; description: string; permissions: { module: string; level: "VIEW" | "MANAGE" }[]; }
export interface UserActivity { at: string; actor: string | null; action: string; description: string; }

/* ---- system management */
export interface SysCard { status: string; label: string; detail: string }
export interface SysBackup { id: number; type: "FULL" | "DATABASE" | "CONFIGURATION"; trigger: string; status: "SUCCESS" | "FAILED"; sizeBytes: number; tables: number; rows: number; note: string | null; createdBy: string | null; createdAt: string }
export interface SysInstance { id: number; name: string; institutionId: number | null; institution: string | null; kind: string; environment: string; version: string | null; status: string; lastRefresh: string | null; notes: string | null }
export interface SysInstanceBody { name: string; institutionId: number | null; kind: string; environment: string; version: string; status: string; notes: string }
export interface SysIntegration { id: number; name: string; type: string; source: string | null; target: string | null; endpoint: string | null; status: string; lastRun: string | null; lastMs: number | null; message: string | null }
export interface SysIntegrationBody { name: string; type: string; source: string; target: string; endpoint: string }
export interface SysDataRow { code: string; name: string; total: number; lastUpdated: string | null; status: string }
export interface SysSecurityRow { key: string; label: string; enabled: boolean; summary: string; updatedAt: string | null; values: Record<string, string> }
export interface SysService { name: string; status: string; uptime: number | null; responseMs: number | null; lastChecked: string | null; detail: string }
export interface AuditCard { total: number; changePct: number | null }
export interface AuditSummary { total: AuditCard; userActivities: AuditCard; systemChanges: AuditCard; securityEvents: AuditCard; loginActivities: AuditCard }
export interface AuditRow { id: number; eventId: string; at: string; actorEmail: string | null; actorName: string | null; actorRole: string | null; event: string; action: string; module: string; details: string; ip: string | null; status: string }
export interface AuditPage { items: AuditRow[]; total: number; page: number; size: number }
export interface AuditDetail { row: AuditRow; device: string | null; location: string | null; oldValue: string | null; newValue: string | null; extra: Record<string, string> }
export interface AuditOption { value: string; label: string }
export interface AuditOptions { events: AuditOption[]; modules: string[]; users: AuditOption[]; statuses: AuditOption[]; ranges: AuditOption[] }
export interface AuditFilters { q?: string; range?: string; from?: string; to?: string; event?: string; module?: string; user?: string; status?: string; sort?: string }
export interface SchoolMetric { value: number; changePct: number | null; compare: string | null }
export interface SchoolPick { id: number; name: string; current: boolean }
export interface SchoolStage { code: string; label: string; count: number }
export interface SchoolEvent { id: number; time: string; title: string; location: string | null; category: string }
export interface SchoolPending { key: string; label: string; count: number }
export interface SchoolActivity { at: string; text: string; action: string }
export interface SchoolDashboard {
  schoolId: number; schoolName: string; hasLogo: boolean; userName: string; years: SchoolPick[]; terms: SchoolPick[]; yearId: number | null; termId: number | null; scopeLabel: string;
  students: SchoolMetric; staff: SchoolMetric; admissions: SchoolMetric; collected: SchoolMetric; pending: SchoolMetric; enquiries: SchoolMetric;
  enrollment: { label: string; students: number | null }[]; stages: SchoolStage[]; applicationsTotal: number;
  fees: { collected: number; pending: number; total: number; percent: number };
  schedule: SchoolEvent[]; pendingActions: SchoolPending[]; pendingTotal: number; activities: SchoolActivity[];
}
export interface SchoolLeaveRow { id: number; teacher: string; leaveType: string; from: string; to: string; reason: string | null; status: string }
export interface SchoolConcessionRow { id: number; student: string; admissionNo: string; amount: number; reason: string | null; status: string }
export interface SchoolEventBody { title: string; date: string; time: string; location: string; category: string }
export interface AdmYear { id: number; name: string; current: boolean }
export interface AdmClass { id: number; name: string; yearId: number }
export interface AdmSection { id: number; classId: number; name: string; max: number | null; enrolled: number }
export interface AdmCode { code: string; label: string }
export interface AdmOptions { years: AdmYear[]; classes: AdmClass[]; sections: AdmSection[]; stages: AdmCode[]; sources: AdmCode[]; docTypes: AdmCode[] }
export interface AdmCounts { applications: number; enquiries: number; waitlist: number; offers: number; admitted: number }
export interface AdmApp { id: number; applicationNo: string; studentName: string; grade: string | null; classId: number | null; yearId: number | null; stage: string; submittedAt: string; guardianName: string | null; phone: string | null; docs: number; docsVerified: number }
export interface AdmAppPage { items: AdmApp[]; total: number; page: number; size: number }
export interface AdmDoc { id: number; docType: string; fileName: string; size: number; verified: boolean; uploadedAt: string }
export interface AdmOffer { id: number; offerNo: string; applicationId: number; applicationNo: string; applicant: string; grade: string | null; expiresOn: string; status: string; sentAt: string | null; respondedAt: string | null; note: string | null; classId: number | null }
export interface AdmAppDetail { row: AdmApp; dob: string | null; guardianEmail: string | null; waitlistedAt: string | null; studentId: number | null; enquiryId: number | null; documents: AdmDoc[]; offer: AdmOffer | null }
export interface AdmEnquiry { id: number; enquiryNo: string; name: string; phone: string | null; email: string | null; childName: string | null; grade: string | null; source: string | null; status: string; followUpOn: string | null; note: string | null; applicationId: number | null; createdAt: string }
export interface AdmEnquiryPage { items: AdmEnquiry[]; total: number; page: number; size: number }
export interface AdmWaitRow { rank: number; id: number; applicationNo: string; studentName: string; grade: string; waitlistedOn: string }
export interface AdmWaitlist { seats: number | null; items: AdmWaitRow[] }
export interface AdmOfferPage { items: AdmOffer[]; total: number; page: number; size: number }
export interface AdmAdmittedRow { applicationId: number; admissionNo: string | null; studentId: number | null; student: string; grade: string | null; section: string | null; enrolledOn: string | null }
export interface AdmAdmittedPage { items: AdmAdmittedRow[]; total: number; page: number; size: number }
export interface AdmAppBody { studentName: string; dob: string; academicYearId: number | null; classId: number | null; guardianName: string; phone: string; email: string; submit: boolean; enquiryId?: number | null }
export interface AdmEnquiryBody { name: string; phone: string; email: string; childName: string; grade: string; source: string; followUpOn: string; note: string }
export interface StuCode { code: string; label: string }
export interface StuOptions { relationships: StuCode[]; docTypes: StuCode[] }
export interface StuRow { id: number; admissionNo: string; name: string; grade: string | null; classId: number | null; yearId: number | null; section: string | null; sectionId: number | null; active: boolean }
export interface StuPage { items: StuRow[]; total: number; page: number; size: number; active: number; inactive: number }
export interface StuDoc { id: number; docType: string; fileName: string; size: number; uploadedAt: string }
export interface StuDetail { row: StuRow; yearName: string | null; dob: string | null; joiningDate: string | null; guardianName: string | null; relationship: string | null; phone: string | null; email: string | null; address: string | null; inactiveReason: string | null; applicationId: number | null; createdAt: string | null; documents: StuDoc[] }
export interface StuBody { fullName: string; dob: string; academicYearId: number | null; classId: number | null; sectionId: number | null; joiningDate: string; guardianName: string; relationship: string; phone: string; email: string; address: string }
export interface AcaTeacher { id: number; name: string }
export interface AcaSec { id: number; classId: number; grade: string; yearId: number; name: string; teacherId: number | null; teacher: string | null; room: string | null; max: number | null; students: number; active: boolean }
export interface AcaSubjectOpt { id: number; yearId: number; name: string; code: string; category: string }
export interface AcaClassSubject { classId: number; subjectId: number; code: string; name: string; category: string; periods: number }
export interface AcaOptions { years: AdmYear[]; classes: AdmClass[]; sections: AcaSec[]; subjects: AcaSubjectOpt[]; classSubjects: AcaClassSubject[]; teachers: AcaTeacher[]; categories: string[] }
export interface AcaSubjectBody { classId: number | null; subjectId?: number | null; name?: string; code?: string; category?: string; periods: number | null }
export interface AcaSecBody { yearId?: number | null; classId?: number | null; newGrade?: string; name: string; teacherId: number | null; room: string; maxStudents: number | null }
export interface AcaSlot { id: number; name: string; type: string; start: string; end: string }
export interface AcaCell { slotId: number; dow: number; subjectId: number; subject: string; teacherId: number | null; teacher: string | null }
export interface AcaLoad { subjectId: number; subject: string; planned: number; scheduled: number }
export interface AcaHoliday { name: string; start: string; end: string }
export interface AcaTimetable { section: AcaSec; slots: AcaSlot[]; cells: AcaCell[]; loads: AcaLoad[]; status: string; publishedAt: string | null; holidays: AcaHoliday[] }
export interface AcaHw { id: number; title: string; description: string | null; sectionId: number; classId: number; grade: string; section: string; subjectId: number; subject: string; dueDate: string; status: string; createdBy: string | null; createdAt: string }
export interface AcaHwPage { items: AcaHw[]; total: number; page: number; size: number }
export interface AcaHwBody { sectionId: number | null; subjectId: number | null; title: string; description: string; dueDate: string; status: string }
export interface AcaAsg extends AcaHw { maxMarks: number; submitted: number; graded: number; total: number }
export interface AcaAsgPage { items: AcaAsg[]; total: number; page: number; size: number }
export interface AcaAsgBody extends AcaHwBody { maxMarks: number | null }
export interface AcaSubmission { studentId: number; admissionNo: string; name: string; submitted: boolean; submittedAt: string | null; marks: number | null; remarks: string | null }
export interface AcaWorkFilter { classId?: number | null; sectionId?: number | null; subjectId?: number | null; status?: string }
export interface FinTerm { id: number; yearId: number; name: string; start: string; end: string }
export interface FinOptions { years: AdmYear[]; terms: FinTerm[]; classes: AdmClass[]; frequencies: AdmCode[]; modes: AdmCode[] }
export interface FinStudent { id: number; admissionNo: string; name: string; grade: string | null; section: string | null }
export interface FinInvoice { id: number; invoiceNo: string; studentId: number; student: string; admissionNo: string; grade: string | null; feeType: string; term: string | null; amount: number; net: number; paid: number; balance: number; dueDate: string | null; status: string }
export interface FinInvoicePage { items: FinInvoice[]; total: number; page: number; size: number; billed: number; collected: number; outstanding: number }
export interface FinPayRow { id: number; receiptNo: string; amount: number; paidOn: string; mode: string; reference: string | null; notes: string | null; refundable: number }
export interface FinInvoiceDetail { row: FinInvoice; concession: number; scholarship: number; payments: FinPayRow[] }
export interface FinStudentPay { paymentId: number; receiptNo: string; invoiceNo: string; feeType: string; paidOn: string; amount: number; refundable: number }
export interface FinPayBody { invoiceId: number | null; amount: number | null; paidOn: string; mode: string; reference: string; notes: string }
export interface FinReceipt { paymentId: number; receiptNo: string; school: string; paidOn: string; amount: number; mode: string; reference: string | null; notes: string | null; invoiceNo: string; feeType: string; student: string; admissionNo: string; grade: string | null; section: string | null; invoiceNet: number; balance: number; receivedBy: string | null }
export interface FinStructure { id: number; yearId: number; classId: number; grade: string; feeHead: string; frequency: string; amount: number; active: boolean; invoices: number }
export interface FinStructureBody { yearId: number | null; classId: number | null; feeHead: string; frequency: string; amount: number | null; active: boolean }
export interface FinGenBody { yearId: number | null; classId: number | null; termId: number | null; dueDate: string }
export interface FinGenResult { created: number; existing: number; termFeesSkipped: number; students: number }
export interface FinConcession { id: number; student: string; admissionNo: string; grade: string | null; invoiceNo: string | null; feeHead: string | null; percent: number | null; amount: number; reason: string | null; status: string; requestedAt: string }
export interface FinConcessionPage { items: FinConcession[]; total: number; page: number; size: number }
export interface FinScholarship { id: number; studentId: number; student: string; admissionNo: string; name: string; award: number; applied: number; validity: string; status: string; year: string }
export interface FinScholarshipPage { items: FinScholarship[]; total: number; page: number; size: number }
export interface FinRefund { id: number; refundNo: string; student: string; admissionNo: string; receiptNo: string; amount: number; reason: string | null; status: string; requestedAt: string; decidedAt: string | null }
export interface FinRefundPage { items: FinRefund[]; total: number; page: number; size: number }
export interface PlatformAsset { present: boolean; fileName: string | null; size: number; updatedAt: string | null }
export interface PlatformSettings { values: Record<string, string>; logo: PlatformAsset; favicon: PlatformAsset; options: Record<string, string[]>; updatedAt: string | null }
export interface SysOverview {
  header: { health: SysCard; instances: number; instancesNew: number; storageUsed: number; capacityGb: number; storagePercent: number; security: SysCard; issues: string[]; lastBackup: SysBackup | null };
  instances: SysInstance[]; integrations: SysIntegration[]; data: SysDataRow[]; security: SysSecurityRow[]; monitoring: SysService[]; backups: SysBackup[]; config: Record<string, string>;
}

/* ---- support & tickets */
export type TicketStatus = "OPEN" | "IN_PROGRESS" | "AWAITING_CUSTOMER" | "RESOLVED" | "CLOSED";
export type TicketPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";
export interface SupportTicket { id: number; ticketNo: string; subject: string; category: string; priority: TicketPriority; status: TicketStatus; institutionId: number | null; institution: string | null; requester: string | null; assignedTo: number | null; assignedName: string | null; escalated: boolean; createdBy: string | null; createdAt: string; updatedAt: string }
export interface SupportDetail { ticket: SupportTicket; description: string | null; messages: number; attachments: number }
export interface SupportPage { items: SupportTicket[]; total: number; page: number; size: number }
export interface SupportMetric { value: number; change: number | null }
export interface SupportSummary { total: SupportMetric; open: SupportMetric; inProgress: SupportMetric; awaiting: SupportMetric; resolved: SupportMetric }
export interface SupportOptions { categories: CommOption[]; agents: CommOption[]; institutions: CommOption[] }
export interface TicketMessage { id: number; author: string | null; body: string; internal: boolean; createdAt: string }
export interface TicketEvent { actor: string | null; text: string; createdAt: string }
export interface TicketAttachment { id: number; fileName: string; contentType: string | null; size: number; uploadedBy: string | null; createdAt: string }
export interface KbArticle { id: number; title: string; category: string; body: string; published: boolean; createdBy: string | null; updatedAt: string }
export interface TicketCreateBody { subject: string; description: string; category: string; priority: string; institutionId: number | null; requester: string; assigneeId: number | null }

/* ---- reports & analytics */
export type ReportFormat = "PDF" | "EXCEL" | "CSV";
export type ReportFrequency = "DAILY" | "WEEKLY" | "MONTHLY";
export interface ReportMetric { value: number | null; change: number | null }
export interface ReportOverview {
  stats: { institutions: ReportMetric; users: ReportMetric; students: ReportMetric; attendance: ReportMetric; revenue: ReportMetric };
  enrollment: { month: string; fresh: number; total: number }[];
  modules: { name: string; value: number; percent: number }[];
  moduleTotal: number;
  top: { id: number; name: string; activeUsers: number }[];
}
export interface ReportTemplateDef { code: string; name: string; category: string; description: string; icon: string; available: boolean; note: string | null }
export interface GeneratedReport { id: number; name: string; template: string; category: string; format: ReportFormat; status: string; rowCount: number; institution: string | null; generatedBy: string | null; generatedAt: string }
export interface ReportSchedule { id: number; name: string; template: string; category: string; format: ReportFormat; frequency: ReportFrequency; rangeDays: number; institutionId: number | null; institution: string | null; recipients: string | null; status: "ACTIVE" | "PAUSED"; nextRun: string; lastRun: string | null }
export interface ReportScheduleBody { name: string; template: string; format: string; frequency: string; days: number | null; institutionId: number | null; recipients: string }
export interface ReportGenerateBody { template: string; format: string; days: number; institutionId: number | null; schedule: { frequency: string; recipients: string } | null }
export interface ReportGenerated { report: GeneratedReport; csv: string; schedule: ReportSchedule | null }

/* ---- platform communications */
export type CommType = "ANNOUNCEMENT" | "EMAIL" | "IN_APP" | "SMS" | "PUSH";
export type CommStatus = "DRAFT" | "SCHEDULED" | "SENT";
export type AudienceKind = "ALL_USERS" | "USER_GROUPS" | "INSTITUTIONS" | "CLASSES";
export interface CommRow { id: number; title: string; description: string | null; type: CommType; priority: string; audienceKind: AudienceKind; targets: string[]; audienceLabel: string; subject: string | null; body: string | null; status: CommStatus; scheduledAt: string | null; sentAt: string | null; recipients: number | null; createdAt: string }
export interface CommPage { items: CommRow[]; total: number; page: number; size: number }
export interface CommSummary { total: number; createdThisMonth: number; sent: number; drafts: number; scheduled: number; audienceReached: number }
export interface CommOption { code: string; label: string }
export interface CommOptions { groups: CommOption[]; institutions: CommOption[]; sections: CommOption[] }
export interface CommBody { title: string; description: string; type: string; priority: string; audienceKind: string; targets: string[]; subject: string; body: string; action: "DRAFT" | "SEND" | "SCHEDULE"; scheduledAt: string | null }

/* ---- modules & features */
export interface ModuleRow { code: string; name: string; category: string; description: string; icon: string; enabled: boolean; featuresEnabled: number; featuresTotal: number; institutions: number }
export interface ModulesStats { modules: number; modulesEnabled: number; features: number; featuresEnabled: number; institutionsUsing: number; institutionsNewThisMonth: number; customConfigs: number; updatedThisMonth: number }
export interface ModulesOverview { stats: ModulesStats; modules: ModuleRow[] }
export interface ModuleFeature { code: string; name: string; description: string; enabled: boolean; defaultEnabled: boolean }
export interface ModuleDetail { module: ModuleRow; recordNoun: string; features: ModuleFeature[]; settings: Record<string, string> }
export interface ModuleAccessRow { institutionId: number; institutionName: string; enabled: boolean }
export interface ModuleUsage { institutions: number; totalInstitutions: number; featuresEnabled: number; featuresTotal: number; lastChanged: string | null }
export interface ModuleAuditItem { at: string; actor: string | null; description: string }

/* ---- subscription & billing overview */
export interface BillingStats { institutions: number; newThisMonth: number; annualRevenue: number; financialYear: string; growthPct: number | null; paymentsThisYear: number; active: number; trial: number; expiring: number; expired: number; subscribed: number; }
export interface BillingCount { key: string; count: number; }
export interface BillingSubRow { institutionId: number; institutionName: string; plan: string; startDate: string | null; endDate: string | null; status: string; cycle: string; amount: number; }
export interface BillingRenewalRow { institutionId: number; institutionName: string; plan: string | null; renewalDate: string; daysLeft: number; amount: number | null; }
export interface InvoiceRow { id: number; invoiceNo: string; institutionId: number; institutionName: string; issueDate: string; dueDate: string; subtotal: number; taxAmount: number; amount: number; description: string | null; status: "PAID" | "PENDING" | "OVERDUE"; paidOn: string | null; }
export interface InvoiceBody { institutionId: number | null; subtotal: number | null; issueDate: string | null; dueDate: string | null; description: string | null; }
export interface PaymentMethodRow { id: number; brand: string; last4: string; expiryMonth: number; expiryYear: number; isDefault: boolean; expired: boolean; }
export interface PaymentMethodBody { brand: string; last4: string; expiryMonth: number | null; expiryYear: number | null; makeDefault: boolean; }
export interface InvoiceDetail { invoice: InvoiceRow; billTo: string; institutionEmail: string; taxName: string; taxRate: string; template: string; paymentTerms: string; }
export interface BillingOverview { stats: BillingStats; revenue: RevenueSummary; statuses: BillingCount[]; plans: BillingCount[]; subscriptions: BillingSubRow[]; renewals: BillingRenewalRow[]; invoices: InvoiceRow[]; methods: PaymentMethodRow[]; settings: Record<string, string>; }

export interface MsgCode { code: string; label: string }
export interface MsgOptions { classes: { id: number; name: string }[]; sections: { id: number; classId: number; name: string }[]; audiences: MsgCode[]; channels: MsgCode[]; categories: MsgCode[]; announcementAudiences: MsgCode[] }
export interface MsgSend { audience: string; classId?: number | null; sectionId?: number | null; channel: string; subject: string; body: string; scheduleDate?: string | null; scheduleTime?: string | null }
export interface MsgRow { id: number; subject: string; audience: string; channel: string; status: string; sentAt: string | null; scheduledAt: string | null; recipients: number; reachable: number; note: string | null; createdBy: string | null }
export interface MsgPage { items: MsgRow[]; total: number; page: number; size: number }
export interface MsgRecipient { name: string; studentName: string | null; contact: string | null; reachable: boolean }
export interface MsgDetail { row: MsgRow; body: string; recipients: MsgRecipient[]; truncated: boolean }
export interface MsgTemplate { id: number; name: string; category: string; channel: string; subject: string; body: string }
export type MsgTemplateBody = Omit<MsgTemplate, "id">;
export interface MsgNotif { id: number; kind: string; title: string; body: string | null; link: string | null; createdAt: string; read: boolean }
export interface MsgNotifPage { items: MsgNotif[]; total: number; page: number; size: number; unread: number }
export interface MsgAnnouncement { id: number; title: string; body: string; audience: string; publishDate: string; status: string; createdBy: string | null }
export interface MsgAnnouncementPage { items: MsgAnnouncement[]; total: number; page: number; size: number }
export type MsgAnnouncementBody = { title: string; body: string; audience: string; publishDate: string; status: string };

export interface CalOptions { types: { code: string; label: string }[]; audiences: { code: string; label: string }[]; reminders: { code: string; label: string }[]; classes: { id: number; name: string }[]; sections: { id: number; classId: number; name: string }[] }
export interface CalEvent { id: number; title: string; type: string; allDay: boolean; startDate: string; startTime: string | null; endDate: string; endTime: string | null; audience: string; classId: number | null; sectionId: number | null; audienceLabel: string; location: string | null; description: string | null; reminder: string; createdBy: string | null }
export interface CalEventBody { title: string; type: string; allDay: boolean; startDate: string; startTime: string; endDate: string; endTime: string; audience: string; classId: number | null; sectionId: number | null; location: string; description: string; reminder: string }

export interface RptOptions { years: { id: number; name: string; current: boolean }[]; classes: { id: number; yearId: number; name: string }[]; sections: { id: number; classId: number; name: string }[]; terms: { id: number; yearId: number; name: string }[]; subjects: { id: number; yearId: number; name: string }[]; reports: { code: string; tab: string; group: string; label: string; available: boolean; reason: string | null }[]; sources: { code: string; label: string; columns: { key: string; label: string; aggregate: boolean }[] }[] }
export interface RptRun { report: string; yearId?: number | null; classId?: number | null; sectionId?: number | null; termId?: number | null; subjectId?: number | null }
export interface RptCustom { name: string; source: string; columns: string[]; yearId?: number | null; classId?: number | null; sectionId?: number | null }
export interface RptTable { title: string; subtitle: string; columns: string[]; numeric: boolean[]; rows: string[][]; total: string[] | null; truncated: boolean; note: string | null }
export interface RptSaved { id: number; name: string; source: string; columns: string[]; yearId: number | null; classId: number | null; sectionId: number | null; createdBy: string | null }

export interface SetCode { code: string; label: string }
export interface SetGeneral { name: string; academicYearId: number | null; language: string; timeZone: string; dateFormat: string; hasLogo: boolean }
export interface SetAcademic { gradingScale: string; periodDuration: number; attendancePerPeriod: boolean; lateMarkingAllowed: boolean; lateMarkingMinutes: number; termsSummary: string; gradesSummary: string }
export interface SetAdmissions { yearId: number | null; opens: string | null; closes: string | null; documents: string[]; workflow: string }
export interface SetFees { currency: string; billingFrequency: string; dueDateRule: string; lateFeeRule: string; lateFeeAmount: number; receiptPrefix: string }
export interface SetIntegration { service: string; label: string; provider: string | null; status: string; providers: string[] }
export interface SetOptions { years: { id: number; name: string; current: boolean }[]; languages: string[]; timeZones: string[]; dateFormats: string[]; gradingScales: SetCode[]; documents: string[]; workflows: SetCode[]; currencies: string[]; billing: SetCode[]; dueRules: SetCode[]; lateRules: SetCode[]; roles: SetCode[] }
export interface SetAll { general: SetGeneral; academic: SetAcademic; admissions: SetAdmissions; fees: SetFees; integrations: SetIntegration[]; options: SetOptions }
export interface SetUser { id: number; fullName: string; email: string; userType: string; role: string; status: string; canSignIn: boolean; self: boolean }
export interface SetInvited { user: SetUser; temporaryPassword: string | null; canSignIn: boolean }

export interface ExCode { code: string; label: string }
export interface ExOptions { years: { id: number; name: string; current: boolean }[]; terms: { id: number; yearId: number; name: string }[]; classes: { id: number; yearId: number; name: string }[]; sections: { id: number; classId: number; className: string; name: string }[]; classSubjects: { classId: number; subjectId: number; name: string }[]; types: ExCode[]; scales: ExCode[] }
export interface ExExam { id: number; name: string; yearId: number; termId: number | null; termName: string | null; type: string; typeLabel: string; startDate: string; endDate: string; scale: string; passPercent: number; published: boolean; stage: string; sectionIds: number[]; gradesLabel: string; papers: number; createdBy: string | null }
export interface ExExamBody { name: string; yearId: number | null; termId: number | null; type: string; sectionIds: number[]; startDate: string; endDate: string; scale: string; passPercent: number | null }
export interface ExUpcoming { examId: number; examName: string; subject: string; grade: string; date: string; stage: string }
export interface ExOverview { scheduled: number; inProgress: number; pendingReview: number; upcoming: ExUpcoming[]; exams: ExExam[] }
export interface ExPaper { id: number; examId: number; classId: number; className: string; subjectId: number; subjectName: string; date: string; startTime: string; endTime: string; room: string | null; maxMarks: number }
export interface ExBand { grade: string; min: number | null; max: number | null; remark: string | null }
export interface ExEntryRow { studentId: number; admissionNo: string; name: string; marks: number | null; absent: boolean }
export interface ExEntry { status: string; maxMarks: number; passPercent: number; editable: boolean; reviewedBy: string | null; rows: ExEntryRow[] }
export interface ExTable { title: string; subtitle: string; columns: string[]; numeric: boolean[]; rows: string[][]; total: string[] | null; note: string | null }

// ---- School attendance
export interface AtCode { code: string; label: string }
export interface AtOptions { today: string; yearName: string | null; classes: { id: number; name: string }[]; sections: { id: number; classId: number; className: string; name: string }[]; terms: { id: number; name: string; startDate: string; endDate: string }[]; minPercent: number; countLate: boolean; countLeave: boolean; adjustmentEnabled: boolean; statuses: AtCode[]; leaveTypes: AtCode[] }
export interface AtStudent { id: number; admissionNo: string; name: string; grade: string }
export interface AtDay { date: string; schoolDay: boolean; reason: string | null }
export interface AtOverview { day: AtDay; total: number; present: number; absent: number; onLeave: number; late: number; notMarked: number; presentPercent: number; absentPercent: number; leavePercent: number; recent: { student: string; grade: string | null; status: string }[] }
export interface AtDailyRow { studentId: number; admissionNo: string; name: string; status: string | null; remarks: string | null; fromLeave: boolean }
export interface AtDaily { day: AtDay; editable: boolean; lockReason: string | null; sectionName: string; rows: AtDailyRow[] }
export interface AtLeave { id: number; studentId: number; student: string; admissionNo: string; grade: string; type: string; typeLabel: string; from: string; to: string; reason: string | null; status: string; decidedBy: string | null }
export interface AtTrends { average: number; lowestMonth: string | null; lowest: number; chronic: number; minPercent: number; months: { month: string; rate: number; below: number }[] }
export interface AtCalendar { student: string; grade: string; month: string; days: { date: string; status: string | null; off: string | null }[]; present: number; absent: number; late: number; leave: number }

// ---- Staff management
export interface SfCode { code: string; label: string }
export interface SfOptions { departments: { id: number; name: string }[]; designations: { staffType: string; name: string }[]; staffTypes: SfCode[]; leaveTypes: SfCode[]; staff: { id: number; code: string; name: string; departmentId: number | null; active: boolean }[]; today: string }
export interface SfLeave { id: number; teacherId: number; staff: string; code: string; type: string; typeLabel: string; from: string; to: string; days: number; reason: string | null; status: string; decidedBy: string | null }
export interface SfOverview { total: number; teaching: number; nonTeaching: number; onLeave: number; upcoming: SfLeave[] }
export interface SfStaff { id: number; code: string; name: string; email: string | null; phone: string | null; departmentId: number | null; department: string | null; designation: string | null; staffType: string; typeLabel: string; joiningDate: string | null; active: boolean; onLeave: boolean }
export interface SfStaffBody { fullName: string; email: string; phone: string; departmentId: number | null; designation: string; staffType: string; joiningDate: string }
export interface SfDept { id: number; name: string; headId: number | null; head: string | null; staff: number }
export interface SfCycle { id: number; name: string; dueDate: string; total: number; completed: number }
export interface SfAppraisal { id: number; cycleId: number; teacherId: number; staff: string; department: string | null; reviewerId: number | null; reviewer: string | null; dueDate: string; status: string; rating: number | null; comments: string | null }
export interface SfTraining { id: number; title: string; date: string; time: string | null; venue: string | null; trainer: string | null; description: string | null; status: string; participants: number; teacherIds: number[] }
export interface SfTrainingBody { title: string; date: string; time: string; venue: string; trainer: string; description: string; teacherIds: number[] }
export interface SfVacancy { id: number; position: string; departmentId: number | null; department: string | null; openings: number; description: string | null; closingDate: string | null; status: string; applicants: number; hired: number }
export interface SfVacancyBody { position: string; departmentId: number | null; openings: number | null; description: string; closingDate: string }
export interface SfApplicant { id: number; vacancyId: number; name: string; email: string | null; phone: string | null; status: string; notes: string | null; appliedAt: string }
export interface SfApplicantBody { name: string; email: string; phone: string; notes: string; status: string }

// ---- School transport desk
export interface TrCode { code: string; label: string }
export interface TrOptions { today: string; routes: { id: number; name: string; code: string; tripType: string; status: string; vehicleId: number | null }[]; vehicles: { id: number; number: string; type: string; capacity: number; status: string; driver: string | null }[]; classes: { id: number; name: string }[]; sections: { id: number; classId: number; className: string; name: string }[]; tripTypes: TrCode[]; vehicleTypes: TrCode[]; tripStatuses: TrCode[] }
export interface TrOverview { routes: number; vehicles: number; students: number; trips: { routeId: number; route: string; tripType: string; vehicle: string | null; status: string; delayMinutes: number }[] }
export interface TrRoute { id: number; name: string; code: string; tripType: string; vehicleId: number | null; vehicle: string | null; stops: number; students: number; status: string }
export interface TrRouteBody { name: string; code: string; vehicleId: number | null; tripType: string; stops: string }
export interface TrStop { id: number; name: string; sequence: number; arrival: string | null; students: number }
export interface TrVehicleBody { vehicleNo: string; registrationNo: string; type: string; make: string; model: string; seatingCapacity: number | null }
export interface TrStudent { id: number; admissionNo: string; name: string; pickupRoute: string | null; dropRoute: string | null }
export interface TrAllocation { id: number; studentId: number; student: string; admissionNo: string; grade: string; routeId: number; route: string; tripType: string; stopId: number; stop: string }
export interface TrLive { routeId: number; route: string; tripType: string; vehicle: string | null; hasTrip: boolean; status: string; delayMinutes: number; currentStopId: number | null; updatedAt: string | null; eta: string | null; stops: { id: number; name: string; sequence: number; arrival: string | null; reached: boolean; current: boolean }[] }
export interface TrStaff { key: string; kind: string; id: number; name: string; role: string; phone: string; licenseNo: string | null; licenseExpiry: string | null; vehicleId: number | null; vehicle: string | null; status: string }
export interface TrStaffBody { role: string; name: string; phone: string; licenseNo: string; licenseExpiry: string; vehicleId: number | null; status: string }


// ---------------------------------------------------------------- teacher portal
export interface TcSecOpt { sectionId: number; classId: number; label: string; classTeacher: boolean }
export interface TcPair { sectionId: number; subjectId: number; sectionLabel: string; subject: string }
export interface TcOptions { today: string; linked: boolean; sections: TcSecOpt[]; pairs: TcPair[]; minAttendance: number; schoolName: string | null; designation: string | null; yearName: string | null }
export interface TcQual { id: number; title: string; institute: string | null; year: number | null; status: "PENDING" | "VERIFIED" }
export interface TcAssignRow { subject: string; classLabel: string; role: string }
export interface TcNotif { assignEmail: boolean; assignApp: boolean; parentEmail: boolean; parentApp: boolean; announceEmail: boolean; announceApp: boolean }
export interface TcPrefs { language: string; timeZone: string; dateFormat: string; defaultSectionId: number | null }
export interface TcProfile { linked: boolean; id: number | null; name: string | null; staffCode: string | null; email: string | null; phone: string | null; designation: string | null; department: string | null; joiningDate: string | null; about: string | null; subjects: string[]; classTeacherOf: string[]; sectionsTaught: number; quals: TcQual[]; firstName: string | null; lastName: string | null; yearName: string | null; classes: string[]; assignments: TcAssignRow[]; notif: TcNotif; prefs: TcPrefs; sectionOptions: TcSecOpt[] }
export interface TcPeriod { slot: string; start: string; end: string; type: string; sectionLabel: string; sectionId: number; subject: string; room: string | null; status: string }
export interface TcTodo { kind: string; title: string; detail: string; tag: string; link: string }
export interface TcChip { label: string; students: number }
export interface TcEvent { id: number; title: string; date: string; endDate: string; time: string | null; location: string | null; category: string }
export interface TcNotice { id: number; title: string; body: string; publishDate: string; audience: string }
export interface TcHome { linked: boolean; today: string; name: string | null; designation: string | null; schoolName: string | null; yearName: string | null; sections: number; students: number; periodsToday: number; periodsDone: number; attendanceMarked: number; attendanceTotal: number; attendancePending: number; toGrade: number; marksPending: number; messagesSent: number; classes: TcChip[]; schedule: TcPeriod[]; todo: TcTodo[]; events: TcEvent[]; notices: TcNotice[] }
export interface TcClass { sectionId: number; classId: number; grade: string; section: string; label: string; room: string | null; students: number; classTeacher: boolean; subjects: string[]; attendancePct: number | null; atRisk: number; classTeacherName: string | null; yearName: string | null }
export interface TcRosterRow { studentId: number; admissionNo: string; name: string; guardian: string | null; guardianPhone: string | null; attendancePct: number | null; atRisk: boolean }
export interface TcRoster { info: TcClass; students: TcRosterRow[] }
export interface TcSlot { id: number; name: string; start: string; end: string; type: string }
export interface TcCell { dow: number; slotId: number; sectionId: number; sectionLabel: string; subject: string; room: string | null }
export interface TcFile { id: number; name: string; size: number }
export interface TaOpt { code: string; label: string }
export interface TaOptions { categories: TaOpt[]; targets: TaOpt[]; sections: TcSecOpt[]; unread: number }
export type TaStatus = "DRAFT" | "SCHEDULED" | "PUBLISHED";
export interface TaRow { id: number; title: string; category: string; target: string; audienceLabel: string; sectionId: number | null; publishDate: string; status: TaStatus; by: string; mine: boolean; unread: boolean; fileId: number | null; fileName: string | null; updatedOn: string }
export interface TaDetail { row: TaRow; body: string }
export interface TaBody { title: string; category: string; target: string; sectionId: number | null; body: string; fileId: number | null; publishDate: string; action: "DRAFT" | "SCHEDULE" | "PUBLISH" }
export interface TaAlerts { announcements: number; meetings: number; total: number }
export interface TsExtras { meetEmail: boolean; meetApp: boolean; theme: "SYSTEM" | "LIGHT" | "DARK"; photoFileId: number | null }

export interface TcAttach { id: number; fileId: number | null; fileName: string | null }
export interface TcQuestion { id: number; subjectId: number | null; subject: string | null; topic: string | null; qtype: string; text: string; marks: number }
export interface TcQuestionBody { subjectId: number | null; topic: string; qtype: string; text: string; marks: number | null }
export interface TcTerm { id: number; name: string }
export interface TcTest { examId: number; sectionId: number; subjectId: number; sectionLabel: string; subject: string; name: string; termId: number | null; term: string | null; date: string; startTime: string | null; endTime: string | null; maxMarks: number; examStatus: string; phase: string; mine: boolean; canEdit: boolean; instructions: string | null; fileId: number | null; fileName: string | null; resultStatus: string; entered: number; total: number }
export interface TcTestBody { sectionId: number | null; subjectId: number | null; termId: number | null; name: string; date: string; startTime: string; endTime: string; maxMarks: number | null; instructions: string; fileId: number | null; status: string }
export interface TcAttException { studentId: number; admissionNo: string; name: string; status: string; remarks: string | null }
export interface TcAttDaySummary { date: string; sectionLabel: string; schoolDay: boolean; offReason: string | null; canEdit: boolean; total: number; marked: number; present: number; absent: number; late: number; onLeave: number; exceptions: TcAttException[] }
export interface TcAttReportRow { studentId: number; admissionNo: string; name: string; present: number; absent: number; late: number; onLeave: number; marked: number; pct: number | null }
export interface TcAttReport { sectionLabel: string; from: string; to: string; minPercent: number; students: number; days: number; classPct: number | null; rows: TcAttReportRow[] }
export interface TcMonthDay { date: string; lessons: number; holiday: string | null; events: TcEvent[] }
export interface TcMonth { month: string; days: TcMonthDay[] }
export interface TcWeek { slots: TcSlot[]; cells: TcCell[]; unpublishedSections: number; periodsPerWeek: number }
export interface TcAttSummary { sectionId: number; label: string; total: number; marked: number; present: number; absent: number; late: number; onLeave: number }
export interface TcLeave { id: number; student: string; admissionNo: string; section: string; type: string; from: string; to: string; reason: string | null; status: string }
export interface TcAttToday { date: string; sections: TcAttSummary[]; leaves: TcLeave[] }
export interface TcExamTask { examId: number; exam: string; examType: string; startDate: string; endDate: string; sectionId: number; sectionLabel: string; subjectId: number; subject: string; paperDate: string | null; paperTime: string | null; maxMarks: number | null; resultStatus: string; entered: number; total: number }
export interface TcStudentProgress { studentId: number; admissionNo: string; name: string; attendancePct: number | null; examPct: number | null; assignmentPct: number | null; assignmentsDone: number; assignmentsTotal: number; atRisk: boolean; grade: string | null }
export interface TcProgress { sectionLabel: string; subjectId: number | null; subject: string | null; students: number; avgAttendance: number | null; avgExam: number | null; avgAssignment: number | null; atRisk: number; minAttendance: number; rows: TcStudentProgress[] }
export interface TcInbox { source: string; id: number; from: string; subject: string; when: string; unread: boolean; hasFile: boolean }
export interface TcOut { source: string; id: number; to: string; subject: string; when: string }
export interface TcMsgDetail { source: string; id: number; from: string; to: string | null; subject: string; body: string; when: string; fileId: number | null; fileName: string | null }
export interface TcRecip { kind: "ADMIN" | "CLASS" | "TEACHER"; id: number | null; label: string }
export interface TcComposeBody { kind: string; id: number | null; subject: string; body: string; fileId: number | null }
export interface TsCode { code: string; label: string }
export interface TsRow { studentId: number; rollNo: string; name: string; status: string; attendancePct: number | null; avgMarks: number | null; grade: string | null; lowAttendance: boolean; needsSupport: boolean; isNew: boolean }
export interface TsOverview { sectionLabel: string; total: number; newCount: number; onLeave: number; alerts: number; needSupport: number; minAttendance: number; rows: TsRow[]; categories: TsCode[] }
export interface TsDay { date: string; status: string; remarks: string | null }
export interface TsHistory { studentId: number; name: string; section: string; from: string; to: string; present: number; absent: number; late: number; onLeave: number; pct: number | null; minAttendance: number; days: TsDay[] }
export interface TsNote { id: number; studentId: number; student: string; admissionNo: string | null; category: string; categoryLabel: string; date: string; note: string; followUpDate: string | null; followUpStatus: "NONE" | "PENDING" | "COMPLETED"; overdue: boolean; by: string; mine: boolean }
export interface TsNoteBody { studentId: number | null; category: string; date: string; note: string; followUpDate: string | null }
export interface TsGuardian { studentId: number; admissionNo: string | null; student: string; guardianName: string | null; relationship: string | null; phone: string | null }
export type TrType = "PDF" | "DOC" | "SHEET" | "PPT" | "IMAGE" | "LINK";
export type TrVisibility = "PRIVATE" | "TEACHERS" | "SCHOOL";
export interface TrRow { id: number; title: string; type: TrType; fileId: number | null; fileName: string | null; linkUrl: string | null; sectionId: number | null; classLabel: string | null; subjectId: number | null; subject: string | null; topic: string | null; visibility: TrVisibility; description: string | null; sharedBy: string; date: string; mine: boolean; shareIds: number[]; sharedWith: string[] }
export interface TrBody { title: string; sectionId: number | null; subjectId: number | null; topic: string | null; type: string; visibility: string; description: string | null; fileId: number | null; linkUrl: string | null; shareWith: number[] }
export interface TmRow { id: number; date: string; start: string; end: string; duration: number; studentId: number; student: string; admissionNo: string | null; classLabel: string | null; guardian: string | null; relation: string | null; phone: string | null; topic: string; mode: string; place: string | null; agenda: string | null; source: "TEACHER" | "PARENT"; status: string; outcome: string | null; outcomeNotes: string | null; followUpDate: string | null; followUpStatus: "NONE" | "PENDING" | "COMPLETED"; requestedDate: string | null; requestedTime: string | null; statusNote: string | null; ended: boolean }
export interface TmPage { summary: { upcoming: number; requests: number; completed: number; followUps: number }; rows: TmRow[] }
export interface TmBody { studentId: number | null; topic: string; date: string; startTime: string; duration: number; mode: string; place: string | null; agenda: string | null }
export interface TmSlot { date: string; startTime: string; duration: number; mode?: string | null; place?: string | null }
export interface TcParent { studentId: number; admissionNo: string | null; student: string; guardian: string | null; phone: string | null; lastContact: string | null; messages: number }
export interface TcThreadMsg { id: number; direction: "OUT" | "IN"; author: string; subject: string; body: string; when: string; fileId: number | null; fileName: string | null }
export interface TcThread { studentId: number; student: string; guardian: string | null; phone: string | null; section: string; messages: TcThreadMsg[] }
export interface TcAnn { id: number; title: string; body: string; status: string; audience: string; sectionId: number | null; sectionLabel: string | null; publishDate: string; mine: boolean; by: string | null }
export interface TcAnnBody { sectionId: number | null; title: string; body: string; status: string }
export interface TcSubProg { subject: string; examPct: number | null; assignmentPct: number | null; done: number; total: number }
export interface TcExamProg { exam: string; subject: string; date: string; marks: number | null; max: number; absent: boolean }
export interface TcStudentDetail { studentId: number; name: string; admissionNo: string | null; section: string; guardian: string | null; attendancePct: number | null; examPct: number | null; grade: string | null; assignmentPct: number | null; minAttendance: number; subjects: TcSubProg[]; exams: TcExamProg[] }
export interface TcColumn { code: string; label: string }
export interface TcReportBody { sectionId: number | null; termId: number | null; columns: string[]; title: string }
export interface TcReportTable { title: string; subtitle: string; heads: string[]; rows: string[][] }
export interface TcSavedBody { name: string; sectionId: number | null; termId: number | null; columns: string[] }
export interface TcSaved { id: number; name: string; source: string; sectionId: number | null; sectionLabel: string | null; termId: number | null; columns: string[] }
export interface TcSent { id: number; subject: string; audience: string; channel: string; status: string; when: string; recipients: number }

// ---------------------------------------------------------------- school logins (staff / student / parent)
export interface AcSlot { slot: string; label: string; person: string; state: "NONE" | "ACTIVE" | "DISABLED"; userId: number | null; email: string | null; suggestedEmail: string | null; canSignIn: boolean; note: string | null; roleOptions: string[]; sharedChildren: number }
export interface AcLoginRow { id: number; primary: string; parent: string | null }
export interface AcIssued { slot: AcSlot; temporaryPassword: string | null; reused: boolean }


// ---------------------------------------------------------------- student / parent portal
export interface SpChild { id: number; name: string; admissionNo: string | null; sectionId: number | null; classId: number | null; className: string | null; sectionName: string | null; self: boolean }
export interface SpMe { linked: boolean; viewer: "STUDENT" | "PARENT"; viewerName: string | null; children: SpChild[]; schoolName: string | null; yearName: string | null }
export interface SpPeriod { name: string; start: string; end: string; type: string; subject: string; teacher: string | null; room: string | null; status: "COMPLETED" | "ONGOING" | "UPCOMING" }
export interface SpTask { kind: string; id: number; title: string; subtitle: string | null; date: string; time: string | null; status: string }
export interface SpItem { title: string; date: string; endDate: string; time: string | null; place: string | null; category: string }
export interface SpAnn { id: number; title: string; excerpt: string; date: string; by: string; category: string | null; fileId: number | null; fileName: string | null; unread: boolean; mine: boolean }
export interface SpAnnDetail { row: SpAnn; body: string }
export interface SpHome { child: SpChild; schoolName: string | null; yearName: string | null; date: string; schoolDay: boolean; classesTotal: number; classesDone: number; assignmentsPending: number; testsNextWeek: number; leaveNote: string | null; attendancePct: number | null; minAttendance: number; today: SpPeriod[]; tasks: SpTask[]; todayItems: SpItem[]; announcements: SpAnn[] }
export interface SpField { label: string; value: string }
export interface SpProfile { child: SpChild; classLabel: string; yearName: string | null; schoolName: string | null; overview: SpField[]; personal: SpField[]; guardian: SpField[]; medical: SpField[]; emergency: SpField[] }
export interface SpSubject { id: number; name: string; teachers: string | null; periodsPerWeek: number; examPct: number | null; grade: string | null }
export interface SpAcademics { classLabel: string; classTeacher: string | null; room: string | null; classmates: number; subjects: SpSubject[] }
export interface SpWeek { slots: { id: number; name: string; start: string; end: string; type: string }[]; cells: { dow: number; slotId: number; subject: string; teacher: string | null; room: string | null }[]; published: boolean }
export interface SpDay { date: string; schoolDay: boolean; note: string | null; periods: SpPeriod[] }
export interface SpExam { examId: number; exam: string; subject: string; date: string; start: string | null; end: string | null; maxMarks: number; past: boolean }
export interface SpLeave { id: number; type: string; typeLabel: string; from: string; to: string; reason: string; status: string; decidedBy: string | null }
export interface SpAttendance { month: string; present: number; absent: number; late: number; onLeave: number; markedDays: number; pct: number | null; minPct: number; below: boolean; days: { date: string; status: string; remarks: string | null }[]; monthPresent: number; monthAbsent: number; leaves: SpLeave[] }
export interface SpWork { kind: "ASSIGNMENT" | "HOMEWORK"; id: number; title: string; description: string | null; subject: string; dueDate: string; maxMarks: number | null; marks: number | null; status: "PENDING" | "OVERDUE" | "SUBMITTED" | "GRADED"; fileId: number | null; fileName: string | null }
export interface SpWorkList { pending: number; submitted: number; items: SpWork[] }
export interface SpOpt { code: string; label: string }
export interface SpResults { termId: number | null; termName: string | null; terms: SpOpt[]; subjects: { subject: string; obtained: number; max: number; percent: number | null; grade: string | null; exams: { exam: string; date: string; obtained: number; max: number }[] }[]; overallPct: number | null; overallGrade: string | null; totalObtained: number; totalMax: number; published: boolean }
export interface SpMsg { id: number; direction: "IN" | "OUT"; who: string; subject: string; excerpt: string; at: string; unread: boolean; teacherId: number | null }
export interface SpTeacher { id: number; name: string; subjects: string | null; classTeacher: boolean }
export interface SpGuardian { id: number; name: string; relation: string; primary: boolean; mobile: string | null; email: string | null; occupation: string | null; organization: string | null; workPhone: string | null; address: string | null; pickup: boolean; acadNotif: boolean; feeNotif: boolean }
export interface SpGuardianBody { name: string; relation: string; primary: boolean; mobile: string; email: string; occupation: string; organization: string; workPhone: string; address: string; pickup: boolean; acadNotif: boolean; feeNotif: boolean }
export interface SpEmergency { id: number; name: string; relation: string; priority: number; mobile: string; altMobile: string | null; email: string | null; address: string | null; pickup: boolean; medical: boolean; availability: string | null }
export interface SpEmergencyBody { name: string; relation: string; priority: number; mobile: string; altMobile: string; email: string; address: string; pickup: boolean; medical: boolean; availability: string }
export interface SpPDoc { id: number; name: string; category: string; uploadedOn: string; expiry: string | null; status: "PENDING" | "VERIFIED" | "REJECTED" | "EXPIRED"; fileName: string; size: number; canDelete: boolean }
export interface SpSchool { fullName: string; firstName: string; lastName: string; admissionNo: string | null; dob: string | null; gender: string | null; classLabel: string; rollNo: string | null; classTeacher: string | null; admissionDate: string | null; attendancePct: number | null; minAttendance: number; yearName: string | null; schoolName: string | null }
export interface SpProf { child: SpChild; school: SpSchool; personal: Record<string, string>; medical: Record<string, string>; guardians: SpGuardian[]; emergency: SpEmergency[]; documents: SpPDoc[]; categories: string[]; hasPhoto: boolean; completion: number; updatedAt: string | null; updatedBy: string | null }
export interface TtSlot { id: number; name: string; start: string; end: string; type: string }
export interface TtCell { dow: number; slotId: number; subjectId: number; subject: string; teacher: string | null; room: string | null }
export interface TtDay { date: string; dow: number; works: boolean; note: string | null }
export interface TtSubj { id: number; name: string; code: string; type: "Core" | "Elective"; teachers: string; periodsPerWeek: number; nextClass: string | null }
export interface TtCal { kind: "CLASS" | "HOMEWORK" | "ASSIGNMENT" | "EXAM" | "EVENT" | "HOLIDAY" | "MEETING"; refId: number; title: string; date: string; endDate: string; time: string | null; place: string | null; subject: string | null }
export interface TtTeacher { id: number; name: string; email: string | null }
export interface TtInfo { classLabel: string; classTeacher: string | null; room: string; yearName: string | null; termName: string | null; schoolName: string | null }
export interface TtWeek { start: string; end: string; days: TtDay[]; slots: TtSlot[]; cells: TtCell[]; published: boolean; info: TtInfo; subjects: TtSubj[]; events: TtCal[] }
export interface TtExam { examId: number; subjectId: number; exam: string; subject: string; type: string | null; date: string; start: string | null; end: string | null; maxMarks: number; past: boolean; status: string }
export interface TtNext { subject: string; date: string; start: string; end: string; room: string | null }
export interface TtOverview { child: SpChild; info: TtInfo; subjects: number; core: number; elective: number; classesPerWeek: number; maxPerDay: number; homeworkPending: number; homeworkDueTomorrow: number; upcomingExams: number; nextExamDate: string | null; next: TtNext | null; classesDone: number; classesTotal: number; today: SpPeriod[]; today_date: string; events: TtCal[]; subjectRows: TtSubj[]; examsUpcoming: TtExam[]; examsPast: TtExam[] }
export interface TtRes { id: number; title: string; type: string; topic: string | null; link: string | null; fileId: number | null; fileName: string | null; teacher: string | null; at: string }
export interface TtSubjDetail { subj: TtSubj; info: TtInfo; teacher: TtTeacher | null; next: TtNext | null; schedule: { day: string; period: string; start: string; end: string; room: string | null }[]; pendingWork: number; upcomingExams: number; avgPct: number | null; work: SpWork[]; exams: TtExam[]; progress: { exam: string; date: string; percent: number | null }[]; resources: TtRes[] }
export interface TtExamDetail { exam: TtExam; info: TtInfo; venue: string | null; hours: number; teacher: TtTeacher | null; resultPublished: boolean; marks: number | null; percent: number | null; grade: string | null; resources: TtRes[] }
export interface SatCounts { present: number; absent: number; late: number; halfDay: number; onLeave: number; marked: number; pct: number | null }
export interface SatRow { date: string; day: string; status: string; in: string | null; out: string | null; duration: string | null; remarks: string | null }
export interface SatTerm { id: number; name: string; start: string; end: string }
export interface SatOverview { child: SpChild; yearName: string | null; termId: number | null; from: string; to: string; terms: SatTerm[]; total: SatCounts; minPct: number; below: boolean; month: string; monthCounts: SatCounts; recent: SatRow[] }
export interface SatPage { rows: SatRow[]; total: number; page: number; size: number }
export interface SatPeriod { no: number; name: string; start: string; end: string; subject: string; teacher: string | null; room: string | null; status: string | null }
export interface SatDay { date: string; dayName: string; working: boolean; note: string | null; status: string | null; remarks: string | null; in: string | null; out: string | null; duration: string | null; markedBy: string | null; markedOn: string | null; yearName: string | null; termName: string | null; classLabel: string; periods: SatPeriod[] }
export interface SatSubj { subject: string; held: number; attended: number; absent: number; pct: number | null }
export interface SatNote { date: string; status: string; text: string }
export interface SatMonth { month: string; studentName: string; classLabel: string; admissionNo: string | null; counts: SatCounts; workingDays: number; rows: SatRow[]; offDays: string[]; subjects: SatSubj[]; notes: SatNote[] }
export interface SatMonthLine { month: string; label: string; workingDays: number; present: number; absent: number; late: number; halfDay: number; onLeave: number; pct: number | null }
export interface SatReport { yearName: string | null; termId: number | null; terms: SatTerm[]; months: SatMonthLine[]; total: SatCounts }
export interface SgItem { kind: "ASSIGNMENT" | "HOMEWORK"; id: number; title: string; subject: string; type: string; assigned: string | null; due: string; status: "PENDING" | "OVERDUE" | "DRAFT" | "SUBMITTED" | "GRADED"; maxMarks: number | null; marks: number | null; grade: string | null; submittedAt: string | null; feedback: string | null; unread: boolean }
export interface SgOverview { child: SpChild; yearName: string | null; termName: string | null; classLabel: string; total: number; pending: number; submitted: number; graded: number; subjects: { subject: string; count: number }[]; upcoming: SgItem[]; recent: SgItem[]; mySubmissions: SgItem[]; feedback: SgItem[] }
export interface SgPage { rows: SgItem[]; total: number; page: number; size: number; subjects: string[]; types: string[] }
export interface SgFile { id: number; name: string; type: string; size: number }
export interface SgDetail { item: SgItem; description: string | null; instructions: string | null; classLabel: string; yearName: string | null; termName: string | null; teacher: TtTeacher | null; assignedAt: string | null; dueTime: string; daysRemaining: number | null; allowedTypes: string; maxFileMb: number; maxFiles: number; attachmentId: number | null; attachmentName: string | null; resources: TtRes[]; submission: { status: string; note: string | null; submittedAt: string | null; files: SgFile[] } | null; feedback: { marks: number; maxMarks: number | null; percent: number | null; grade: string | null; remarks: string | null } | null; canSubmit: boolean; lockReason: string | null; timeline: { label: string; at: string | null; done: boolean }[] }
export interface RsTerm { id: number; name: string; start: string; end: string; hasData: boolean }
export interface RsSubj { subjectId: number; subject: string; max: number; obtained: number; pct: number | null; grade: string | null; result: "Passed" | "Failed"; classAvg: number | null; gradeAvg: number | null; remark: string }
export interface RsTotals { max: number; obtained: number; pct: number | null; grade: string | null }
export interface RsGrade { grade: string; count: number }
export interface RsTrend { termId: number; label: string; pct: number | null }
export interface RsBar { name: string; pct: number | null }
export interface RsOverview { child: SpChild; yearName: string | null; termId: number | null; termName: string | null; terms: RsTerm[]; published: boolean; pct: number | null; delta: number | null; grade: string | null; gradeNote: string | null; subjects: number; passed: number; distinctions: number; rank: number | null; classSize: number; rankDelta: number | null; trend: RsTrend[]; dist: RsGrade[]; top: RsBar[]; improve: RsBar[] }
export interface RsResults { termId: number | null; termName: string | null; terms: RsTerm[]; published: boolean; rows: RsSubj[]; totals: RsTotals }
export interface RsCard { child: SpChild; classLabel: string; admissionNo: string | null; classTeacher: string | null; yearName: string | null; termId: number | null; termName: string | null; terms: RsTerm[]; published: boolean; rows: RsSubj[]; totals: RsTotals; delta: number | null; rank: number | null; classSize: number; rankDelta: number | null; attendance: { presentDays: number; totalDays: number; pct: number | null } | null; dist: RsGrade[]; strengths: string[]; improvements: string[]; summary: string | null; generatedOn: string; passed: boolean }
export interface RsProgress { termId: number | null; terms: RsTerm[]; overall: RsTrend[]; subjects: RsBar[]; subject: string | null; subjectId: number | null; subjectTrend: RsTrend[]; assessments: RsBar[]; compare: { subject: string; me: number | null; section: number | null; grade: number | null }[]; published: boolean }
export interface FeTerm { id: number; name: string; start: string; end: string }
export interface FeItem { id: number; name: string; description: string | null; amount: number; due: string; status: "PAID" | "PENDING" | "OVERDUE" | "VERIFYING"; termId: number | null; term: string | null; optional: boolean; remarks: string | null }
export interface FeDue { name: string; date: string; daysLeft: number }
export interface FeTxn { id: number; date: string; txn: string | null; description: string; term: string | null; amount: number; method: string; status: "PENDING" | "PAID" | "REJECTED"; receiptNo: string | null; reason: string | null; source: string }
export interface FeOverview { child: SpChild; yearName: string | null; termId: number | null; termName: string | null; terms: FeTerm[]; total: number; paid: number; due: number; overdue: number; verifying: number; dates: FeDue[]; recent: FeTxn[]; instructions: string | null; any: boolean }
export interface FeDetails { termId: number | null; termName: string | null; terms: FeTerm[]; items: FeItem[]; total: number; paid: number; due: number }
export interface FePayInfo { items: FeItem[]; due: number; instructions: string | null; upiId: string | null; methods: string[]; firstDue: string | null }
export interface FePage { rows: FeTxn[]; total: number; page: number; size: number }
export interface FeReceipt { schoolName: string; address: string | null; phone: string | null; email: string | null; website: string | null; institutionId: number | null; receiptNo: string; receiptDate: string; mode: string; status: string; studentName: string; admissionNo: string | null; classLabel: string; guardian: string | null; yearName: string | null; term: string; txn: string | null; paidAt: string; method: string; amount: number; payerRef: string | null; reference: string | null; lines: { name: string; description: string | null; period: string; amount: number }[]; words: string; remarks: string | null }
export interface FaOpt { id: number; name: string }
export interface FaItem { id: number; classId: number | null; className: string | null; termId: number | null; termName: string | null; name: string; description: string | null; amount: number; dueDate: string; optional: boolean; remarks: string | null; active: boolean; used: boolean }
export interface FaItemBody { classId: number | null; termId: number | null; name: string; description: string; amount: number | null; dueDate: string; optional: boolean; remarks: string; active: boolean }
export interface FaPay { id: number; studentId: number; student: string; admissionNo: string; classLabel: string | null; amount: number; method: string; reference: string | null; payerRef: string | null; note: string | null; status: string; source: string; createdAt: string; receiptNo: string | null; items: string | null; rejectReason: string | null }
export interface FaStudent { id: number; name: string; admissionNo: string; classLabel: string }
export interface FaOpen { id: number; name: string; amount: number; dueDate: string; term: string | null }
export interface FaSummary { expected: number; collected: number; outstanding: number; pendingCount: number; pendingAmount: number; students: number }
export interface LvBal { code: string; label: string; allowed: number; used: number; pendingDays: number; pendingCount: number; remaining: number; percentUsed: number; docAfterDays: number | null; notes: string | null }
export interface LvRow { id: number; requestNo: string; year: string; type: string; typeLabel: string; from: string; to: string; days: number; reason: string | null; status: "PENDING" | "APPROVED" | "REJECTED" | "CANCELLED"; appliedOn: string | null; hasDoc: boolean }
export interface LvOverview { child: SpChild; yearName: string; classLabel: string; guardian: string | null; guardianPhone: string | null; total: number; used: number; remaining: number; pendingCount: number; recent: LvRow[]; balance: LvBal[]; guidelines: string[]; teacher: string | null }
export interface LvBalance { child: SpChild; yearName: string; rows: LvBal[]; total: LvBal; usedPct: number; remainingPct: number; pendingPct: number; notes: string[] }
export interface LvOptions { child: SpChild; yearName: string; types: LvBal[]; rules: { advanceDays: number; maxDays: number; backdateDays: number; today: string }; guidelines: string[] }
export interface LvPage { rows: LvRow[]; total: number; page: number; size: number; years: { id: number; name: string }[] }
export interface LvDetail { row: LvRow; child: SpChild; classLabel: string; remarks: string | null; decidedBy: string | null; decidedOn: string | null; doc: { id: number; name: string; type: string; size: number } | null; steps: { label: string; at: string | null; text: string; note: string | null; tone: "done" | "wait" | "bad" }[]; after: { label: string; before: number; after: number; note: string }[]; afterTitle: string }
export interface LaType { code: string; label: string; days: number; docAfter: number | null; notes: string | null }
export interface LaSettings { advanceDays: number; maxDays: number; backdateDays: number; guidelines: string | null }
export interface LaPolicy { types: LaType[]; settings: LaSettings }
export interface LaReq { id: number; studentId: number; student: string; admissionNo: string; classLabel: string; type: string; typeLabel: string; from: string; to: string; days: number; reason: string | null; status: string; note: string | null; appliedOn: string | null; docId: number | null; docName: string | null }

async function teacherBlob(path: string): Promise<Blob> {
  const token = session.token();
  let res: Response;
  try { res = await fetch(`${BASE_URL}${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); }
  catch { throw new ApiError("Can't reach the server. Check that the backend is running.", 0); }
  if (!res.ok) { const d = await res.json().catch(() => null); throw new ApiError(d?.message ?? `Download failed (${res.status}).`, res.status); }
  return res.blob();
}

export const api = {
  schoolAccess: {
    states: (kind: "staff" | "student") => request<AcLoginRow[]>("GET", `/school/access/states${qs({ kind })}`),
    slots: (kind: "staff" | "student", id: number) => request<AcSlot[]>("GET", `/school/access/${kind}/${id}`),
    create: (slot: string, id: number, b: { email: string; roleCode: string }) => request<AcIssued>("POST", `/school/access/${slot.toLowerCase()}/${id}/create`, b),
    reset: (slot: string, id: number) => request<AcIssued>("POST", `/school/access/${slot.toLowerCase()}/${id}/reset`),
    setActive: (slot: string, id: number, active: boolean) => request<AcSlot>("POST", `/school/access/${slot.toLowerCase()}/${id}/status`, { active }),
  },
  studentLeave: {
    policy: () => request<LaPolicy>("GET", "/school/student-leave/policy"),
    savePolicy: (b: LaPolicy) => request<LaPolicy>("PUT", "/school/student-leave/policy", b),
    requests: (status: string, q?: string) => request<LaReq[]>("GET", `/school/student-leave/requests${qs({ status, q: q || undefined })}`),
    decide: (id: number, action: "APPROVE" | "REJECT", note: string) => request<{ id: number }>("PUT", `/school/student-leave/requests/${id}/decide`, { action, note }),
    doc: (docId: number) => teacherBlob(`/school/student-leave/docs/${docId}`),
  },
  studentFees: {
    options: () => request<{ classes: FaOpt[]; terms: FaOpt[]; methods: string[] }>("GET", "/school/student-fees/options"),
    summary: () => request<FaSummary>("GET", "/school/student-fees/summary"),
    items: (termId?: number | null, classId?: number | null) => request<FaItem[]>("GET", `/school/student-fees/items${qs({ termId: termId ?? undefined, classId: classId ?? undefined })}`),
    createItem: (b: FaItemBody) => request<{ id: number }>("POST", "/school/student-fees/items", b),
    updateItem: (id: number, b: FaItemBody) => request<{ id: number }>("PUT", `/school/student-fees/items/${id}`, b),
    deleteItem: (id: number) => request<{ ok: boolean }>("DELETE", `/school/student-fees/items/${id}`),
    payments: (status: string, q?: string) => request<FaPay[]>("GET", `/school/student-fees/payments${qs({ status, q })}`),
    verify: (id: number) => request<{ receiptNo: string }>("PUT", `/school/student-fees/payments/${id}/verify`),
    reject: (id: number, reason: string) => request<{ ok: boolean }>("PUT", `/school/student-fees/payments/${id}/reject`, { reason }),
    students: (q: string) => request<FaStudent[]>("GET", `/school/student-fees/students${qs({ q })}`),
    open: (id: number) => request<FaOpen[]>("GET", `/school/student-fees/students/${id}/open`),
    offline: (b: { studentId: number; itemIds: number[]; method: string; reference: string; note: string }) => request<{ id: number; receiptNo: string }>("POST", "/school/student-fees/payments/offline", b),
    settings: () => request<{ instructions: string | null; upiId: string | null }>("GET", "/school/student-fees/settings"),
    saveSettings: (b: { instructions: string; upiId: string }) => request<{ instructions: string | null; upiId: string | null }>("PUT", "/school/student-fees/settings", b),
  },
  studentPortal: {
    get: (id: number) => request<SpProf>("GET", `/school/student-portal/${id}`),
    photo: (id: number) => teacherBlob(`/school/student-portal/${id}/photo`),
    docFile: (id: number) => teacherBlob(`/school/student-portal/docs/${id}/file`),
    review: (id: number, status: "VERIFIED" | "REJECTED" | "PENDING") => request<{ id: number; status: string }>("PUT", `/school/student-portal/docs/${id}/review`, { status }),
  },
  student: {
    me: () => request<SpMe>("GET", "/student/me"),
    home: (c?: number) => request<SpHome>("GET", `/student/home${qs({ child: c })}`),
    prof: (c?: number) => request<SpProf>("GET", `/student/profile${qs({ child: c })}`),
    savePersonal: (c: number | undefined, b: Record<string, string>) => request<SpProf>("PUT", `/student/profile/personal${qs({ child: c })}`, b),
    saveMedical: (c: number | undefined, b: Record<string, string>) => request<SpProf>("PUT", `/student/profile/medical${qs({ child: c })}`, b),
    addGuardian: (c: number | undefined, b: SpGuardianBody) => request<SpProf>("POST", `/student/profile/guardians${qs({ child: c })}`, b),
    saveGuardian: (c: number | undefined, id: number, b: SpGuardianBody) => request<SpProf>("PUT", `/student/profile/guardians/${id}${qs({ child: c })}`, b),
    removeGuardian: (c: number | undefined, id: number) => request<SpProf>("DELETE", `/student/profile/guardians/${id}${qs({ child: c })}`),
    addEmergency: (c: number | undefined, b: SpEmergencyBody) => request<SpProf>("POST", `/student/profile/emergency${qs({ child: c })}`, b),
    saveEmergency: (c: number | undefined, id: number, b: SpEmergencyBody) => request<SpProf>("PUT", `/student/profile/emergency/${id}${qs({ child: c })}`, b),
    removeEmergency: (c: number | undefined, id: number) => request<SpProf>("DELETE", `/student/profile/emergency/${id}${qs({ child: c })}`),
    setPhoto: (c: number | undefined, file: File) => { const f = new FormData(); f.append("file", file); return request<SpProf>("POST", `/student/profile/photo${qs({ child: c })}`, f); },
    photo: (c?: number) => teacherBlob(`/student/profile/photo${qs({ child: c })}`),
    addDoc: (c: number | undefined, d: { name: string; category: string; expiry: string }, file: File) => { const f = new FormData(); f.append("file", file); return request<SpProf>("POST", `/student/profile/docs${qs({ child: c, name: d.name, category: d.category, expiry: d.expiry || undefined })}`, f); },
    removeDoc: (c: number | undefined, id: number) => request<SpProf>("DELETE", `/student/profile/docs/${id}${qs({ child: c })}`),
    docFile: (c: number | undefined, id: number) => teacherBlob(`/student/profile/docs/${id}/file${qs({ child: c })}`),
    ttOverview: (c?: number) => request<TtOverview>("GET", `/student/tt/overview${qs({ child: c })}`),
    ttSubjects: (c?: number) => request<TtSubj[]>("GET", `/student/tt/subjects${qs({ child: c })}`),
    ttSubject: (c: number | undefined, id: number) => request<TtSubjDetail>("GET", `/student/tt/subjects/${id}${qs({ child: c })}`),
    ttWeek: (c: number | undefined, start?: string) => request<TtWeek>("GET", `/student/tt/week${qs({ child: c, start })}`),
    ttCalendar: (c: number | undefined, month: string) => request<TtCal[]>("GET", `/student/tt/calendar${qs({ child: c, month })}`),
    ttExams: (c?: number) => request<TtExam[]>("GET", `/student/tt/exams${qs({ child: c })}`),
    ttExam: (c: number | undefined, examId: number, subjectId: number) => request<TtExamDetail>("GET", `/student/tt/exams/${examId}/${subjectId}${qs({ child: c })}`),
    ttResource: (c: number | undefined, id: number) => teacherBlob(`/student/tt/resources/${id}/file${qs({ child: c })}`),
    atOverview: (c: number | undefined, term?: number | null, month?: string) => request<SatOverview>("GET", `/student/att/overview${qs({ child: c, term: term ?? undefined, month })}`),
    atDaily: (c: number | undefined, p: { term?: number | null; from?: string; to?: string; status?: string; page?: number; size?: number }) => request<SatPage>("GET", `/student/att/daily${qs({ child: c, term: p.term ?? undefined, from: p.from, to: p.to, status: p.status, page: p.page, size: p.size })}`),
    atDay: (c: number | undefined, date: string) => request<SatDay>("GET", `/student/att/day${qs({ child: c, date })}`),
    atMonth: (c: number | undefined, month: string) => request<SatMonth>("GET", `/student/att/month${qs({ child: c, month })}`),
    atReport: (c: number | undefined, term?: number | null) => request<SatReport>("GET", `/student/att/report${qs({ child: c, term: term ?? undefined })}`),
    atDownload: (c: number | undefined, kind: string, month?: string, term?: number | null) => teacherBlob(`/student/att/report/download${qs({ child: c, kind, month, term: term ?? undefined })}`),
    sgOverview: (c?: number) => request<SgOverview>("GET", `/student/asg/overview${qs({ child: c })}`),
    sgList: (c: number | undefined, p: { view: string; subject?: string; type?: string; status?: string; from?: string; to?: string; q?: string; page?: number; size?: number }) => request<SgPage>("GET", `/student/asg/list${qs({ child: c, ...p })}`),
    sgDetail: (c: number | undefined, kind: string, id: number) => request<SgDetail>("GET", `/student/asg/${kind}/${id}${qs({ child: c })}`),
    sgSubmit: (c: number | undefined, kind: string, id: number, b: { action: "DRAFT" | "SUBMIT"; note: string; remove: number[]; files: File[] }) => { const f = new FormData(); f.append("action", b.action); f.append("note", b.note); b.remove.forEach((x) => f.append("remove", String(x))); b.files.forEach((x) => f.append("files", x)); return request<SgDetail>("PUT", `/student/asg/${kind}/${id}/submission${qs({ child: c })}`, f); },
    sgRead: (c: number | undefined, kind: string, id: number) => request<{ ok: boolean }>("POST", `/student/asg/${kind}/${id}/read${qs({ child: c })}`),
    sgFile: (c: number | undefined, id: number, inline = false) => teacherBlob(`/student/asg/files/${id}${qs({ child: c, inline: inline ? "true" : undefined })}`),
    rsOverview: (c: number | undefined, term?: number | null) => request<RsOverview>("GET", `/student/res/overview${qs({ child: c, term: term ?? undefined })}`),
    rsResults: (c: number | undefined, term?: number | null) => request<RsResults>("GET", `/student/res/results${qs({ child: c, term: term ?? undefined })}`),
    rsCard: (c: number | undefined, term?: number | null) => request<RsCard>("GET", `/student/res/reportcard${qs({ child: c, term: term ?? undefined })}`),
    rsProgress: (c: number | undefined, term?: number | null, subject?: number | null) => request<RsProgress>("GET", `/student/res/progress${qs({ child: c, term: term ?? undefined, subject: subject ?? undefined })}`),
    lvOverview: (c?: number) => request<LvOverview>("GET", `/student/lv/overview${qs({ child: c })}`),
    lvBalance: (c?: number, year?: number | null) => request<LvBalance>("GET", `/student/lv/balance${qs({ child: c, year: year ?? undefined })}`),
    lvOptions: (c?: number) => request<LvOptions>("GET", `/student/lv/options${qs({ child: c })}`),
    lvList: (c: number | undefined, p: { year?: string; type?: string; status?: string; q?: string; page?: number; size?: number }) => request<LvPage>("GET", `/student/lv/list${qs({ child: c, year: p.year, type: p.type, status: p.status, q: p.q || undefined, page: p.page, size: p.size })}`),
    lvApply: (c: number | undefined, b: { type: string; from: string; to: string; reason: string }, file: File | null) => { const f = new FormData(); f.append("type", b.type); f.append("from", b.from); f.append("to", b.to); f.append("reason", b.reason); if (file) f.append("file", file); return request<{ id: number }>("POST", `/student/lv/apply${qs({ child: c })}`, f); },
    lvDetail: (c: number | undefined, id: number) => request<LvDetail>("GET", `/student/lv/${id}${qs({ child: c })}`),
    lvCancel: (c: number | undefined, id: number) => request<{ ok: boolean }>("POST", `/student/lv/${id}/cancel${qs({ child: c })}`),
    lvFile: (c: number | undefined, id: number) => teacherBlob(`/student/lv/files/${id}${qs({ child: c })}`),
    feOverview: (c: number | undefined, term?: number | null) => request<FeOverview>("GET", `/student/fee/overview${qs({ child: c, term: term ?? undefined })}`),
    feDetails: (c: number | undefined, term?: number | null) => request<FeDetails>("GET", `/student/fee/details${qs({ child: c, term: term ?? undefined })}`),
    fePayable: (c: number | undefined, term?: number | null) => request<FePayInfo>("GET", `/student/fee/payable${qs({ child: c, term: term ?? undefined })}`),
    fePay: (c: number | undefined, b: { itemIds: number[]; method: string; reference: string; payerRef: string; note: string }) => request<FeTxn>("POST", `/student/fee/pay${qs({ child: c })}`, b),
    feHistory: (c: number | undefined, p: { term?: number | null; method?: string; status?: string; from?: string; to?: string; page?: number; size?: number }) => request<FePage>("GET", `/student/fee/history${qs({ child: c, term: p.term ?? undefined, method: p.method, status: p.status, from: p.from, to: p.to, page: p.page, size: p.size })}`),
    feReceipts: (c: number | undefined, term?: number | null, q?: string) => request<FeTxn[]>("GET", `/student/fee/receipts${qs({ child: c, term: term ?? undefined, q })}`),
    feReceipt: (c: number | undefined, id: number) => request<FeReceipt>("GET", `/student/fee/receipts/${id}${qs({ child: c })}`),
    profile: (c?: number) => request<SpProfile>("GET", `/student/profile${qs({ child: c })}`),
    academics: (c?: number) => request<SpAcademics>("GET", `/student/academics${qs({ child: c })}`),
    day: (c: number | undefined, date: string) => request<SpDay>("GET", `/student/timetable${qs({ child: c, date })}`),
    week: (c?: number) => request<SpWeek>("GET", `/student/timetable/week${qs({ child: c })}`),
    exams: (c?: number) => request<SpExam[]>("GET", `/student/exams${qs({ child: c })}`),
    attendance: (c: number | undefined, month: string) => request<SpAttendance>("GET", `/student/attendance${qs({ child: c, month })}`),
    leaves: (c?: number) => request<{ types: SpOpt[]; mine: SpLeave[] }>("GET", `/student/leaves${qs({ child: c })}`),
    applyLeave: (c: number | undefined, b: { type: string; from: string; to: string; reason: string }) => request<{ id: number }>("POST", `/student/leaves${qs({ child: c })}`, b),
    cancelLeave: (c: number | undefined, id: number) => request<void>("POST", `/student/leaves/${id}/cancel${qs({ child: c })}`),
    work: (c: number | undefined, tab: string) => request<SpWorkList>("GET", `/student/work${qs({ child: c, tab })}`),
    workDetail: (c: number | undefined, kind: string, id: number) => request<SpWork>("GET", `/student/work/${kind}/${id}${qs({ child: c })}`),
    results: (c: number | undefined, termId?: number | null) => request<SpResults>("GET", `/student/results${qs({ child: c, termId: termId ?? undefined })}`),
    progress: (c?: number) => request<{ exam: string; date: string; percent: number | null }[]>("GET", `/student/results/progress${qs({ child: c })}`),
    announcements: (c: number | undefined, q?: string) => request<SpAnn[]>("GET", `/student/announcements${qs({ child: c, q })}`),
    announcement: (c: number | undefined, id: number) => request<SpAnnDetail>("GET", `/student/announcements/${id}${qs({ child: c })}`),
    messages: (c: number | undefined, box: string) => request<SpMsg[]>("GET", `/student/messages${qs({ child: c, box })}`),
    message: (c: number | undefined, id: number) => request<{ row: SpMsg; body: string }>("GET", `/student/messages/${id}${qs({ child: c })}`),
    teachers: (c?: number) => request<SpTeacher[]>("GET", `/student/messages/teachers${qs({ child: c })}`),
    send: (c: number | undefined, b: { teacherId: number | null; subject: string; body: string }) => request<{ id: number }>("POST", `/student/messages${qs({ child: c })}`, b),
    calendar: (c: number | undefined, month: string) => request<SpItem[]>("GET", `/student/calendar${qs({ child: c, month })}`),
    alerts: (c?: number) => request<{ announcements: number; messages: number; total: number }>("GET", `/student/alerts${qs({ child: c })}`),
    file: (c: number | undefined, id: number) => teacherBlob(`/student/files/${id}${qs({ child: c })}`),
  },
  teacher: {
    options: () => request<TcOptions>("GET", "/teacher/options"),
    home: () => request<TcHome>("GET", "/teacher/home"),
    profile: () => request<TcProfile>("GET", "/teacher/profile"),
    saveProfile: (b: { firstName: string; lastName: string; phone: string; about: string }) => request<TcProfile>("PUT", "/teacher/profile", b),
    saveNotifications: (b: TcNotif) => request<TcProfile>("PUT", "/teacher/profile/notifications", b),
    savePreferences: (b: TcPrefs) => request<TcProfile>("PUT", "/teacher/profile/preferences", b),
    addQual: (b: { title: string; institute: string; year: number | null }) => request<TcProfile>("POST", "/teacher/profile/quals", b),
    removeQual: (id: number) => request<TcProfile>("DELETE", `/teacher/profile/quals/${id}`),
    classes: () => request<TcClass[]>("GET", "/teacher/classes"),
    roster: (sectionId: number) => request<TcRoster>("GET", `/teacher/classes/${sectionId}/students`),
    timetable: () => request<TcWeek>("GET", "/teacher/timetable"),
    timetableMonth: (month: string) => request<TcMonth>("GET", `/teacher/timetable/month${qs({ month })}`),
    attendanceToday: (date: string) => request<TcAttToday>("GET", `/teacher/attendance/today${qs({ date })}`),
    testTerms: () => request<TcTerm[]>("GET", "/teacher/tests/terms"),
    tests: (f: { sectionId?: number | null; termId?: number | null; subjectId?: number | null }) => request<TcTest[]>("GET", `/teacher/tests${qs({ ...f })}`),
    createTest: (b: TcTestBody) => request<{ examId: number }>("POST", "/teacher/tests", b),
    updateTest: (t: { examId: number; sectionId: number; subjectId: number }, b: TcTestBody) => request<{ examId: number }>("PUT", `/teacher/tests/${t.examId}/${t.sectionId}/${t.subjectId}`, b),
    removeTest: (t: { examId: number; sectionId: number; subjectId: number }) => request<unknown>("DELETE", `/teacher/tests/${t.examId}/${t.sectionId}/${t.subjectId}`),
    uploadFile: (file: File) => { const f = new FormData(); f.append("file", file); return request<TcFile>("POST", "/teacher/files", f); },
    /** Files need the sign-in token, so they are fetched here and saved by the caller. */
    downloadFile: async (id: number): Promise<Blob> => {
      const token = session.token();
      let res: Response;
      try { res = await fetch(`${BASE_URL}/teacher/files/${id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); }
      catch { throw new ApiError("Can't reach the server. Check that the backend is running.", 0); }
      if (!res.ok) { const d = await res.json().catch(() => null); throw new ApiError(d?.message ?? `Download failed (${res.status}).`, res.status); }
      return res.blob();
    },
    annOptions: () => request<TaOptions>("GET", "/teacher/ann/options"),
    annList: (f: { tab: "ALL" | "MINE" | "DRAFTS"; audience?: string; category?: string; sectionId?: number | null; status?: string; q?: string }) => request<TaRow[]>("GET", `/teacher/ann${qs({ ...f })}`),
    annDetail: (id: number) => request<TaDetail>("GET", `/teacher/ann/${id}`),
    annSave: (id: number | null, b: TaBody) => (id ? request<{ id: number }>("PUT", `/teacher/ann/${id}`, b) : request<{ id: number }>("POST", "/teacher/ann", b)),
    annDelete: (id: number) => request<unknown>("DELETE", `/teacher/ann/${id}`),
    alerts: () => request<TaAlerts>("GET", "/teacher/alerts"),
    setExtras: () => request<TsExtras>("GET", "/teacher/settings/extras"),
    saveSetExtras: (b: { meetEmail: boolean; meetApp: boolean; theme: string }) => request<TsExtras>("PUT", "/teacher/settings/extras", b),
    setPhoto: (fileId: number) => request<TsExtras>("PUT", "/teacher/settings/photo", { fileId }),
    removePhoto: () => request<TsExtras>("DELETE", "/teacher/settings/photo"),
    changePassword: (b: { current: string; next: string; confirm: string }) => request<{ changed: boolean }>("POST", "/teacher/settings/password", b),
    /** Both downloads need the sign-in token, so they are fetched here and saved by the caller. */
    exportData: async (): Promise<Blob> => teacherBlob("/teacher/settings/export"),
    calendarIcs: async (): Promise<Blob> => teacherBlob("/teacher/settings/calendar.ics"),
    attachments: (kind: "homework" | "assignments") => request<TcAttach[]>("GET", `/teacher/attachments${qs({ kind })}`),
    attach: (kind: "homework" | "assignments", id: number, fileId: number | null) => request<TcAttach>("PUT", `/teacher/attachments/${kind}/${id}`, { fileId }),
    questions: (f: { q?: string; topic?: string; type?: string; subjectId?: number | null }) => request<TcQuestion[]>("GET", `/teacher/questions${qs({ ...f })}`),
    addQuestion: (b: TcQuestionBody) => request<TcQuestion>("POST", "/teacher/questions", b),
    updateQuestion: (id: number, b: TcQuestionBody) => request<TcQuestion>("PUT", `/teacher/questions/${id}`, b),
    deleteQuestion: (id: number) => request<unknown>("DELETE", `/teacher/questions/${id}`),
    attendanceSummary: (date: string, sectionId: number) => request<TcAttDaySummary>("GET", `/teacher/attendance/summary${qs({ date, sectionId })}`),
    attendanceReport: (sectionId: number, from: string, to: string) => request<TcAttReport>("GET", `/teacher/attendance/report${qs({ sectionId, from, to })}`),
    daily: (date: string, sectionId: number) => request<AtDaily>("GET", `/teacher/attendance/daily${qs({ date, sectionId })}`),
    saveDaily: (b: { date: string; sectionId: number; rows: { studentId: number; status: string | null; remarks: string }[] }) => request<AtDaily>("PUT", "/teacher/attendance/daily", b),
    homework: (sectionId: number | null) => request<AcaHw[]>("GET", `/teacher/homework${qs({ sectionId })}`),
    createHomework: (b: AcaHwBody) => request<{ id: number }>("POST", "/teacher/homework", b),
    updateHomework: (id: number, b: AcaHwBody) => request<{ id: number }>("PUT", `/teacher/homework/${id}`, b),
    homeworkStatus: (id: number, status: string) => request<unknown>("POST", `/teacher/homework/${id}/status`, { status }),
    removeHomework: (id: number) => request<void>("DELETE", `/teacher/homework/${id}`),
    assignments: (sectionId: number | null) => request<AcaAsg[]>("GET", `/teacher/assignments${qs({ sectionId })}`),
    createAssignment: (b: AcaAsgBody) => request<{ id: number }>("POST", "/teacher/assignments", b),
    updateAssignment: (id: number, b: AcaAsgBody) => request<{ id: number }>("PUT", `/teacher/assignments/${id}`, b),
    assignmentStatus: (id: number, status: string) => request<unknown>("POST", `/teacher/assignments/${id}/status`, { status }),
    removeAssignment: (id: number) => request<void>("DELETE", `/teacher/assignments/${id}`),
    submissions: (id: number) => request<AcaSubmission[]>("GET", `/teacher/assignments/${id}/submissions`),
    saveSubmission: (id: number, studentId: number, b: { submitted: boolean; marks?: number | null; remarks?: string }) => request<unknown>("PUT", `/teacher/assignments/${id}/submissions/${studentId}`, b),
    exams: () => request<TcExamTask[]>("GET", "/teacher/exams"),
    entry: (examId: number, subjectId: number, sectionId: number) => request<ExEntry>("GET", `/teacher/exams/${examId}/entry${qs({ subjectId, sectionId })}`),
    saveMarks: (examId: number, b: { subjectId: number; sectionId: number; rows: { studentId: number; marks: number | null; absent: boolean }[] }) => request<ExEntry>("PUT", `/teacher/exams/${examId}/entry`, b),
    submitMarks: (examId: number, b: { subjectId: number; sectionId: number }) => request<ExEntry>("POST", `/teacher/exams/${examId}/submit`, b),
    progress: (sectionId: number, subjectId: number | null, termId: number | null = null) => request<TcProgress>("GET", `/teacher/progress${qs({ sectionId, subjectId, termId })}`),
    sent: () => request<TcSent[]>("GET", "/teacher/messages"),
    send: (b: { sectionId: number | null; channel: string; subject: string; body: string }) => request<{ id: number; status: string; recipients?: number; reachable?: number }>("POST", "/teacher/messages", b),
    announcements: () => request<TcNotice[]>("GET", "/teacher/announcements"),
    inbox: () => request<TcInbox[]>("GET", "/teacher/inbox"),
    outbox: () => request<TcOut[]>("GET", "/teacher/outbox"),
    readAll: () => request<unknown>("POST", "/teacher/inbox/read-all", {}),
    message: (source: string, id: number) => request<TcMsgDetail>("GET", `/teacher/inbox/${source}/${id}`),
    recipients: () => request<TcRecip[]>("GET", "/teacher/recipients"),
    compose: (b: TcComposeBody) => request<{ id?: number; recipients?: number; reachable?: number }>("POST", "/teacher/compose", b),
    parents: (sectionId: number, studentId: number | null) => request<TcParent[]>("GET", `/teacher/parents${qs({ sectionId, studentId })}`),
    thread: (studentId: number) => request<TcThread>("GET", `/teacher/parents/${studentId}/thread`),
    postThread: (studentId: number, b: { direction: "OUT" | "IN"; subject: string; body: string }) => request<TcThread>("POST", `/teacher/parents/${studentId}/thread`, b),
    notices: (sectionId: number | null) => request<TcAnn[]>("GET", `/teacher/notices${qs({ sectionId })}`),
    addNotice: (b: TcAnnBody) => request<{ id: number }>("POST", "/teacher/notices", b),
    updateNotice: (id: number, b: TcAnnBody) => request<{ id: number }>("PUT", `/teacher/notices/${id}`, b),
    deleteNotice: (id: number) => request<unknown>("DELETE", `/teacher/notices/${id}`),
    resMine: (f: { q?: string; sectionId?: number | null; subjectId?: number | null; type?: string }) => request<TrRow[]>("GET", `/teacher/resources/mine${qs({ ...f })}`),
    resLibrary: (f: { q?: string; subjectId?: number | null; type?: string }) => request<TrRow[]>("GET", `/teacher/resources/library${qs({ ...f })}`),
    resShared: (by: number | null) => request<TrRow[]>("GET", `/teacher/resources/shared${qs({ by })}`),
    resSubject: (sectionId: number, subjectId: number) => request<TrRow[]>("GET", `/teacher/resources/subject${qs({ sectionId, subjectId })}`),
    addResource: (b: TrBody) => request<TrRow>("POST", "/teacher/resources", b),
    updateResource: (id: number, b: TrBody) => request<TrRow>("PUT", `/teacher/resources/${id}`, b),
    deleteResource: (id: number) => request<void>("DELETE", `/teacher/resources/${id}`),
    meetings: (f: { tab: string; sectionId?: number | null; from?: string; to?: string; status?: string }) => request<TmPage>("GET", `/teacher/meetings${qs({ ...f })}`),
    scheduleMeeting: (b: TmBody) => request<TmRow>("POST", "/teacher/meetings", b),
    logMeetingRequest: (b: TmBody) => request<TmRow>("POST", "/teacher/meetings/requests", b),
    acceptMeeting: (id: number, b: TmSlot | null) => request<TmRow>("POST", `/teacher/meetings/${id}/accept`, b ?? {}),
    proposeMeeting: (id: number, b: TmSlot) => request<TmRow>("POST", `/teacher/meetings/${id}/propose`, b),
    declineMeeting: (id: number, reason: string) => request<TmRow>("POST", `/teacher/meetings/${id}/decline`, { reason }),
    rescheduleMeeting: (id: number, b: TmSlot) => request<TmRow>("POST", `/teacher/meetings/${id}/reschedule`, b),
    cancelMeeting: (id: number, reason: string) => request<TmRow>("POST", `/teacher/meetings/${id}/cancel`, { reason }),
    completeMeeting: (id: number, b: { outcome: string; notes: string; followUpDate: string | null }) => request<TmRow>("POST", `/teacher/meetings/${id}/complete`, b),
    meetingFollowUp: (id: number) => request<TmRow>("POST", `/teacher/meetings/${id}/follow-up`, {}),
    studentsOverview: (sectionId: number) => request<TsOverview>("GET", `/teacher/students/overview${qs({ sectionId })}`),
    studentAttendance: (studentId: number, from: string, to: string) => request<TsHistory>("GET", `/teacher/students/${studentId}/attendance${qs({ from, to })}`),
    guardians: (sectionId: number) => request<TsGuardian[]>("GET", `/teacher/students/guardians${qs({ sectionId })}`),
    studentNotes: (sectionId: number, category: string | null) => request<TsNote[]>("GET", `/teacher/students/notes${qs({ sectionId, category })}`),
    addStudentNote: (b: TsNoteBody) => request<TsNote>("POST", "/teacher/students/notes", b),
    updateStudentNote: (id: number, b: TsNoteBody) => request<TsNote>("PUT", `/teacher/students/notes/${id}`, b),
    completeStudentNote: (id: number) => request<TsNote>("POST", `/teacher/students/notes/${id}/complete`, {}),
    deleteStudentNote: (id: number) => request<void>("DELETE", `/teacher/students/notes/${id}`),
    studentProgress: (studentId: number, termId: number | null) => request<TcStudentDetail>("GET", `/teacher/progress/student/${studentId}${qs({ termId })}`),
    reportColumns: () => request<TcColumn[]>("GET", "/teacher/reports/columns"),
    runReport: (b: TcReportBody) => request<TcReportTable>("POST", "/teacher/reports/run", b),
    savedReports: () => request<TcSaved[]>("GET", "/teacher/reports/saved"),
    saveReport: (b: TcSavedBody) => request<TcSaved>("POST", "/teacher/reports/saved", b),
    deleteReport: (id: number) => request<unknown>("DELETE", `/teacher/reports/saved/${id}`),
    calendar: (month: string) => request<TcEvent[]>("GET", `/teacher/calendar${qs({ month })}`),
  },
  auth: {
    async login(email: string, password: string, remember = true): Promise<UserInfo> {
      session.clear();                                        // never mix an old session with a new one
      const res = await request<LoginResponse>("POST", "/auth/login", { email, password });
      write(TOKEN_KEY, res.accessToken, remember);
      write(USER_KEY, JSON.stringify(res.user), remember);
      // A Super Admin has no institution of their own: default to the first one so the pages have data.
      if (res.user.role === "SUPER_ADMIN") {
        try {
          const list = await request<Institution[]>("GET", "/institutions");
          if (list.length > 0) session.setInstitution(list[0].id);
        } catch (e) {
          session.clear();                                    // don't leave a half signed-in state
          throw e;
        }
      }
      return res.user;
    },
    me: () => request<UserInfo>("GET", "/auth/me"),
    logout: () => session.clear(),
  },

  institutions: {
    list: (filters: InstitutionFilters = {}) =>
      request<Institution[]>("GET", `/institutions${qs({ search: filters.search, type: filters.type, status: filters.status })}`),
    get: (id: number) => request<InstitutionDetail>("GET", `/institutions/${id}`),
    create: (body: InstitutionInput) => request<InstitutionDetail>("POST", "/institutions", body),
    update: (id: number, body: InstitutionInput) => request<InstitutionDetail>("PUT", `/institutions/${id}`, body),
    /** "Delete" in the UI: archives the institution. Reversible with restore(). */
    archive: (id: number) => request<InstitutionDetail>("DELETE", `/institutions/${id}`),
    restore: (id: number) => request<InstitutionDetail>("POST", `/institutions/${id}/restore`),
    /** Irreversible. Only for archived institutions with no dependent data. */
    deletePermanently: (id: number) => request<void>("DELETE", `/institutions/${id}/permanent`),
    uploadImage: (id: number, kind: "logo" | "banner", file: File) => {
      const form = new FormData();
      form.append("file", file);
      return request<void>("PUT", `/institutions/${id}/${kind}`, form);
    },
    removeImage: (id: number, kind: "logo" | "banner") => request<void>("DELETE", `/institutions/${id}/${kind}`),
    /** Public URL for <img src>. Pass updatedAt so a replaced image is not served from cache. */
    imageUrl: (id: number, kind: "logo" | "banner", version?: string) =>
      `${BASE_URL}/public/institutions/${id}/${kind}${version ? `?v=${encodeURIComponent(version)}` : ""}`,
  },

  institutionTypes: {
    list: () => request<InstitutionTypeRow[]>("GET", "/institution-types"),
    create: (body: InstitutionTypeInput) => request<InstitutionTypeRow>("POST", "/institution-types", body),
    update: (id: number, body: InstitutionTypeInput) => request<InstitutionTypeRow>("PUT", `/institution-types/${id}`, body),
    remove: (id: number) => request<void>("DELETE", `/institution-types/${id}`),
  },

  branches: {
    list: (f: { institutionId?: number; search?: string; status?: BranchStatus; type?: BranchKind } = {}) =>
      request<Branch[]>("GET", `/branches${qs({ institutionId: f.institutionId, search: f.search, status: f.status, type: f.type })}`),
    get: (id: number) => request<Branch>("GET", `/branches/${id}`),
    create: (body: BranchInput) => request<Branch>("POST", "/branches", body),
    update: (id: number, body: BranchInput) => request<Branch>("PUT", `/branches/${id}`, body),
    remove: (id: number) => request<void>("DELETE", `/branches/${id}`),
  },

  dashboard: {
    superAdmin: () => request<SuperAdminDashboard>("GET", "/dashboard/super-admin"),
  },

  activity: {
    list: (p: { page?: number; size?: number; action?: string } = {}) =>
      request<Paged<ActivityEntry>>("GET", `/audit-logs${qs({ page: p.page, size: p.size, action: p.action })}`),
  },

  system: {
    runHealthCheck: () => request<HealthSnapshot>("POST", "/system/health/run"),
    healthLogs: (p: { page?: number; size?: number } = {}) =>
      request<Paged<HealthLogRow>>("GET", `/system/health/logs${qs({ page: p.page, size: p.size })}`),
  },

  payments: {
    list: (institutionId?: number) => request<Payment[]>("GET", `/payments${qs({ institutionId })}`),
    summary: () => request<RevenueSummary>("GET", "/payments/summary"),
    record: (body: PaymentInput) => request<Payment>("POST", "/payments", body),
    remove: (id: number) => request<void>("DELETE", `/payments/${id}`),
  },

  platformUsers: {
    list: (p: { type: "STUDENT" | "TEACHER" | "STAFF"; search?: string; institutionId?: number; page?: number; size?: number }) =>
      request<Paged<PlatformUser>>("GET", `/platform/users${qs({ type: p.type, search: p.search, institutionId: p.institutionId, page: p.page, size: p.size })}`),
  },

  years: {
    list: () => request<AcademicYear[]>("GET", "/academic-years"),
    ...crud<AcademicYear, AcademicYearInput>("/academic-years"),
  },

  terms: {
    list: (academicYearId: number) => request<Term[]>("GET", `/terms${qs({ academicYearId })}`),
    ...crud<Term, TermInput>("/terms"),
  },

  grading: {
    list: () => request<GradingSystem[]>("GET", "/grading-systems"),
    createSystem: (body: GradingSystemInput) => request<GradingSystem>("POST", "/grading-systems", body),
    updateSystem: (id: number, body: GradingSystemInput) => request<GradingSystem>("PUT", `/grading-systems/${id}`, body),
    removeSystem: (id: number) => request<void>("DELETE", `/grading-systems/${id}`),
    addGrade: (systemId: number, body: GradeInput) => request<Grade>("POST", `/grading-systems/${systemId}/grades`, body),
    updateGrade: (systemId: number, gradeId: number, body: GradeInput) =>
      request<Grade>("PUT", `/grading-systems/${systemId}/grades/${gradeId}`, body),
    removeGrade: (systemId: number, gradeId: number) => request<void>("DELETE", `/grading-systems/${systemId}/grades/${gradeId}`),
  },

  subjects: {
    list: (academicYearId: number) => request<Subject[]>("GET", `/subjects${qs({ academicYearId })}`),
    ...crud<Subject, SubjectInput>("/subjects"),
  },

  classes: {
    list: (academicYearId: number) => request<SchoolClass[]>("GET", `/classes${qs({ academicYearId })}`),
    ...crud<SchoolClass, SchoolClassInput>("/classes"),
  },

  sections: {
    list: (classId: number) => request<Section[]>("GET", `/sections${qs({ classId })}`),
    ...crud<Section, SectionInput>("/sections"),
  },

  promotion: {
    listRules: (academicYearId: number) => request<PromotionRule[]>("GET", `/promotion/rules${qs({ academicYearId })}`),
    createRule: (body: PromotionRuleInput) => request<PromotionRule>("POST", "/promotion/rules", body),
    updateRule: (id: number, body: PromotionRuleInput) => request<PromotionRule>("PUT", `/promotion/rules/${id}`, body),
    removeRule: (id: number) => request<void>("DELETE", `/promotion/rules/${id}`),
    preview: (academicYearId: number) => request<PreviewRow[]>("GET", `/promotion/preview${qs({ academicYearId })}`),
    override: (body: ProgressionOverride) => request<PreviewRow>("PUT", "/promotion/progressions", body),
  },

  teachers: {
    list: () => request<Teacher[]>("GET", "/teachers"),
    ...crud<Teacher, TeacherInput>("/teachers"),
  },

  students: {
    list: (filter: { classId?: number; sectionId?: number } = {}) =>
      request<Student[]>("GET", `/students${qs(filter)}`),
    ...crud<Student, StudentInput>("/students"),
  },

  attendance: {
    settings: () => request<AttendanceSettings>("GET", "/attendance/settings"),
    saveSettings: (body: AttendanceSettings) => request<AttendanceSettings>("PUT", "/attendance/settings", body),
    types: { list: () => request<AttendanceType[]>("GET", "/attendance/types"), ...crud<AttendanceType, AttendanceTypeBody>("/attendance/types") },
    rules: { list: () => request<AttendanceRule[]>("GET", "/attendance/rules"), ...crud<AttendanceRule, AttendanceRuleBody>("/attendance/rules") },
    templates: { list: () => request<AttendanceTemplate[]>("GET", "/attendance/notification-templates"), ...crud<AttendanceTemplate, AttendanceTemplateBody>("/attendance/notification-templates") },
    events: { list: () => request<AttendanceEvent[]>("GET", "/attendance/notification-events"), ...crud<AttendanceEvent, AttendanceEventBody>("/attendance/notification-events") },
  },

  exam: {
    types: { list: (academicYearId: number) => request<ExamType[]>("GET", `/exam/types${qs({ academicYearId })}`), ...crud<ExamType, ExamTypeBody>("/exam/types") },
    reports: { list: (academicYearId: number) => request<ReportTemplate[]>("GET", `/exam/report-templates${qs({ academicYearId })}`), ...crud<ReportTemplate, ReportTemplateBody>("/exam/report-templates") },
    results: { list: (academicYearId: number) => request<ResultTemplate[]>("GET", `/exam/result-templates${qs({ academicYearId })}`), ...crud<ResultTemplate, ResultTemplateBody>("/exam/result-templates") },
    settings: () => request<ExamSettings>("GET", "/exam/settings"),
    saveSettings: (body: ExamSettings) => request<ExamSettings>("PUT", "/exam/settings", body),
  },

  timetable: {
    settings: () => request<TimetableGeneral>("GET", "/timetable/settings"),
    saveSettings: (body: TimetableGeneral) => request<TimetableGeneral>("PUT", "/timetable/settings", body),
    slots: { list: () => request<TimetableSlot[]>("GET", "/timetable/slots"), ...crud<TimetableSlot, TimetableSlotBody>("/timetable/slots") },
    holidays: { list: () => request<Holiday[]>("GET", "/timetable/holidays"), ...crud<Holiday, HolidayBody>("/timetable/holidays") },
    rules: () => request<TimetableRules>("GET", "/timetable/rules"),
    saveRules: (body: TimetableRules) => request<TimetableRules>("PUT", "/timetable/rules", body),
    priorities: () => request<RulePriority[]>("GET", "/timetable/rule-priorities"),
    savePriorities: (body: { code: string; enabled: boolean }[]) => request<RulePriority[]>("PUT", "/timetable/rule-priorities", body),
    breakTypes: { list: () => request<BreakTypeRow[]>("GET", "/timetable/break-types"), ...crud<BreakTypeRow, BreakTypeBody>("/timetable/break-types") },
    breakRules: { list: () => request<BreakRuleRow[]>("GET", "/timetable/break-rules"), ...crud<BreakRuleRow, BreakRuleBody>("/timetable/break-rules") },
  },

  communication: {
    settings: (section: string) => request<CommSettings>("GET", `/communication/settings/${section}`),
    saveSettings: (section: string, body: CommSettings) => request<CommSettings>("PUT", `/communication/settings/${section}`, body),
    testConnection: (kind: "smtp" | "sms-provider") => request<ConnectionTest>("POST", `/communication/test-connection/${kind}`),
    senderIds: { list: () => request<SenderIdRow[]>("GET", "/communication/sms-sender-ids"), ...crud<SenderIdRow, SenderIdBody>("/communication/sms-sender-ids") },
    templates: { list: (channel?: CommChannel) => request<CommTemplateRow[]>("GET", `/communication/templates${qs({ channel })}`), ...crud<CommTemplateRow, CommTemplateBody>("/communication/templates") },
    variables: () => request<CommVariable[]>("GET", "/communication/template-variables"),
    pushCategories: { list: () => request<PushCategoryRow[]>("GET", "/communication/push-categories"), ...crud<PushCategoryRow, PushCategoryBody>("/communication/push-categories") },
  },

  userAdmin: {
    summary: (institutionId?: number | null) => request<UserSummary>("GET", `/users/summary${qs({ institutionId: institutionId ?? undefined })}`),
    list: (p: { type?: string; institutionId?: number | null; status?: string; role?: string; q?: string; page?: number; size?: number }) =>
      request<UserPage>("GET", `/users${qs({ type: p.type, institutionId: p.institutionId ?? undefined, status: p.status, role: p.role, q: p.q, page: p.page, size: p.size })}`),
    get: (id: number) => request<UserDetail>("GET", `/users/${id}`),
    activity: (id: number, kind: "ACTIVITY" | "AUDIT") => request<UserActivity[]>("GET", `/users/${id}/activity${qs({ kind })}`),
    roles: () => request<UserRoleView[]>("GET", "/users/roles"),
    modules: () => request<string[]>("GET", "/users/modules"),
    years: (institutionId?: number | null) => request<{ id: number; name: string }[]>("GET", `/users/academic-years${qs({ institutionId: institutionId ?? undefined })}`),
    create: (body: UserBody) => request<{ user: UserDetail; temporaryPassword: string | null }>("POST", "/users", body),
    update: (id: number, body: UserBody) => request<UserDetail>("PUT", `/users/${id}`, body),
    setStatus: (id: number, status: UserStatus) => request<UserDetail>("POST", `/users/${id}/status`, { status }),
    resetPassword: (id: number, password?: string) => request<{ temporaryPassword: string | null }>("POST", `/users/${id}/reset-password`, { password: password ?? null }),
  },
  sysmgmt: {
    overview: () => request<SysOverview>("GET", "/sysmgmt/overview"),
    runChecks: () => request<SysService[]>("POST", "/sysmgmt/monitoring/run", {}),
    createInstance: (b: SysInstanceBody) => request<SysInstance>("POST", "/sysmgmt/instances", b),
    updateInstance: (id: number, b: SysInstanceBody) => request<SysInstance>("PUT", `/sysmgmt/instances/${id}`, b),
    refreshInstance: (id: number) => request<SysInstance>("POST", `/sysmgmt/instances/${id}/refresh`, {}),
    removeInstance: (id: number) => request<void>("DELETE", `/sysmgmt/instances/${id}`),
    createIntegration: (b: SysIntegrationBody) => request<SysIntegration>("POST", "/sysmgmt/integrations", b),
    updateIntegration: (id: number, b: SysIntegrationBody) => request<SysIntegration>("PUT", `/sysmgmt/integrations/${id}`, b),
    toggleIntegration: (id: number) => request<SysIntegration>("POST", `/sysmgmt/integrations/${id}/toggle`, {}),
    testIntegration: (id: number) => request<SysIntegration>("POST", `/sysmgmt/integrations/${id}/test`, {}),
    removeIntegration: (id: number) => request<void>("DELETE", `/sysmgmt/integrations/${id}`),
    saveSecurity: (values: Record<string, string>) => request<Record<string, string>>("PUT", "/sysmgmt/settings/security", { values }),
    saveConfig: (values: Record<string, string>) => request<Record<string, string>>("PUT", "/sysmgmt/settings/config", { values }),
    runBackup: (type: string) => request<SysBackup>("POST", "/sysmgmt/backups", { type }),
    removeBackup: (id: number) => request<void>("DELETE", `/sysmgmt/backups/${id}`),
    /** Files need the sign-in token, so they are fetched here and saved by the caller. */
    file: async (path: string): Promise<Blob> => {
      const token = session.token();
      let res: Response;
      try { res = await fetch(`${BASE_URL}/sysmgmt${path}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); }
      catch { throw new ApiError("Can't reach the server. Check that the backend is running.", 0); }
      if (!res.ok) { const d = await res.json().catch(() => null); throw new ApiError(d?.message ?? `Download failed (${res.status}).`, res.status); }
      return res.blob();
    },
  },
  auditLogs: {
    summary: () => request<AuditSummary>("GET", "/audit-logs/summary"),
    options: () => request<AuditOptions>("GET", "/audit-logs/options"),
    search: (f: AuditFilters, page: number, size = 10) => request<AuditPage>("GET", `/audit-logs/search${qs({ ...f, page, size })}`),
    detail: (id: number) => request<AuditDetail>("GET", `/audit-logs/entries/${id}`),
    /** The export needs the sign-in token, so it is fetched here and saved by the caller. */
    exportCsv: async (f: AuditFilters): Promise<Blob> => {
      const token = session.token();
      let res: Response;
      try { res = await fetch(`${BASE_URL}/audit-logs/export${qs({ ...f })}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); }
      catch { throw new ApiError("Can't reach the server. Check that the backend is running.", 0); }
      if (!res.ok) { const d = await res.json().catch(() => null); throw new ApiError(d?.message ?? `Export failed (${res.status}).`, res.status); }
      return res.blob();
    },
  },
  school: {
    dashboard: (yearId?: number | null, termId?: number | null) => request<SchoolDashboard>("GET", `/school/dashboard${qs({ yearId, termId })}`),
    addEvent: (b: SchoolEventBody) => request<SchoolEvent>("POST", "/school/events", b),
    removeEvent: (id: number) => request<void>("DELETE", `/school/events/${id}`),
    pendingLeave: () => request<SchoolLeaveRow[]>("GET", "/school/leave/pending"),
    decideLeave: (id: number, approve: boolean) => request<unknown>("POST", `/school/leave/${id}/decide`, { approve }),
    pendingConcessions: () => request<SchoolConcessionRow[]>("GET", "/school/concessions/pending"),
    decideConcession: (id: number, approve: boolean) => request<unknown>("POST", `/school/concessions/${id}/decide`, { approve }),
  },
  admissions: {
    options: () => request<AdmOptions>("GET", "/school/admissions/options"),
    counts: () => request<AdmCounts>("GET", "/school/admissions/counts"),
    applications: (f: { yearId?: number | null; classId?: number | null; stage?: string; q?: string }, page: number, size = 10) => request<AdmAppPage>("GET", `/school/admissions/applications${qs({ ...f, page, size })}`),
    application: (id: number) => request<AdmAppDetail>("GET", `/school/admissions/applications/${id}`),
    createApplication: (b: AdmAppBody) => request<{ id: number; applicationNo: string; stage: string }>("POST", "/school/admissions/applications", b),
    updateApplication: (id: number, b: AdmAppBody) => request<{ id: number; stage: string }>("PUT", `/school/admissions/applications/${id}`, b),
    submitApplication: (id: number) => request<unknown>("POST", `/school/admissions/applications/${id}/submit`),
    setStage: (id: number, stage: string) => request<unknown>("PUT", `/school/admissions/applications/${id}/stage`, { stage }),
    removeApplication: (id: number) => request<void>("DELETE", `/school/admissions/applications/${id}`),
    uploadDocument: (appId: number, type: string, file: File) => { const f = new FormData(); f.append("file", file); return request<AdmDoc>("POST", `/school/admissions/applications/${appId}/documents${qs({ type })}`, f); },
    verifyDocument: (id: number, verified: boolean) => request<unknown>("PUT", `/school/admissions/documents/${id}/verify`, { verified }),
    removeDocument: (id: number) => request<void>("DELETE", `/school/admissions/documents/${id}`),
    /** Documents need the sign-in token, so they're fetched as a Blob and saved by the caller. */
    documentBlob: async (id: number): Promise<Blob> => {
      const token = session.token();
      let res: Response;
      try { res = await fetch(`${BASE_URL}/school/admissions/documents/${id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); }
      catch { throw new ApiError("Can't reach the server. Check that the backend is running.", 0); }
      if (!res.ok) throw new ApiError(`Document not available (${res.status}).`, res.status);
      return res.blob();
    },
    enquiries: (f: { status?: string; q?: string }, page: number, size = 10) => request<AdmEnquiryPage>("GET", `/school/admissions/enquiries${qs({ ...f, page, size })}`),
    createEnquiry: (b: AdmEnquiryBody) => request<{ id: number }>("POST", "/school/admissions/enquiries", b),
    updateEnquiry: (id: number, b: AdmEnquiryBody) => request<unknown>("PUT", `/school/admissions/enquiries/${id}`, b),
    setEnquiryStatus: (id: number, stage: string) => request<unknown>("PUT", `/school/admissions/enquiries/${id}/status`, { stage }),
    removeEnquiry: (id: number) => request<void>("DELETE", `/school/admissions/enquiries/${id}`),
    waitlist: (classId: number) => request<AdmWaitlist>("GET", `/school/admissions/waitlist${qs({ classId })}`),
    offers: (f: { status?: string; q?: string }, page: number, size = 10) => request<AdmOfferPage>("GET", `/school/admissions/offers${qs({ ...f, page, size })}`),
    createOffer: (b: { applicationId: number; expiresOn: string; note: string }) => request<{ id: number }>("POST", "/school/admissions/offers", b),
    sendOffer: (id: number) => request<unknown>("POST", `/school/admissions/offers/${id}/send`),
    acceptOffer: (id: number) => request<unknown>("POST", `/school/admissions/offers/${id}/accept`),
    declineOffer: (id: number) => request<unknown>("POST", `/school/admissions/offers/${id}/decline`),
    withdrawOffer: (id: number) => request<unknown>("POST", `/school/admissions/offers/${id}/withdraw`),
    admit: (id: number, sectionId: number) => request<{ studentId: number; admissionNo: string }>("POST", `/school/admissions/offers/${id}/admit`, { sectionId }),
    admitted: (f: { classId?: number | null; q?: string }, page: number, size = 10) => request<AdmAdmittedPage>("GET", `/school/admissions/admitted${qs({ ...f, page, size })}`),
  },
  schoolStudents: {
    options: () => request<StuOptions>("GET", "/school/students/options"),
    list: (f: { yearId?: number | null; classId?: number | null; sectionId?: number | null; status?: string; q?: string }, page: number, size = 10) => request<StuPage>("GET", `/school/students${qs({ ...f, page, size })}`),
    get: (id: number) => request<StuDetail>("GET", `/school/students/${id}`),
    create: (b: StuBody) => request<{ id: number; admissionNo: string }>("POST", "/school/students", b),
    update: (id: number, b: StuBody) => request<{ id: number }>("PUT", `/school/students/${id}`, b),
    setStatus: (id: number, active: boolean, reason?: string) => request<unknown>("PUT", `/school/students/${id}/status`, { active, reason }),
    uploadDocument: (id: number, type: string, file: File) => { const f = new FormData(); f.append("file", file); return request<StuDoc>("POST", `/school/students/${id}/documents${qs({ type })}`, f); },
    removeDocument: (id: number) => request<void>("DELETE", `/school/students/documents/${id}`),
    documentBlob: async (id: number): Promise<Blob> => {
      const token = session.token();
      let res: Response;
      try { res = await fetch(`${BASE_URL}/school/students/documents/${id}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); }
      catch { throw new ApiError("Can't reach the server. Check that the backend is running.", 0); }
      if (!res.ok) throw new ApiError(`Document not available (${res.status}).`, res.status);
      return res.blob();
    },
  },
  academics: {
    options: () => request<AcaOptions>("GET", "/school/academics/options"),
    addSubject: (b: AcaSubjectBody) => request<{ subjectId: number }>("POST", "/school/academics/subjects", b),
    setPeriods: (classId: number, subjectId: number, periods: number) => request<void>("PUT", `/school/academics/classes/${classId}/subjects/${subjectId}`, { periods }),
    removeSubject: (classId: number, subjectId: number) => request<void>("DELETE", `/school/academics/classes/${classId}/subjects/${subjectId}`),
    sections: (f: { yearId?: number | null; classId?: number | null }) => request<AcaSec[]>("GET", `/school/academics/sections${qs(f)}`),
    addSection: (b: AcaSecBody) => request<{ id: number }>("POST", "/school/academics/sections", b),
    updateSection: (id: number, b: AcaSecBody) => request<{ id: number }>("PUT", `/school/academics/sections/${id}`, b),
    removeSection: (id: number) => request<void>("DELETE", `/school/academics/sections/${id}`),
    timetable: (sectionId: number) => request<AcaTimetable>("GET", `/school/academics/timetable${qs({ sectionId })}`),
    setCell: (b: { sectionId: number; slotId: number; dow: number; subjectId: number | null; teacherId: number | null }) => request<unknown>("PUT", "/school/academics/timetable/cell", b),
    publishTimetable: (sectionId: number, publish: boolean) => request<unknown>("POST", `/school/academics/timetable/${sectionId}/${publish ? "publish" : "unpublish"}`),
    homework: (f: AcaWorkFilter, page: number, size = 10) => request<AcaHwPage>("GET", `/school/academics/homework${qs({ ...f, page, size })}`),
    createHomework: (b: AcaHwBody) => request<{ id: number }>("POST", "/school/academics/homework", b),
    updateHomework: (id: number, b: AcaHwBody) => request<{ id: number }>("PUT", `/school/academics/homework/${id}`, b),
    homeworkStatus: (id: number, status: string) => request<unknown>("PUT", `/school/academics/homework/${id}/status`, { status }),
    removeHomework: (id: number) => request<void>("DELETE", `/school/academics/homework/${id}`),
    assignments: (f: AcaWorkFilter, page: number, size = 10) => request<AcaAsgPage>("GET", `/school/academics/assignments${qs({ ...f, page, size })}`),
    createAssignment: (b: AcaAsgBody) => request<{ id: number }>("POST", "/school/academics/assignments", b),
    updateAssignment: (id: number, b: AcaAsgBody) => request<{ id: number }>("PUT", `/school/academics/assignments/${id}`, b),
    assignmentStatus: (id: number, status: string) => request<unknown>("PUT", `/school/academics/assignments/${id}/status`, { status }),
    removeAssignment: (id: number) => request<void>("DELETE", `/school/academics/assignments/${id}`),
    submissions: (id: number) => request<AcaSubmission[]>("GET", `/school/academics/assignments/${id}/submissions`),
    saveSubmission: (id: number, studentId: number, b: { submitted: boolean; marks?: number | null; remarks?: string }) => request<unknown>("PUT", `/school/academics/assignments/${id}/submissions/${studentId}`, b),
  },
  finance: {
    options: () => request<FinOptions>("GET", "/school/finance/options"),
    students: (q: string) => request<FinStudent[]>("GET", `/school/finance/students${qs({ q })}`),
    openInvoices: (studentId: number) => request<FinInvoice[]>("GET", `/school/finance/students/${studentId}/invoices`),
    studentPayments: (studentId: number) => request<FinStudentPay[]>("GET", `/school/finance/students/${studentId}/payments`),
    invoices: (f: { yearId?: number | null; termId?: number | null; classId?: number | null; status?: string; q?: string }, page: number, size = 10) => request<FinInvoicePage>("GET", `/school/finance/invoices${qs({ ...f, page, size })}`),
    invoice: (id: number) => request<FinInvoiceDetail>("GET", `/school/finance/invoices/${id}`),
    generate: (b: FinGenBody) => request<FinGenResult>("POST", "/school/finance/invoices/generate", b),
    pay: (b: FinPayBody) => request<FinReceipt>("POST", "/school/finance/payments", b),
    receipt: (id: number) => request<FinReceipt>("GET", `/school/finance/payments/${id}/receipt`),
    structures: (f: { yearId?: number | null; classId?: number | null }) => request<FinStructure[]>("GET", `/school/finance/structures${qs(f)}`),
    addStructure: (b: FinStructureBody) => request<{ id: number }>("POST", "/school/finance/structures", b),
    updateStructure: (id: number, b: FinStructureBody) => request<{ id: number }>("PUT", `/school/finance/structures/${id}`, b),
    removeStructure: (id: number) => request<void>("DELETE", `/school/finance/structures/${id}`),
    concessions: (f: { classId?: number | null; status?: string }, page: number, size = 10) => request<FinConcessionPage>("GET", `/school/finance/concessions${qs({ ...f, page, size })}`),
    requestConcession: (b: { invoiceId: number | null; percent: number | null; reason: string }) => request<{ id: number }>("POST", "/school/finance/concessions", b),
    decideConcession: (id: number, approve: boolean) => request<unknown>("POST", `/school/finance/concessions/${id}/decide`, { approve }),
    withdrawConcession: (id: number) => request<void>("DELETE", `/school/finance/concessions/${id}`),
    scholarships: (f: { yearId?: number | null; status?: string }, page: number, size = 10) => request<FinScholarshipPage>("GET", `/school/finance/scholarships${qs({ ...f, page, size })}`),
    award: (b: { studentId: number | null; yearId: number | null; termId: number | null; name: string; amount: number | null; validity: string }) => request<{ id: number; applied: number; unapplied: number }>("POST", "/school/finance/scholarships", b),
    revokeScholarship: (id: number) => request<unknown>("POST", `/school/finance/scholarships/${id}/revoke`),
    refunds: (f: { from?: string; to?: string; status?: string }, page: number, size = 10) => request<FinRefundPage>("GET", `/school/finance/refunds${qs({ ...f, page, size })}`),
    requestRefund: (b: { paymentId: number | null; amount: number | null; reason: string }) => request<{ id: number }>("POST", "/school/finance/refunds", b),
    decideRefund: (id: number, approve: boolean) => request<unknown>("POST", `/school/finance/refunds/${id}/decide`, { approve }),
  },
  platform: {
    get: () => request<PlatformSettings>("GET", "/platform-settings"),
    save: (b: Record<string, string>) => request<PlatformSettings>("PUT", "/platform-settings", b),
    upload: (kind: "logo" | "favicon", file: File) => { const f = new FormData(); f.append("file", file); return request<PlatformAsset>("POST", `/platform-settings/assets/${kind}`, f); },
    removeAsset: (kind: "logo" | "favicon") => request<void>("DELETE", `/platform-settings/assets/${kind}`),
    /** Images need the sign-in token, so they are fetched as a Blob and shown through an object URL. */
    asset: async (kind: "logo" | "favicon"): Promise<Blob> => {
      const token = session.token();
      let res: Response;
      try { res = await fetch(`${BASE_URL}/platform-settings/assets/${kind}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); }
      catch { throw new ApiError("Can't reach the server. Check that the backend is running.", 0); }
      if (!res.ok) throw new ApiError(`Image not available (${res.status}).`, res.status);
      return res.blob();
    },
  },
  support: {
    list: (p: { tab?: string; status?: string; priority?: string; category?: string; institutionId?: number | null; q?: string; from?: string; to?: string; page?: number; size?: number } = {}) =>
      request<SupportPage>("GET", `/support/tickets${qs({ tab: p.tab, status: p.status, priority: p.priority, category: p.category, institutionId: p.institutionId ?? undefined, q: p.q, from: p.from, to: p.to, page: p.page, size: p.size })}`),
    summary: () => request<SupportSummary>("GET", "/support/summary"),
    options: () => request<SupportOptions>("GET", "/support/options"),
    create: (body: TicketCreateBody) => request<SupportDetail>("POST", "/support/tickets", body),
    detail: (id: number) => request<SupportDetail>("GET", `/support/tickets/${id}`),
    update: (id: number, body: { status?: string; priority?: string; category?: string; assigneeId: number | null }) => request<SupportDetail>("PUT", `/support/tickets/${id}`, body),
    escalate: (id: number) => request<SupportDetail>("POST", `/support/tickets/${id}/escalate`, {}),
    remove: (id: number) => request<void>("DELETE", `/support/tickets/${id}`),
    messages: (id: number) => request<TicketMessage[]>("GET", `/support/tickets/${id}/messages`),
    addMessage: (id: number, body: string, internal: boolean) => request<TicketMessage>("POST", `/support/tickets/${id}/messages`, { body, internal }),
    events: (id: number) => request<TicketEvent[]>("GET", `/support/tickets/${id}/events`),
    attachments: (id: number) => request<TicketAttachment[]>("GET", `/support/tickets/${id}/attachments`),
    upload: (id: number, file: File) => { const f = new FormData(); f.append("file", file); return request<TicketAttachment>("POST", `/support/tickets/${id}/attachments`, f); },
    removeAttachment: (attachmentId: number) => request<void>("DELETE", `/support/attachments/${attachmentId}`),
    /** Fetches the file with the sign-in token (a plain link can't carry it) so the caller can save it. */
    download: async (attachmentId: number): Promise<Blob> => {
      const token = session.token();
      let res: Response;
      try { res = await fetch(`${BASE_URL}/support/attachments/${attachmentId}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} }); }
      catch { throw new ApiError("Can't reach the server. Check that the backend is running.", 0); }
      if (!res.ok) throw new ApiError(`Download failed (${res.status}).`, res.status);
      return res.blob();
    },
    articles: (q?: string) => request<KbArticle[]>("GET", `/support/articles${qs({ q })}`),
    createArticle: (body: { title: string; category: string; body: string; published: boolean }) => request<KbArticle>("POST", "/support/articles", body),
    updateArticle: (id: number, body: { title: string; category: string; body: string; published: boolean }) => request<KbArticle>("PUT", `/support/articles/${id}`, body),
    removeArticle: (id: number) => request<void>("DELETE", `/support/articles/${id}`),
  },
  reports: {
    overview: (p: { months: number; topDays: number; institutionId?: number | null; module?: string }) => request<ReportOverview>("GET", `/reports/overview${qs({ months: p.months, topDays: p.topDays, institutionId: p.institutionId ?? undefined, module: p.module || undefined })}`),
    templates: () => request<ReportTemplateDef[]>("GET", "/reports/templates"),
    generate: (body: ReportGenerateBody) => request<ReportGenerated>("POST", "/reports/generate", body),
    recent: (p: { category?: string; limit?: number } = {}) => request<GeneratedReport[]>("GET", `/reports/generated${qs({ category: p.category, limit: p.limit })}`),
    content: (id: number) => request<{ name: string; format: ReportFormat; csv: string }>("GET", `/reports/generated/${id}/content`),
    removeGenerated: (id: number) => request<void>("DELETE", `/reports/generated/${id}`),
    schedules: (category?: string) => request<ReportSchedule[]>("GET", `/reports/schedules${qs({ category })}`),
    createSchedule: (body: ReportScheduleBody) => request<ReportSchedule>("POST", "/reports/schedules", body),
    updateSchedule: (id: number, body: ReportScheduleBody) => request<ReportSchedule>("PUT", `/reports/schedules/${id}`, body),
    toggleSchedule: (id: number) => request<ReportSchedule>("POST", `/reports/schedules/${id}/toggle`, {}),
    runSchedule: (id: number) => request<ReportGenerated>("POST", `/reports/schedules/${id}/run`, {}),
    removeSchedule: (id: number) => request<void>("DELETE", `/reports/schedules/${id}`),
  },
  comms: {
    list: (p: { type?: string; status?: string; audience?: string; q?: string; from?: string; to?: string; page?: number; size?: number } = {}) => request<CommPage>("GET", `/communications${qs({ type: p.type, status: p.status, audience: p.audience, q: p.q, from: p.from, to: p.to, page: p.page, size: p.size })}`),
    summary: () => request<CommSummary>("GET", "/communications/summary"),
    options: () => request<CommOptions>("GET", "/communications/options"),
    resolve: (audienceKind: string, targets: string[]) => request<{ count: number; label: string }>("POST", "/communications/resolve", { audienceKind, targets }),
    create: (body: CommBody) => request<CommRow>("POST", "/communications", body),
    update: (id: number, body: CommBody) => request<CommRow>("PUT", `/communications/${id}`, body),
    send: (id: number) => request<CommRow>("POST", `/communications/${id}/send`, {}),
    duplicate: (id: number) => request<CommRow>("POST", `/communications/${id}/duplicate`, {}),
    remove: (id: number) => request<void>("DELETE", `/communications/${id}`),
  },
  modules: {
    overview: () => request<ModulesOverview>("GET", "/modules"),
    detail: (code: string) => request<ModuleDetail>("GET", `/modules/${code}`),
    setStatus: (code: string, enabled: boolean) => request<ModuleRow>("PUT", `/modules/${code}/status`, { enabled }),
    bulk: (states: Record<string, boolean>) => request<ModulesOverview>("PUT", "/modules/status", { states }),
    save: (code: string, body: { features: Record<string, boolean>; settings: Record<string, string> }) => request<ModuleDetail>("PUT", `/modules/${code}/configuration`, body),
    meta: (code: string, body: { name: string; category: string; description: string }) => request<ModuleDetail>("PUT", `/modules/${code}`, body),
    reset: (code: string) => request<ModuleDetail>("POST", `/modules/${code}/reset`, {}),
    access: (code: string) => request<ModuleAccessRow[]>("GET", `/modules/${code}/access`),
    setAccess: (code: string, institutionId: number, enabled: boolean) => request<ModuleAccessRow>("PUT", `/modules/${code}/access/${institutionId}`, { enabled }),
    usage: (code: string) => request<ModuleUsage>("GET", `/modules/${code}/usage`),
    audit: (code: string) => request<ModuleAuditItem[]>("GET", `/modules/${code}/audit`),
  },
  billing: {
    overview: (months: 6 | 12 = 6) => request<BillingOverview>("GET", `/billing/overview${qs({ months })}`),
    settings: () => request<Record<string, string>>("GET", "/billing/settings"),
    saveSettings: (body: Record<string, string>) => request<Record<string, string>>("PUT", "/billing/settings", body),
    invoices: (p: { status?: string; limit?: number } = {}) => request<InvoiceRow[]>("GET", `/billing/invoices${qs({ status: p.status, limit: p.limit })}`),
    createInvoice: (body: InvoiceBody) => request<InvoiceRow>("POST", "/billing/invoices", body),
    markInvoicePaid: (id: number, body: { paidOn?: string; method?: string; reference?: string } = {}) => request<InvoiceRow>("POST", `/billing/invoices/${id}/mark-paid`, body),
    invoice: (id: number) => request<InvoiceDetail>("GET", `/billing/invoices/${id}`),
    addMethod: (body: PaymentMethodBody) => request<PaymentMethodRow>("POST", "/billing/payment-methods", body),
    setDefaultMethod: (id: number) => request<PaymentMethodRow[]>("POST", `/billing/payment-methods/${id}/default`, {}),
    deleteMethod: (id: number) => request<void>("DELETE", `/billing/payment-methods/${id}`),
    deleteInvoice: (id: number) => request<void>("DELETE", `/billing/invoices/${id}`),
  },
  catalog: {
    list: (kind: CatalogKind) => request<CatalogItem[]>("GET", `/catalog/${kind}`),
    create: (kind: CatalogKind, body: CatalogBody) => request<CatalogItem>("POST", `/catalog/${kind}`, body),
    update: (kind: CatalogKind, id: number, body: CatalogBody) => request<CatalogItem>("PUT", `/catalog/${kind}/${id}`, body),
    remove: (kind: CatalogKind, id: number) => request<void>("DELETE", `/catalog/${kind}/${id}`),
    testIntegration: (id: number) => request<CatalogItem>("POST", `/catalog/INTEGRATION/${id}/test`),
  },
  transport: {
    routes: { list: () => request<TransportRouteRow[]>("GET", "/transport/routes"), ...crud<TransportRouteRow, TransportRouteBody>("/transport/routes") },
    stops: { list: (routeId: number) => request<TransportStopRow[]>("GET", `/transport/stops${qs({ routeId })}`), ...crud<TransportStopRow, TransportStopBody>("/transport/stops") },
    vehicles: { list: () => request<TransportVehicleRow[]>("GET", "/transport/vehicles"), ...crud<TransportVehicleRow, TransportVehicleBody>("/transport/vehicles") },
    drivers: { list: () => request<TransportDriverRow[]>("GET", "/transport/drivers"), ...crud<TransportDriverRow, TransportDriverBody>("/transport/drivers") },
  },

  schoolComm: {
    options: () => request<MsgOptions>("GET", "/school/communication/options"),
    preview: (audience: string, classId: number | null, sectionId: number | null, channel: string) => request<{ total: number; reachable: number }>("GET", `/school/communication/preview${qs({ audience, classId, sectionId, channel })}`),
    send: (b: MsgSend) => request<{ id: number; status: string; recipients?: number; reachable?: number }>("POST", "/school/communication/messages", b),
    messages: (f: { from?: string; to?: string; channel?: string; status?: string }, page: number, size = 10) => request<MsgPage>("GET", `/school/communication/messages${qs({ ...f, page, size })}`),
    message: (id: number) => request<MsgDetail>("GET", `/school/communication/messages/${id}`),
    cancel: (id: number) => request<void>("POST", `/school/communication/messages/${id}/cancel`),
    templates: (q: string, category: string) => request<MsgTemplate[]>("GET", `/school/communication/templates${qs({ q, category })}`),
    addTemplate: (b: MsgTemplateBody) => request<{ id: number }>("POST", "/school/communication/templates", b),
    updateTemplate: (id: number, b: MsgTemplateBody) => request<{ id: number }>("PUT", `/school/communication/templates/${id}`, b),
    deleteTemplate: (id: number) => request<void>("DELETE", `/school/communication/templates/${id}`),
    starterTemplates: () => request<{ added: number }>("POST", "/school/communication/templates/starter"),
    notifications: (kind: string, unread: boolean, page: number, size = 10) => request<MsgNotifPage>("GET", `/school/communication/notifications${qs({ kind, unread: unread ? "true" : undefined, page, size })}`),
    unreadCount: () => request<{ unread: number }>("GET", "/school/communication/notifications/unread-count"),
    markRead: (id: number) => request<void>("POST", `/school/communication/notifications/${id}/read`),
    markAllRead: () => request<void>("POST", "/school/communication/notifications/read-all"),
    announcements: (f: { audience?: string; status?: string }, page: number, size = 10) => request<MsgAnnouncementPage>("GET", `/school/communication/announcements${qs({ ...f, page, size })}`),
    addAnnouncement: (b: MsgAnnouncementBody) => request<{ id: number }>("POST", "/school/communication/announcements", b),
    updateAnnouncement: (id: number, b: MsgAnnouncementBody) => request<{ id: number }>("PUT", `/school/communication/announcements/${id}`, b),
    setAnnouncementStatus: (id: number, status: string) => request<{ id: number; status: string }>("PUT", `/school/communication/announcements/${id}/status`, { status }),
    deleteAnnouncement: (id: number) => request<void>("DELETE", `/school/communication/announcements/${id}`),
  },
  schoolCalendar: {
    options: () => request<CalOptions>("GET", "/school/calendar/options"),
    events: (from: string, to: string, type: string, audience: string) => request<CalEvent[]>("GET", `/school/calendar/events${qs({ from, to, type, audience })}`),
    add: (b: CalEventBody) => request<{ id: number }>("POST", "/school/calendar/events", b),
    update: (id: number, b: CalEventBody) => request<{ id: number }>("PUT", `/school/calendar/events/${id}`, b),
    remove: (id: number) => request<void>("DELETE", `/school/calendar/events/${id}`),
  },
  schoolReports: {
    options: () => request<RptOptions>("GET", "/school/reports/options"),
    run: (b: RptRun) => request<RptTable>("POST", "/school/reports/run", b),
    runCustom: (b: RptCustom) => request<RptTable>("POST", "/school/reports/custom/run", b),
    saved: () => request<RptSaved[]>("GET", "/school/reports/custom"),
    save: (b: RptCustom) => request<{ id: number }>("POST", "/school/reports/custom", b),
    remove: (id: number) => request<void>("DELETE", `/school/reports/custom/${id}`),
  },
  schoolSettings: {
    all: () => request<SetAll>("GET", "/school/settings"),
    saveGeneral: (b: { name: string; academicYearId: number | null; language: string; timeZone: string; dateFormat: string }) => request<void>("PUT", "/school/settings/general", b),
    saveAcademic: (b: { gradingScale: string; periodDuration: number | null; attendancePerPeriod: boolean; lateMarkingAllowed: boolean; lateMarkingMinutes: number | null }) => request<void>("PUT", "/school/settings/academic", b),
    saveAdmissions: (b: SetAdmissions) => request<void>("PUT", "/school/settings/admissions", b),
    saveFees: (b: { currency: string; billingFrequency: string; dueDateRule: string; lateFeeRule: string; lateFeeAmount: number | null; receiptPrefix: string }) => request<void>("PUT", "/school/settings/fees", b),
    saveIntegration: (service: string, provider: string) => request<void>("PUT", `/school/settings/integrations/${service}`, { provider }),
    uploadLogo: (file: File) => { const f = new FormData(); f.append("file", file); return request<void>("PUT", "/school/settings/logo", f); },
    deleteLogo: () => request<void>("DELETE", "/school/settings/logo"),
    users: (q: string, role: string) => request<SetUser[]>("GET", `/school/settings/users${qs({ q, role })}`),
    invite: (b: { firstName: string; lastName: string; email: string; phone: string; role: string }) => request<SetInvited>("POST", "/school/settings/users", b),
    setRole: (id: number, role: string) => request<SetUser>("PUT", `/school/settings/users/${id}/role`, { role }),
    setUserStatus: (id: number, status: string) => request<SetUser>("PUT", `/school/settings/users/${id}/status`, { status }),
    resetPassword: (id: number) => request<{ temporaryPassword: string }>("POST", `/school/settings/users/${id}/reset-password`),
  },
  schoolExams: {
    options: () => request<ExOptions>("GET", "/school/exams/options"),
    overview: (yearId: number | null) => request<ExOverview>("GET", `/school/exams/overview${qs({ yearId })}`),
    create: (b: ExExamBody) => request<{ id: number }>("POST", "/school/exams", b),
    update: (id: number, b: ExExamBody) => request<{ id: number }>("PUT", `/school/exams/${id}`, b),
    remove: (id: number) => request<void>("DELETE", `/school/exams/${id}`),
    publish: (id: number) => request<ExExam>("POST", `/school/exams/${id}/publish`),
    unpublish: (id: number) => request<ExExam>("POST", `/school/exams/${id}/unpublish`),
    papers: (id: number, classId: number | null) => request<ExPaper[]>("GET", `/school/exams/${id}/papers${qs({ classId })}`),
    generate: (id: number, b: { startTime: string; minutes: number | null }) => request<{ created: number; existing: number }>("POST", `/school/exams/${id}/generate-timetable`, b),
    updatePaper: (id: number, b: { date: string; startTime: string; endTime: string; room: string; maxMarks: number | null }) => request<ExPaper>("PUT", `/school/exams/papers/${id}`, b),
    deletePaper: (id: number) => request<void>("DELETE", `/school/exams/papers/${id}`),
    bands: () => request<ExBand[]>("GET", "/school/exams/grade-bands"),
    saveBands: (bands: ExBand[]) => request<ExBand[]>("PUT", "/school/exams/grade-bands", { scale: "PERCENTAGE", bands }),
    entry: (id: number, subjectId: number, sectionId: number) => request<ExEntry>("GET", `/school/exams/${id}/entry${qs({ subjectId, sectionId })}`),
    saveEntry: (id: number, b: { subjectId: number; sectionId: number; rows: { studentId: number; marks: number | null; absent: boolean }[] }) => request<ExEntry>("PUT", `/school/exams/${id}/entry`, b),
    submit: (id: number, subjectId: number, sectionId: number) => request<ExEntry>("POST", `/school/exams/${id}/entry/submit`, { subjectId, sectionId }),
    approve: (id: number, subjectId: number, sectionId: number) => request<ExEntry>("POST", `/school/exams/${id}/entry/approve`, { subjectId, sectionId }),
    reopen: (id: number, subjectId: number, sectionId: number) => request<ExEntry>("POST", `/school/exams/${id}/entry/reopen`, { subjectId, sectionId }),
    report: (id: number, type: string, classId: number | null) => request<ExTable>("GET", `/school/exams/${id}/reports/${type}${qs({ classId })}`),
  },
  schoolAttendance: {
    options: () => request<AtOptions>("GET", "/school/attendance/options"),
    students: (sectionId: number) => request<AtStudent[]>("GET", `/school/attendance/students${qs({ sectionId })}`),
    overview: (date: string, classId: number | null) => request<AtOverview>("GET", `/school/attendance/overview${qs({ date, classId })}`),
    daily: (date: string, sectionId: number) => request<AtDaily>("GET", `/school/attendance/daily${qs({ date, sectionId })}`),
    saveDaily: (b: { date: string; sectionId: number; rows: { studentId: number; status: string | null; remarks: string }[] }) => request<AtDaily>("PUT", "/school/attendance/daily", b),
    report: (type: string, from: string, to: string, classId: number | null, sectionId: number | null) => request<ExTable>("GET", `/school/attendance/reports/${type}${qs({ from, to, classId, sectionId })}`),
    leaves: (from: string, to: string, status: string) => request<AtLeave[]>("GET", `/school/attendance/leaves${qs({ from, to, status })}`),
    addLeave: (b: { studentId: number | null; type: string; from: string; to: string; reason: string }) => request<{ id: number }>("POST", "/school/attendance/leaves", b),
    decide: (id: number, action: "approve" | "reject" | "cancel") => request<{ id: number }>("POST", `/school/attendance/leaves/${id}/${action}`),
    trends: (termId: number, classId: number | null) => request<AtTrends>("GET", `/school/attendance/trends${qs({ termId, classId })}`),
    calendar: (studentId: number, month: string) => request<AtCalendar>("GET", `/school/attendance/calendar${qs({ studentId, month })}`),
  },
  schoolStaff: {
    options: () => request<SfOptions>("GET", "/school/staff/options"),
    overview: () => request<SfOverview>("GET", "/school/staff/overview"),
    directory: (q: { q: string; departmentId: number | null; type: string; status: string; page: number; size: number }) => request<{ items: SfStaff[]; total: number }>("GET", `/school/staff/directory${qs(q)}`),
    create: (b: SfStaffBody) => request<{ id: number; code: string }>("POST", "/school/staff/members", b),
    update: (id: number, b: SfStaffBody) => request<{ id: number }>("PUT", `/school/staff/members/${id}`, b),
    setActive: (id: number, value: boolean) => request<{ id: number }>("POST", `/school/staff/members/${id}/active${qs({ value: String(value) })}`),
    departments: () => request<SfDept[]>("GET", "/school/staff/departments"),
    addDept: (b: { name: string; headId: number | null }) => request<{ id: number }>("POST", "/school/staff/departments", b),
    updateDept: (id: number, b: { name: string; headId: number | null }) => request<{ id: number }>("PUT", `/school/staff/departments/${id}`, b),
    deleteDept: (id: number) => request<void>("DELETE", `/school/staff/departments/${id}`),
    leaves: (from: string, to: string, status: string) => request<SfLeave[]>("GET", `/school/staff/leaves${qs({ from, to, status })}`),
    addLeave: (b: { teacherId: number | null; type: string; from: string; to: string; reason: string }) => request<{ id: number }>("POST", "/school/staff/leaves", b),
    decide: (id: number, action: "approve" | "reject" | "cancel") => request<{ id: number }>("POST", `/school/staff/leaves/${id}/${action}`),
    cycles: () => request<SfCycle[]>("GET", "/school/staff/cycles"),
    startCycle: (b: { name: string; dueDate: string; departmentId: number | null }) => request<{ id: number; created: number }>("POST", "/school/staff/cycles", b),
    deleteCycle: (id: number) => request<void>("DELETE", `/school/staff/cycles/${id}`),
    appraisals: (cycleId: number, departmentId: number | null) => request<SfAppraisal[]>("GET", `/school/staff/appraisals${qs({ cycleId, departmentId })}`),
    updateAppraisal: (id: number, b: { reviewerId: number | null; dueDate: string; status: string; rating: number | null; comments: string }) => request<{ id: number }>("PUT", `/school/staff/appraisals/${id}`, b),
    trainings: () => request<SfTraining[]>("GET", "/school/staff/trainings"),
    addTraining: (b: SfTrainingBody) => request<{ id: number }>("POST", "/school/staff/trainings", b),
    updateTraining: (id: number, b: SfTrainingBody) => request<{ id: number }>("PUT", `/school/staff/trainings/${id}`, b),
    cancelTraining: (id: number, value: boolean) => request<void>("POST", `/school/staff/trainings/${id}/cancelled${qs({ value: String(value) })}`),
    deleteTraining: (id: number) => request<void>("DELETE", `/school/staff/trainings/${id}`),
    vacancies: () => request<SfVacancy[]>("GET", "/school/staff/vacancies"),
    addVacancy: (b: SfVacancyBody) => request<{ id: number }>("POST", "/school/staff/vacancies", b),
    updateVacancy: (id: number, b: SfVacancyBody) => request<{ id: number }>("PUT", `/school/staff/vacancies/${id}`, b),
    setVacancyOpen: (id: number, value: boolean) => request<void>("POST", `/school/staff/vacancies/${id}/open${qs({ value: String(value) })}`),
    deleteVacancy: (id: number) => request<void>("DELETE", `/school/staff/vacancies/${id}`),
    applicants: (id: number) => request<SfApplicant[]>("GET", `/school/staff/vacancies/${id}/applicants`),
    addApplicant: (id: number, b: SfApplicantBody) => request<{ id: number }>("POST", `/school/staff/vacancies/${id}/applicants`, b),
    updateApplicant: (id: number, b: SfApplicantBody) => request<{ id: number }>("PUT", `/school/staff/applicants/${id}`, b),
    deleteApplicant: (id: number) => request<void>("DELETE", `/school/staff/applicants/${id}`),
  },
  schoolTransit: {
    options: () => request<TrOptions>("GET", "/school/transit/options"),
    overview: () => request<TrOverview>("GET", "/school/transit/overview"),
    addVehicle: (b: TrVehicleBody) => request<{ id: number }>("POST", "/school/transit/vehicles", b),
    routes: (q: string) => request<TrRoute[]>("GET", `/school/transit/routes${qs({ q })}`),
    createRoute: (b: TrRouteBody) => request<{ id: number }>("POST", "/school/transit/routes", b),
    updateRoute: (id: number, b: Omit<TrRouteBody, "stops">) => request<{ id: number }>("PUT", `/school/transit/routes/${id}`, b),
    setRouteActive: (id: number, value: boolean) => request<{ id: number }>("POST", `/school/transit/routes/${id}/active${qs({ value: String(value) })}`),
    deleteRoute: (id: number) => request<void>("DELETE", `/school/transit/routes/${id}`),
    stops: (id: number) => request<TrStop[]>("GET", `/school/transit/routes/${id}/stops`),
    saveStops: (id: number, stops: { id: number | null; name: string; arrival: string }[]) => request<TrStop[]>("PUT", `/school/transit/routes/${id}/stops`, { stops }),
    students: (sectionId: number) => request<TrStudent[]>("GET", `/school/transit/students${qs({ sectionId })}`),
    allocations: (q: { classId: number | null; routeId: number | null; page: number; size: number }) => request<{ items: TrAllocation[]; total: number }>("GET", `/school/transit/allocations${qs(q)}`),
    allocate: (b: { studentId: number | null; routeId: number | null; stopId: number | null }) => request<{ id: number }>("POST", "/school/transit/allocations", b),
    reallocate: (id: number, b: { studentId: number | null; routeId: number | null; stopId: number | null }) => request<{ id: number }>("PUT", `/school/transit/allocations/${id}`, b),
    deallocate: (id: number) => request<void>("DELETE", `/school/transit/allocations/${id}`),
    live: (routeId: number) => request<TrLive>("GET", `/school/transit/live/${routeId}`),
    updateTrip: (routeId: number, b: { status: string; currentStopId: number | null; delayMinutes: number | null }) => request<TrLive>("PUT", `/school/transit/live/${routeId}`, b),
    staff: (role: string) => request<TrStaff[]>("GET", `/school/transit/staff${qs({ role })}`),
    addStaff: (b: TrStaffBody) => request<{ id: number }>("POST", "/school/transit/staff", b),
    updateStaff: (kind: string, id: number, b: TrStaffBody) => request<{ id: number }>("PUT", `/school/transit/staff/${kind}/${id}`, b),
    deleteStaff: (kind: string, id: number) => request<void>("DELETE", `/school/transit/staff/${kind}/${id}`),
    report: (type: string, from: string, to: string, routeId: number | null) => request<ExTable>("GET", `/school/transit/reports/${type}${qs({ from, to, routeId })}`),
  },
  generalSettings: {
    get: () => request<GeneralSettings>("GET", "/settings/general"),
    save: (body: GeneralSettings) => request<GeneralSettings>("PUT", "/settings/general", body),
  },
};
