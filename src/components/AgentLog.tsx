import React, { useState, useEffect } from 'react';
import { AgentCard, AgentMode, EntityRelationship, SwarmTask } from '../types';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, updateDoc, serverTimestamp, getDoc } from 'firebase/firestore';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageSquare,
  Layers,
  Zap,
  TrendingUp,
  ChevronRight,
  Plus,
  Share2,
  Send,
  GitBranch,
  Trash2,
  Pencil
} from 'lucide-react';
import { CapabilityRadar } from './CapabilityRadar.tsx';
import { spawnOffspring } from '../lib/agentService';
import { formatTimestamp, toTimestampMs } from '../lib/utils';
import type { ToastType } from './ToastBanner';

interface Props {
  agent: AgentCard;
  agents?: AgentCard[];
  tasks?: SwarmTask[];
  relationships?: EntityRelationship[];
  currentUserId?: string;
  onNotify?: (message: string, type?: ToastType) => void;
  onIssueQuickDirective?: (agentId: string, description: string) => Promise<boolean>;
  onUpdateAgentMode?: (agentId: string, mode: AgentMode) => Promise<void>;
  onUpdateAgentProfile?: (
    agentId: string,
    patch: { role: string; name?: string; bio?: string; skills: string[]; behavior_rules: string[] }
  ) => Promise<boolean>;
  onDeleteAgent?: (agentId: string) => Promise<boolean>;
  onDeleted?: () => void;
}

