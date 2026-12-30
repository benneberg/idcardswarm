import React from 'react';
import { motion } from 'motion/react';
import { SwarmJob, SwarmTask, AgentCard, EntityRelationship } from '../types';
import { computeSwarmMetrics } from '../lib/utils';
import { Activity, AlertCircle, Users, Zap } from 'lucide-react';

interface Props {
  jobs?: SwarmJob[];
  tasks?: SwarmTask[];
  agents?: AgentCard[];
  relationships?: EntityRelationship[];
}

export const SummaryDashboard: React.FC<Props> = ({
  jobs = [] as SwarmJob[],
  tasks = [] as SwarmTask[],
  agents = [] as AgentCard[],
  relationships = [] as EntityRelationship[]
}) => {
  const activeJobs = jobs.filter(j => j.status !== 'completed' && j.status !== 'failed').length;
  const liveMetrics = computeSwarmMetrics(agents, relationships, tasks);

  const avgTrust = agents.length > 0
    ? agents.reduce((acc, a) => acc + (a.trustScore ?? 50), 0) / agents.length
    : 0;

  const avgReputation = agents.length > 0
    ? agents.reduce((acc, a) => acc + (a.reputation ?? 50), 0) / agents.length
    : 0;

  const societalStability = (avgTrust + avgReputation) / 2;
  const jobProgressPct = jobs.length > 0 ? Math.min(100, Math.round((activeJobs / jobs.length) * 100)) : 0;

  const agentsByStage = agents.reduce((acc, a) => {
    const stage = a.lifecycle_stage || 'initialization';
    acc[stage] = (acc[stage] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const stats = [
    { label: 'Active Jobs', value: activeJobs, pct: jobProgressPct, icon: Activity, color: 'text-black', bar: 'bg-black' },
    { label: 'Social Trust', value: `${Math.round(avgTrust)}%`, pct: Math.min(100, Math.round(avgTrust)), icon: Zap, color: 'text-yellow-600', bar: 'bg-yellow-500' },
    { label: 'Collective Innovation', value: `${liveMetrics.innovationScorePct}%`, pct: liveMetrics.innovationScorePct, icon: AlertCircle, color: 'text-orange-600', bar: 'bg-orange-500' },
    { label: 'Societal Stability', value: `${Math.round(societalStability)}%`, pct: Math.min(100, Math.round(societalStability)), icon: Users, color: 'text-blue-600', bar: 'bg-blue-600' }
  ];

  const signals = [
    { label: 'Innovation Signal', value: `${liveMetrics.innovationLevel} (${liveMetrics.innovationScorePct}%)`, color: 'bg-yellow-400' },
    { label: 'Trust Density', value: `${liveMetrics.trustDensityPct}%`, color: 'bg-blue-400' },
    { label: 'Conflict Rate', value: `${liveMetrics.conflictRatePct}%`, color: liveMetrics.conflictRatePct > 25 ? 'bg-red-500' : 'bg-green-400' },
    { label: 'Mentorship Ratio', value: liveMetrics.mentorshipRatioLabel, color: 'bg-purple-400' }
  ];

  return (
    <div className="space-y-8 sm:space-y-12 mb-8 sm:mb-12">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {stats.map((stat, idx) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.06 }}
            className="bg-white editorial-border p-4 sm:p-6 editorial-shadow relative group overflow-hidden"
          >
            <div className="absolute top-0 right-0 p-2 opacity-5">
              <stat.icon size={48} />
            </div>
            <div className="flex items-center gap-2 sm:gap-3 mb-2">
              <stat.icon size={14} className={stat.color} />
              <p className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.15em] font-bold opacity-50 truncate">
                {stat.label}
              </p>
            </div>
            <p className="text-3xl sm:text-4xl font-serif font-bold tracking-tighter tabular-nums">{stat.value}</p>
            <div className="mt-4 h-1 bg-black/5 w-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${stat.pct}%` }}
                className={`h-full ${stat.bar}`}
              />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
        <div className="md:col-span-1 bg-[#1a1a1a] text-white p-6 sm:p-8 editorial-shadow border border-zinc-800">
          <h3 className="font-mono text-[10px] uppercase tracking-widest mb-6 opacity-60">
            Civic Lifecycle Distribution
          </h3>
          <div className="space-y-4">
            {['initialization', 'learning', 'collaboration', 'leadership', 'mentorship', 'legacy'].map(stage => {
              const count = agentsByStage[stage] || 0;
              const percentage = agents.length > 0 ? (count / agents.length) * 100 : 0;
              return (
                <div key={stage} className="space-y-1">
                  <div className="flex justify-between text-[8px] font-mono uppercase tabular-nums">
                    <span>{stage}</span>
                    <span>{count}</span>
                  </div>
                  <div className="h-1 bg-white/10 w-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      className="h-full bg-blue-500"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="md:col-span-2 bg-[#f9f8f4] p-6 sm:p-8 border-2 border-black/10 editorial-shadow">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <h3 className="font-mono text-[10px] uppercase tracking-widest">Collective Pheromone Signals</h3>
            <span className="font-mono text-[9px] uppercase opacity-50 tabular-nums">
              Task Completion: {liveMetrics.taskCompletionPct}% ({tasks.filter(t => t.status === 'done').length}/{tasks.length})
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {signals.map(signal => (
              <div key={signal.label} className="p-4 bg-white border border-black/5 editorial-shadow-sm">
                <div className={`w-2 h-2 rounded-full mb-2 ${signal.color}`} />
                <p className="text-[8px] font-mono uppercase opacity-40 mb-1">{signal.label}</p>
                <p className="text-sm font-serif font-bold italic tabular-nums">{signal.value}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 pt-6 border-t border-black/5">
            <p className="text-[10px] font-mono italic opacity-50">
              Live metrics computed from {agents.length} registered citizen{agents.length === 1 ? '' : 's'},{' '}
              {relationships.length} trust edge{relationships.length === 1 ? '' : 's'}, and {tasks.length} task
              {tasks.length === 1 ? '' : 's'}.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
