import React, { useState, useEffect } from 'react';
import {
  AgentCard,
  EntityRelationship,
  SwarmJob,
  SwarmTask,
  SwarmEnvironment,
  SwarmEnvironmentCondition,
  WorkspaceRole
} from '../types';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play,
  Plus,
  Search,
  Activity,
  CheckCircle2,
  AlertCircle,
  Loader2,
  CloudRain,
  Sun,
  Wind,
  CloudLightning,
  ShieldAlert,
  ThumbsUp,
  ThumbsDown,
  Coins,
  GitFork,
  ChevronDown,
  ChevronUp,
  Square,
  RotateCcw,
  Download,
  History,
  List,
  Network,
  FileText,
  Copy
} from 'lucide-react';
import { SocialFeed } from './SocialFeed';
import { TaskDependencyGraph } from './TaskDependencyGraph';
import { formatTimestamp } from '../lib/utils';

interface Props {
  agents?: AgentCard[];
  jobs?: SwarmJob[];
  onStartJob: (goal: string, selectedAgentIds: string[], autoExecute?: boolean) => void;
  onExecuteJob?: (jobId: string) => void;
  onCancelJob?: (jobId: string) => void;
  onRetryTask?: (taskId: string) => void;
  onSelectJob?: (job: SwarmJob | null) => void;
  onRateTask?: (taskId: string, rating: 'up' | 'down') => void;
  onSynthesizeJob?: (jobId: string) => Promise<boolean>;
  activeJob?: SwarmJob | null;
  tasks?: SwarmTask[];
  relationships?: EntityRelationship[];
  currentEnvironment?: SwarmEnvironment;
  setCurrentEnvironment?: (env: SwarmEnvironment) => void;
  userRole?: WorkspaceRole;
  initialGoal?: string;
  initialSelectedAgents?: string[];
  onConsumeInitial?: () => void;
}

const JOB_STATUS_BADGE: Record<SwarmJob['status'], { label: string; className: string }> = {
  planning: { label: 'Planning', className: 'bg-amber-100 text-amber-900 border border-amber-400' },
  executing: { label: 'Running', className: 'bg-black text-white animate-pulse' },
  synthesizing: { label: 'Synthesizing', className: 'bg-blue-600 text-white animate-pulse' },
  completed: { label: 'Completed', className: 'bg-emerald-100 text-emerald-900 border border-emerald-500' },
  failed: { label: 'Stopped / Failed', className: 'bg-red-100 text-red-900 border border-red-400' }
};

