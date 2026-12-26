import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  GraduationCap,
  Laptop,
  Layers,
  Lock,
  MapPin,
  Plus,
  RefreshCw,
  Save,
  Trash2,
  Unlock,
  UserCheck,
  UserPlus,
  UserX,
  Video,
} from 'lucide-react';
import {
  deleteHybridCourseAdmin,
  enrollStudentInHybridCourse,
  listAllCourseEnrollmentsAdmin,
  listHybridCourses,
  listMyCourseEnrollments,
  logStudentJoinOnlineLive,
  markInClassAttendance,
  updateEnrollmentStudyMode,
  updateHybridCourseSchedule,
  updateHybridEnrollmentGrade,
  upsertHybridCourseAdmin,
  type AdminDirectoryRecord,
  type HybridCourseRecord,
  type HybridProgramLevel,
  type LearningMode,
  type StudentCourseEnrollmentRecord,
  type UserProfileRecord,
} from '../lib/ibcService';

interface HybridLearningPanelProps {
  mode: 'student' | 'teacher';
  currentUserUid: string;
  currentUserName: string;
  studentIdCode?: string;
  isGeneralAdmin?: boolean;
  isApprovedStudent?: boolean;
  adminsDirectory?: AdminDirectoryRecord[];
  studentsDirectory?: UserProfileRecord[];
  showToast?: (msg: string) => void;
  onRequireSignIn?: () => void;
}

const MODE_META: Record<
  LearningMode,
  { label: string; shortLabel: string; style: string }
> = {
  InClass: {
    label: 'In-Class (On-Campus)',
    shortLabel: 'In-Class',
    style: 'bg-[#f2fbf3] text-[#1f5a23] border-[#bbf7d0]',
  },
  ELearning: {
    label: 'E-Learning (100% Online)',
    shortLabel: 'E-Learning',
    style: 'bg-[#fdf4f8] text-[#7a1c4b] border-[#e6d5de]',
  },
  Hybrid: {
    label: 'Hybrid (In-Class & Online)',
    shortLabel: 'Hybrid',
    style: 'bg-[#fffbeb] text-[#8a6100] border-[#fde68a]',
  },
};

const PROGRAM_LEVELS: HybridProgramLevel[] = ['Service', 'Diploma', 'Degree', 'Masters'];

