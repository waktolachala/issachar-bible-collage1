import { useState } from 'react';
import { BookOpen, Plus, ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { COUNTRY_CODES, formatIntlPhone, type Lang } from '../data/ibcData';
import {
  assignCourseToTeacher,
  createCustomStaffRole,
  createTeacherWithCourseBySuperAdmin,
  deleteCustomStaffRole,
  deleteTeacherCourseAssignment,
  updateAdminRole,
  type AdminDirectoryRecord,
  type CustomStaffRoleRecord,
  type TeacherCourseAssignmentRecord,
} from '../lib/ibcService';

export function DynamicGovernancePanel({
  lang,
  customRoles,
  assignments,
  admins,
  onReload,
  showToast,
}: {
  lang: Lang;
  customRoles: CustomStaffRoleRecord[];
  assignments: TeacherCourseAssignmentRecord[];
  admins: AdminDirectoryRecord[];
  onReload: () => Promise<void>;
  showToast: (msg: string) => void;
}) {
  // Custom Staff Role builder
  const [roleName, setRoleName] = useState('');
  const [canManageCourses, setCanManageCourses] = useState(true);
  const [canApproveStudents, setCanApproveStudents] = useState(false);
  const [canSendOfficialLetters, setCanSendOfficialLetters] = useState(true);
  const [canJoinAdminAudioCalls, setCanJoinAdminAudioCalls] = useState(true);
  const [savingRole, setSavingRole] = useState(false);

  // Assign custom role to existing admin/staff
  const [assignRoleUid, setAssignRoleUid] = useState('');
  const [assignRoleTitle, setAssignRoleTitle] = useState('');

  // Create Teacher + Assign Course simultaneously
  const [tFullName, setTFullName] = useState('');
  const [tEmail, setTEmail] = useState('');
  const [tUsername, setTUsername] = useState('');
  const [tPassword, setTPassword] = useState('');
  const [tPhoneCode, setTPhoneCode] = useState('+251');
  const [tPhone, setTPhone] = useState('');
  const [tCourseCode, setTCourseCode] = useState('');
  const [tCourseTitle, setTCourseTitle] = useState('');
  const [tTerm, setTTerm] = useState('Term 1 - 2026');
  const [tCustomRole, setTCustomRole] = useState('');
  const [creatingTeacher, setCreatingTeacher] = useState(false);
  const [teacherError, setTeacherError] = useState('');

  // Assign another course to an existing teacher
  const [existTeacherUid, setExistTeacherUid] = useState('');
  const [existCourseCode, setExistCourseCode] = useState('');
  const [existCourseTitle, setExistCourseTitle] = useState('');
  const [existTerm, setExistTerm] = useState('Term 1 - 2026');
  const [assigningCourse, setAssigningCourse] = useState(false);

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) return;
    setSavingRole(true);
    try {
      await createCustomStaffRole({
        roleName,
        canManageCourses,
        canApproveStudents,
        canSendOfficialLetters,
        canJoinAdminAudioCalls,
      });
      setRoleName('');
      await onReload();
      showToast('Custom staff role created.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to create custom role.');
    } finally {
      setSavingRole(false);
    }
  };

  const handleCreateTeacherWithCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setTeacherError('');
    setCreatingTeacher(true);
    try {
      const res = await createTeacherWithCourseBySuperAdmin({
        fullName: tFullName,
        email: tEmail,
        username: tUsername,
        password: tPassword,
        phone: formatIntlPhone(tPhoneCode, tPhone),
        preferredLang: lang,
        courseCode: tCourseCode,
        courseTitle: tCourseTitle,
        academicTerm: tTerm,
        customRoleName: tCustomRole,
      });
      setTFullName('');
      setTEmail('');
      setTUsername('');
      setTPassword('');
      setTPhone('');
      setTCourseCode('');
      setTCourseTitle('');
      await onReload();
      showToast(`Created Teacher @${res.username} and assigned ${tCourseCode.toUpperCase()}.`);
    } catch (err) {
      setTeacherError(err instanceof Error ? err.message : 'Failed to create teacher.');
    } finally {
      setCreatingTeacher(false);
    }
  };

  const handleAssignExistingTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const adm = admins.find((a) => a.uid === existTeacherUid);
    if (!adm || !existCourseCode.trim() || !existCourseTitle.trim()) return;
    setAssigningCourse(true);
    try {
      await assignCourseToTeacher({
        teacherUserId: adm.uid,
        teacherFullName: adm.displayName || adm.email,
        courseCode: existCourseCode,
        courseTitle: existCourseTitle,
        academicTerm: existTerm,
      });
      setExistCourseCode('');
      setExistCourseTitle('');
      await onReload();
      showToast(`Assigned ${existCourseCode.toUpperCase()} to ${adm.displayName || adm.email}.`);
    } finally {
      setAssigningCourse(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* 1. Dynamic Custom Staff Roles Builder */}
      <div className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-5">
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b]">
            Super Admin Dynamic Role Governance
          </p>
          <h3 className="font-display text-xl font-bold text-[#521031]">
            Custom Staff Roles &amp; Permissions
          </h3>
          <p className="text-xs text-[#5f4b54]">
            Define custom leadership roles (e.g., Academic Dean, Finance Admin, Registrar Assistant) with granular capabilities.
          </p>
        </div>

        <form onSubmit={handleCreateRole} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">Role Name *</label>
              <input
                type="text"
                required
                value={roleName}
                onChange={(e) => setRoleName(e.target.value)}
                placeholder="e.g., Academic Dean or Finance Admin"
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
              />
            </div>
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingRole}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] disabled:opacity-50 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                {savingRole ? 'Creating...' : 'Create Custom Role'}
              </button>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="flex items-center gap-2 p-2.5 rounded-md border border-[#e6d5de] bg-[#fcf8fa] cursor-pointer">
              <input
                type="checkbox"
                checked={canManageCourses}
                onChange={(e) => setCanManageCourses(e.target.checked)}
                className="accent-[#2e7d32]"
              />
              <span>Manage Courses</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-md border border-[#e6d5de] bg-[#fcf8fa] cursor-pointer">
              <input
                type="checkbox"
                checked={canApproveStudents}
                onChange={(e) => setCanApproveStudents(e.target.checked)}
                className="accent-[#2e7d32]"
              />
              <span>Approve Students</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-md border border-[#e6d5de] bg-[#fcf8fa] cursor-pointer">
              <input
                type="checkbox"
                checked={canSendOfficialLetters}
                onChange={(e) => setCanSendOfficialLetters(e.target.checked)}
                className="accent-[#2e7d32]"
              />
              <span>Send Official Letters</span>
            </label>
            <label className="flex items-center gap-2 p-2.5 rounded-md border border-[#e6d5de] bg-[#fcf8fa] cursor-pointer">
              <input
                type="checkbox"
                checked={canJoinAdminAudioCalls}
                onChange={(e) => setCanJoinAdminAudioCalls(e.target.checked)}
                className="accent-[#2e7d32]"
              />
              <span>Join Admin Audio Calls</span>
            </label>
          </div>
        </form>

        {customRoles.length > 0 && (
          <div className="divide-y divide-[#f1e6ec] border border-[#e6d5de] rounded-lg">
            {customRoles.map((role) => (
              <div key={role.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-[#521031] flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#2e7d32]" />
                    {role.roleName}
                  </p>
                  <p className="text-[11px] font-mono text-[#5f4b54] mt-0.5">
                    {[
                      role.canManageCourses && 'Courses',
                      role.canApproveStudents && 'Student Approvals',
                      role.canSendOfficialLetters && 'Official Letters',
                      role.canJoinAdminAudioCalls && 'Audio Calls',
                    ]
                      .filter(Boolean)
                      .join(' · ') || 'Read-Only'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    void deleteCustomStaffRole(role.id).then(onReload);
                  }}
                  aria-label="Delete custom role"
                  className="p-1.5 text-[#5f4b54] hover:text-[#b91c1c] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Assign Custom Role Title to Existing Staff/Admin */}
        {admins.length > 0 && customRoles.length > 0 && (
          <div className="pt-3 border-t border-[#f1e6ec] flex flex-wrap items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">
                Assign Custom Role to Staff Member
              </label>
              <select
                value={assignRoleUid}
                onChange={(e) => setAssignRoleUid(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
              >
                <option value="">Select staff/admin...</option>
                {admins.map((a) => (
                  <option key={a.uid} value={a.uid}>
                    {a.displayName || a.email} ({a.role})
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[180px]">
              <label className="block text-xs font-bold text-[#2a1f24] mb-1">Custom Role Title</label>
              <select
                value={assignRoleTitle}
                onChange={(e) => setAssignRoleTitle(e.target.value)}
                className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
              >
                <option value="">Select role...</option>
                {customRoles.map((r) => (
                  <option key={r.id} value={r.roleName}>
                    {r.roleName}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={!assignRoleUid || !assignRoleTitle}
              onClick={async () => {
                const adm = admins.find((a) => a.uid === assignRoleUid);
                if (!adm) return;
                await updateAdminRole(adm.uid, {
                  email: adm.email,
                  role: adm.role,
                  customRoleName: assignRoleTitle,
                  username: adm.username,
                  displayName: adm.displayName,
                });
                await onReload();
                showToast(`Assigned "${assignRoleTitle}" to ${adm.displayName || adm.email}.`);
              }}
              className="px-4 py-2 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
            >
              Assign Title
            </button>
          </div>
        )}
      </div>

      {/* 2. Create Teacher & Assign Specific Course Simultaneously */}
      <form
        onSubmit={handleCreateTeacherWithCourse}
        className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-5"
      >
        <div>
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#2e7d32]">
            Faculty Provisioning &amp; Course Codes
          </p>
          <h3 className="font-display text-xl font-bold text-[#521031]">
            Create Teacher Account &amp; Assign Specific Course Simultaneously
          </h3>
          <p className="text-xs text-[#5f4b54]">
            Course codes are automatically restricted to approved enrolled students and authorized staff.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Teacher Full Name *</label>
            <input
              type="text"
              required
              value={tFullName}
              onChange={(e) => setTFullName(e.target.value)}
              placeholder="Rev. Daniel Tesfaye"
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Username *</label>
            <input
              type="text"
              required
              value={tUsername}
              onChange={(e) => setTUsername(e.target.value.toLowerCase())}
              placeholder="daniel.t"
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Email *</label>
            <input
              type="email"
              required
              value={tEmail}
              onChange={(e) => setTEmail(e.target.value)}
              placeholder="teacher@issachorbiblecollege.org"
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Initial Password *</label>
            <input
              type="password"
              required
              minLength={6}
              value={tPassword}
              onChange={(e) => setTPassword(e.target.value)}
              placeholder="Min 6 characters"
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Phone</label>
            <div className="flex gap-1.5">
              <select
                value={tPhoneCode}
                onChange={(e) => setTPhoneCode(e.target.value)}
                className="w-24 px-2 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
              >
                {COUNTRY_CODES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="tel"
                value={tPhone}
                onChange={(e) => setTPhone(e.target.value)}
                placeholder="911 000 000"
                className="flex-1 min-w-0 px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">
              Custom Role Title (Optional)
            </label>
            <select
              value={tCustomRole}
              onChange={(e) => setTCustomRole(e.target.value)}
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
            >
              <option value="">Standard Faculty / Teacher</option>
              {customRoles.map((r) => (
                <option key={r.id} value={r.roleName}>
                  {r.roleName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">
              Assigned Course Code *
            </label>
            <input
              type="text"
              required
              value={tCourseCode}
              onChange={(e) => setTCourseCode(e.target.value.toUpperCase())}
              placeholder="e.g., BSOT001"
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Course Title *</label>
            <input
              type="text"
              required
              value={tCourseTitle}
              onChange={(e) => setTCourseTitle(e.target.value)}
              placeholder="e.g., Old Testament Survey I"
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2a1f24] mb-1">Academic Term *</label>
            <input
              type="text"
              required
              value={tTerm}
              onChange={(e) => setTTerm(e.target.value)}
              placeholder="Term 1 - 2026"
              className="w-full px-3 py-2 bg-[#fcf8fa] border border-[#e6d5de] rounded-md text-xs"
            />
          </div>
        </div>

        {teacherError && (
          <p className="text-xs font-semibold text-[#b91c1c] bg-[#fef2f2] border border-[#fecaca] rounded-md px-3 py-2">
            {teacherError}
          </p>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={creatingTeacher}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#2e7d32] text-white text-xs font-bold hover:bg-[#1f5a23] disabled:opacity-50 cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" />
            {creatingTeacher ? 'Creating Teacher & Course...' : 'Create Teacher & Assign Course'}
          </button>
        </div>
      </form>

      {/* 3. Active Teacher-Course Assignments Directory */}
      <div className="bg-white border border-[#e6d5de] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#7a1c4b]" />
            <h3 className="font-sans font-bold text-sm text-[#521031]">
              Assigned Teacher Course Codes ({assignments.length})
            </h3>
          </div>
        </div>

        {admins.length > 0 && (
          <form
            onSubmit={handleAssignExistingTeacher}
            className="p-3.5 rounded-lg bg-[#fcf8fa] border border-[#e6d5de] grid sm:grid-cols-4 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">Teacher</label>
              <select
                required
                value={existTeacherUid}
                onChange={(e) => setExistTeacherUid(e.target.value)}
                className="w-full px-2.5 py-1.5 bg-white border border-[#e6d5de] rounded text-xs"
              >
                <option value="">Select staff/teacher...</option>
                {admins.map((a) => (
                  <option key={a.uid} value={a.uid}>
                    {a.displayName || a.email}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">Course Code</label>
              <input
                type="text"
                required
                value={existCourseCode}
                onChange={(e) => setExistCourseCode(e.target.value.toUpperCase())}
                placeholder="NT 501"
                className="w-full px-2.5 py-1.5 bg-white border border-[#e6d5de] rounded text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[#2a1f24] mb-1">Course Title</label>
              <input
                type="text"
                required
                value={existCourseTitle}
                onChange={(e) => setExistCourseTitle(e.target.value)}
                placeholder="New Testament Exegesis"
                className="w-full px-2.5 py-1.5 bg-white border border-[#e6d5de] rounded text-xs"
              />
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={existTerm}
                onChange={(e) => setExistTerm(e.target.value)}
                className="w-28 px-2 py-1.5 bg-white border border-[#e6d5de] rounded text-xs"
              />
              <button
                type="submit"
                disabled={assigningCourse}
                className="flex-1 px-3 py-1.5 rounded bg-[#7a1c4b] text-white text-xs font-bold hover:bg-[#521031] cursor-pointer"
              >
                Assign
              </button>
            </div>
          </form>
        )}

        {assignments.length === 0 ? (
          <p className="text-xs text-[#5f4b54]">No teacher course assignments yet.</p>
        ) : (
          <div className="overflow-x-auto border border-[#e6d5de] rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#f6eef2] text-[#521031] uppercase font-mono">
                <tr>
                  <th className="px-4 py-2.5">Course Code</th>
                  <th className="px-4 py-2.5">Course Title</th>
                  <th className="px-4 py-2.5">Instructor</th>
                  <th className="px-4 py-2.5">Term</th>
                  <th className="px-4 py-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f1e6ec]">
                {assignments.map((a) => (
                  <tr key={a.id}>
                    <td className="px-4 py-2.5 font-mono font-bold text-[#7a1c4b]">{a.courseCode}</td>
                    <td className="px-4 py-2.5 font-semibold text-[#2a1f24]">{a.courseTitle}</td>
                    <td className="px-4 py-2.5 text-[#5f4b54]">{a.teacherFullName}</td>
                    <td className="px-4 py-2.5 font-mono text-[11px]">{a.academicTerm}</td>
                    <td className="px-4 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          void deleteTeacherCourseAssignment(a.id).then(onReload);
                        }}
                        aria-label="Remove assignment"
                        className="p-1 text-[#5f4b54] hover:text-[#b91c1c] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