export const SwarmBoard: React.FC<Props> = ({
  agents = [] as AgentCard[],
  jobs = [] as SwarmJob[],
  onStartJob,
  onExecuteJob,
  onCancelJob,
  onRetryTask,
  onSelectJob,
  onRateTask,
  onSynthesizeJob,
  activeJob,
  tasks = [] as SwarmTask[],
  relationships = [] as EntityRelationship[],
  currentEnvironment,
  setCurrentEnvironment,
  userRole = 'admin',
  initialGoal,
  initialSelectedAgents,
  onConsumeInitial
}) => {
  const [goal, setGoal] = useState('');
  const [selectedAgents, setSelectedAgents] = useState<string[]>([]);
  const [autoExecute, setAutoExecute] = useState(true);
  const [expandedBidsTaskId, setExpandedBidsTaskId] = useState<string | null>(null);
  const [taskViewMode, setTaskViewMode] = useState<'list' | 'graph'>('list');
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [copiedSynthesis, setCopiedSynthesis] = useState(false);

  useEffect(() => {
    if (initialGoal !== undefined && initialGoal !== '') {
      setGoal(initialGoal);
      if (initialSelectedAgents && initialSelectedAgents.length > 0) {
        setSelectedAgents(initialSelectedAgents);
      }
      onConsumeInitial?.();
    }
  }, [initialGoal, initialSelectedAgents, onConsumeInitial]);

  const toggleAgent = (id: string) => {
    setSelectedAgents(prev => (prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]));
  };

  const isViewer = userRole === 'viewer';
  const executors = agents.filter(a => a.mode === 'executor');
  const critics = agents.filter(a => a.mode === 'critic');
  const simulatorCount = agents.filter(a => a.mode === 'simulator').length;

  const isJobActive = activeJob?.status === 'planning' || activeJob?.status === 'executing' || activeJob?.status === 'synthesizing';
  const hasExportableContent = tasks.some(t => Boolean(t.output?.content));
  const completedOutputCount = tasks.filter(t => t.status === 'done' && Boolean(t.output?.content)).length;

  const handleTriggerSynthesize = async () => {
    if (!activeJob || !onSynthesizeJob || isSynthesizing) return;
    setIsSynthesizing(true);
    try {
      await onSynthesizeJob(activeJob.id);
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleCopySynthesis = async () => {
    if (!activeJob?.synthesis) return;
    try {
      await navigator.clipboard.writeText(activeJob.synthesis);
      setCopiedSynthesis(true);
      window.setTimeout(() => setCopiedSynthesis(false), 2000);
    } catch {
      // Clipboard API may be blocked in restricted iframes
    }
  };

  const handleExportReport = () => {
    if (!activeJob) return;
    const lines: string[] = [
      `# Civitas AI — Simulation Report`,
      ``,
      `**Job ID:** ${activeJob.id}`,
      `**Status:** ${activeJob.status}`,
      `**Goal:** ${activeJob.goal}`,
      `**Created:** ${formatTimestamp(activeJob.createdAt, 'locale')}`,
      ``
    ];
    if (activeJob.synthesis) {
      lines.push(`## Executive Synthesis`);
      lines.push(``);
      lines.push(activeJob.synthesis);
      lines.push(``);
      lines.push(`---`);
      lines.push(``);
    }
    lines.push(`## Task Outputs (${tasks.length})`);
    lines.push(``);
    tasks.forEach((task, idx) => {
      const owner = agents.find(a => a.id === task.assigned_agents?.[0]);
      lines.push(`### ${idx + 1}. ${task.type} (${task.status})`);
      lines.push(`- **Prompt:** ${task.description}`);
      lines.push(`- **Assigned Agent:** ${owner?.persona_metadata?.name || owner?.role || 'Unassigned'}`);
      if (typeof task.confidence === 'number') {
        lines.push(`- **Critic Confidence:** ${Math.round(task.confidence * 100)}%`);
      }
      lines.push(``);
      if (task.output?.content) {
        lines.push(task.output.content);
        lines.push(``);
      }
      lines.push(`---`);
      lines.push(``);
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `civitas_report_${activeJob.id.slice(0, 8)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const envOptions: { value: SwarmEnvironmentCondition; label: string; icon: React.ReactNode; desc: string }[] = [
    { value: 'innovation_phase', label: 'Innovation Phase', icon: <Sun size={14} />, desc: 'Creativity up, base interactions up. Unstructured.' },
    { value: 'crunch_time', label: 'Crunch Time', icon: <CloudLightning size={14} />, desc: 'Deadlines loom. Conscientiousness thrives, adaptability drops.' },
    { value: 'maintenance_mode', label: 'Maintenance', icon: <Wind size={14} />, desc: 'Focus on stability. Low extraversion agents prefer this.' },
    { value: 'resource_starved', label: 'Resource Starved', icon: <CloudRain size={14} />, desc: 'Budget/compute low. Technical depth drives adaptability.' },
    { value: 'high_ambiguity', label: 'High Ambiguity', icon: <ShieldAlert size={14} />, desc: 'Vague requirements. Strategic thinkers thrive.' }
  ];

  const statusMeta = activeJob ? JOB_STATUS_BADGE[activeJob.status] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 min-w-0">
      {/* Left: Configuration */}
      <div className="lg:col-span-4 space-y-6 sm:space-y-8 min-w-0">
        {currentEnvironment && setCurrentEnvironment && (
          <section className="space-y-4">
            <div className="flex items-center gap-2 border-b border-black pb-2">
              <Activity size={16} />
              <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Swarm Environment</h3>
            </div>
            <div className="grid grid-cols-1 gap-2">
              {envOptions.map(opt => (
                <button
                  key={opt.value}
                  onClick={() => setCurrentEnvironment({ ...currentEnvironment, condition: opt.value })}
                  className={`flex items-start gap-3 p-3 editorial-border transition-all text-left ${
                    currentEnvironment.condition === opt.value ? 'bg-black text-white' : 'bg-white hover:bg-stone-100'
                  }`}
                >
                  <div className="mt-0.5">{opt.icon}</div>
                  <div>
                    <div className="font-serif text-sm font-bold uppercase">{opt.label}</div>
                    <div
                      className={`font-mono text-[9px] uppercase mt-1 ${
                        currentEnvironment.condition === opt.value ? 'opacity-80' : 'opacity-60'
                      }`}
                    >
                      {opt.desc}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-black pb-2">
            <Plus size={16} />
            <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Initiate Objective</h3>
          </div>
          <textarea
            value={goal}
            onChange={e => setGoal(e.target.value)}
            placeholder="Describe the system or feature you wish to simulate..."
            className="w-full h-32 p-4 editorial-border bg-white font-serif text-lg focus:outline-none focus:ring-2 ring-black/5"
          />
        </section>

        <section className="space-y-4">
          <div className="flex items-center gap-2 border-b border-black pb-2">
            <Activity size={16} />
            <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Select Active Pool</h3>
          </div>
          <div className="space-y-2">
            <p className="text-[10px] uppercase font-mono opacity-60">Executors ({executors.length})</p>
            <div className="grid grid-cols-1 gap-2">
              {executors.length === 0 ? (
                <p className="text-[10px] font-mono opacity-40 italic p-2 border border-dashed border-black/15">
                  No executors registered. Create one or switch an agent&apos;s mode to executor.
                </p>
              ) : (
                executors.map(agent => (
                  <button
                    key={agent.id}
                    onClick={() => toggleAgent(agent.id)}
                    className={`flex items-center justify-between gap-2 p-3 editorial-border transition-all text-left min-h-[44px] ${
                      selectedAgents.includes(agent.id) ? 'bg-black text-white' : 'bg-white hover:bg-stone-100'
                    }`}
                  >
                    <span className="font-serif text-sm font-bold uppercase truncate">{agent.role}</span>
                    {selectedAgents.includes(agent.id) && <CheckCircle2 size={14} className="shrink-0" />}
                  </button>
                ))
              )}
            </div>

            <p className="text-[10px] uppercase font-mono opacity-60 mt-4">Critics ({critics.length})</p>
            <div className="grid grid-cols-1 gap-2">
              {critics.length === 0 ? (
                <p className="text-[10px] font-mono opacity-40 italic p-2 border border-dashed border-black/15">
                  No critics registered.
                </p>
              ) : (
                critics.map(agent => (
                  <button
                    key={agent.id}
                    onClick={() => toggleAgent(agent.id)}
                    className={`flex items-center justify-between gap-2 p-3 editorial-border transition-all text-left min-h-[44px] ${
                      selectedAgents.includes(agent.id)
                        ? 'bg-red-600 text-white border-red-600'
                        : 'bg-[#F2EFE9] hover:bg-stone-100'
                    }`}
                  >
                    <span className="font-serif text-sm font-bold uppercase truncate">{agent.role}</span>
                    {selectedAgents.includes(agent.id) && <CheckCircle2 size={14} className="shrink-0" />}
                  </button>
                ))
              )}
            </div>

            {simulatorCount > 0 && (
              <p className="text-[9px] font-mono uppercase opacity-50 pt-2">
                Note: {simulatorCount} simulator persona{simulatorCount === 1 ? '' : 's'} hidden from execution pool. Switch mode in Agent Log to recruit them.
              </p>
            )}
          </div>
        </section>

        <label className="flex items-center gap-2.5 p-3 bg-stone-50 border border-black/15 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={autoExecute}
            onChange={e => setAutoExecute(e.target.checked)}
            className="accent-black w-4 h-4"
          />
          <span className="font-mono text-[10px] uppercase tracking-wider">
            Auto-execute tasks immediately after decomposition
          </span>
        </label>

        {isViewer && (
          <div className="p-3 border border-amber-600/40 bg-amber-50 text-amber-900 font-mono text-[10px] uppercase flex items-center gap-2">
            <ShieldAlert size={14} className="text-amber-700 shrink-0" />
            <span>Viewer Mode: Read-only observation. Launching simulations requires Contributor or Admin role.</span>
          </div>
        )}

        <button
          onClick={() => onStartJob(goal, selectedAgents, autoExecute)}
          disabled={!goal.trim() || selectedAgents.length === 0 || isJobActive || isViewer}
          className="w-full py-4 bg-black text-white font-mono uppercase tracking-[0.25em] font-bold text-sm editorial-shadow hover:translate-y-0.5 hover:shadow-none transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isJobActive ? 'Swarm Active...' : isViewer ? 'Read-Only (Viewer)' : 'Launch Simulation'}
        </button>

        <div className="pt-8">
          <SocialFeed relationships={relationships} agents={agents} />
        </div>
      </div>

      {/* Right: Active Swarm Timeline */}
      <div className="lg:col-span-8 flex flex-col min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black pb-4 mb-6 sm:mb-8">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-black flex items-center justify-center text-white font-mono italic shrink-0 tabular-nums">
              {activeJob ? String(tasks.length).padStart(2, '0') : '00'}
            </div>
            <div className="min-w-0">
              <h3 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">Active Execution</h3>
              <p className="font-mono text-[10px] uppercase opacity-60 truncate max-w-md">
                {activeJob ? activeJob.goal : 'System Idle // Awaiting Input'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {jobs.length > 0 && onSelectJob && (
              <div className="flex items-center gap-1.5">
                <History size={13} className="opacity-50 shrink-0" />
                <select
                  aria-label="Switch simulation job"
                  value={activeJob?.id || ''}
                  onChange={e => {
                    const id = e.target.value;
                    if (!id) {
                      onSelectJob(null);
                      return;
                    }
                    const found = jobs.find(j => j.id === id) || null;
                    onSelectJob(found);
                  }}
                  className="max-w-[180px] px-2.5 py-1.5 border border-black bg-white font-mono text-[10px] uppercase outline-none"
                >
                  <option value="">New / None</option>
                  {jobs.map(j => (
                    <option key={j.id} value={j.id}>
                      [{j.status}] {j.goal.slice(0, 28)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {statusMeta && (
              <span className={`px-3 py-1 text-[10px] font-mono uppercase tracking-widest ${statusMeta.className}`}>
                {statusMeta.label}
              </span>
            )}

            {activeJob?.status === 'planning' && tasks.length > 0 && onExecuteJob && !isViewer && (
              <button
                type="button"
                onClick={() => onExecuteJob(activeJob.id)}
                className="px-3 py-1.5 bg-emerald-600 text-white border border-black text-[10px] font-mono uppercase font-bold tracking-wider hover:bg-emerald-700 transition-colors flex items-center gap-1.5"
              >
                <Play size={12} /> Start Execution
              </button>
            )}

            {isJobActive && activeJob && onCancelJob && !isViewer && (
              <button
                type="button"
                onClick={() => onCancelJob(activeJob.id)}
                className="px-3 py-1.5 bg-white text-red-700 border border-red-600 text-[10px] font-mono uppercase font-bold tracking-wider hover:bg-red-50 transition-colors flex items-center gap-1.5"
              >
                <Square size={11} /> Stop Run
              </button>
            )}

            {activeJob && completedOutputCount > 0 && onSynthesizeJob && !isViewer && (
              <button
                type="button"
                onClick={handleTriggerSynthesize}
                disabled={isSynthesizing}
                className="px-3 py-1.5 bg-blue-600 text-white border border-black text-[10px] font-mono uppercase font-bold tracking-wider hover:bg-blue-700 transition-colors flex items-center gap-1.5 disabled:opacity-50"
                title="Generate a unified executive brief across completed task artifacts"
              >
                {isSynthesizing ? <Loader2 size={12} className="animate-spin" /> : <FileText size={12} />}
                {isSynthesizing ? 'Synthesizing...' : activeJob.synthesis ? 'Re-Synthesize' : 'Synthesize'}
              </button>
            )}

            {activeJob && hasExportableContent && (
              <button
                type="button"
                onClick={handleExportReport}
                className="px-3 py-1.5 bg-white text-black border border-black text-[10px] font-mono uppercase font-bold tracking-wider hover:bg-stone-100 transition-colors flex items-center gap-1.5"
                title="Download simulation outputs as Markdown"
              >
                <Download size={12} /> Export MD
              </button>
            )}

            {activeJob && !isJobActive && onSelectJob && (
              <button
                type="button"
                onClick={() => onSelectJob(null)}
                className="px-3 py-1.5 bg-white text-black border border-black text-[10px] font-mono uppercase font-bold tracking-wider hover:bg-stone-100 transition-colors flex items-center gap-1.5"
              >
                <Plus size={12} /> New Run
              </button>
            )}
          </div>
        </div>

        {/* View Toggle (List vs DAG Graph) */}
        {tasks.length > 0 && (
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="inline-flex border border-black bg-white p-0.5 font-mono text-[9px] uppercase font-bold">
              <button
                type="button"
                onClick={() => setTaskViewMode('list')}
                className={`px-3 py-1.5 flex items-center gap-1.5 transition-colors ${
                  taskViewMode === 'list' ? 'bg-black text-white' : 'text-black/60 hover:text-black'
                }`}
              >
                <List size={12} /> Timeline List
              </button>
              <button
                type="button"
                onClick={() => setTaskViewMode('graph')}
                className={`px-3 py-1.5 flex items-center gap-1.5 transition-colors ${
                  taskViewMode === 'graph' ? 'bg-black text-white' : 'text-black/60 hover:text-black'
                }`}
              >
                <Network size={12} /> Dependency Graph
              </button>
            </div>
            <span className="text-[9px] font-mono uppercase opacity-50 tabular-nums">
              {completedOutputCount}/{tasks.length} Completed
            </span>
          </div>
        )}

        {/* Executive Synthesis Deliverable Banner */}
        {activeJob?.synthesis && (
          <div className="mb-6 bg-[#FDFCF9] border-2 border-black editorial-shadow">
            <div className="bg-black text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest font-bold">
                <FileText size={13} className="text-yellow-400" />
                <span>Executive Synthesis Deliverable</span>
              </div>
              <div className="flex items-center gap-3">
                {activeJob.synthesizedAt && (
                  <span className="text-[9px] font-mono opacity-60">
                    {formatTimestamp(activeJob.synthesizedAt, 'locale')}
                  </span>
                )}
                <button
                  type="button"
                  onClick={handleCopySynthesis}
                  className="px-2 py-1 border border-zinc-600 text-[9px] font-mono uppercase hover:bg-white hover:text-black transition-colors flex items-center gap-1"
                >
                  <Copy size={10} /> {copiedSynthesis ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
            <div className="p-5 font-sans text-sm leading-relaxed whitespace-pre-wrap max-h-96 overflow-y-auto text-black/85">
              {activeJob.synthesis}
            </div>
          </div>
        )}

        <div className="flex-1 space-y-6">
          {tasks.length > 0 && taskViewMode === 'graph' ? (
            <TaskDependencyGraph
              tasks={tasks}
              agents={agents}
              onRetryTask={onRetryTask}
              isViewer={isViewer}
            />
          ) : (
          <AnimatePresence mode="popLayout">
            {tasks.length === 0 ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="h-full min-h-[300px] flex flex-col items-center justify-center border-2 border-dashed border-black/10 p-12 text-center"
              >
                <div className="w-24 h-24 rounded-full border border-black/10 flex items-center justify-center mb-6">
                  {activeJob?.status === 'planning' ? (
                    <Loader2 className="animate-spin opacity-40" size={36} />
                  ) : (
                    <Search className="opacity-20" size={40} />
                  )}
                </div>
                <p className="font-serif italic text-2xl opacity-40">
                  {activeJob?.status === 'planning'
                    ? 'Decomposing objective into task graph...'
                    : 'The workspace is currently vacant.'}
                </p>
                <p className="font-mono text-[10px] uppercase mt-2 opacity-30">
                  {activeJob?.status === 'planning'
                    ? 'Waiting for orchestrator response.'
                    : 'Initiate a goal to populate the task graph.'}
                </p>
              </motion.div>
            ) : (
              tasks.map((task, idx) => (
                <motion.div
                  key={task.id}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: idx * 0.05 }}
                  className="editorial-border bg-white p-4 sm:p-6 editorial-shadow flex flex-col sm:flex-row gap-4 sm:gap-6 items-start min-w-0"
                >
                  <div className="flex sm:flex-col items-center gap-2 shrink-0">
                    <div className="font-mono text-[10px] font-bold tabular-nums">#{idx + 1}</div>
                    <div className="hidden sm:block w-1 h-full border-l border-dotted border-black/30 my-2" />
                    {task.status === 'done' ? (
                      <CheckCircle2 className="text-green-600" size={20} />
                    ) : task.status === 'in_progress' ? (
                      <Loader2 className="animate-spin" size={20} />
                    ) : task.status === 'failed' ? (
                      <AlertCircle className="text-red-600" size={20} />
                    ) : (
                      <div className="w-5 h-5 rounded-full border border-black" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0 w-full">
                    <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                      <h4 className="font-serif text-lg sm:text-xl font-bold uppercase tracking-tight break-words">
                        {task.id.replace(/_/g, ' ')}
                      </h4>
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {task.is_delegated && (
                          <span className="font-mono text-[9px] px-2 py-0.5 bg-indigo-50 text-indigo-800 border border-indigo-200 uppercase font-bold flex items-center gap-1 whitespace-nowrap">
                            <GitFork size={10} /> Delegated
                          </span>
                        )}
                        <span className="font-mono text-[10px] px-2 bg-stone-100 uppercase whitespace-nowrap">
                          {task.type}
                        </span>
                        {task.status === 'failed' && onRetryTask && !isViewer && (
                          <button
                            type="button"
                            onClick={() => onRetryTask(task.id)}
                            className="font-mono text-[9px] px-2 py-0.5 border border-black bg-white hover:bg-black hover:text-white transition-colors uppercase font-bold flex items-center gap-1"
                          >
                            <RotateCcw size={10} /> Retry
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="font-sans text-sm italic mb-3 opacity-70">&ldquo;{task.description}&rdquo;</p>

                    {/* Peer-to-Peer Delegation Banner */}
                    {(task.delegated_by || task.is_delegated) && (
                      <div className="mb-3 p-2.5 bg-stone-50 border-l-2 border-indigo-600 font-mono text-[10px] space-y-1">
                        <div className="flex items-center gap-1.5 font-bold text-indigo-950">
                          <GitFork size={11} className="text-indigo-600" />
                          <span>Autonomous Peer Delegation</span>
                        </div>
                        <p className="text-stone-600 font-sans text-xs">
                          Assigned by{' '}
                          <strong>{agents.find(a => a.id === task.delegated_by)?.role || task.delegated_by || 'Lead'}</strong>{' '}
                          to{' '}
                          <strong>{agents.find(a => a.id === task.delegated_to)?.role || task.delegated_to || 'Peer'}</strong>
                          : &ldquo;{task.delegation_reason}&rdquo;
                        </p>
                      </div>
                    )}

                    {/* Decomposed Subtask Indicators */}
                    {task.subtask_ids && task.subtask_ids.length > 0 && (
                      <div className="mb-3 flex items-center gap-1.5 font-mono text-[9px] text-stone-500 bg-stone-100/70 px-2 py-1 border border-black/10">
                        <GitFork size={10} />
                        <span>Decomposed into {task.subtask_ids.length} peer sub-task node(s)</span>
                      </div>
                    )}

                    {/* Market-Based Task Auction & Bids Order Book */}
                    {task.winning_bid && (
                      <div className="mb-3 p-2 border border-black/15 bg-[#FDFCF9] space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <Coins size={12} className="text-amber-700 shrink-0" />
                            <span className="font-mono text-[9px] uppercase font-bold text-stone-800">Auction Cleared</span>
                            <span className="font-mono text-[9px] px-1.5 py-0.5 bg-amber-100 text-amber-900 font-bold border border-amber-300 tabular-nums">
                              Wager: {task.winning_bid.bidAmount} Tokens
                            </span>
                            <span className="font-mono text-[9px] text-stone-500 tabular-nums">
                              (Resonance: {Math.round(task.winning_bid.resonanceScore * 100)}%)
                            </span>
                          </div>
                          {task.bids && task.bids.length > 1 && (
                            <button
                              type="button"
                              onClick={() => setExpandedBidsTaskId(expandedBidsTaskId === task.id ? null : task.id)}
                              className="font-mono text-[9px] uppercase text-stone-600 hover:text-black flex items-center gap-0.5"
                            >
                              {expandedBidsTaskId === task.id ? <ChevronUp size={10} /> : <ChevronDown size={10} />}
                              {task.bids.length} Bids
                            </button>
                          )}
                        </div>

                        {expandedBidsTaskId === task.id && task.bids && (
                          <div className="pt-2 border-t border-black/10 space-y-1 font-mono text-[9px]">
                            <div className="text-stone-400 uppercase text-[8px]">Order Book Wagers</div>
                            {task.bids.map((b, bIdx) => {
                              const bidder = agents.find(a => a.id === b.agentId);
                              const isWinner = b.agentId === task.winning_bid?.agentId;
                              return (
                                <div
                                  key={bIdx}
                                  className={`flex items-center justify-between p-1 border ${
                                    isWinner ? 'bg-amber-50 border-amber-300 font-bold' : 'border-stone-200'
                                  }`}
                                >
                                  <span>{bidder?.role || b.agentId}</span>
                                  <div className="flex items-center gap-2 tabular-nums">
                                    <span>{b.bidAmount} TKN</span>
                                    <span className="text-stone-400">{Math.round(b.resonanceScore * 100)}% Res</span>
                                    {isWinner && <span className="text-amber-800 text-[8px] uppercase">Winner</span>}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {task.output?.content && (
                      <div className="mt-4 space-y-2">
                        <div
                          className={`p-4 editorial-border font-mono text-[11px] max-h-48 overflow-y-auto whitespace-pre-wrap ${
                            task.status === 'failed' ? 'bg-red-50 text-red-900 border-red-400' : 'bg-stone-50'
                          }`}
                        >
                          {task.output.content}
                        </div>

                        {task.status === 'done' && (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-black/10">
                            <span className="font-mono text-[9px] uppercase opacity-60">
                              Executed By: {agents.find(a => a.id === task.assigned_agents?.[0])?.role || 'Swarm Node'}
                              {typeof task.confidence === 'number' && ` • Score: ${Math.round(task.confidence * 100)}%`}
                            </span>

                            <div className="flex items-center gap-2">
                              {task.output.userRating ? (
                                <span
                                  className={`px-2 py-0.5 font-mono text-[9px] uppercase font-bold border ${
                                    task.output.userRating.type === 'up'
                                      ? 'bg-green-50 border-green-600 text-green-800'
                                      : 'bg-red-50 border-red-600 text-red-800'
                                  }`}
                                >
                                  {task.output.userRating.type === 'up'
                                    ? '✓ Approved (+5 Rep)'
                                    : 'Critiqued (-3 Rep)'}
                                </span>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono text-[9px] uppercase opacity-50">Review:</span>
                                  <button
                                    type="button"
                                    disabled={isViewer}
                                    onClick={() => onRateTask?.(task.id, 'up')}
                                    className="px-2 py-1 border border-black bg-white hover:bg-green-50 text-green-700 transition-colors flex items-center gap-1 text-[9px] font-mono font-bold uppercase disabled:opacity-40"
                                    title="Approve artifact (+5 Rep, +4 Trust)"
                                  >
                                    <ThumbsUp size={10} /> Approve
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isViewer}
                                    onClick={() => onRateTask?.(task.id, 'down')}
                                    className="px-2 py-1 border border-black bg-white hover:bg-red-50 text-red-700 transition-colors flex items-center gap-1 text-[9px] font-mono font-bold uppercase disabled:opacity-40"
                                    title="Critique artifact (-3 Rep, -3 Trust)"
                                  >
                                    <ThumbsDown size={10} /> Critique
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>
          )}
        </div>
      </div>
    </div>
  );
};
