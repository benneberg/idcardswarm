import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { BookOpen, RotateCcw, Settings, UserCheck, X } from 'lucide-react';
import { OnboardingState } from '../lib/onboarding';
import { WorkspaceRole } from '../types';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onboardingState: OnboardingState;
  activeRole: WorkspaceRole;
  onReplayOnboarding: () => void;
  onOpenAbout: () => void;
  onOpenTeam: () => void;
}

export const SettingsModal: React.FC<Props> = ({
  isOpen,
  onClose,
  onboardingState,
  activeRole,
  onReplayOnboarding,
  onOpenAbout,
  onOpenTeam,
}) => {
  const statusLabel = onboardingState.completed
    ? 'Completed'
    : onboardingState.skipped
      ? 'Skipped'
      : 'Not completed yet';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="settings-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/60 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-lg max-h-[90vh] overflow-y-auto bg-white border-2 sm:border-4 border-black editorial-shadow flex flex-col"
          >
            <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-4 border-b-2 border-black bg-[#FBF9F5]">
              <div className="flex items-center gap-2.5">
                <Settings size={18} />
                <h2
                  id="settings-modal-title"
                  className="font-serif text-2xl font-bold tracking-tight"
                >
                  Settings
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close settings"
                className="p-2 border border-black bg-white hover:bg-black hover:text-white transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6">
              {/* Onboarding Preference */}
              <section className="space-y-3 pb-5 border-b border-black/15">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-xs uppercase tracking-wider font-bold">
                    Onboarding Guide
                  </h3>
                  <span className="font-mono text-[11px] text-zinc-600">{statusLabel}</span>
                </div>
                <p className="font-sans text-sm text-zinc-700 leading-relaxed">
                  Your browser remembers when you finish or skip the introductory stepper so it does not interrupt future visits. Reset it here to walk through the guide again.
                </p>
                {onboardingState.completedAt && (
                  <p className="font-mono text-[11px] text-zinc-500 tabular-nums">
                    Recorded: {new Date(onboardingState.completedAt).toLocaleDateString()}
                  </p>
                )}
                <button
                  type="button"
                  onClick={onReplayOnboarding}
                  className="w-full sm:w-auto px-4 py-2.5 bg-black text-white hover:bg-zinc-800 transition-colors font-mono text-xs uppercase tracking-wider font-bold inline-flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <RotateCcw size={14} />
                  Reset &amp; Replay Onboarding
                </button>
              </section>

              {/* Documentation Shortcut */}
              <section className="space-y-3 pb-5 border-b border-black/15">
                <h3 className="font-mono text-xs uppercase tracking-wider font-bold">
                  Help &amp; Documentation
                </h3>
                <p className="font-sans text-sm text-zinc-700 leading-relaxed">
                  Review the app overview, step-by-step manual, and categorized FAQ anytime.
                </p>
                <button
                  type="button"
                  onClick={onOpenAbout}
                  className="w-full sm:w-auto px-4 py-2.5 border border-black bg-[#F7F4F0] hover:bg-stone-200 transition-colors font-mono text-xs uppercase tracking-wider font-bold inline-flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <BookOpen size={14} />
                  Open About &amp; Manual
                </button>
              </section>

              {/* Access Role Shortcut */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-mono text-xs uppercase tracking-wider font-bold">
                    Workspace Role
                  </h3>
                  <span className="font-mono text-[11px] uppercase font-bold text-black">
                    {activeRole}
                  </span>
                </div>
                <p className="font-sans text-sm text-zinc-700 leading-relaxed">
                  Manage collaborators or preview Viewer, Contributor, and Admin permissions.
                </p>
                <button
                  type="button"
                  onClick={onOpenTeam}
                  className="w-full sm:w-auto px-4 py-2.5 border border-black bg-white hover:bg-stone-100 transition-colors font-mono text-xs uppercase tracking-wider font-bold inline-flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <UserCheck size={14} />
                  Manage Team &amp; Roles
                </button>
              </section>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
