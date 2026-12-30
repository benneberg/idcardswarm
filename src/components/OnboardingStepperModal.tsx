import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Compass,
  Network,
  Shield,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import {
  AppViewTarget,
  ONBOARDING_STEPS,
  OnboardingIconKey,
} from '../data/appInfoContent';

interface Props {
  isOpen: boolean;
  currentStep: number;
  onStepChange: (step: number) => void;
  onSkip: () => void;
  onFinish: (targetView?: AppViewTarget) => void;
}

const STEP_ICON_MAP: Record<OnboardingIconKey, React.FC<{ size?: number; className?: string }>> = {
  compass: Compass,
  users: Users,
  workflow: Workflow,
  network: Network,
  shield: Shield,
};

const StepVisualPlate: React.FC<{ icon: OnboardingIconKey; stepNumber: string }> = ({
  icon,
  stepNumber,
}) => {
  const Icon = STEP_ICON_MAP[icon];

  return (
    <div className="relative bg-[#1A1A1A] text-white p-5 sm:p-6 border-2 border-black overflow-hidden flex items-center justify-between gap-4 min-h-[120px] sm:min-h-[144px]">
      <svg
        aria-hidden="true"
        viewBox="0 0 240 120"
        className="absolute inset-0 w-full h-full opacity-15 pointer-events-none"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <pattern id={`grid-${stepNumber}`} width="24" height="24" patternUnits="userSpaceOnUse">
            <path d="M 24 0 L 0 0 0 24" fill="none" stroke="currentColor" strokeWidth="0.7" />
          </pattern>
        </defs>
        <rect width="240" height="120" fill={`url(#grid-${stepNumber})`} />
        {icon === 'network' && (
          <g stroke="currentColor" strokeWidth="1.2" fill="none">
            <line x1="40" y1="90" x2="115" y2="35" strokeDasharray="4 3" />
            <line x1="115" y1="35" x2="195" y2="75" />
            <line x1="40" y1="90" x2="195" y2="75" strokeDasharray="3 3" />
            <circle cx="40" cy="90" r="8" fill="#1A1A1A" />
            <circle cx="115" cy="35" r="10" fill="#1A1A1A" />
            <circle cx="195" cy="75" r="7" fill="#1A1A1A" />
          </g>
        )}
        {icon === 'workflow' && (
          <g stroke="currentColor" strokeWidth="1.2" fill="none">
            <rect x="28" y="42" width="44" height="36" />
            <line x1="72" y1="60" x2="98" y2="60" />
            <rect x="98" y="24" width="44" height="28" />
            <rect x="98" y="68" width="44" height="28" />
            <line x1="142" y1="38" x2="170" y2="60" />
            <line x1="142" y1="82" x2="170" y2="60" />
            <rect x="170" y="42" width="44" height="36" />
          </g>
        )}
      </svg>

      <div className="relative z-10 flex items-center gap-4">
        <div className="w-12 h-12 sm:w-14 sm:h-14 bg-white text-black border-2 border-white flex items-center justify-center shrink-0">
          <Icon size={24} />
        </div>
        <div className="min-w-0">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-stone-300 tabular-nums">
            Step {stepNumber} of {String(ONBOARDING_STEPS.length).padStart(2, '0')}
          </p>
          <p className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-white">
            Guided Walkthrough
          </p>
        </div>
      </div>

      <span className="relative z-10 font-mono text-2xl sm:text-3xl font-bold tabular-nums text-white/30 select-none shrink-0">
        {stepNumber}
      </span>
    </div>
  );
};

