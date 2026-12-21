import { useState } from 'react';
import { BookOpen, GraduationCap, Laptop, Layers, MapPin, UserPlus, X } from 'lucide-react';
import { STUDY_MODE_OPTIONS, type ProgramOverview } from '../data/ibcData';

export type SelectedLearningMode = string;

interface ProgramModeModalProps {
  program: ProgramOverview | null;
  onClose: () => void;
  onApply: (programName: string, studyMode: SelectedLearningMode) => void;
  onRegister: (programName: string, studyMode: SelectedLearningMode) => void;
  onInspectCourses?: (program: ProgramOverview) => void;
}

export function ProgramModeModal({
  program,
  onClose,
  onApply,
  onRegister,
  onInspectCourses,
}: ProgramModeModalProps) {
  const [studyMode, setStudyMode] = useState<SelectedLearningMode>(
    STUDY_MODE_OPTIONS[1] || 'E-Learning (Online Live & Self-Paced)'
  );

  if (!program) return null;

  const inClassOption = STUDY_MODE_OPTIONS[0];
  const eLearningOption = STUDY_MODE_OPTIONS[1];
  const hybridOption = STUDY_MODE_OPTIONS[2];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Choose learning mode for ${program.name}`}
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#e6d5de] rounded-2xl max-w-2xl w-full shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#521031] text-white px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#f4b41a]">
              {program.abbr} · {program.level} · {program.duration}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-bold mt-1">
              {program.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close learning mode selector"
            className="p-1.5 rounded-md text-white/80 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-sm text-[#5f4b54] leading-relaxed">{program.description}</p>

          <div>
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#7a1c4b] mb-2.5">
              Step 1 · Preferred Study Mode (In-Class, E-Learning, or Hybrid)
            </p>
            <div className="grid sm:grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => setStudyMode(inClassOption)}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  studyMode === inClassOption
                    ? 'border-[#2e7d32] bg-[#f2fbf3] ring-2 ring-[#2e7d32]/25'
                    : 'border-[#e6d5de] bg-[#fcf8fa] hover:border-[#2e7d32]/60'
                }`}
              >
                <div className="flex items-center gap-2 text-[#2e7d32] font-bold text-sm">
                  <MapPin className="w-4 h-4 shrink-0 text-[#2e7d32]" />
                  In-Class (On-Campus)
                </div>
                <p className="text-xs text-[#5f4b54] mt-1.5 leading-relaxed">
                  Physical classroom lectures, room schedules, and live chapel cohorts on campus.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStudyMode(eLearningOption)}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  studyMode === eLearningOption
                    ? 'border-[#7a1c4b] bg-[#fdf4f8] ring-2 ring-[#7a1c4b]/25'
                    : 'border-[#e6d5de] bg-[#fcf8fa] hover:border-[#7a1c4b]/60'
                }`}
              >
                <div className="flex items-center gap-2 text-[#521031] font-bold text-sm">
                  <Laptop className="w-4 h-4 shrink-0 text-[#7a1c4b]" />
                  E-Learning (Online)
                </div>
                <p className="text-xs text-[#5f4b54] mt-1.5 leading-relaxed">
                  100% online live stream sessions, protected video lectures, handbook, and quizzes.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setStudyMode(hybridOption)}
                className={`p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                  studyMode === hybridOption
                    ? 'border-[#c98f06] bg-[#fffbeb] ring-2 ring-[#f4b41a]/40'
                    : 'border-[#e6d5de] bg-[#fcf8fa] hover:border-[#c98f06]/60'
                }`}
              >
                <div className="flex items-center gap-2 text-[#8a6100] font-bold text-sm">
                  <Layers className="w-4 h-4 shrink-0 text-[#c98f06]" />
                  Hybrid (In-Class &amp; Online)
                </div>
                <p className="text-xs text-[#5f4b54] mt-1.5 leading-relaxed">
                  Join physical classes on campus or attend online live classes with unified attendance.
                </p>
              </button>
            </div>
          </div>

          <div className="pt-2 border-t border-[#f1e6ec] space-y-3">
            <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#5f4b54]">
              Step 2 · Apply or Register as a Student ({studyMode})
            </p>
            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onApply(program.name, studyMode);
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#f4b41a] text-[#2a1f24] text-sm font-bold hover:bg-[#e0a20f] transition-colors cursor-pointer"
              >
                <GraduationCap className="w-4 h-4" />
                Apply Online
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onRegister(program.name, studyMode);
                }}
                className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#7a1c4b] text-white text-sm font-bold hover:bg-[#521031] transition-colors cursor-pointer"
              >
                <UserPlus className="w-4 h-4" />
                Register Student Account
              </button>
            </div>

            {onInspectCourses && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onInspectCourses(program);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2 text-xs font-bold text-[#7a1c4b] hover:underline cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Browse full course catalog for {program.abbr}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
