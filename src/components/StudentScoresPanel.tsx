import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Pencil, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { ALL_COURSES } from '../data/ibcData';
import {
  computeGradeMetrics,
  deleteStudentGradeAdmin,
  listAllStudentGradesAdmin,
  listMyStudentGrades,
  upsertStudentGradeAdmin,
  type GradeStatus,
  type QuizResultRecord,
  type StudentGradeRecord,
  type UserProfileRecord,
} from '../lib/ibcService';

interface StudentScoresPanelProps {
  mode: 'student' | 'admin';
  currentUserUid: string;
  currentUserName: string;
  studentProfile?: UserProfileRecord | null;
  quizResults?: QuizResultRecord[];
  studentsDirectory?: UserProfileRecord[];
  showToast?: (msg: string) => void;
}

const STATUS_LABEL: Record<GradeStatus, string> = {
  in_progress: 'In Progress',
  passed: 'Passed',
  needs_retake: 'Retake Required',
};

export function StudentScoresPanel({
  mode,
  currentUserUid,
  currentUserName,
  studentProfile,
  quizResults = [],
  studentsDirectory = [],
  showToast,
}: StudentScoresPanelProps) {
  const [grades, setGrades] = useState<StudentGradeRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [queryText, setQueryText] = useState('');

  // Admin / Teacher grading form state
  const [selectedStudentUid, setSelectedStudentUid] = useState('');
  const [courseCode, setCourseCode] = useState(ALL_COURSES[0]?.code || 'CERT 101');
  const [courseTitle, setCourseTitle] = useState(ALL_COURSES[0]?.title.en || '');
  const [programTrack, setProgramTrack] = useState('');
  const [academicTerm, setAcademicTerm] = useState(`Term 1 · ${new Date().getFullYear()}`);
  const [instructorName, setInstructorName] = useState(currentUserName || 'IBC Faculty');
  const [attendanceScore, setAttendanceScore] = useState('10');
  const [assignmentScore, setAssignmentScore] = useState('18');
  const [midtermScore, setMidtermScore] = useState('26');
  const [finalExamScore, setFinalExamScore] = useState('35');
  const [status, setStatus] = useState<GradeStatus>('passed');
  const [remarks, setRemarks] = useState('');
  const [saving, setSaving] = useState(false);

  const studentOptions = useMemo(() => {
    return [...studentsDirectory].sort((a, b) =>
      (a.displayName || '').localeCompare(b.displayName || '')
    );
  }, [studentsDirectory]);

  useEffect(() => {
    if (mode === 'admin' && !selectedStudentUid && studentOptions.length > 0) {
      const firstStudent =
        studentOptions.find((u) => u.staffRole === 'student' || u.role === 'student') ||
        studentOptions[0];
      setSelectedStudentUid(firstStudent.userId);
      setProgramTrack(firstStudent.programTrack || 'Theological Studies');
    }
  }, [mode, selectedStudentUid, studentOptions]);

  const loadGrades = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const rows =
        mode === 'admin'
          ? await listAllStudentGradesAdmin()
          : await listMyStudentGrades(currentUserUid);
      setGrades(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load academic scores.');
    } finally {
      setLoading(false);
    }
  }, [mode, currentUserUid]);

  useEffect(() => {
    void loadGrades();
  }, [loadGrades]);

  const filteredGrades = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    if (!q) return grades;
    return grades.filter(
      (g) =>
        g.studentName.toLowerCase().includes(q) ||
        g.studentIdCode.toLowerCase().includes(q) ||
        g.courseCode.toLowerCase().includes(q) ||
        g.courseTitle.toLowerCase().includes(q) ||
        g.academicTerm.toLowerCase().includes(q) ||
        g.gradedByName.toLowerCase().includes(q)
    );
  }, [grades, queryText]);

  const summaryStats = useMemo(() => {
    if (filteredGrades.length === 0) {
      return { avgTotal: 0, avgGpa: 0, passedCount: 0, totalCount: 0 };
    }
    let totalPct = 0;
    let totalGpa = 0;
    let passedCount = 0;
    for (const g of filteredGrades) {
      totalPct += Number(g.totalScore) || 0;
      totalGpa += Number(g.gpaPoints) || 0;
      if (g.status === 'passed' || (Number(g.totalScore) || 0) >= 50) {
        passedCount += 1;
      }
    }
    return {
      avgTotal: Math.round((totalPct / filteredGrades.length) * 10) / 10,
      avgGpa: Math.round((totalGpa / filteredGrades.length) * 100) / 100,
      passedCount,
      totalCount: filteredGrades.length,
    };
  }, [filteredGrades]);

  const livePreviewMetrics = useMemo(
    () =>
      computeGradeMetrics(
        Number(attendanceScore) || 0,
        Number(assignmentScore) || 0,
        Number(midtermScore) || 0,
        Number(finalExamScore) || 0
      ),
    [attendanceScore, assignmentScore, midtermScore, finalExamScore]
  );

  const handleSelectCoursePreset = (code: string) => {
    setCourseCode(code);
    const match = ALL_COURSES.find((c) => c.code === code);
    if (match) {
      setCourseTitle(match.title.en);
    }
  };

  const handleEditExistingRow = (row: StudentGradeRecord) => {
    setSelectedStudentUid(row.studentUid);
    setCourseCode(row.courseCode);
    setCourseTitle(row.courseTitle);
    setProgramTrack(row.programTrack);
    setAcademicTerm(row.academicTerm);
    setInstructorName(row.gradedByName);
    setAttendanceScore(String(row.attendanceScore));
    setAssignmentScore(String(row.assignmentScore));
    setMidtermScore(String(row.midtermScore));
    setFinalExamScore(String(row.finalExamScore));
    setStatus(row.status);
    setRemarks(row.remarks || '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveGrade = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = studentOptions.find((s) => s.userId === selectedStudentUid);
    if (!student) {
      setError('Please select a registered student.');
      return;
    }
    if (!courseCode.trim() || !courseTitle.trim()) {
      setError('Course code and title are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await upsertStudentGradeAdmin({
        studentUid: student.userId,
        studentName: student.displayName || student.email,
        studentIdCode: student.studentIdCode || 'IBC-MEMBER',
        programTrack: programTrack || student.programTrack || 'Theological Studies',
        courseCode,
        courseTitle,
        academicTerm,
        attendanceScore: Number(attendanceScore) || 0,
        assignmentScore: Number(assignmentScore) || 0,
        midtermScore: Number(midtermScore) || 0,
        finalExamScore: Number(finalExamScore) || 0,
        statusOverride: status,
        remarks,
        gradedByUid: currentUserUid,
        gradedByName: instructorName || currentUserName || 'IBC Faculty',
      });
      await loadGrades();
      showToast?.(`Saved score for ${student.displayName} (${courseCode}).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save score.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* End-to-End Scorecard Banner & Summary */}
      <div className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b] flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5" />
              End-to-End Academic Score Ledger
            </p>
            <h2 className="font-display text-2xl font-bold text-[#521031] mt-0.5">
              {mode === 'admin'
                ? 'Student Scores & Official Gradebook (Admin & Faculty)'
                : `My Academic Scores & Transcript — ${studentProfile?.displayName || currentUserName}`}
            </h2>
            <p className="text-xs text-[#5f4b54] mt-1">
              Full end-to-end breakdown: Attendance (10) + Assignments (20) + Midterm (30) + Final Exam (40) = Total Score (100%).
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="print:hidden inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#e6d5de] bg-[#fcf8fa] text-xs font-bold text-[#521031] hover:border-[#7a1c4b] cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Score Report
          </button>
        </div>

        <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-[#fcf8fa] border border-[#e6d5de]">
            <dt className="text-[11px] uppercase tracking-wider text-[#5f4b54] font-semibold">
              {mode === 'admin' ? 'Total Recorded Grades' : 'Graded Courses'}
            </dt>
            <dd className="font-mono text-2xl font-bold text-[#521031] tabular-nums mt-1">
              {summaryStats.totalCount}
            </dd>
          </div>
          <div className="p-4 rounded-xl bg-[#fcf8fa] border border-[#e6d5de]">
            <dt className="text-[11px] uppercase tracking-wider text-[#5f4b54] font-semibold">
              Average Total Score
            </dt>
            <dd className="font-mono text-2xl font-bold text-[#7a1c4b] tabular-nums mt-1">
              {summaryStats.avgTotal}%
            </dd>
          </div>
          <div className="p-4 rounded-xl bg-[#fcf8fa] border border-[#e6d5de]">
            <dt className="text-[11px] uppercase tracking-wider text-[#5f4b54] font-semibold">
              Cumulative GPA (4.0)
            </dt>
            <dd className="font-mono text-2xl font-bold text-[#2e7d32] tabular-nums mt-1">
              {summaryStats.avgGpa.toFixed(2)}
            </dd>
          </div>
          <div className="p-4 rounded-xl bg-[#fcf8fa] border border-[#e6d5de]">
            <dt className="text-[11px] uppercase tracking-wider text-[#5f4b54] font-semibold">
              Passed Modules
            </dt>
            <dd className="font-mono text-2xl font-bold text-[#2e7d32] tabular-nums mt-1">
              {summaryStats.passedCount} / {summaryStats.totalCount}
            </dd>
          </div>
        </dl>
      </div>

      {/* ADMIN / TEACHER SCORE ENTRY FORM */}
      {mode === 'admin' && (
        <form
          onSubmit={handleSaveGrade}
          className="print:hidden bg-white border border-[#e6d5de] rounded-xl p-6 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#f1e6ec]">
            <div>
              <h3 className="font-display text-lg font-bold text-[#521031]">
                Record or Update Student Course Score
              </h3>
              <p className="text-xs text-[#5f4b54]">
                Super Admin, General Admin, and Faculty Teachers can record full end-to-end scores directly to each student’s portal.
              </p>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-[#f0fdf4] border border-[#bbf7d0] text-xs font-mono font-bold text-[#166534] tabular-nums">
              Preview: {livePreviewMetrics.totalScore}/100 · {livePreviewMetrics.letterGrade} · GPA{' '}
              {livePreviewMetrics.gpaPoints.toFixed(2)}
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-[#2a1f24] mb-1">Student Account *</label>
              <select
                required
                value={selectedStudentUid}
                onChange={(e) => {
                  const uid = e.target.value;
                  setSelectedStudentUid(uid);
                  const found = studentOptions.find((s) => s.userId === uid);
                  if (found?.programTrack) setProgramTrack(found.programTrack);
                }}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md"
              >
                <option value="">Select student...</option>
                {studentOptions.map((s) => (
                  <option key={s.userId} value={s.userId}>
                    {s.displayName} ({s.studentIdCode}) — {s.programTrack}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-[#2a1f24] mb-1">Course Code *</label>
              <select
                value={courseCode}
                onChange={(e) => handleSelectCoursePreset(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md font-mono"
              >
                {ALL_COURSES.map((c) => (
                  <option key={`${c.program}-${c.code}`} value={c.code}>
                    {c.code} — {c.title.en}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-[#2a1f24] mb-1">Academic Term *</label>
              <input
                type="text"
                required
                value={academicTerm}
                onChange={(e) => setAcademicTerm(e.target.value)}
                placeholder="Term 1 · 2026"
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-[#2a1f24] mb-1">Course Title *</label>
              <input
                type="text"
                required
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md"
              />
            </div>

            <div>
              <label className="block font-bold text-[#2a1f24] mb-1">Instructor Name *</label>
              <input
                type="text"
                required
                value={instructorName}
                onChange={(e) => setInstructorName(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs">
            <div>
              <label className="block font-bold text-[#2a1f24] mb-1">Attendance (/10)</label>
              <input
                type="number"
                min={0}
                max={10}
                step="0.5"
                value={attendanceScore}
                onChange={(e) => setAttendanceScore(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block font-bold text-[#2a1f24] mb-1">Assignments (/20)</label>
              <input
                type="number"
                min={0}
                max={20}
                step="0.5"
                value={assignmentScore}
                onChange={(e) => setAssignmentScore(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block font-bold text-[#2a1f24] mb-1">Midterm (/30)</label>
              <input
                type="number"
                min={0}
                max={30}
                step="0.5"
                value={midtermScore}
                onChange={(e) => setMidtermScore(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block font-bold text-[#2a1f24] mb-1">Final Exam (/40)</label>
              <input
                type="number"
                min={0}
                max={40}
                step="0.5"
                value={finalExamScore}
                onChange={(e) => setFinalExamScore(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block font-bold text-[#2a1f24] mb-1">Course Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as GradeStatus)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md"
              >
                <option value="passed">Passed</option>
                <option value="in_progress">In Progress</option>
                <option value="needs_retake">Retake Required</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Faculty evaluation note / transcript remark (optional)..."
              className="flex-1 min-w-[220px] px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
            />
            <button
              type="submit"
              disabled={saving || studentOptions.length === 0}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {saving ? 'Saving Score...' : 'Save Student Score'}
            </button>
          </div>
        </form>
      )}

      {error && (
        <div className="bg-[#fef2f2] border border-[#fecaca] rounded-lg px-4 py-3 text-xs font-semibold text-[#b91c1c]">
          {error}
        </div>
      )}

      {/* END-TO-END FULL WIDTH ACADEMIC GRADEBOOK TABLE */}
      <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
        <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de] flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-sans font-bold text-sm text-[#521031]">
            Complete Academic Score Records ({filteredGrades.length})
          </h3>
          <div className="print:hidden relative w-full sm:w-72">
            <Search className="w-3.5 h-3.5 text-[#5f4b54] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              placeholder="Filter by student, course, or term..."
              className="w-full pl-8 pr-3 py-1.5 bg-white border border-[#e6d5de] rounded-md text-xs focus:outline-none focus:border-[#7a1c4b]"
            />
          </div>
        </div>

        {loading ? (
          <p className="p-8 text-xs text-[#5f4b54]">Loading academic scores...</p>
        ) : filteredGrades.length === 0 ? (
          <div className="p-10 text-center space-y-1.5">
            <CheckCircle2 className="w-7 h-7 text-[#7a1c4b]/50 mx-auto" />
            <p className="text-sm font-bold text-[#521031]">No course grades recorded yet</p>
            <p className="text-xs text-[#5f4b54] max-w-md mx-auto">
              {mode === 'admin'
                ? 'Use the form above to record Attendance, Assignments, Midterm, and Final Exam scores for enrolled students.'
                : 'Once your instructors or Registrar enter your course assessments, your full scorecard and GPA will appear here automatically.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#e6d5de] bg-[#fcf8fa] text-[11px] uppercase tracking-wide text-[#5f4b54]">
                  {mode === 'admin' && <th className="py-3 px-4 font-semibold">Student</th>}
                  <th className="py-3 px-4 font-semibold">Course</th>
                  <th className="py-3 px-4 font-semibold">Term / Instructor</th>
                  <th className="py-3 px-3 font-semibold text-right">Att /10</th>
                  <th className="py-3 px-3 font-semibold text-right">Asg /20</th>
                  <th className="py-3 px-3 font-semibold text-right">Mid /30</th>
                  <th className="py-3 px-3 font-semibold text-right">Fin /40</th>
                  <th className="py-3 px-3 font-semibold text-right">Total</th>
                  <th className="py-3 px-3 font-semibold text-center">Grade</th>
                  <th className="py-3 px-3 font-semibold text-right">GPA</th>
                  <th className="py-3 px-4 font-semibold">Status &amp; Remarks</th>
                  {mode === 'admin' && (
                    <th className="print:hidden py-3 px-4 font-semibold text-right">Actions</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e6ec]">
                {filteredGrades.map((g) => (
                  <tr key={g.id} className="hover:bg-[#fcf8fa]">
                    {mode === 'admin' && (
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#2a1f24]">{g.studentName}</p>
                        <p className="font-mono text-[11px] text-[#7a1c4b] tabular-nums">
                          {g.studentIdCode}
                        </p>
                      </td>
                    )}
                    <td className="py-3 px-4">
                      <p className="font-mono font-bold text-[#7a1c4b] tabular-nums">
                        {g.courseCode}
                      </p>
                      <p className="font-medium text-[#2a1f24]">{g.courseTitle}</p>
                    </td>
                    <td className="py-3 px-4 text-[#5f4b54]">
                      <p className="font-semibold text-[#2a1f24]">{g.academicTerm}</p>
                      <p>{g.gradedByName}</p>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{g.attendanceScore}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{g.assignmentScore}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{g.midtermScore}</td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">{g.finalExamScore}</td>
                    <td className="py-3 px-3 text-right font-mono font-bold text-[#521031] tabular-nums">
                      {g.totalScore}%
                    </td>
                    <td className="py-3 px-3 text-center font-mono font-bold text-[#2e7d32]">
                      {g.letterGrade}
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums">
                      {Number(g.gpaPoints).toFixed(2)}
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`font-mono text-[11px] font-bold uppercase ${
                          g.status === 'passed'
                            ? 'text-[#2e7d32]'
                            : g.status === 'needs_retake'
                            ? 'text-[#b91c1c]'
                            : 'text-[#c98f06]'
                        }`}
                      >
                        {STATUS_LABEL[g.status] || g.status}
                      </span>
                      {g.remarks && (
                        <p className="text-[11px] text-[#5f4b54] mt-0.5 max-w-[180px]">
                          {g.remarks}
                        </p>
                      )}
                    </td>
                    {mode === 'admin' && (
                      <td className="print:hidden py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleEditExistingRow(g)}
                          aria-label={`Edit grade for ${g.studentName}`}
                          className="p-1.5 text-[#7a1c4b] hover:bg-[#f6eef2] rounded cursor-pointer mr-1"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteStudentGradeAdmin(g.id);
                            await loadGrades();
                            showToast?.(`Deleted grade entry for ${g.studentName} (${g.courseCode}).`);
                          }}
                          aria-label={`Delete grade for ${g.studentName}`}
                          className="p-1.5 text-[#b91c1c] hover:bg-[#fef2f2] rounded cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Handbook Quiz Attempts (Student View) */}
      {mode === 'student' && (
        <div className="bg-white border border-[#e6d5de] rounded-xl overflow-hidden">
          <div className="px-5 py-4 bg-[#f6eef2] border-b border-[#e6d5de]">
            <h3 className="font-sans font-bold text-sm text-[#521031]">
              E-Learning Handbook Self-Check Quiz Scores ({quizResults.length})
            </h3>
          </div>
          {quizResults.length === 0 ? (
            <p className="p-6 text-xs text-[#5f4b54]">
              No E-Learning handbook quiz attempts recorded yet. Open the E-Learning Classroom to take the self-check quiz.
            </p>
          ) : (
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#e6d5de] uppercase text-[#5f4b54]">
                  <th className="py-2.5 px-5 font-semibold">Module</th>
                  <th className="py-2.5 px-5 font-semibold">Score</th>
                  <th className="py-2.5 px-5 font-semibold text-right">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e6ec]">
                {quizResults.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-5 font-medium text-[#2a1f24]">{r.quizId}</td>
                    <td className="py-3 px-5 font-mono font-semibold text-[#2e7d32] tabular-nums">
                      {r.score} / {r.total} ({Math.round((r.score / r.total) * 100)}%)
                    </td>
                    <td className="py-3 px-5 text-right text-[#5f4b54] tabular-nums">
                      {r.createdAt?.toDate ? r.createdAt.toDate().toLocaleDateString() : 'Just now'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