export const OnboardingStepperModal: React.FC<Props> = ({
  isOpen,
  currentStep,
  onStepChange,
  onSkip,
  onFinish,
}) => {
  const safeIndex = Math.min(Math.max(currentStep, 0), ONBOARDING_STEPS.length - 1);
  const step = ONBOARDING_STEPS[safeIndex];
  const isFirst = safeIndex === 0;
  const isLast = safeIndex === ONBOARDING_STEPS.length - 1;
  const progressPercent = ((safeIndex + 1) / ONBOARDING_STEPS.length) * 100;

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onSkip();
      } else if (e.key === 'ArrowRight' && !isLast) {
        onStepChange(safeIndex + 1);
      } else if (e.key === 'ArrowLeft' && !isFirst) {
        onStepChange(safeIndex - 1);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isFirst, isLast, safeIndex, onSkip, onStepChange]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="onboarding-step-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-2xl max-h-[92vh] bg-[#F7F4F0] border-2 sm:border-4 border-black editorial-shadow flex flex-col overflow-hidden"
          >
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 sm:py-4 bg-white border-b-2 border-black shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-black truncate">
                  Getting Started
                </span>
                <span className="text-black/30" aria-hidden="true">·</span>
                <span className="font-mono text-[11px] text-black/60 tabular-nums whitespace-nowrap">
                  {safeIndex + 1}/{ONBOARDING_STEPS.length}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={onSkip}
                  className="px-3 py-2 text-[11px] font-mono uppercase tracking-wider text-black/60 hover:text-black transition-colors whitespace-nowrap min-h-[40px]"
                >
                  Skip
                </button>
                <button
                  type="button"
                  onClick={onSkip}
                  aria-label="Close onboarding guide"
                  className="p-2 border border-black bg-white hover:bg-black hover:text-white transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Linear Progress Bar */}
            <div className="w-full h-1.5 bg-black/10 shrink-0" aria-hidden="true">
              <motion.div
                className="h-full bg-black origin-left"
                initial={false}
                animate={{ scaleX: progressPercent / 100 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>

            {/* Step Indicator Strip */}
            <nav
              aria-label="Onboarding steps"
              className="flex items-center justify-between gap-1.5 sm:gap-2 px-4 sm:px-6 py-3 bg-[#FBF9F5] border-b border-black/10 overflow-x-auto shrink-0"
            >
              {ONBOARDING_STEPS.map((item, idx) => {
                const isActive = idx === safeIndex;
                const isComplete = idx < safeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onStepChange(idx)}
                    aria-current={isActive ? 'step' : undefined}
                    className={`flex items-center gap-2 px-2.5 sm:px-3 py-1.5 text-[10px] font-mono uppercase tracking-wider transition-colors whitespace-nowrap shrink-0 min-h-[38px] border ${
                      isActive
                        ? 'bg-black text-white border-black font-bold'
                        : isComplete
                          ? 'bg-white text-black border-black/40 hover:border-black'
                          : 'bg-transparent text-black/45 border-transparent hover:border-black/20 hover:text-black'
                    }`}
                  >
                    <span className="tabular-nums font-bold">
                      {isComplete ? <Check size={11} /> : item.stepNumber}
                    </span>
                    <span className="hidden sm:inline">{item.shortLabel}</span>
                  </button>
                );
              })}
            </nav>

            {/* Step Content */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-6">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step.id}
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-5"
                >
                  <StepVisualPlate icon={step.icon} stepNumber={step.stepNumber} />

                  <div className="space-y-2.5">
                    <h2
                      id="onboarding-step-title"
                      className="font-serif text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-balance"
                    >
                      {step.title}
                    </h2>
                    <p className="font-sans text-sm sm:text-base text-zinc-700 leading-relaxed max-w-prose">
                      {step.description}
                    </p>
                  </div>

                  <ul className="space-y-2.5 pt-1">
                    {step.highlights.map((point) => (
                      <li
                        key={point}
                        className="flex items-start gap-3 p-3 bg-white border border-black/15 text-sm font-sans text-zinc-800 leading-snug"
                      >
                        <Check size={15} className="shrink-0 mt-0.5 text-black" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>

                  <div className="pt-2 border-t border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <p className="font-mono text-[11px] text-zinc-600 leading-snug">
                      <span className="font-bold text-black uppercase tracking-wider mr-1.5">
                        Next action:
                      </span>
                      {step.nextAction}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-white border-t-2 border-black shrink-0">
              <button
                type="button"
                onClick={() => onStepChange(safeIndex - 1)}
                disabled={isFirst}
                className="px-4 py-2.5 border border-black bg-white hover:bg-stone-100 disabled:opacity-35 disabled:cursor-not-allowed transition-colors font-mono text-xs uppercase tracking-wider font-bold flex items-center gap-2 min-h-[44px]"
              >
                <ArrowLeft size={14} />
                Previous
              </button>

              <div className="flex items-center gap-2 sm:gap-3">
                {isLast ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onFinish('about')}
                      className="hidden sm:inline-flex px-4 py-2.5 border border-black bg-[#F7F4F0] hover:bg-stone-200 transition-colors font-mono text-xs uppercase tracking-wider font-bold items-center gap-2 min-h-[44px] whitespace-nowrap"
                    >
                      Open Manual
                    </button>
                    <button
                      type="button"
                      onClick={() => onFinish('agents')}
                      className="px-5 py-2.5 bg-black text-white hover:bg-zinc-800 transition-colors font-mono text-xs uppercase tracking-wider font-bold flex items-center gap-2 editorial-shadow-sm min-h-[44px] whitespace-nowrap"
                    >
                      Get Started
                      <ArrowRight size={14} />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onStepChange(safeIndex + 1)}
                    className="px-5 py-2.5 bg-black text-white hover:bg-zinc-800 transition-colors font-mono text-xs uppercase tracking-wider font-bold flex items-center gap-2 editorial-shadow-sm min-h-[44px] whitespace-nowrap"
                  >
                    Next
                    <ArrowRight size={14} />
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
