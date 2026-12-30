import type { AgentCard, EntityRelationship, SwarmTask } from '../types';

export const getLifecycleStage = (level: number, _currentStage?: string): NonNullable<AgentCard['lifecycle_stage']> => {
  if (level >= 20) return 'legacy';
  if (level >= 15) return 'mentorship';
  if (level >= 10) return 'leadership';
  if (level >= 6) return 'collaboration';
  if (level >= 3) return 'learning';
  return 'initialization';
};

export const formatDuration = (seconds: number): string => {
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
};

export const cn = (...classes: (string | boolean | undefined)[]) => {
  return classes.filter(Boolean).join(' ');
};

/**
 * Safely converts an ISO string, numeric epoch, Date, or Firestore Timestamp
 * object into epoch milliseconds. Returns 0 when value is missing or invalid.
 */
export const toTimestampMs = (value: unknown): number => {
  if (!value) return 0;
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? 0 : value.getTime();
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof value === 'object') {
    const ts = value as { toMillis?: () => number; toDate?: () => Date; seconds?: number };
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.toDate === 'function') return ts.toDate().getTime();
    if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  }
  return 0;
};

export const formatTimestamp = (
  value: unknown,
  mode: 'locale' | 'time' | 'date' = 'locale'
): string => {
  const ms = toTimestampMs(value);
  if (!ms) return 'Pending';
  const date = new Date(ms);
  if (mode === 'time') return date.toLocaleTimeString();
  if (mode === 'date') return date.toLocaleDateString();
  return date.toLocaleString();
};

export interface SwarmLiveMetrics {
  trustDensityPct: number;
  innovationLevel: 'High' | 'Moderate' | 'Low';
  innovationScorePct: number;
  conflictRatePct: number;
  mentorshipRatioLabel: string;
  taskCompletionPct: number;
}

/**
 * Computes live telemetry metrics from actual agents, relationships, and tasks.
 */
export const computeSwarmMetrics = (
  agents: AgentCard[],
  relationships: EntityRelationship[] = [],
  tasks: SwarmTask[] = []
): SwarmLiveMetrics => {
  // Innovation score derived from creativity + curiosity across the active registry
  const innovationScorePct = agents.length > 0
    ? Math.round(
        (agents.reduce(
          (acc, a) =>
            acc +
            (a.capability_vector?.creativity ?? 0.5) +
            (a.capability_vector?.curiosity ?? 0.5),
          0
        ) /
          (agents.length * 2)) *
          100
      )
    : 0;

  const innovationLevel: SwarmLiveMetrics['innovationLevel'] =
    innovationScorePct >= 70 ? 'High' : innovationScorePct >= 45 ? 'Moderate' : 'Low';

  // Trust density derived from average relationship trust if edges exist, else average agent trust
  const trustDensityPct = relationships.length > 0
    ? Math.round(
        (relationships.reduce((acc, r) => acc + (r.trust ?? 0.5), 0) / relationships.length) * 100
      )
    : agents.length > 0
      ? Math.round(
          agents.reduce((acc, a) => acc + (a.trustScore ?? 50), 0) / agents.length
        )
      : 0;

  // Conflict rate derived from relationship conflictRate or task failure ratio
  const relConflictAvg = relationships.length > 0
    ? relationships.reduce((acc, r) => acc + (r.conflictRate ?? 0), 0) / relationships.length
    : null;
  const completedOrFailed = tasks.filter(t => t.status === 'done' || t.status === 'failed');
  const failedCount = completedOrFailed.filter(t => t.status === 'failed').length;
  const conflictRatePct = relConflictAvg !== null
    ? Math.round(relConflictAvg * 100)
    : completedOrFailed.length > 0
      ? Math.round((failedCount / completedOrFailed.length) * 100)
      : 0;

  // Mentorship ratio: senior/leadership/mentorship/legacy agents vs others
  const mentors = agents.filter(
    a =>
      a.lifecycle_stage === 'leadership' ||
      a.lifecycle_stage === 'mentorship' ||
      a.lifecycle_stage === 'legacy' ||
      (a.level ?? 1) >= 10 ||
      a.experience_level === 'staff'
  ).length;
  const learners = Math.max(0, agents.length - mentors);
  const mentorshipRatioLabel =
    agents.length === 0
      ? '0:0'
      : mentors === 0
        ? `0:${learners}`
        : `1:${Math.max(0, Math.round(learners / mentors))}`;

  const taskCompletionPct = tasks.length > 0
    ? Math.round((tasks.filter(t => t.status === 'done').length / tasks.length) * 100)
    : 0;

  return {
    trustDensityPct,
    innovationLevel,
    innovationScorePct,
    conflictRatePct,
    mentorshipRatioLabel,
    taskCompletionPct
  };
};
