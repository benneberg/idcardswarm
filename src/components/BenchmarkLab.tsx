import React from 'react';
import { SWARM_SCENARIOS } from '../data/seedScenarios';
import { AgentCard, SwarmJob } from '../types';
import { formatTimestamp } from '../lib/utils';
import { motion } from 'motion/react';
import { Zap, Users, Target, FlaskConical, History, ArrowRight } from 'lucide-react';

interface Props {
  agents: AgentCard[];
  jobs?: SwarmJob[];
  onSelectJob?: (job: SwarmJob) => void;
  onLaunchScenario?: (goal: string, recommendedAgentIds: string[]) => void;
}

export const BenchmarkLab: React.FC<Props> = ({
  agents = [],
  jobs = [],
  onSelectJob,
  onLaunchScenario
}) => {
  return (
    <div className="space-y-12">
      <div className="flex flex-col sm:flex-row justify-between sm:items-end gap-4 border-b-4 border-black pb-6 sm:pb-8">
        <div className="max-w-xl">
          <div className="flex items-center gap-3 text-xs font-mono uppercase tracking-[0.25em] mb-4 opacity-50">
            <FlaskConical size={14} />
            Ecosystem Laboratory // Scenarios
          </div>
          <h1 className="text-4xl sm:text-6xl font-serif leading-tight tracking-tighter text-zinc-900">
            Civitas <span className="italic">Simulations</span>
          </h1>
        </div>
        <div className="sm:text-right font-mono text-[10px] uppercase opacity-50 tabular-nums">
          {SWARM_SCENARIOS.length} Curated Scenarios<br />
          {jobs.length} Recorded Run{jobs.length === 1 ? '' : 's'}
        </div>
      </div>

      {/* Historical Simulation Runs */}
      <section className="space-y-4">
        <div className="flex items-center gap-2 border-b border-black pb-2">
          <History size={16} />
          <h2 className="font-mono text-xs uppercase tracking-widest font-bold">
            Recent Simulation Runs ({jobs.length})
          </h2>
        </div>

        {jobs.length === 0 ? (
          <div className="p-8 border-2 border-dashed border-black/15 bg-stone-50 text-center">
            <p className="font-serif italic text-lg opacity-50">No simulation runs recorded yet.</p>
            <p className="font-mono text-[10px] uppercase opacity-40 mt-1">
              Initialize any scenario below to pre-load it into Task Swarm.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {jobs.slice(0, 9).map(job => (
              <button
                key={job.id}
                type="button"
                onClick={() => onSelectJob?.(job)}
                className="text-left p-5 bg-white border-2 border-black editorial-shadow-sm hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-2 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 font-mono text-[9px] uppercase font-bold border ${
                        job.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-400'
                          : job.status === 'executing'
                            ? 'bg-black text-white border-black'
                            : job.status === 'failed'
                              ? 'bg-red-50 text-red-800 border-red-400'
                              : 'bg-amber-50 text-amber-800 border-amber-400'
                      }`}
                    >
                      {job.status}
                    </span>
                    <span className="font-mono text-[9px] opacity-40">
                      {formatTimestamp(job.createdAt, 'date')}
                    </span>
                  </div>
                  <p className="font-serif font-bold text-base line-clamp-2 leading-snug">{job.goal}</p>
                </div>
                <span className="font-mono text-[9px] uppercase tracking-wider flex items-center gap-1 opacity-60">
                  Open in Task Swarm <ArrowRight size={11} />
                </span>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Curated Scenario Presets */}
      <div className="grid grid-cols-1 gap-12">
        {SWARM_SCENARIOS.map(scenario => {
          const matchingAgents = agents.filter(
            a =>
              scenario.recommended_persona_ids.includes(a.id) ||
              (a.persona_metadata?.name &&
                scenario.recommended_persona_ids.some(id =>
                  a.persona_metadata!.name.toLowerCase().includes(id.split('-')[0])
                ))
          );

          const runnableMatches = matchingAgents.filter(a => a.mode === 'executor' || a.mode === 'critic');

          return (
            <motion.div
              key={scenario.id}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start group"
            >
              <div className="lg:col-span-4 border-l-4 border-black pl-6 sm:pl-8 space-y-6">
                <div className="inline-block px-3 py-1 bg-black text-white text-[10px] font-mono tracking-widest uppercase mb-2">
                  Scenario: {scenario.id}
                </div>
                <h3 className="text-2xl sm:text-3xl font-serif font-bold group-hover:underline decoration-1 underline-offset-4">
                  {scenario.title}
                </h3>
                <div className="space-y-4 opacity-80">
                  <div className="flex gap-3">
                    <Target size={16} className="shrink-0 mt-1" />
                    <div>
                      <p className="text-[10px] uppercase font-bold tracking-widest mb-1 text-black">Civic Goal</p>
                      <p className="text-sm leading-relaxed">{scenario.goal}</p>
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Users size={16} className="shrink-0 mt-1" />
                    <div>
                      <p className="text-[10px] uppercase font-bold tracking-widest mb-1 text-black">
                        Evolutionary Dynamics
                      </p>
                      <p className="text-sm leading-relaxed">{scenario.dynamics}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-8 bg-[#fdfdfd] border border-black/10 editorial-shadow p-6 sm:p-8">
                <p className="font-mono text-[10px] uppercase tracking-widest mb-4 opacity-40 border-b border-black/5 pb-2">
                  Contextual Frame
                </p>
                <p className="text-lg sm:text-xl font-serif italic mb-8 leading-relaxed">
                  &ldquo;{scenario.context}&rdquo;
                </p>

                <div className="space-y-4">
                  <p className="text-[10px] font-mono uppercase tracking-widest font-bold">
                    Recommended Entities ({matchingAgents.length})
                  </p>
                  <div className="flex gap-4 overflow-x-auto pb-4">
                    {matchingAgents.length > 0 ? (
                      matchingAgents.map(agent => (
                        <div
                          key={agent.id}
                          className="flex-shrink-0 w-48 border border-black p-4 bg-white"
                        >
                          <div className="h-12 w-12 bg-zinc-200 mb-3 overflow-hidden">
                            {agent.persona_metadata?.avatar_url ? (
                              <img
                                src={agent.persona_metadata.avatar_url}
                                className="w-full h-full object-cover grayscale"
                                alt={agent.persona_metadata.name}
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="w-full h-full bg-black/10" />
                            )}
                          </div>
                          <p className="text-xs font-bold leading-tight">
                            {agent.persona_metadata?.name || agent.role}
                          </p>
                          <p className="text-[9px] font-mono uppercase opacity-60 mt-1">
                            {agent.role} • {agent.mode}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs italic opacity-40 font-mono">
                        No recommended entities currently seeded in registry.
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap justify-between items-center gap-3">
                  <span className="font-mono text-[9px] uppercase opacity-50">
                    {runnableMatches.length > 0
                      ? `Will pre-select ${runnableMatches.length} runnable agent${runnableMatches.length === 1 ? '' : 's'}.`
                      : 'Loads goal into Task Swarm for manual team selection.'}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onLaunchScenario?.(
                        `${scenario.goal} Context: ${scenario.context}`,
                        runnableMatches.map(a => a.id)
                      )
                    }
                    className="flex items-center gap-2 bg-black text-white px-6 py-3 font-mono text-[10px] uppercase tracking-widest hover:opacity-80 transition-opacity"
                  >
                    <Zap size={14} />
                    Initialize Run
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};