export function HybridLearningPanel({
  mode,
  currentUserUid,
  currentUserName,
  studentIdCode = 'IBC',
  isGeneralAdmin = false,
  isApprovedStudent = false,
  adminsDirectory = [],
  studentsDirectory = [],
  showToast,
  onRequireSignIn,
}: HybridLearningPanelProps) {
  const [courses, setCourses] = useState<HybridCourseRecord[]>([]);
  const [enrollments, setEnrollments] = useState<StudentCourseEnrollmentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  // Student enrollment track selector per catalog course
  const [enrollTrackDrafts, setEnrollTrackDrafts] = useState<Record<string, LearningMode>>({});
  const [levelFilter, setLevelFilter] = useState<'all' | HybridProgramLevel>('all');

  // Teacher: New / Edit Course form
  const [courseFormOpen, setCourseFormOpen] = useState(false);
  const [cCode, setCCode] = useState('');
  const [cTitle, setCTitle] = useState('');
  const [cLevel, setCLevel] = useState<HybridProgramLevel>('Degree');
  const [cTerm, setCTerm] = useState('Term 1 - 2026');
  const [cDeliveryMode, setCDeliveryMode] = useState<LearningMode>('Hybrid');
  const [cTeacherUid, setCTeacherUid] = useState(currentUserUid);
  const [cTeacherName, setCTeacherName] = useState(currentUserName);
  const [cRoom, setCRoom] = useState('Main Campus - Room 204');
  const [cSchedule, setCSchedule] = useState('Mon & Wed | 09:00 AM - 12:00 PM');
  const [cStreamUrl, setCStreamUrl] = useState('');
  const [cNextLive, setCNextLive] = useState('');
  const [savingCourse, setSavingCourse] = useState(false);

  // Teacher: Roster filters & manual enroll
  const [selectedCourseId, setSelectedCourseId] = useState<string>('all');
  const [rosterSearch, setRosterSearch] = useState('');
  const [manualStudentUid, setManualStudentUid] = useState('');
  const [manualCourseId, setManualCourseId] = useState('');
  const [manualStudyMode, setManualStudyMode] = useState<LearningMode>('Hybrid');

  const notify = (msg: string) => {
    setFeedback(msg);
    showToast?.(msg);
    setTimeout(() => setFeedback(''), 3500);
  };

  const canLoadFirestore = Boolean(currentUserUid) && (mode === 'teacher' || isApprovedStudent);

  const loadData = useCallback(async () => {
    if (!canLoadFirestore) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [courseRows, enrollmentRows] = await Promise.all([
        listHybridCourses(),
        mode === 'teacher'
          ? listAllCourseEnrollmentsAdmin()
          : listMyCourseEnrollments(currentUserUid),
      ]);
      setCourses(courseRows);
      setEnrollments(enrollmentRows);
    } catch (err) {
      console.error('Hybrid learning load error:', err);
    } finally {
      setLoading(false);
    }
  }, [canLoadFirestore, mode, currentUserUid]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const enrollmentByCourseId = useMemo(() => {
    const map: Record<string, StudentCourseEnrollmentRecord> = {};
    for (const enr of enrollments) {
      map[enr.courseId] = enr;
    }
    return map;
  }, [enrollments]);

  const courseById = useMemo(() => {
    const map: Record<string, HybridCourseRecord> = {};
    for (const c of courses) {
      map[c.id] = c;
    }
    return map;
  }, [courses]);

  const filteredCatalog = useMemo(() => {
    if (levelFilter === 'all') return courses;
    return courses.filter((c) => c.programLevel === levelFilter);
  }, [courses, levelFilter]);

  const filteredRoster = useMemo(() => {
    const q = rosterSearch.trim().toLowerCase();
    return enrollments.filter((e) => {
      if (selectedCourseId !== 'all' && e.courseId !== selectedCourseId) return false;
      if (!q) return true;
      return (
        e.studentFullName.toLowerCase().includes(q) ||
        e.studentIdCode.toLowerCase().includes(q) ||
        e.courseCode.toLowerCase().includes(q) ||
        e.courseTitle.toLowerCase().includes(q)
      );
    });
  }, [enrollments, selectedCourseId, rosterSearch]);

  const approvedStudents = useMemo(
    () =>
      studentsDirectory.filter(
        (u) => u.role === 'student' && (u.approvalStatus === 'approved' || !u.approvalStatus)
      ),
    [studentsDirectory]
  );

  const facultyCandidates = useMemo(
    () => adminsDirectory.filter((a) => ['staff', 'admin', 'superadmin'].includes(a.role)),
    [adminsDirectory]
  );

  const handleSaveNewCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cCode.trim() || !cTitle.trim()) return;
    setSavingCourse(true);
    try {
      await upsertHybridCourseAdmin({
        courseCode: cCode,
        title: cTitle,
        programLevel: cLevel,
        academicTerm: cTerm,
        deliveryMode: cDeliveryMode,
        assignedTeacherUserId: cTeacherUid || currentUserUid,
        assignedTeacherName: cTeacherName || currentUserName,
        campusRoomNumber: cRoom,
        inClassScheduleDays: cSchedule,
        liveStreamUrl: cStreamUrl,
        nextLiveSessionIso: cNextLive,
        updatedByUid: currentUserUid,
      });
      setCCode('');
      setCTitle('');
      setCStreamUrl('');
      setCNextLive('');
      setCourseFormOpen(false);
      await loadData();
      notify('Hybrid course saved and published to approved portals.');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleStudentEnroll = async (course: HybridCourseRecord) => {
    if (!currentUserUid || !isApprovedStudent) return;
    const chosenMode: LearningMode =
      enrollTrackDrafts[course.id] || course.deliveryMode || 'Hybrid';
    setBusyId(`enroll_${course.id}`);
    try {
      await enrollStudentInHybridCourse({
        studentUserId: currentUserUid,
        studentFullName: currentUserName,
        studentIdCode,
        course,
        studentStudyMode: chosenMode,
      });
      await loadData();
      notify(`Enrolled in ${course.courseCode} (${MODE_META[chosenMode].shortLabel}).`);
    } finally {
      setBusyId(null);
    }
  };

  const handleStudentJoinLive = async (enrollment: StudentCourseEnrollmentRecord) => {
    setBusyId(`live_${enrollment.id}`);
    try {
      await logStudentJoinOnlineLive(enrollment.id);
      setEnrollments((prev) =>
        prev.map((item) =>
          item.id === enrollment.id
            ? { ...item, onlineLiveSessionsAttended: item.onlineLiveSessionsAttended + 1 }
            : item
        )
      );
      notify(`Logged Online Live attendance for ${enrollment.courseCode} (+1).`);
    } finally {
      setBusyId(null);
    }
  };

  const handleTeacherMarkInClass = async (
    enrollment: StudentCourseEnrollmentRecord,
    isPresent: boolean
  ) => {
    setBusyId(`att_${enrollment.id}`);
    try {
      await markInClassAttendance(enrollment.id, isPresent);
      setEnrollments((prev) =>
        prev.map((item) =>
          item.id === enrollment.id
            ? {
                ...item,
                inClassDaysPresent: isPresent
                  ? item.inClassDaysPresent + 1
                  : item.inClassDaysPresent,
                inClassDaysAbsent: isPresent
                  ? item.inClassDaysAbsent
                  : item.inClassDaysAbsent + 1,
              }
            : item
        )
      );
      notify(
        `${enrollment.studentFullName} marked ${isPresent ? 'Present (+1)' : 'Absent (+1)'} for ${enrollment.courseCode}.`
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleManualEnrollStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = studentsDirectory.find((s) => s.userId === manualStudentUid);
    const course = courses.find((c) => c.id === manualCourseId);
    if (!stu || !course) return;
    setBusyId('manual_enroll');
    try {
      await enrollStudentInHybridCourse({
        studentUserId: stu.userId,
        studentFullName: stu.displayName,
        studentIdCode: stu.studentIdCode || 'IBC',
        course,
        studentStudyMode: manualStudyMode,
      });
      setManualStudentUid('');
      await loadData();
      notify(`Enrolled ${stu.displayName} in ${course.courseCode} (${MODE_META[manualStudyMode].shortLabel}).`);
    } finally {
      setBusyId(null);
    }
  };

  if (mode === 'student' && (!currentUserUid || !isApprovedStudent)) {
    return (
      <div className="bg-white border border-[#e6d5de] rounded-xl p-8 text-center space-y-4">
        <Lock className="w-9 h-9 text-[#7a1c4b] mx-auto" />
        <h2 className="font-display text-xl font-bold text-[#521031]">
          Approved Student Portal Required for Hybrid Classes
        </h2>
        <p className="text-sm text-[#5f4b54] max-w-xl mx-auto">
          Course codes, On-Campus room assignments, live stream links, and dual In-Class / Online attendance records are restricted to approved ISSACHOR BIBLE COLLEGE students and faculty.
        </p>
        {onRequireSignIn && (
          <button
            type="button"
            onClick={onRequireSignIn}
            className="px-5 py-2.5 rounded-lg bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
          >
            Sign In / Check Approval Status
          </button>
        )}
      </div>
    );
  }

  // =========================================================================
  // STUDENT VIEW: My Hybrid Schedule, Online Live Check-In, Dual Attendance
  // =========================================================================
  if (mode === 'student') {
    const totalPresent = enrollments.reduce((s, e) => s + e.inClassDaysPresent, 0);
    const totalAbsent = enrollments.reduce((s, e) => s + e.inClassDaysAbsent, 0);
    const totalOnline = enrollments.reduce((s, e) => s + e.onlineLiveSessionsAttended, 0);

    return (
      <div className="space-y-6">
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#e6d5de] rounded-xl p-4">
            <p className="text-xs font-medium text-[#5f4b54]">Active Course Tracks</p>
            <p className="font-mono text-2xl font-bold text-[#521031] tabular-nums mt-1">
              {enrollments.length}
            </p>
            <p className="text-[11px] text-[#5f4b54] mt-0.5">In-Class · E-Learning · Hybrid</p>
          </div>
          <div className="bg-white border border-[#e6d5de] rounded-xl p-4">
            <p className="text-xs font-medium text-[#5f4b54]">In-Class Present</p>
            <p className="font-mono text-2xl font-bold text-[#2e7d32] tabular-nums mt-1">
              {totalPresent}
            </p>
            <p className="text-[11px] text-[#5f4b54] mt-0.5 tabular-nums">
              {totalAbsent} absent recorded
            </p>
          </div>
          <div className="bg-white border border-[#e6d5de] rounded-xl p-4">
            <p className="text-xs font-medium text-[#5f4b54]">Online Live Attended</p>
            <p className="font-mono text-2xl font-bold text-[#7a1c4b] tabular-nums mt-1">
              {totalOnline}
            </p>
            <p className="text-[11px] text-[#5f4b54] mt-0.5">Auto-logged on Join Live</p>
          </div>
          <div className="bg-white border border-[#e6d5de] rounded-xl p-4 flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-[#5f4b54]">Available Catalog</p>
              <p className="font-mono text-2xl font-bold text-[#2a1f24] tabular-nums mt-1">
                {courses.length}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="p-2 rounded-lg border border-[#e6d5de] text-[#7a1c4b] hover:bg-[#fcf8fa] cursor-pointer"
              aria-label="Refresh hybrid schedule"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {feedback && (
          <div className="rounded-lg bg-[#f2fbf3] border border-[#bbf7d0] px-4 py-2.5 text-xs font-bold text-[#1f5a23]">
            {feedback}
          </div>
        )}

        {/* My Enrolled Hybrid Courses */}
        <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
          <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-sans font-bold text-sm text-[#521031]">
                My Enrolled Courses — In-Class Rooms, Live Streams &amp; Dual Attendance
              </h2>
              <p className="text-xs text-[#5f4b54]">
                Switch study tracks or click Join Online Live Class to log online attendance automatically.
              </p>
            </div>
          </div>

          {loading ? (
            <p className="p-6 text-xs text-[#5f4b54]">Loading enrolled courses...</p>
          ) : enrollments.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-[#521031]">
                No hybrid course enrollments yet
              </p>
              <p className="text-xs text-[#5f4b54]">
                Enroll in any scheduled course below and choose In-Class, E-Learning, or Hybrid.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#f1e6ec]">
              {enrollments.map((enr) => {
                const course = courseById[enr.courseId];
                const modeStyle = MODE_META[enr.studentStudyMode];
                const showsInClass =
                  enr.studentStudyMode === 'InClass' || enr.studentStudyMode === 'Hybrid';
                const showsOnline =
                  enr.studentStudyMode === 'ELearning' || enr.studentStudyMode === 'Hybrid';
                const streamUrl = course?.liveStreamUrl || '';

                return (
                  <div key={enr.id} className="p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#7a1c4b]">
                            {enr.courseCode}
                          </span>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#f6eef2] text-[#521031]">
                            {enr.programLevel}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded border ${modeStyle.style}`}
                          >
                            Track: {modeStyle.shortLabel}
                          </span>
                          {enr.isGradeLockedByTeacher && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2 py-0.5 rounded bg-[#f1f5f9] text-[#334155] border border-[#cbd5e1]">
                              <Lock className="w-3 h-3" />
                              Grades Locked
                            </span>
                          )}
                        </div>
                        <h3 className="font-display text-lg font-bold text-[#2a1f24] mt-1">
                          {enr.courseTitle}
                        </h3>
                        {course && (
                          <p className="text-xs text-[#5f4b54] mt-0.5">
                            Instructor: {course.assignedTeacherName || 'Faculty'} · {course.academicTerm}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <label className="text-[11px] font-semibold text-[#5f4b54]">
                          My Mode:
                          <select
                            value={enr.studentStudyMode}
                            disabled={busyId === `mode_${enr.id}`}
                            onChange={async (e) => {
                              const nextMode = e.target.value as LearningMode;
                              setBusyId(`mode_${enr.id}`);
                              try {
                                await updateEnrollmentStudyMode(enr.id, nextMode);
                                setEnrollments((prev) =>
                                  prev.map((row) =>
                                    row.id === enr.id ? { ...row, studentStudyMode: nextMode } : row
                                  )
                                );
                                notify(`Switched ${enr.courseCode} track to ${MODE_META[nextMode].shortLabel}.`);
                              } finally {
                                setBusyId(null);
                              }
                            }}
                            className="ml-1.5 px-2.5 py-1.5 rounded-md border border-[#d6c2cb] bg-[#fcf8fa] text-xs font-bold text-[#521031]"
                          >
                            <option value="InClass">In-Class</option>
                            <option value="ELearning">E-Learning</option>
                            <option value="Hybrid">Hybrid</option>
                          </select>
                        </label>
                      </div>
                    </div>

                    {/* Dual Schedule & Attendance Grid */}
                    <div className="grid md:grid-cols-2 gap-3">
                      <div
                        className={`rounded-lg border p-3.5 space-y-2 ${
                          showsInClass
                            ? 'bg-[#f8fcf8] border-[#cde8cf]'
                            : 'bg-[#fcf8fa] border-[#ece0e6] opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#2e7d32]">
                            <MapPin className="w-3.5 h-3.5" />
                            On-Campus Physical Classroom
                          </span>
                          <span className="font-mono text-[11px] font-bold text-[#1f5a23] tabular-nums">
                            Present {enr.inClassDaysPresent} · Absent {enr.inClassDaysAbsent}
                          </span>
                        </div>
                        <p className="text-xs text-[#2a1f24] font-semibold">
                          Room: {course?.campusRoomNumber || 'Pending campus room assignment'}
                        </p>
                        <p className="text-xs text-[#5f4b54] flex items-center gap-1.5 tabular-nums">
                          <Calendar className="w-3.5 h-3.5 text-[#7a1c4b]" />
                          {course?.inClassScheduleDays || 'Schedule announced by lecturer'}
                        </p>
                      </div>

                      <div
                        className={`rounded-lg border p-3.5 space-y-2 ${
                          showsOnline
                            ? 'bg-[#fdf7fa] border-[#e6d5de]'
                            : 'bg-[#fcf8fa] border-[#ece0e6] opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7a1c4b]">
                            <Laptop className="w-3.5 h-3.5" />
                            E-Learning Online Live Stream
                          </span>
                          <span className="font-mono text-[11px] font-bold text-[#7a1c4b] tabular-nums">
                            Joined {enr.onlineLiveSessionsAttended}x
                          </span>
                        </div>
                        {course?.nextLiveSessionIso && (
                          <p className="text-xs text-[#5f4b54] flex items-center gap-1.5 tabular-nums">
                            <Clock className="w-3.5 h-3.5 text-[#7a1c4b]" />
                            Next Live: {course.nextLiveSessionIso}
                          </p>
                        )}
                        <div className="pt-0.5">
                          {streamUrl ? (
                            <a
                              href={streamUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => void handleStudentJoinLive(enr)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] transition-colors"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Join Online Live Class (+1 Attendance)
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === `live_${enr.id}`}
                              onClick={() => void handleStudentJoinLive(enr)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#7a1c4b] text-[#7a1c4b] text-xs font-bold hover:bg-[#fdf4f8] cursor-pointer"
                            >
                              <Video className="w-3.5 h-3.5" />
                              Check In Online Session (+1)
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Unified Grading Strip */}
                    <div className="rounded-lg bg-[#fcf8fa] border border-[#e6d5de] px-4 py-3 flex flex-wrap items-center justify-between gap-4 text-xs">
                      <div className="flex flex-wrap items-center gap-5 tabular-nums">
                        <div>
                          <span className="text-[#5f4b54] block text-[11px]">Quiz / Classwork</span>
                          <strong className="text-[#2a1f24]">{enr.quizOrClassworkScore}%</strong>
                        </div>
                        <div>
                          <span className="text-[#5f4b54] block text-[11px]">Assignment / Practicum</span>
                          <strong className="text-[#2a1f24]">{enr.assignmentOrPracticumScore}%</strong>
                        </div>
                        <div>
                          <span className="text-[#5f4b54] block text-[11px]">Final Exam Grade</span>
                          <strong className="text-[#521031] font-mono text-sm">{enr.finalExamGrade}%</strong>
                        </div>
                      </div>
                      <span
                        className={`px-2.5 py-1 rounded text-[11px] font-bold ${
                          enr.isPassed
                            ? 'bg-[#e8f5e9] text-[#1f5a23]'
                            : 'bg-[#f6eef2] text-[#7a1c4b]'
                        }`}
                      >
                        {enr.isPassed ? 'Passed (>= 60%)' : 'In Progress'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Enroll in Available Scheduled Courses */}
        <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
          <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-sans font-bold text-sm text-[#521031]">
                Enroll in Scheduled Courses ({filteredCatalog.length})
              </h2>
              <p className="text-xs text-[#5f4b54]">
                Select your preferred study track (In-Class, E-Learning, or Hybrid) before enrolling.
              </p>
            </div>
            <select
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value as 'all' | HybridProgramLevel)}
              className="px-3 py-1.5 rounded-md border border-[#d6c2cb] bg-white text-xs font-semibold"
            >
              <option value="all">All Program Levels</option>
              {PROGRAM_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {filteredCatalog.length === 0 ? (
            <p className="p-8 text-xs text-[#5f4b54]">
              No scheduled hybrid courses have been published for this filter yet. Check back after faculty publish term schedules.
            </p>
          ) : (
            <div className="divide-y divide-[#f1e6ec]">
              {filteredCatalog.map((c) => {
                const alreadyEnrolled = Boolean(enrollmentByCourseId[c.id]);
                const chosenTrack = enrollTrackDrafts[c.id] || c.deliveryMode;
                return (
                  <div
                    key={c.id}
                    className="p-5 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="space-y-1 max-w-xl">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#7a1c4b]">
                          {c.courseCode}
                        </span>
                        <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#f6eef2] text-[#521031]">
                          {c.programLevel}
                        </span>
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded border ${MODE_META[c.deliveryMode].style}`}
                        >
                          {MODE_META[c.deliveryMode].label}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-[#2a1f24]">{c.title}</h4>
                      <p className="text-xs text-[#5f4b54]">
                        Teacher: {c.assignedTeacherName || 'Assigned Faculty'} · {c.academicTerm}
                        {c.campusRoomNumber ? ` · ${c.campusRoomNumber}` : ''}
                        {c.inClassScheduleDays ? ` (${c.inClassScheduleDays})` : ''}
                      </p>
                    </div>

                    {alreadyEnrolled ? (
                      <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#e8f5e9] text-[#1f5a23] text-xs font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Enrolled
                      </span>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={chosenTrack}
                          onChange={(e) =>
                            setEnrollTrackDrafts((prev) => ({
                              ...prev,
                              [c.id]: e.target.value as LearningMode,
                            }))
                          }
                          className="px-2.5 py-2 rounded-md border border-[#d6c2cb] bg-[#fcf8fa] text-xs font-semibold"
                        >
                          <option value="InClass">In-Class (On-Campus)</option>
                          <option value="ELearning">E-Learning (Online)</option>
                          <option value="Hybrid">Hybrid (Both)</option>
                        </select>
                        <button
                          type="button"
                          disabled={busyId === `enroll_${c.id}`}
                          onClick={() => void handleStudentEnroll(c)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
                        >
                          <GraduationCap className="w-3.5 h-3.5" />
                          {busyId === `enroll_${c.id}` ? 'Enrolling...' : 'Enroll Track'}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // TEACHER / ADMIN WORKBENCH: Courses, Room Schedules, Roll Call & Grade Lock
  // =========================================================================
  const totalInClassMarks = enrollments.reduce(
    (sum, e) => sum + e.inClassDaysPresent + e.inClassDaysAbsent,
    0
  );
  const totalOnlineJoins = enrollments.reduce(
    (sum, e) => sum + e.onlineLiveSessionsAttended,
    0
  );

  return (
    <div className="space-y-6">
      {/* KPI Overview */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-[#e6d5de] rounded-xl p-4">
          <p className="text-xs font-medium text-[#5f4b54]">Hybrid Courses</p>
          <p className="font-mono text-2xl font-bold text-[#521031] tabular-nums mt-1">
            {courses.length}
          </p>
          <p className="text-[11px] text-[#5f4b54] mt-0.5">In-Class · E-Learning · Hybrid</p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-4">
          <p className="text-xs font-medium text-[#5f4b54]">Enrolled Students</p>
          <p className="font-mono text-2xl font-bold text-[#7a1c4b] tabular-nums mt-1">
            {enrollments.length}
          </p>
          <p className="text-[11px] text-[#5f4b54] mt-0.5">Across all delivery modes</p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-4">
          <p className="text-xs font-medium text-[#5f4b54]">In-Class Roll Marks</p>
          <p className="font-mono text-2xl font-bold text-[#2e7d32] tabular-nums mt-1">
            {totalInClassMarks}
          </p>
          <p className="text-[11px] text-[#5f4b54] mt-0.5">Physical classroom attendance</p>
        </div>
        <div className="bg-white border border-[#e6d5de] rounded-xl p-4">
          <p className="text-xs font-medium text-[#5f4b54]">Online Live Joins</p>
          <p className="font-mono text-2xl font-bold text-[#c98f06] tabular-nums mt-1">
            {totalOnlineJoins}
          </p>
          <p className="text-[11px] text-[#5f4b54] mt-0.5">Tracked student stream joins</p>
        </div>
      </div>

      {feedback && (
        <div className="rounded-lg bg-[#f2fbf3] border border-[#bbf7d0] px-4 py-2.5 text-xs font-bold text-[#1f5a23]">
          {feedback}
        </div>
      )}

      {/* Course Creation & Management */}
      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-sans font-bold text-sm text-[#521031]">
              Hybrid Courses &amp; Classroom Room Schedules ({courses.length})
            </h2>
            <p className="text-xs text-[#5f4b54]">
              Configure In-Class campus rooms, physical schedules, E-Learning live stream URLs, and Hybrid delivery modes.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadData()}
              disabled={loading}
              className="px-3 py-2 rounded-md border border-[#e6d5de] bg-white text-xs font-bold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 inline mr-1 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setCourseFormOpen((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {courseFormOpen ? 'Close Course Form' : 'Add Hybrid Course'}
            </button>
          </div>
        </div>

        {courseFormOpen && (
          <form
            onSubmit={handleSaveNewCourse}
            className="p-5 bg-[#fcf8fa] border-b border-[#e6d5de] space-y-4"
          >
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Course Code *</label>
                <input
                  type="text"
                  required
                  value={cCode}
                  onChange={(e) => setCCode(e.target.value.toUpperCase())}
                  placeholder="e.g., BTH-204"
                  className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs font-mono"
                />
              </div>
              <div className="lg:col-span-2">
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Course Title *</label>
                <input
                  type="text"
                  required
                  value={cTitle}
                  onChange={(e) => setCTitle(e.target.value)}
                  placeholder="e.g., Biblical Hermeneutics & Exegesis"
                  className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Program Level *</label>
                <select
                  value={cLevel}
                  onChange={(e) => setCLevel(e.target.value as HybridProgramLevel)}
                  className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs"
                >
                  {PROGRAM_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Academic Term *</label>
                <input
                  type="text"
                  required
                  value={cTerm}
                  onChange={(e) => setCTerm(e.target.value)}
                  placeholder="Term 1 - 2026"
                  className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Delivery Mode *</label>
                <select
                  value={cDeliveryMode}
                  onChange={(e) => setCDeliveryMode(e.target.value as LearningMode)}
                  className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs font-semibold"
                >
                  <option value="InClass">In-Class (On-Campus Physical)</option>
                  <option value="ELearning">E-Learning (100% Online)</option>
                  <option value="Hybrid">Hybrid (Both In-Class &amp; Online)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Assigned Teacher</label>
                {facultyCandidates.length > 0 ? (
                  <select
                    value={cTeacherUid}
                    onChange={(e) => {
                      const uid = e.target.value;
                      setCTeacherUid(uid);
                      const found = facultyCandidates.find((a) => a.uid === uid);
                      if (found) setCTeacherName(found.displayName || found.email);
                    }}
                    className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs"
                  >
                    <option value={currentUserUid}>{currentUserName} (Me)</option>
                    {facultyCandidates
                      .filter((a) => a.uid !== currentUserUid)
                      .map((a) => (
                        <option key={a.uid} value={a.uid}>
                          {a.displayName || a.email} ({a.customRoleName || a.role})
                        </option>
                      ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={cTeacherName}
                    onChange={(e) => setCTeacherName(e.target.value)}
                    placeholder="Lecturer full name"
                    className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Campus Room Number</label>
                <input
                  type="text"
                  value={cRoom}
                  onChange={(e) => setCRoom(e.target.value)}
                  placeholder="Main Campus - Room 204"
                  className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">In-Class Schedule Days</label>
                <input
                  type="text"
                  value={cSchedule}
                  onChange={(e) => setCSchedule(e.target.value)}
                  placeholder="Mon & Wed | 09:00 AM - 12:00 PM"
                  className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Live Stream URL (https://...)</label>
                <input
                  type="text"
                  value={cStreamUrl}
                  onChange={(e) => setCStreamUrl(e.target.value)}
                  placeholder="https://meet.google.com/..."
                  className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2a1f24] mb-1">Next Live Session</label>
                <input
                  type="text"
                  value={cNextLive}
                  onChange={(e) => setCNextLive(e.target.value)}
                  placeholder="e.g., Wed 14:00 EAT"
                  className="w-full px-3 py-2 rounded-md border border-[#d6c2cb] bg-white text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCourseFormOpen(false)}
                className="px-4 py-2 rounded-md border border-[#e6d5de] bg-white text-xs font-bold text-[#5f4b54] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingCourse}
                className="px-5 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
              >
                {savingCourse ? 'Saving Course...' : 'Save Hybrid Course'}
              </button>
            </div>
          </form>
        )}

        {courses.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5f4b54]">
            No hybrid courses configured yet. Click &ldquo;Add Hybrid Course&rdquo; above to create your first In-Class, E-Learning, or Hybrid course.
          </div>
        ) : (
          <div className="divide-y divide-[#f1e6ec]">
            {courses.map((course) => (
              <TeacherCourseScheduleRow
                key={course.id}
                course={course}
                isGeneralAdmin={isGeneralAdmin}
                onSaveSchedule={async (patch) => {
                  await updateHybridCourseSchedule(course.id, {
                    ...patch,
                    updatedByUid: currentUserUid,
                  });
                  await loadData();
                  notify(`Updated In-Class room & schedule for ${course.courseCode}.`);
                }}
                onDelete={async () => {
                  await deleteHybridCourseAdmin(course.id);
                  await loadData();
                  notify(`Deleted course ${course.courseCode}.`);
                }}
              />
            ))}
          </div>
        )}
      </div>

      {/* Enroll Approved Student + Attendance & Grade Roster */}
      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-sans font-bold text-sm text-[#521031]">
                Dual Attendance Roll Call &amp; Teacher-Locked Grading ({filteredRoster.length})
              </h2>
              <p className="text-xs text-[#5f4b54]">
                Mark physical In-Class Present/Absent, inspect Online Live attendance, and lock finalized course grades.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={selectedCourseId}
                onChange={(e) => setSelectedCourseId(e.target.value)}
                className="px-3 py-1.5 rounded-md border border-[#d6c2cb] bg-white text-xs font-semibold"
              >
                <option value="all">All Courses ({enrollments.length})</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.courseCode} · {c.title}
                  </option>
                ))}
              </select>
              <input
                type="search"
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                placeholder="Search student or code..."
                className="px-3 py-1.5 rounded-md border border-[#d6c2cb] bg-white text-xs w-48"
              />
            </div>
          </div>

          {courses.length > 0 && approvedStudents.length > 0 && (
            <form
              onSubmit={handleManualEnrollStudent}
              className="pt-3 border-t border-[#e6d5de] flex flex-wrap items-center gap-2 text-xs"
            >
              <span className="font-bold text-[#521031] inline-flex items-center gap-1">
                <UserPlus className="w-3.5 h-3.5" /> Enroll Student:
              </span>
              <select
                required
                value={manualStudentUid}
                onChange={(e) => setManualStudentUid(e.target.value)}
                className="px-2.5 py-1.5 rounded-md border border-[#d6c2cb] bg-white"
              >
                <option value="">Select approved student...</option>
                {approvedStudents.map((s) => (
                  <option key={s.userId} value={s.userId}>
                    {s.displayName} ({s.studentIdCode || 'IBC'})
                  </option>
                ))}
              </select>
              <select
                required
                value={manualCourseId}
                onChange={(e) => setManualCourseId(e.target.value)}
                className="px-2.5 py-1.5 rounded-md border border-[#d6c2cb] bg-white"
              >
                <option value="">Select course...</option>
                {courses.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.courseCode} · {c.title}
                  </option>
                ))}
              </select>
              <select
                value={manualStudyMode}
                onChange={(e) => setManualStudyMode(e.target.value as LearningMode)}
                className="px-2.5 py-1.5 rounded-md border border-[#d6c2cb] bg-white font-semibold"
              >
                <option value="InClass">In-Class</option>
                <option value="ELearning">E-Learning</option>
                <option value="Hybrid">Hybrid</option>
              </select>
              <button
                type="submit"
                disabled={busyId === 'manual_enroll'}
                className="px-3.5 py-1.5 rounded-md bg-[#2e7d32] text-white font-bold hover:bg-[#1f5a23] cursor-pointer"
              >
                Add to Roster
              </button>
            </form>
          )}
        </div>

        {filteredRoster.length === 0 ? (
          <p className="p-8 text-xs text-[#5f4b54]">
            No student enrollments found for this filter. Students can enroll from the Classroom Hybrid tab or you can add an approved student above.
          </p>
        ) : (
          <div className="divide-y divide-[#f1e6ec]">
            {filteredRoster.map((enr) => (
              <TeacherEnrollmentRow
                key={enr.id}
                enr={enr}
                busy={busyId === `att_${enr.id}`}
                isGeneralAdmin={isGeneralAdmin}
                onMarkPresent={() => void handleTeacherMarkInClass(enr, true)}
                onMarkAbsent={() => void handleTeacherMarkInClass(enr, false)}
                onSaveGrades={async (gradePayload) => {
                  await updateHybridEnrollmentGrade({
                    enrollmentId: enr.id,
                    ...gradePayload,
                  });
                  await loadData();
                  notify(
                    `Saved grades for ${enr.studentFullName} (${enr.courseCode})${
                      gradePayload.isGradeLockedByTeacher ? ' — Locked' : ''
                    }.`
                  );
                }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TeacherCourseScheduleRow({
  course,
  isGeneralAdmin,
  onSaveSchedule,
  onDelete,
}: {
  course: HybridCourseRecord;
  isGeneralAdmin: boolean;
  onSaveSchedule: (patch: {
    campusRoomNumber: string;
    inClassScheduleDays: string;
    liveStreamUrl: string;
    deliveryMode: LearningMode;
    nextLiveSessionIso: string;
  }) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [editing, setEditing] = useState(false);
  const [room, setRoom] = useState(course.campusRoomNumber);
  const [days, setDays] = useState(course.inClassScheduleDays);
  const [streamUrl, setStreamUrl] = useState(course.liveStreamUrl);
  const [deliveryMode, setDeliveryMode] = useState<LearningMode>(course.deliveryMode);
  const [nextLive, setNextLive] = useState(course.nextLiveSessionIso || '');
  const [saving, setSaving] = useState(false);

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-extrabold text-[#7a1c4b]">
              {course.courseCode}
            </span>
            <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#f6eef2] text-[#521031]">
              {course.programLevel} · {course.academicTerm}
            </span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded border ${MODE_META[course.deliveryMode].style}`}
            >
              {MODE_META[course.deliveryMode].label}
            </span>
          </div>
          <h3 className="font-bold text-sm text-[#2a1f24] mt-1">{course.title}</h3>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#5f4b54] mt-1">
            <span>Teacher: {course.assignedTeacherName || 'Faculty'}</span>
            <span className="inline-flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#2e7d32]" />
              {course.campusRoomNumber || 'Room TBD'}
            </span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Calendar className="w-3.5 h-3.5 text-[#7a1c4b]" />
              {course.inClassScheduleDays || 'Schedule TBD'}
            </span>
            {course.liveStreamUrl && (
              <span className="inline-flex items-center gap-1 text-[#7a1c4b]">
                <Layers className="w-3.5 h-3.5" />
                Live Link Set
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setEditing((prev) => !prev)}
            className="px-3 py-1.5 rounded-md border border-[#7a1c4b] text-[#7a1c4b] text-xs font-bold hover:bg-[#fdf4f8] cursor-pointer"
          >
            {editing ? 'Close' : 'Update Room & Schedule'}
          </button>
          {isGeneralAdmin && (
            <button
              type="button"
              onClick={() => void onDelete()}
              className="p-1.5 rounded-md border border-[#fecaca] text-[#b91c1c] hover:bg-[#fef2f2] cursor-pointer"
              aria-label={`Delete ${course.courseCode}`}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {editing && (
        <div className="rounded-lg bg-[#fcf8fa] border border-[#e6d5de] p-4 grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">
              Campus Room Number
            </label>
            <input
              type="text"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border border-[#d6c2cb] bg-white text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">
              In-Class Schedule Days
            </label>
            <input
              type="text"
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border border-[#d6c2cb] bg-white text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">
              Delivery Mode
            </label>
            <select
              value={deliveryMode}
              onChange={(e) => setDeliveryMode(e.target.value as LearningMode)}
              className="w-full px-2.5 py-1.5 rounded border border-[#d6c2cb] bg-white text-xs"
            >
              <option value="InClass">In-Class</option>
              <option value="ELearning">E-Learning</option>
              <option value="Hybrid">Hybrid</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">
              Live Stream URL
            </label>
            <input
              type="text"
              value={streamUrl}
              onChange={(e) => setStreamUrl(e.target.value)}
              placeholder="https://..."
              className="w-full px-2.5 py-1.5 rounded border border-[#d6c2cb] bg-white text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">
              Next Live Session
            </label>
            <input
              type="text"
              value={nextLive}
              onChange={(e) => setNextLive(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded border border-[#d6c2cb] bg-white text-xs"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="button"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await onSaveSchedule({
                    campusRoomNumber: room,
                    inClassScheduleDays: days,
                    liveStreamUrl: streamUrl,
                    deliveryMode,
                    nextLiveSessionIso: nextLive,
                  });
                  setEditing(false);
                } finally {
                  setSaving(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Room & Schedule'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function TeacherEnrollmentRow({
  enr,
  busy,
  isGeneralAdmin,
  onMarkPresent,
  onMarkAbsent,
  onSaveGrades,
}: {
  enr: StudentCourseEnrollmentRecord;
  busy: boolean;
  isGeneralAdmin: boolean;
  onMarkPresent: () => void;
  onMarkAbsent: () => void;
  onSaveGrades: (payload: {
    quizOrClassworkScore: number;
    assignmentOrPracticumScore: number;
    finalExamGrade: number;
    isGradeLockedByTeacher: boolean;
  }) => Promise<void>;
}) {
  const [quiz, setQuiz] = useState(String(enr.quizOrClassworkScore));
  const [assignment, setAssignment] = useState(String(enr.assignmentOrPracticumScore));
  const [finalExam, setFinalExam] = useState(String(enr.finalExamGrade));
  const [locked, setLocked] = useState(enr.isGradeLockedByTeacher);
  const [savingGrade, setSavingGrade] = useState(false);

  const gradesEditable = !enr.isGradeLockedByTeacher || isGeneralAdmin;

  return (
    <div className="p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-sm text-[#2a1f24]">{enr.studentFullName}</span>
            <span className="font-mono text-xs text-[#5f4b54] tabular-nums">
              ({enr.studentIdCode})
            </span>
            <span className="font-mono text-xs font-bold text-[#7a1c4b]">
              {enr.courseCode}
            </span>
            <span
              className={`text-[11px] font-bold px-2 py-0.5 rounded border ${MODE_META[enr.studentStudyMode].style}`}
            >
              {MODE_META[enr.studentStudyMode].shortLabel}
            </span>
          </div>
          <p className="text-xs text-[#5f4b54] mt-0.5">{enr.courseTitle}</p>
        </div>

        {/* Dual Attendance Controls */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="px-2.5 py-1.5 rounded bg-[#fcf8fa] border border-[#e6d5de] font-mono tabular-nums">
            <span className="text-[#1f5a23] font-bold">Present: {enr.inClassDaysPresent}</span>
            <span className="mx-1.5 text-[#c7b3bd]">|</span>
            <span className="text-[#b91c1c] font-bold">Absent: {enr.inClassDaysAbsent}</span>
            <span className="mx-1.5 text-[#c7b3bd]">|</span>
            <span className="text-[#7a1c4b] font-bold">Online: {enr.onlineLiveSessionsAttended}</span>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onMarkPresent}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#2e7d32] text-white font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
          >
            <UserCheck className="w-3.5 h-3.5" />
            + Present
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={onMarkAbsent}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-[#fecaca] bg-[#fef2f2] text-[#b91c1c] font-bold hover:bg-[#fee2e2] disabled:opacity-50 cursor-pointer"
          >
            <UserX className="w-3.5 h-3.5" />
            + Absent
          </button>
        </div>
      </div>

      {/* Unified Grading + Lock Bar */}
      <div className="rounded-lg bg-[#fcf8fa] border border-[#e6d5de] p-3 flex flex-wrap items-end gap-3 text-xs">
        <div className="w-28">
          <label className="block text-[11px] font-bold text-[#5f4b54] mb-1">
            Quiz / Class (%)
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step={0.5}
            disabled={!gradesEditable}
            value={quiz}
            onChange={(e) => setQuiz(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-[#d6c2cb] bg-white tabular-nums disabled:bg-[#f1f5f9]"
          />
        </div>
        <div className="w-32">
          <label className="block text-[11px] font-bold text-[#5f4b54] mb-1">
            Assignment (%)
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step={0.5}
            disabled={!gradesEditable}
            value={assignment}
            onChange={(e) => setAssignment(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-[#d6c2cb] bg-white tabular-nums disabled:bg-[#f1f5f9]"
          />
        </div>
        <div className="w-28">
          <label className="block text-[11px] font-bold text-[#5f4b54] mb-1">
            Final Exam (%)
          </label>
          <input
            type="number"
            min={0}
            max={100}
            step={0.5}
            disabled={!gradesEditable}
            value={finalExam}
            onChange={(e) => setFinalExam(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded border border-[#d6c2cb] bg-white tabular-nums font-bold disabled:bg-[#f1f5f9]"
          />
        </div>

        <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#d6c2cb] bg-white cursor-pointer">
          <input
            type="checkbox"
            disabled={!gradesEditable}
            checked={locked}
            onChange={(e) => setLocked(e.target.checked)}
          />
          {locked ? (
            <Lock className="w-3.5 h-3.5 text-[#7a1c4b]" />
          ) : (
            <Unlock className="w-3.5 h-3.5 text-[#5f4b54]" />
          )}
          <span className="font-semibold text-[#2a1f24]">Lock Grade</span>
        </label>

        {gradesEditable ? (
          <button
            type="button"
            disabled={savingGrade}
            onClick={async () => {
              setSavingGrade(true);
              try {
                await onSaveGrades({
                  quizOrClassworkScore: Number(quiz) || 0,
                  assignmentOrPracticumScore: Number(assignment) || 0,
                  finalExamGrade: Number(finalExam) || 0,
                  isGradeLockedByTeacher: locked,
                });
              } finally {
                setSavingGrade(false);
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-md bg-[#7a1c4b] text-white font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {savingGrade ? 'Saving...' : 'Save Grades'}
          </button>
        ) : (
          <span className="text-[11px] font-bold text-[#7a1c4b]">
            Locked by Teacher (Admin unlock required)
          </span>
        )}
      </div>
    </div>
  );
}