export const AgentLog: React.FC<Props> = ({
  agent,
  agents = [] as AgentCard[],
  tasks = [] as SwarmTask[],
  relationships = [] as EntityRelationship[],
  currentUserId,
  onNotify,
  onIssueQuickDirective,
  onUpdateAgentMode,
  onUpdateAgentProfile,
  onDeleteAgent,
  onDeleted
}) => {
  const [tab, setTab] = useState<'logs' | 'evolution' | 'relationships' | 'legacy' | 'genealogy' | 'edit'>('logs');
  const [quickTaskText, setQuickTaskText] = useState('');
  const [isSubmittingTask, setIsSubmittingTask] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [ancestry, setAncestry] = useState<AgentCard[]>([]);

  // Profile Edit state
  const [editRole, setEditRole] = useState(agent.role);
  const [editName, setEditName] = useState(agent.persona_metadata?.name || '');
  const [editBio, setEditBio] = useState(agent.persona_metadata?.bio || '');
  const [editSkills, setEditSkills] = useState((agent.skills || []).join(', '));
  const [editRules, setEditRules] = useState((agent.behavior_rules || []).join('\n'));
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  useEffect(() => {
    setEditRole(agent.role);
    setEditName(agent.persona_metadata?.name || '');
    setEditBio(agent.persona_metadata?.bio || '');
    setEditSkills((agent.skills || []).join(', '));
    setEditRules((agent.behavior_rules || []).join('\n'));
  }, [agent.id, agent.role, agent.persona_metadata?.name, agent.persona_metadata?.bio, agent.skills, agent.behavior_rules]);

  const agentTasks = tasks.filter(t => t.assigned_agents?.includes(agent.id));
  const sortedLogs = [...agentTasks].sort(
    (a, b) => toTimestampMs(b.createdAt) - toTimestampMs(a.createdAt)
  );

  const agentRelationships = relationships.filter(
    r => r.sourceId === agent.id || r.targetId === agent.id
  );

  const canModify = Boolean(currentUserId && agent.ownerId === currentUserId);

  useEffect(() => {
    if (tab === 'genealogy') {
      loadAncestry(agent);
    }
  }, [tab, agent]);

  const loadAncestry = async (current: AgentCard) => {
    const family: AgentCard[] = [];
    let parentId = current.lineage?.parent_id;

    while (parentId) {
      try {
        const parentDoc = await getDoc(doc(db, 'agents', parentId));
        if (parentDoc.exists()) {
          const parentData = { id: parentDoc.id, ...parentDoc.data() } as AgentCard;
          family.push(parentData);
          parentId = parentData.lineage?.parent_id;
          if (family.length > 5) break;
        } else {
          break;
        }
      } catch {
        break;
      }
    }
    setAncestry(family);
  };

  const handleQuickTask = async () => {
    if (!quickTaskText.trim() || !onIssueQuickDirective) return;
    setIsSubmittingTask(true);
    try {
      const ok = await onIssueQuickDirective(agent.id, quickTaskText.trim());
      if (ok) {
        setQuickTaskText('');
      }
    } finally {
      setIsSubmittingTask(false);
    }
  };

  const handleSpawnHeir = async () => {
    try {
      const offspring = await spawnOffspring(agent);
      onNotify?.(`${offspring.persona_metadata?.name || offspring.role} has been initialized.`, 'success');
    } catch (e) {
      console.error(e);
      onNotify?.('Failed to spawn offspring. Ensure agent has full behavioral metadata.', 'error');
    }
  };

  const handleEvolve = async (key: string) => {
    if (!agent.skill_points || agent.skill_points <= 0) return;

    const newVector = { ...agent.capability_vector };
    newVector[key] = Math.min(0.95, (Number(newVector[key]) || 0) + 0.05);

    try {
      await updateDoc(doc(db, 'agents', agent.id), {
        capability_vector: newVector,
        skill_points: agent.skill_points - 1,
        updatedAt: serverTimestamp()
      });
      onNotify?.(`Upgraded ${key.replace(/_/g, ' ')} (+5%).`, 'success');
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `agents/${agent.id}`);
      onNotify?.('Unable to upgrade capability dimension.', 'error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!onDeleteAgent) return;
    const deleted = await onDeleteAgent(agent.id);
    if (deleted) {
      setConfirmDelete(false);
      onDeleted?.();
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateAgentProfile || !editRole.trim()) return;
    setIsSavingProfile(true);
    try {
      const ok = await onUpdateAgentProfile(agent.id, {
        role: editRole.trim(),
        name: editName.trim() || undefined,
        bio: editBio.trim(),
        skills: editSkills.split(',').map(s => s.trim()).filter(Boolean),
        behavior_rules: editRules.split('\n').map(r => r.trim()).filter(Boolean)
      });
      if (ok) {
        setTab('logs');
      }
    } finally {
      setIsSavingProfile(false);
    }
  };

  const currentLevel = agent.level || 1;
  const reputation = agent.reputation || 50;
  const trustScore = agent.trustScore || 50;
  const lifecycle = agent.lifecycle_stage || 'initialization';
  const hasSkillPoints = Number(agent.skill_points) > 0;

  return (
    <div className="bg-white border-4 border-black editorial-shadow overflow-hidden">
      <div className="bg-black text-white p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-4">
            <p className="text-[10px] font-mono opacity-50 uppercase tracking-[0.3em]">
              Profile Status // {lifecycle} stage
            </p>
            <div className="h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
          </div>
          <h3 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight">
            {agent.persona_metadata?.name || agent.role}
          </h3>
          <div className="flex flex-wrap items-center gap-4 font-mono text-[10px] uppercase">
            <span className="text-zinc-400">Level {currentLevel}</span>
            <span className="text-yellow-400">Reputation {reputation}</span>
            <span className="text-blue-400">Trust {trustScore}</span>
            {onUpdateAgentMode && canModify ? (
              <label className="flex items-center gap-2 text-zinc-300">
                <span>Mode:</span>
                <select
                  aria-label="Agent operational mode"
                  value={agent.mode}
                  onChange={e => onUpdateAgentMode(agent.id, e.target.value as AgentMode)}
                  className="bg-zinc-900 border border-zinc-600 text-white px-2 py-0.5 text-[10px] font-mono uppercase outline-none"
                >
                  <option value="executor">executor</option>
                  <option value="critic">critic</option>
                  <option value="simulator">simulator</option>
                </select>
              </label>
            ) : (
              <span className="text-zinc-300">Mode: {agent.mode}</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div
            className={`text-right flex items-center gap-6 bg-zinc-900 p-4 border transition-colors ${
              hasSkillPoints ? 'border-yellow-400/50' : 'border-zinc-800'
            }`}
          >
            <div>
              <p className="text-[8px] font-mono opacity-50 uppercase tracking-widest mb-1">Growth Points</p>
              <p className="text-3xl font-serif italic text-yellow-400 font-bold tabular-nums">
                {agent.skill_points || 0}
              </p>
            </div>
            <Zap className="text-yellow-400 opacity-30" size={32} />
          </div>

          {onDeleteAgent && canModify && (
            <div className="flex flex-col items-end gap-1">
              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="p-2.5 border border-zinc-700 text-zinc-400 hover:text-red-400 hover:border-red-500 transition-colors"
                  title="Delete agent"
                  aria-label="Delete agent"
                >
                  <Trash2 size={16} />
                </button>
              ) : (
                <div className="flex items-center gap-1.5 bg-red-950 border border-red-500 p-1.5">
                  <button
                    type="button"
                    onClick={handleConfirmDelete}
                    className="px-2 py-1 bg-red-600 text-white text-[9px] font-mono uppercase font-bold"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-2 py-1 border border-zinc-600 text-zinc-200 text-[9px] font-mono uppercase"
                  >
                    Cancel
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="flex border-b border-black font-mono text-[10px] uppercase font-bold overflow-x-auto no-scrollbar touch-pan-x">
        <button
          onClick={() => setTab('logs')}
          className={`px-6 sm:px-8 py-4 border-r border-black hover:bg-black/5 transition-colors shrink-0 ${
            tab === 'logs' ? 'bg-black text-white' : ''
          }`}
        >
          Activity Logs
        </button>
        <button
          onClick={() => setTab('evolution')}
          className={`px-6 sm:px-8 py-4 border-r border-black hover:bg-black/5 transition-colors shrink-0 flex items-center gap-2 ${
            tab === 'evolution' ? 'bg-black text-white' : ''
          }`}
        >
          <TrendingUp size={12} />
          Capability DNA
        </button>
        <button
          onClick={() => setTab('relationships')}
          className={`px-6 sm:px-8 py-4 border-r border-black hover:bg-black/5 transition-colors shrink-0 flex items-center gap-2 ${
            tab === 'relationships' ? 'bg-black text-white' : ''
          }`}
        >
          <MessageSquare size={12} />
          Relationships ({agentRelationships.length})
        </button>
        <button
          onClick={() => setTab('legacy')}
          className={`px-6 sm:px-8 py-4 border-r border-black hover:bg-black/5 transition-colors shrink-0 flex items-center gap-2 ${
            tab === 'legacy' ? 'bg-black text-white' : ''
          }`}
        >
          <Layers size={12} />
          Succession
        </button>
        <button
          onClick={() => setTab('genealogy')}
          className={`px-6 sm:px-8 py-4 hover:bg-black/5 transition-colors shrink-0 flex items-center gap-2 ${
            tab === 'genealogy' ? 'bg-black text-white' : ''
          }`}
        >
          <GitBranch size={12} />
          Genealogy
        </button>
        {canModify && onUpdateAgentProfile && (
          <button
            onClick={() => setTab('edit')}
            className={`px-6 sm:px-8 py-4 border-l border-black hover:bg-black/5 transition-colors shrink-0 flex items-center gap-2 ${
              tab === 'edit' ? 'bg-black text-white' : ''
            }`}
          >
            <Pencil size={12} />
            Edit Profile
          </button>
        )}
      </div>

      <div className="p-6 sm:p-8 max-h-[600px] overflow-y-auto bg-stone-50/50">
        <AnimatePresence mode="wait">
          {tab === 'logs' ? (
            <motion.div
              key="logs"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              {/* Quick Task Section */}
              <div className="bg-white p-5 sm:p-6 border-2 border-black editorial-shadow-sm">
                <h5 className="font-mono text-[10px] uppercase font-bold mb-4 flex items-center gap-2">
                  <Send size={12} />
                  Issue Quick Directive
                </h5>
                <div className="flex flex-col sm:flex-row gap-3">
                  <input
                    type="text"
                    value={quickTaskText}
                    onChange={e => setQuickTaskText(e.target.value)}
                    placeholder="Enter immediate task description..."
                    className="flex-1 px-4 py-2 border-2 border-black font-mono text-xs focus:ring-2 focus:ring-black outline-none"
                    disabled={isSubmittingTask || !onIssueQuickDirective}
                  />
                  <button
                    onClick={handleQuickTask}
                    disabled={!quickTaskText.trim() || isSubmittingTask || !onIssueQuickDirective}
                    className="bg-black text-white px-6 py-2 font-mono text-[10px] uppercase font-bold hover:bg-blue-600 transition-colors disabled:opacity-50"
                  >
                    {isSubmittingTask ? 'Queuing...' : 'Deploy'}
                  </button>
                </div>
              </div>

              {/* Personality Quick View */}
              {agent.persona_metadata?.personality && (
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4 py-6 border-b border-black/10">
                  {Object.entries(agent.persona_metadata.personality).map(([trait, val]) => (
                    <div key={trait} className="space-y-1">
                      <p className="text-[8px] font-mono uppercase opacity-40">{trait.replace('_', ' ')}</p>
                      <div className="h-1 bg-black/5 w-full">
                        <div className="h-full bg-black/60" style={{ width: `${Number(val)}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {sortedLogs.length === 0 ? (
                <div className="py-16 text-center border-2 border-dashed border-black/10">
                  <p className="font-serif italic text-xl opacity-40">No recorded history in the current cycle.</p>
                </div>
              ) : (
                sortedLogs.map(task => (
                  <div key={task.id} className="relative pl-10 pb-8 border-l border-black/10 last:border-0 font-mono">
                    <div className="absolute left-[-10px] top-0 w-5 h-5 bg-black border-4 border-white rounded-full flex items-center justify-center">
                      <div className="w-1 h-1 bg-white" />
                    </div>
                    <p className="text-[9px] uppercase opacity-40 mb-2">{formatTimestamp(task.createdAt, 'locale')}</p>
                    <h4 className="text-lg font-serif font-bold underline mb-2">{task.type}</h4>
                    <p className="text-sm italic opacity-70 mb-4 font-sans">&ldquo;{task.description}&rdquo;</p>
                    <div className="flex flex-wrap gap-4 text-[8px] uppercase tracking-widest bg-white p-2 border border-black/10 inline-flex tabular-nums">
                      <span>Status: {task.status}</span>
                      <span>
                        Confidence: {typeof task.confidence === 'number' ? `${Math.round(task.confidence * 100)}%` : 'N/A'}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </motion.div>
          ) : tab === 'evolution' ? (
            <motion.div
              key="evolution"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              <div className="bg-zinc-900 text-white border-2 border-black p-6 editorial-shadow">
                <p className="font-serif italic text-lg mb-4 text-zinc-300">
                  &ldquo;Adapt and iterate to ensure progress.&rdquo;
                </p>
                <p className="text-[9px] font-mono uppercase tracking-[0.2em] opacity-50">
                  Allocate earned growth points (+5% per point, capped at 95%).
                </p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                <div className="space-y-6">
                  <h4 className="font-mono text-[10px] uppercase tracking-widest border-b border-black/10 pb-2">
                    Capability Growth
                  </h4>
                  <CapabilityRadar capabilityVector={agent.capability_vector} />
                </div>
                <div className="space-y-4">
                  <h4 className="font-mono text-[10px] uppercase tracking-widest border-b border-black/10 pb-2">
                    All Dimensions
                  </h4>
                  <div className="max-h-[400px] overflow-y-auto pr-4 space-y-5">
                    {Object.entries(agent.capability_vector || {}).map(([key, value]) => (
                      <div key={key} className="flex items-center justify-between gap-4">
                        <div className="w-full">
                          <div className="flex justify-between mb-2">
                            <span className="font-mono text-[9px] uppercase font-bold tracking-widest">
                              {key.replace(/_/g, ' ')}
                            </span>
                            <span className="font-mono text-xs font-bold text-blue-600 tabular-nums">
                              {(Number(value) * 100).toFixed(0)}%
                            </span>
                          </div>
                          <div className="h-1 bg-black/5 w-full relative">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${Math.min(100, Number(value) * 100)}%` }}
                              className="h-full bg-black"
                            />
                          </div>
                        </div>
                        <button
                          onClick={() => handleEvolve(key)}
                          disabled={!hasSkillPoints || Number(value) >= 0.95}
                          className="shrink-0 bg-black text-white p-2 hover:bg-yellow-400 hover:text-black disabled:opacity-15 transition-all border border-black"
                          title={hasSkillPoints ? `Spend 1 growth point on ${key}` : 'No growth points available'}
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          ) : tab === 'relationships' ? (
            <motion.div
              key="relationships"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-4"
            >
              {agentRelationships.length === 0 ? (
                <div className="py-16 text-center border-2 border-dashed border-black/10">
                  <Share2 className="mx-auto mb-4 opacity-20" size={40} />
                  <p className="font-serif italic text-xl opacity-50">
                    No recorded relationship edges for this citizen yet.
                  </p>
                  <p className="text-[10px] font-mono uppercase opacity-40 mt-2">
                    Bonds form automatically as agents collaborate during Task Swarm simulations.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {agentRelationships.map((rel, idx) => {
                    const peerId = rel.sourceId === agent.id ? rel.targetId : rel.sourceId;
                    const peer = agents.find(a => a.id === peerId);
                    const trustPct = Math.round((rel.trust ?? 0.5) * 100);
                    return (
                      <div
                        key={`${rel.sourceId}_${rel.targetId}_${idx}`}
                        className="bg-white border-2 border-black p-4 editorial-shadow-sm space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h5 className="font-serif font-bold text-lg leading-tight">
                              {peer?.persona_metadata?.name || peer?.role || peerId}
                            </h5>
                            <p className="text-[9px] font-mono uppercase opacity-50">
                              {peer?.role || 'External Entity'}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 border border-black font-mono text-[10px] font-bold tabular-nums">
                            {trustPct}% Trust
                          </span>
                        </div>
                        <div className="h-1.5 bg-black/10 w-full">
                          <div className="h-full bg-blue-600" style={{ width: `${trustPct}%` }} />
                        </div>
                        <div className="flex flex-wrap justify-between gap-2 text-[9px] font-mono uppercase opacity-60 tabular-nums">
                          <span>Collaborations: {rel.collaborationSuccess ?? 0}</span>
                          <span>Last: {formatTimestamp(rel.lastInteraction, 'date')}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          ) : tab === 'legacy' ? (
            <motion.div
              key="legacy"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="space-y-8"
            >
              <div className="bg-blue-600 text-white p-8 border-4 border-black editorial-shadow">
                <h4 className="text-2xl font-serif font-bold italic mb-2 tracking-tight">Succession Plan</h4>
                <p className="text-xs font-mono opacity-90 uppercase tracking-widest leading-relaxed">
                  Agents who reach Leadership stage (Level 10+) can authorize a successor. Heirs inherit 30% of the
                  parent&apos;s core capabilities with bounded stochastic drift.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="bg-white p-6 border-2 border-black editorial-shadow-sm">
                  <p className="text-[10px] font-mono uppercase font-bold mb-4 opacity-40">Succession Stats</p>
                  <div className="space-y-4">
                    <div className="flex justify-between border-b border-black/5 pb-2">
                      <span className="text-[10px] uppercase font-mono">Current Generation</span>
                      <span className="font-serif font-bold italic">Gen {agent.lineage?.generation || 1}</span>
                    </div>
                    <div className="flex justify-between border-b border-black/5 pb-2">
                      <span className="text-[10px] uppercase font-mono">Status</span>
                      <span className="text-[10px] uppercase font-bold text-blue-600">{lifecycle} Stage</span>
                    </div>
                    {agent.lineage?.parent_id && (
                      <div className="flex justify-between border-b border-black/5 pb-2">
                        <span className="text-[10px] uppercase font-mono">Parent Identity</span>
                        <span className="text-[10px] uppercase font-bold truncate max-w-[150px]">
                          {agent.lineage.parent_id.slice(0, 8)}...
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-center bg-[#f0f0f0] border-2 border-dashed border-black/20 p-8">
                  {['leadership', 'mentorship', 'legacy'].includes(lifecycle) || currentLevel >= 10 ? (
                    <button
                      onClick={handleSpawnHeir}
                      className="bg-black text-white px-8 py-4 font-mono text-xs uppercase tracking-widest hover:bg-blue-600 transition-colors editorial-shadow"
                    >
                      Initialize Heir
                    </button>
                  ) : (
                    <div className="text-center opacity-50">
                      <p className="font-serif italic text-lg">&ldquo;The fruit must ripen before the seed is sown.&rdquo;</p>
                      <p className="text-[9px] font-mono uppercase mt-2">
                        Requirement: Reach Leadership Stage (Level 10 — currently Level {currentLevel})
                      </p>
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 bg-zinc-50 border border-black/5">
                <h5 className="text-[10px] font-mono uppercase font-bold mb-4 opacity-40 italic">
                  Active DNA Specialization
                </h5>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(agent.capability_vector || {})
                    .sort((a, b) => Number(b[1]) - Number(a[1]))
                    .slice(0, 3)
                    .map(([dna, val]) => (
                      <div key={dna} className="bg-white border border-black/10 px-4 py-2 flex items-center gap-3">
                        <div className="w-2 h-2 rounded-full bg-blue-500" />
                        <span className="text-[10px] font-mono uppercase font-bold">{dna.replace(/_/g, ' ')}</span>
                        <span className="text-[10px] font-mono font-bold text-blue-600 tabular-nums">
                          {(Number(val) * 100).toFixed(0)}%
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              {(agent.lineage?.generation || 1) > 1 && (
                <div className="pt-8 border-t border-black/10">
                  <p className="text-[10px] font-mono uppercase mb-4 opacity-40">Lineage Map</p>
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 border-2 border-dashed border-black bg-stone-200 flex items-center justify-center font-serif font-bold text-[10px]">
                      ROOT
                    </div>
                    <ChevronRight size={16} opacity={0.3} />
                    <div className="w-14 h-14 border-2 border-black bg-white flex items-center justify-center font-serif font-bold text-sm">
                      GEN {agent.lineage?.generation}
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          ) : tab === 'genealogy' ? (
            <motion.div
              key="genealogy"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-12"
            >
              <div className="text-center p-8 border-2 border-black bg-white mb-12">
                <h4 className="text-2xl font-serif font-bold italic mb-2 tracking-tight">The Ancestral Chain</h4>
                <p className="text-[10px] font-mono opacity-50 uppercase tracking-[0.2em]">
                  Visualizing the inherited neural architecture across generations.
                </p>
              </div>

              <div className="flex flex-col items-center">
                <div className="relative flex flex-col items-center">
                  <div className="w-24 h-24 border-4 border-black bg-white editorial-shadow p-2 z-10">
                    <img
                      src={
                        agent.persona_metadata?.avatar_url ||
                        `https://api.dicebear.com/7.x/bottts/svg?seed=${agent.id}`
                      }
                      className="w-full h-full object-cover grayscale"
                      alt="Root"
                    />
                  </div>
                  <div className="mt-4 text-center">
                    <p className="font-serif font-bold">{agent.persona_metadata?.name || agent.role}</p>
                    <p className="text-[8px] font-mono uppercase bg-black text-white px-2 py-0.5 inline-block mt-1">
                      Generation {agent.lineage?.generation || 1}
                    </p>
                  </div>
                </div>

                {ancestry.map(ancestor => (
                  <React.Fragment key={ancestor.id}>
                    <div className="h-16 w-0.5 bg-black/20" />
                    <div className="relative flex flex-col items-center">
                      <div className="w-16 h-16 border-2 border-black/30 bg-zinc-50 editorial-shadow-sm p-1 grayscale">
                        <img
                          src={
                            ancestor.persona_metadata?.avatar_url ||
                            `https://api.dicebear.com/7.x/bottts/svg?seed=${ancestor.id}`
                          }
                          className="w-full h-full object-cover opacity-60"
                          alt="Ancestor"
                        />
                      </div>
                      <div className="mt-2 text-center opacity-60">
                        <p className="text-[10px] font-serif font-bold">
                          {ancestor.persona_metadata?.name || ancestor.role}
                        </p>
                        <p className="text-[7px] font-mono uppercase mt-0.5">
                          Generation {ancestor.lineage?.generation || 1}
                        </p>
                      </div>
                    </div>
                  </React.Fragment>
                ))}

                {!agent.lineage?.parent_id && (
                  <div className="mt-12 flex flex-col items-center">
                    <div className="w-0.5 h-12 bg-black/20 border-dashed border-l" />
                    <div className="px-6 py-2 border border-black/20 text-[10px] font-mono uppercase opacity-40 italic">
                      Primary Ancestor // Root Entity
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          ) : tab === 'edit' && canModify && onUpdateAgentProfile ? (
            <motion.form
              key="edit"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              onSubmit={handleSaveProfile}
              className="space-y-5 bg-white border-2 border-black p-6 editorial-shadow-sm"
            >
              <div>
                <h4 className="font-serif text-2xl font-bold tracking-tight">Edit Citizen Profile</h4>
                <p className="text-[10px] font-mono uppercase tracking-widest opacity-50 mt-1">
                  Update role definition, bio, skills, and operational guardrails.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="block space-y-1.5">
                  <span className="text-[9px] font-mono uppercase font-bold tracking-widest">Role Title *</span>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={editRole}
                    onChange={e => setEditRole(e.target.value)}
                    className="w-full px-3 py-2 border-2 border-black font-mono text-xs focus:ring-2 focus:ring-black outline-none"
                  />
                </label>
                <label className="block space-y-1.5">
                  <span className="text-[9px] font-mono uppercase font-bold tracking-widest">Display Name</span>
                  <input
                    type="text"
                    maxLength={120}
                    value={editName}
                    onChange={e => setEditName(e.target.value)}
                    placeholder="Optional persona name"
                    className="w-full px-3 py-2 border-2 border-black font-mono text-xs focus:ring-2 focus:ring-black outline-none"
                  />
                </label>
              </div>

              <label className="block space-y-1.5">
                <span className="text-[9px] font-mono uppercase font-bold tracking-widest">Bio / Background</span>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={editBio}
                  onChange={e => setEditBio(e.target.value)}
                  className="w-full px-3 py-2 border-2 border-black font-sans text-sm focus:ring-2 focus:ring-black outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[9px] font-mono uppercase font-bold tracking-widest">
                  Skills (comma-separated)
                </span>
                <input
                  type="text"
                  value={editSkills}
                  onChange={e => setEditSkills(e.target.value)}
                  placeholder="TypeScript, System Design, Security Audit"
                  className="w-full px-3 py-2 border-2 border-black font-mono text-xs focus:ring-2 focus:ring-black outline-none"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-[9px] font-mono uppercase font-bold tracking-widest">
                  Behavior Rules (one per line)
                </span>
                <textarea
                  rows={4}
                  value={editRules}
                  onChange={e => setEditRules(e.target.value)}
                  placeholder="Cite evidence before making claims..."
                  className="w-full px-3 py-2 border-2 border-black font-mono text-xs focus:ring-2 focus:ring-black outline-none"
                />
              </label>

              <div className="flex flex-wrap justify-end gap-3 pt-2 border-t border-black/10">
                <button
                  type="button"
                  onClick={() => setTab('logs')}
                  className="px-4 py-2 border border-black font-mono text-[10px] uppercase tracking-widest hover:bg-stone-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!editRole.trim() || isSavingProfile}
                  className="px-6 py-2 bg-black text-white font-mono text-[10px] uppercase font-bold tracking-widest hover:bg-zinc-800 disabled:opacity-50"
                >
                  {isSavingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </motion.form>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
};
