import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  onSnapshot,
  addDoc,
  query,
  orderBy,
  where,
  doc,
  getDoc,
  collectionGroup,
  runTransaction,
  updateDoc,
  setDoc,
  deleteDoc,
  serverTimestamp
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { computeCapabilityDeltas } from '../lib/capabilityEngine';
import { simulateBond, exchangeKnowledge, applyInfluence, applyEnvironmentalModifiers } from '../lib/socialDynamics';
import { canDelegate, selectDelegationPeer, createDelegatedSubtask } from '../lib/delegationEngine';
import { PREDEFINED_INSTITUTIONS, applyInstitutionalBuffs } from '../lib/institutionEngine';
import { conductTaskAuction, calculateMarketDividend, DEFAULT_INITIAL_TOKENS } from '../lib/marketBiddingEngine';
import { hasWorkspacePermission, createWorkspaceInvite } from '../lib/workspaceEngine';
import { toTimestampMs } from '../lib/utils';
import type {
  SwarmJob,
  SwarmTask,
  EntityRelationship,
  AgentCard,
  AgentMode,
  SwarmEnvironment,
  Institution,
  Workspace,
  WorkspaceCollaborator,
  WorkspaceRole
} from '../types';
import type { ToastType } from '../components/ToastBanner';

type NotifyFn = (message: string, type?: ToastType) => void;

export function useSwarmManager(
  user: { uid: string; email?: string | null } | null,
  agents: AgentCard[],
  getLifecycleStage: (level: number, stage: string) => string,
  setLegacyAgent: (agent: AgentCard) => void,
  onNotify?: NotifyFn
) {
  const [jobs, setJobs] = useState<SwarmJob[]>([]);
  const [activeJob, setActiveJob] = useState<SwarmJob | null>(null);
  const [tasks, setTasks] = useState<SwarmTask[]>([]);
  const [allTasks, setAllTasks] = useState<SwarmTask[]>([]);
  const [allRelationships, setAllRelationships] = useState<EntityRelationship[]>([]);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [currentWorkspace, setCurrentWorkspace] = useState<Workspace | null>(null);
  const [collaborators, setCollaborators] = useState<WorkspaceCollaborator[]>([]);
  const [simulatedRole, setSimulatedRole] = useState<WorkspaceRole>('admin');
  const [currentEnvironment, setCurrentEnvironment] = useState<SwarmEnvironment>({
    condition: 'innovation_phase',
    intensity: 0.5,
    resources: 0.8,
    activeObstacles: []
  });

  const notify = useCallback(
    (message: string, type: ToastType = 'info') => {
      onNotify?.(message, type);
    },
    [onNotify]
  );

  // Synchronize Institutions (seed canonical guilds if collection is empty)
  useEffect(() => {
    if (!user) return;
    const unsubInst = onSnapshot(collection(db, 'institutions'), async (snapshot) => {
      if (snapshot.empty) {
        for (const inst of PREDEFINED_INSTITUTIONS) {
          await setDoc(doc(db, 'institutions', inst.id), {
            ...inst,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          }).catch(() => {});
        }
      } else {
        setInstitutions(snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Institution)));
      }
    });
    return () => unsubInst();
  }, [user]);

  // Synchronize Workspace and Collaborators
  useEffect(() => {
    if (!user) return;
    const wsRef = doc(db, 'workspaces', `ws_${user.uid}`);
    const unsubWs = onSnapshot(wsRef, async (snap) => {
      if (!snap.exists()) {
        const initialWs: Workspace = {
          id: `ws_${user.uid}`,
          name: 'Civitas Primary Swarm',
          ownerId: user.uid,
          ownerEmail: user.email || 'operator@civitas.ai',
          collaborators: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        };
        await setDoc(wsRef, initialWs).catch(() => {});
        setCurrentWorkspace(initialWs);
        setCollaborators([]);
      } else {
        const data = snap.data() as Workspace;
        setCurrentWorkspace({ ...data, id: snap.id });
        setCollaborators(data.collaborators || []);
      }
    });
    return () => unsubWs();
  }, [user]);

  // Listen to Jobs
  useEffect(() => {
    if (!user) return;
    const qJobs = query(
      collection(db, 'jobs'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );
    const unsubJobs = onSnapshot(qJobs, (snapshot) => {
      const list = snapshot.docs.map(d => ({ ...d.data(), id: d.id } as SwarmJob));
      setJobs(list);
      // Keep activeJob synchronized with live Firestore updates (e.g., completed / failed)
      setActiveJob(prev => {
        if (!prev?.id) return prev;
        const fresh = list.find(j => j.id === prev.id);
        return fresh ? fresh : prev;
      });
    });
    return () => unsubJobs();
  }, [user]);

  // Social Interaction Loop
  const runSocialLoop = useCallback(async () => {
    if (!user || agents.length < 2) return;

    const idx1 = Math.floor(Math.random() * agents.length);
    let idx2 = Math.floor(Math.random() * agents.length);
    while (idx1 === idx2) idx2 = Math.floor(Math.random() * agents.length);

    const a1 = applyEnvironmentalModifiers(agents[idx1], currentEnvironment);
    const a2 = applyEnvironmentalModifiers(agents[idx2], currentEnvironment);

    const bond = simulateBond(a1, a2, currentEnvironment);
    if (bond) {
      const relId = [a1.id, a2.id].sort().join('_');
      const relRef = doc(db, 'relationships', relId);

      await setDoc(
        relRef,
        {
          sourceId: a1.id,
          targetId: a2.id,
          trust: bond.strength,
          type: bond.type,
          userId: user.uid,
          lastInteraction: serverTimestamp(),
          createdAt: serverTimestamp()
        },
        { merge: true }
      ).catch(() => {});
    }

    const knowledge = exchangeKnowledge(a1, a2, currentEnvironment);
    if (knowledge?.targetUpdate) {
      await updateDoc(doc(db, 'agents', a2.id), {
        skills: [...(agents[idx2].skills || []), knowledge.targetUpdate].slice(-10),
        updatedAt: serverTimestamp()
      }).catch(() => {});
    }

    const influence = applyInfluence(a1, a2, currentEnvironment);
    if (influence && agents[idx2].persona_metadata) {
      await updateDoc(doc(db, 'agents', a2.id), {
        'persona_metadata.tech_proficiency': Math.max(
          0,
          Math.min(100, agents[idx2].persona_metadata!.tech_proficiency + influence.tech_nudge)
        ),
        updatedAt: serverTimestamp()
      }).catch(() => {});
    }

    // Mathematical Trust Erosion & Temporal Decay Model
    // Idle relationship bonds decay toward 0.5 baseline over inactive cycles, bounded within [0.10, 0.90]
    const now = Date.now();
    for (const rel of allRelationships) {
      const lastTime = toTimestampMs(rel.lastInteraction);
      if (lastTime > 0 && now - lastTime > 45000) {
        const currentTrust = rel.trust ?? 0.5;
        const decayedTrust = Math.max(0.1, Math.min(0.9, currentTrust + (0.5 - currentTrust) * 0.03));
        if (Math.abs(decayedTrust - currentTrust) >= 0.005) {
          const relId = [rel.sourceId, rel.targetId].sort().join('_');
          await updateDoc(doc(db, 'relationships', relId), {
            trust: Number(decayedTrust.toFixed(4)),
            updatedAt: serverTimestamp()
          }).catch(() => {});
        }
      }
    }
  }, [user, agents, currentEnvironment, allRelationships]);

  useEffect(() => {
    const interval = setInterval(runSocialLoop, 30000);
    return () => clearInterval(interval);
  }, [runSocialLoop]);

  // Listen to Relationships (tenant-scoped by userId)
  useEffect(() => {
    if (!user) return;
    const qRels = query(collection(db, 'relationships'), where('userId', '==', user.uid));
    const unsubRels = onSnapshot(qRels, (snap) => {
      setAllRelationships(snap.docs.map(d => d.data() as EntityRelationship));
    });
    return () => unsubRels();
  }, [user]);

  // Listen to all Tasks (Global Stats)
  useEffect(() => {
    if (!user) return;
    const qAllTasks = query(collectionGroup(db, 'tasks'), where('userId', '==', user.uid));
    const unsubAllTasks = onSnapshot(qAllTasks, (snap) => {
      setAllTasks(snap.docs.map(d => ({ ...d.data(), id: d.id } as SwarmTask)));
    });
    return () => unsubAllTasks();
  }, [user]);

  // Listen to active job tasks
  useEffect(() => {
    if (!activeJob?.id) {
      setTasks([]);
      return;
    }
    const qTasks = query(collection(db, 'jobs', activeJob.id, 'tasks'), orderBy('createdAt', 'asc'));
    const unsubTasks = onSnapshot(qTasks, (snapshot) => {
      setTasks(snapshot.docs.map(d => ({ ...d.data(), id: d.id } as SwarmTask)));
    });
    return () => unsubTasks();
  }, [activeJob?.id]);

  const handleStartJob = async (goal: string, selectedAgentIds: string[], autoExecute = true) => {
    if (!user) return;

    if (!hasWorkspacePermission(simulatedRole, 'orchestrate')) {
      notify(
        `Access restricted: '${simulatedRole}' cannot initiate swarm jobs. Switch to 'contributor' or 'admin' in Team & Roles.`,
        'warning'
      );
      return;
    }

    const trimmedGoal = goal.trim();
    if (!trimmedGoal) {
      notify('Please enter a simulation goal before launching.', 'warning');
      return;
    }

    const jobData: Partial<SwarmJob> = {
      goal: trimmedGoal,
      teamId: 'custom',
      status: 'planning',
      max_iterations: 3,
      current_iteration: 1,
      createdAt: serverTimestamp() as unknown as string,
      updatedAt: serverTimestamp() as unknown as string,
      userId: user.uid
    };

    let jobDoc;
    try {
      jobDoc = await addDoc(collection(db, 'jobs'), jobData);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'jobs');
      notify('Failed to create job record in Firestore.', 'error');
      return;
    }

    const jobId = jobDoc.id;
    const optimisticJob: SwarmJob = {
      ...(jobData as SwarmJob),
      id: jobId,
      status: 'planning',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setActiveJob(optimisticJob);

    try {
      const selectedAgents = agents.filter(a => selectedAgentIds.includes(a.id));
      const res = await fetch('/api/swarm/decompose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ goal: trimmedGoal, team: selectedAgents })
      });

      const payload = await res.json().catch(() => null);
      if (!res.ok || !Array.isArray(payload) || payload.length === 0) {
        const reason =
          (payload && typeof payload === 'object' && 'error' in payload && String(payload.error)) ||
          'Decomposition returned no tasks.';
        await updateDoc(doc(db, 'jobs', jobId), {
          status: 'failed',
          updatedAt: serverTimestamp()
        }).catch(() => {});
        setActiveJob(prev => (prev?.id === jobId ? { ...prev, status: 'failed' } : prev));
        notify(`Decomposition failed: ${reason}`, 'error');
        return;
      }

      const validAgentIdSet = new Set(selectedAgentIds);
      const taskCollection = collection(db, 'jobs', jobId, 'tasks');

      // Pre-allocate Firestore document IDs so dependency references remap cleanly
      const prepared = payload.map((raw: Record<string, unknown>, idx: number) => {
        const ref = doc(taskCollection);
        const logicalId = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : `task_${idx + 1}`;
        return { ref, logicalId, raw };
      });
      const idMap = new Map<string, string>(prepared.map(p => [p.logicalId, p.ref.id]));

      for (const { ref, raw } of prepared) {
        const rawDeps = Array.isArray(raw.dependencies) ? raw.dependencies : [];
        const remappedDeps = rawDeps
          .map(dep => (typeof dep === 'string' ? idMap.get(dep) : undefined))
          .filter((depId): depId is string => Boolean(depId) && depId !== ref.id);

        const rawAssigned = Array.isArray(raw.assigned_agents) ? raw.assigned_agents : [];
        const assignedAgents = rawAssigned
          .filter((aid): aid is string => typeof aid === 'string' && validAgentIdSet.has(aid));

        await setDoc(ref, {
          description: typeof raw.description === 'string' ? raw.description : 'Execute assigned swarm objective.',
          type: typeof raw.type === 'string' ? raw.type : 'Analysis',
          routing_tags: Array.isArray(raw.routing_tags) ? raw.routing_tags.map(String) : [],
          dependencies: remappedDeps,
          assigned_agents: assignedAgents.length > 0 ? assignedAgents : selectedAgentIds.slice(0, 1),
          input: {},
          jobId,
          userId: user.uid,
          status: 'pending',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }

      if (autoExecute) {
        await updateDoc(doc(db, 'jobs', jobId), {
          status: 'executing',
          updatedAt: serverTimestamp()
        });
        setActiveJob(prev => (prev?.id === jobId ? { ...prev, status: 'executing' } : prev));
        notify(`Launched ${prepared.length} tasks and started execution.`, 'success');
      } else {
        notify(`Decomposed into ${prepared.length} tasks. Review and click Start Execution.`, 'success');
      }
    } catch (e) {
      console.error('Failed to decompose:', e);
      await updateDoc(doc(db, 'jobs', jobId), {
        status: 'failed',
        updatedAt: serverTimestamp()
      }).catch(() => {});
      setActiveJob(prev => (prev?.id === jobId ? { ...prev, status: 'failed' } : prev));
      notify('Unable to reach decomposition service. Job marked as failed.', 'error');
    }
  };

  const handleExecuteJob = async (jobId?: string) => {
    const targetId = jobId || activeJob?.id;
    if (!user || !targetId) return;
    if (!hasWorkspacePermission(simulatedRole, 'orchestrate')) {
      notify(`Access restricted: '${simulatedRole}' cannot execute swarm jobs.`, 'warning');
      return;
    }

    try {
      await updateDoc(doc(db, 'jobs', targetId), {
        status: 'executing',
        updatedAt: serverTimestamp()
      });
      setActiveJob(prev => (prev?.id === targetId ? { ...prev, status: 'executing' } : prev));
      notify('Swarm execution started.', 'info');
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `jobs/${targetId}`);
      notify('Failed to start job execution.', 'error');
    }
  };

  const handleCancelJob = async (jobId?: string) => {
    const targetId = jobId || activeJob?.id;
    if (!user || !targetId) return;
    if (!hasWorkspacePermission(simulatedRole, 'orchestrate')) {
      notify(`Access restricted: '${simulatedRole}' cannot cancel swarm jobs.`, 'warning');
      return;
    }

    try {
      await updateDoc(doc(db, 'jobs', targetId), {
        status: 'failed',
        updatedAt: serverTimestamp()
      });
      // Mark any currently spinning tasks as failed so UI stops pulsing
      const stuckTasks = tasks.filter(t => t.status === 'in_progress');
      for (const st of stuckTasks) {
        await updateDoc(doc(db, 'jobs', targetId, 'tasks', st.id), {
          status: 'failed',
          output: {
            content: st.output?.content || 'Cancelled by operator before completion.',
            error: 'Cancelled by operator.'
          },
          updatedAt: serverTimestamp()
        }).catch(() => {});
      }
      setActiveJob(prev => (prev?.id === targetId ? { ...prev, status: 'failed' } : prev));
      notify('Simulation run stopped.', 'warning');
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `jobs/${targetId}`);
      notify('Failed to cancel simulation run.', 'error');
    }
  };

  const handleRetryTask = async (taskId: string) => {
    if (!user || !activeJob?.id) return;
    if (!hasWorkspacePermission(simulatedRole, 'orchestrate')) {
      notify(`Access restricted: '${simulatedRole}' cannot retry tasks.`, 'warning');
      return;
    }
    try {
      await updateDoc(doc(db, 'jobs', activeJob.id, 'tasks', taskId), {
        status: 'pending',
        updatedAt: serverTimestamp()
      });
      if (activeJob.status === 'failed' || activeJob.status === 'completed') {
        await updateDoc(doc(db, 'jobs', activeJob.id), {
          status: 'executing',
          updatedAt: serverTimestamp()
        });
        setActiveJob(prev => (prev ? { ...prev, status: 'executing' } : prev));
      }
      notify('Task queued for retry.', 'info');
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `jobs/${activeJob.id}/tasks/${taskId}`);
      notify('Failed to requeue task.', 'error');
    }
  };

  const handleIssueQuickDirective = async (agentId: string, description: string): Promise<boolean> => {
    if (!user) return false;
    if (!hasWorkspacePermission(simulatedRole, 'orchestrate')) {
      notify(`Access restricted: '${simulatedRole}' cannot issue directives.`, 'warning');
      return false;
    }
    const trimmed = description.trim();
    if (!trimmed) return false;

    try {
      const jobDoc = await addDoc(collection(db, 'jobs'), {
        goal: `Quick Directive: ${trimmed.slice(0, 120)}`,
        teamId: 'direct',
        status: 'executing',
        max_iterations: 1,
        current_iteration: 1,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        userId: user.uid
      });
      await addDoc(collection(db, 'jobs', jobDoc.id, 'tasks'), {
        description: trimmed,
        type: 'Quick Directive',
        assigned_agents: [agentId],
        status: 'pending',
        jobId: jobDoc.id,
        dependencies: [],
        input: {},
        routing_tags: ['direct'],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        userId: user.uid
      });
      setActiveJob({
        id: jobDoc.id,
        goal: `Quick Directive: ${trimmed.slice(0, 120)}`,
        teamId: 'direct',
        status: 'executing',
        userId: user.uid,
        max_iterations: 1,
        current_iteration: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      });
      notify('Quick Directive queued for execution in Task Swarm.', 'success');
      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'jobs');
      notify('Failed to issue quick directive.', 'error');
      return false;
    }
  };

  const handleUpdateAgentMode = async (agentId: string, mode: AgentMode) => {
    if (!user) return;
    if (!hasWorkspacePermission(simulatedRole, 'orchestrate')) {
      notify(`Access restricted: '${simulatedRole}' cannot modify agent mode.`, 'warning');
      return;
    }
    try {
      await updateDoc(doc(db, 'agents', agentId), {
        mode,
        updatedAt: serverTimestamp()
      });
      notify(`Agent mode updated to ${mode.toUpperCase()}.`, 'success');
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `agents/${agentId}`);
      notify('Could not update agent mode. You can only edit agents you own.', 'error');
    }
  };

  const handleDeleteAgent = async (agentId: string): Promise<boolean> => {
    if (!user) return false;
    if (!hasWorkspacePermission(simulatedRole, 'manage_members')) {
      notify(`Access restricted: only 'admin' can delete agents.`, 'warning');
      return false;
    }
    try {
      await deleteDoc(doc(db, 'agents', agentId));
      notify('Agent removed from registry.', 'success');
      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.DELETE, `agents/${agentId}`);
      notify('Could not delete agent. Only the agent owner can delete it.', 'error');
      return false;
    }
  };

  const handleUpdateAgentProfile = async (
    agentId: string,
    patch: {
      role: string;
      name?: string;
      bio?: string;
      skills: string[];
      behavior_rules: string[];
    }
  ): Promise<boolean> => {
    if (!user) return false;
    if (!hasWorkspacePermission(simulatedRole, 'orchestrate')) {
      notify(`Access restricted: '${simulatedRole}' cannot edit agent profiles.`, 'warning');
      return false;
    }
    const trimmedRole = patch.role.trim().slice(0, 200);
    if (!trimmedRole) {
      notify('Role title is required.', 'warning');
      return false;
    }
    const existingAgent = agents.find(a => a.id === agentId);
    const cleanedSkills = patch.skills.map(s => s.trim()).filter(Boolean).slice(0, 100);
    const cleanedRules = patch.behavior_rules.map(r => r.trim()).filter(Boolean).slice(0, 40);

    try {
      const updates: Record<string, any> = {
        role: trimmedRole,
        skills: cleanedSkills,
        behavior_rules: cleanedRules,
        updatedAt: serverTimestamp()
      };
      if (existingAgent?.persona_metadata || patch.name || patch.bio) {
        updates.persona_metadata = {
          ...(existingAgent?.persona_metadata || {
            age: 30,
            occupation: trimmedRole,
            motivations: [],
            pain_points: [],
            tech_proficiency: 70,
            personality: { openness: 60, conscientiousness: 60, risk_tolerance: 50 }
          }),
          name: (patch.name ?? existingAgent?.persona_metadata?.name ?? trimmedRole).trim().slice(0, 120),
          bio: (patch.bio ?? existingAgent?.persona_metadata?.bio ?? '').trim().slice(0, 2000)
        };
      }
      await updateDoc(doc(db, 'agents', agentId), updates);
      notify(`Updated profile for ${patch.name?.trim() || trimmedRole}.`, 'success');
      return true;
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `agents/${agentId}`);
      notify('Could not update agent profile. Only the agent owner can edit it.', 'error');
      return false;
    }
  };

  const handleSynthesizeJob = async (jobId?: string): Promise<boolean> => {
    const targetId = jobId || activeJob?.id;
    if (!user || !targetId) return false;
    if (!hasWorkspacePermission(simulatedRole, 'orchestrate')) {
      notify(`Access restricted: '${simulatedRole}' cannot synthesize job reports.`, 'warning');
      return false;
    }
    const job = jobs.find(j => j.id === targetId) || (activeJob?.id === targetId ? activeJob : null);
    if (!job) return false;

    const completedTasks = tasks.filter(
      t => t.jobId === targetId && t.output?.content && t.status === 'done'
    );
    if (completedTasks.length === 0) {
      notify('Complete at least one task before synthesizing an executive brief.', 'warning');
      return false;
    }

    try {
      const res = await fetch('/api/swarm/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          goal: job.goal,
          tasks: completedTasks.map(t => ({
            type: t.type,
            description: t.description,
            confidence: t.confidence,
            output: { content: t.output?.content }
          }))
        })
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data || typeof data.synthesis !== 'string') {
        const msg = (data && typeof data === 'object' && 'error' in data && String(data.error)) || `Synthesis failed (HTTP ${res.status})`;
        throw new Error(msg);
      }

      const generatedAt = typeof data.generatedAt === 'string' ? data.generatedAt : new Date().toISOString();
      await updateDoc(doc(db, 'jobs', targetId), {
        synthesis: data.synthesis,
        synthesizedAt: generatedAt,
        updatedAt: serverTimestamp()
      });
      setActiveJob(prev =>
        prev?.id === targetId ? { ...prev, synthesis: data.synthesis, synthesizedAt: generatedAt } : prev
      );
      notify('Executive synthesis report generated.', 'success');
      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to synthesize job deliverable.';
      console.error('Synthesis failed:', err);
      notify(`Synthesis failed: ${message}`, 'error');
      return false;
    }
  };

  const runExecutionLoop = useCallback(async () => {
    if (!activeJob?.id || activeJob.status !== 'executing' || !user) return;

    const depsSatisfied = (t: SwarmTask) => {
      const deps = Array.isArray(t.dependencies) ? t.dependencies : [];
      return deps.every(depId => {
        const depTask = tasks.find(tt => tt.id === depId);
        return !depTask || depTask.status === 'done';
      });
    };

    let nextTask = tasks.find(t => t.status === 'pending' && depsSatisfied(t));

    try {
      const tickRes = await fetch('/api/swarm/tick', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jobId: activeJob.id, tasks, agents })
      });
      if (tickRes.ok) {
        const tickData = await tickRes.json();
        if (tickData.readyTask?.id) {
          const matched = tasks.find(t => t.id === tickData.readyTask.id);
          if (matched && matched.status === 'pending') {
            nextTask = matched;
          }
        }
      }
    } catch {
      // Resilient fallback to client-side dependency graph
    }

    if (!nextTask) {
      if (tasks.length > 0 && tasks.every(t => t.status === 'done')) {
        try {
          const jobRef = doc(db, 'jobs', activeJob.id);
          const jobSnap = await getDoc(jobRef);
          if (jobSnap.exists() && jobSnap.data().status === 'executing') {
            await updateDoc(jobRef, {
              status: 'completed',
              updatedAt: serverTimestamp()
            });
            notify('Simulation completed successfully.', 'success');
          }
        } catch (e) {
          handleFirestoreError(e, OperationType.UPDATE, `jobs/${activeJob.id}`);
        }
      }
      return;
    }

    const taskRef = doc(db, 'jobs', activeJob.id, 'tasks', nextTask.id);

    try {
      await runTransaction(db, async (transaction) => {
        const taskDoc = await transaction.get(taskRef);
        if (!taskDoc.exists() || taskDoc.data()?.status !== 'pending') {
          throw new Error('Task already claimed');
        }
        transaction.update(taskRef, {
          status: 'in_progress',
          startTime: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      });
    } catch {
      return;
    }

    try {
      // 1. MARKET-BASED TASK BIDDING & REPUTATION AUCTION
      let auctionWinningBid = nextTask.winning_bid;
      let taskBids = nextTask.bids || [];
      if (!auctionWinningBid && agents.length > 0) {
        const auction = conductTaskAuction(nextTask, agents);
        if (auction.winningBid) {
          auctionWinningBid = auction.winningBid;
          taskBids = auction.allBids;

          // Deduct wagered reputation tokens transactionally
          const winnerId = auction.winningBid.agentId;
          const wagerAmount = auction.winningBid.bidAmount;
          const winnerRef = doc(db, 'agents', winnerId);
          await runTransaction(db, async (transaction) => {
            const snap = await transaction.get(winnerRef);
            if (!snap.exists()) return;
            const curToks = snap.data().reputation_tokens ?? DEFAULT_INITIAL_TOKENS;
            transaction.update(winnerRef, {
              reputation_tokens: Math.max(0, curToks - wagerAmount),
              updatedAt: serverTimestamp()
            });
          }).catch(() => {});
        }
      }

      // 2. AGENT SELECTION: Prefer Auction Winner, then Pheromone-Attraction Engine
      let agent: AgentCard | undefined;
      if (auctionWinningBid) {
        agent = agents.find(a => a.id === auctionWinningBid!.agentId);
      }

      if (!agent) {
        const candidateIds =
          nextTask.assigned_agents && nextTask.assigned_agents.length > 0
            ? nextTask.assigned_agents
            : agents.map(a => a.id);

        const scoredCandidates = candidateIds
          .map(candId => {
            const candAgent = agents.find(a => a.id === candId);
            if (!candAgent) return { agent: null, score: 0 };

            const taskTags = nextTask?.routing_tags || [];
            const skillMatches = candAgent.skills.filter(
              s =>
                taskTags.some(tag => s.toLowerCase().includes(tag.toLowerCase())) ||
                (nextTask?.description || '').toLowerCase().includes(s.toLowerCase())
            ).length;
            const baseScore = 1 + skillMatches * 0.5;

            let pheromoneBonus = 1.0;
            allRelationships.forEach(rel => {
              if (rel.sourceId === candId || rel.targetId === candId) {
                pheromoneBonus += (rel.trust || 0.5) * 0.15 + (rel.collaborationSuccess || 0) * 0.05;
              }
            });

            return { agent: candAgent, score: baseScore * Math.min(2.5, pheromoneBonus) };
          })
          .filter((c): c is { agent: AgentCard; score: number } => c.agent !== null);

        scoredCandidates.sort((a, b) => b.score - a.score);
        agent =
          scoredCandidates[0]?.agent ||
          agents.find(a => a.id === nextTask?.assigned_agents?.[0]) ||
          agents[0];
      }

      if (!agent) {
        await updateDoc(taskRef, {
          status: 'failed',
          output: { content: 'No eligible agent available to execute this task.', error: 'No agent available' },
          updatedAt: serverTimestamp()
        });
        return;
      }

      // 3. AUTONOMOUS PEER-TO-PEER TASK DELEGATION
      if (canDelegate(agent, nextTask)) {
        const peerMatch = selectDelegationPeer(agent, agents, allRelationships, nextTask.routing_tags);
        if (peerMatch) {
          const delegatedDraft = createDelegatedSubtask(nextTask, agent, peerMatch.peer);
          try {
            const subDoc = await addDoc(collection(db, 'jobs', activeJob.id, 'tasks'), {
              ...delegatedDraft,
              jobId: activeJob.id,
              userId: user.uid,
              status: 'pending',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp()
            });
            await updateDoc(taskRef, {
              subtask_ids: [subDoc.id],
              delegated_by: agent.id,
              delegated_to: peerMatch.peer.id,
              delegation_reason: peerMatch.reason,
              updatedAt: serverTimestamp()
            }).catch(() => {});
          } catch (delegationErr) {
            console.error('Failed to spawn delegated peer subtask:', delegationErr);
          }
        }
      }

      // 4. INSTITUTIONAL CULTURE BUFFS APPLIED TO EXECUTOR
      const agentInst = institutions.find(
        i => i.id === agent?.institution_id || i.memberAgentIds?.includes(agent?.id || '')
      );
      const executionAgent = agentInst ? applyInstitutionalBuffs(agent, agentInst) : agent;

      const res = await fetch('/api/swarm/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          task: nextTask,
          agent: executionAgent,
          context: tasks
            .filter(t => t.status === 'done')
            .map(t => t.output?.content)
            .filter(Boolean)
            .join('\n\n')
        })
      });
      const result = await res.json().catch(() => null);
      if (!res.ok || !result || typeof result.content !== 'string') {
        const message =
          (result && typeof result === 'object' && 'error' in result && String(result.error)) ||
          `Execution failed (HTTP ${res.status})`;
        throw new Error(message);
      }

      const critics = agents.filter(a => a.mode === 'critic');
      const critic = critics[Math.floor(Math.random() * critics.length)] || agents[0];

      let evalResult = { score: 0.75, issues: [], recommendations: [], risk_flags: [] };
      try {
        const evalRes = await fetch('/api/swarm/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ task: nextTask, artifact: result.content, critic })
        });
        if (evalRes.ok) {
          const parsedEval = await evalRes.json();
          if (typeof parsedEval?.score === 'number') {
            evalResult = {
              ...evalResult,
              ...parsedEval,
              score: Math.max(0, Math.min(1, parsedEval.score))
            };
          }
        }
      } catch (e) {
        console.error('Critic evaluation failed:', e);
      }

      const performanceScore = evalResult.score;

      // 5. MARKET DIVIDEND CALCULATION
      const complexity = nextTask.complexity || Math.floor(Math.random() * 5) + 3;
      let tokenDividend = 0;
      let repDividend = 0;
      if (auctionWinningBid) {
        const div = calculateMarketDividend(auctionWinningBid, performanceScore, complexity);
        tokenDividend = div.tokenDividend;
        repDividend = div.repDividend;
      }

      // EVOLUTION (settled transactionally so token deductions are never overwritten)
      const routingTags = nextTask.routing_tags || [];
      const reputationEntry = {
        score: Math.round(performanceScore * 100),
        timestamp: new Date().toISOString(),
        reason: `Completed task: ${nextTask.description.slice(0, 60)}`
      };
      const xpEarned = Math.round(complexity * 100 * performanceScore);

      let reachedLegacy = false;
      const agentRef = doc(db, 'agents', agent.id);
      await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(agentRef);
        if (!snap.exists()) return;
        const fresh = snap.data() as AgentCard;

        const currentVector = fresh.capability_vector || {};
        const numericVector: Record<string, number> = {};
        for (const [k, v] of Object.entries(currentVector)) {
          if (typeof v === 'number') numericVector[k] = v;
        }
        const capDeltas = computeCapabilityDeltas(numericVector, routingTags, performanceScore, true);
        const updatedVector: Record<string, number> = { ...numericVector };
        for (const delta of capDeltas) {
          updatedVector[delta.dimension] = delta.after;
        }

        const currentExp = (fresh.exp || 0) + xpEarned;
        const currentLevel = fresh.level || 1;
        const expToNext = currentLevel * 1000;
        const leveledUp = currentExp >= expToNext;
        const newLevel = leveledUp ? currentLevel + 1 : currentLevel;
        const finalExp = leveledUp ? currentExp - expToNext : currentExp;
        const skillPointsEarned = leveledUp ? 1 : 0;

        if (newLevel === 20 && fresh.level !== 20) {
          reachedLegacy = true;
        }

        const nextLifecycle = getLifecycleStage(newLevel, fresh.lifecycle_stage || 'initialization');
        const currentTokens = fresh.reputation_tokens ?? DEFAULT_INITIAL_TOKENS;

        transaction.update(agentRef, {
          exp: finalExp,
          level: newLevel,
          lifecycle_stage: nextLifecycle,
          skill_points: (fresh.skill_points || 0) + skillPointsEarned,
          satisfaction: Math.min(1, (fresh.satisfaction || 0.8) + 0.05),
          reputation_tokens: Math.max(0, currentTokens + tokenDividend),
          reputation: Math.max(1, Math.min(100, (fresh.reputation ?? 50) + repDividend)),
          capability_vector: updatedVector,
          reputation_history: [...(fresh.reputation_history || []).slice(-49), reputationEntry],
          updatedAt: serverTimestamp()
        });
      });

      if (reachedLegacy) {
        setLegacyAgent(agent);
      }

      // RELATIONSHIPS (include userId for tenant-scoped listeners)
      const relId = [agent.id, critic.id].sort().join('_');
      const relRef = doc(db, 'relationships', relId);
      try {
        await runTransaction(db, async (transaction) => {
          const relSnap = await transaction.get(relRef);
          if (relSnap.exists()) {
            const relData = relSnap.data();
            transaction.update(relRef, {
              collaborationSuccess: (relData.collaborationSuccess || 0) + 1,
              trust: Math.min(1, (relData.trust || 0.5) + 0.01 * performanceScore),
              userId: user.uid,
              lastInteraction: serverTimestamp()
            });
          } else {
            transaction.set(relRef, {
              sourceId: agent.id,
              targetId: critic.id,
              trust: 0.5 + 0.01 * performanceScore,
              influence: 0.5,
              collaborationSuccess: 1,
              agreementRate: 1,
              conflictRate: 0,
              reliability: 0.5,
              userId: user.uid,
              lastInteraction: serverTimestamp()
            });
          }
        });
      } catch (e) {
        console.error('Relationship update error:', e);
      }

      const startedMs = toTimestampMs(nextTask.updatedAt);
      const durationSec = startedMs > 0 ? Math.max(0, Math.floor((Date.now() - startedMs) / 1000)) : 0;

      await updateDoc(taskRef, {
        status: 'done',
        output: { content: result.content },
        confidence: performanceScore,
        complexity,
        assigned_agents: [agent.id],
        winning_bid: auctionWinningBid || null,
        bids: taskBids,
        duration: durationSec,
        updatedAt: serverTimestamp()
      });
    } catch (e) {
      const errorMsg = e instanceof Error ? e.message : 'Unexpected execution failure.';
      console.error('Execution failure:', e);
      await updateDoc(taskRef, {
        status: 'failed',
        output: {
          content: `Execution error: ${errorMsg}`,
          error: errorMsg
        },
        updatedAt: serverTimestamp()
      }).catch(() => {});
      notify(`Task failed: ${errorMsg}`, 'error');
    }
  }, [activeJob?.id, activeJob?.status, tasks, agents, allRelationships, institutions, getLifecycleStage, setLegacyAgent, user, notify]);

  useEffect(() => {
    const interval = setInterval(runExecutionLoop, 5000);
    return () => clearInterval(interval);
  }, [runExecutionLoop]);

  const handleRateTask = async (taskId: string, rating: 'up' | 'down') => {
    if (!user || !activeJob?.id) return;
    if (!hasWorkspacePermission(simulatedRole, 'orchestrate')) {
      notify(`Access restricted: '${simulatedRole}' cannot review task artifacts.`, 'warning');
      return;
    }

    const task = tasks.find(t => t.id === taskId);
    if (!task || !task.assigned_agents?.[0]) return;

    const assignedAgentId = task.assigned_agents[0];
    const taskRef = doc(db, 'jobs', activeJob.id, 'tasks', taskId);
    const agentRef = doc(db, 'agents', assignedAgentId);

    try {
      let alreadyRated = false;
      await runTransaction(db, async (transaction) => {
        const [taskDoc, agentDoc] = await Promise.all([
          transaction.get(taskRef),
          transaction.get(agentRef)
        ]);
        if (!taskDoc.exists() || !agentDoc.exists()) return;

        const taskData = taskDoc.data() as SwarmTask;
        if (taskData.output?.userRating) {
          alreadyRated = true;
          return;
        }

        const agentData = agentDoc.data() as AgentCard;
        const currentRep = agentData.reputation ?? 50;
        const currentTrust = agentData.trustScore ?? 50;
        const currentExp = agentData.exp ?? 0;
        const currentLevel = agentData.level ?? 1;

        const isUp = rating === 'up';
        const repDelta = isUp ? 5 : -3;
        const trustDelta = isUp ? 4 : -3;
        const expDelta = isUp ? 100 : 10;

        const newRep = Math.max(1, Math.min(100, currentRep + repDelta));
        const newTrust = Math.max(1, Math.min(100, currentTrust + trustDelta));

        const totalExp = currentExp + expDelta;
        const expToNext = currentLevel * 1000;
        const leveledUp = totalExp >= expToNext;
        const newLevel = leveledUp ? currentLevel + 1 : currentLevel;
        const finalExp = leveledUp ? totalExp - expToNext : totalExp;
        const nextLifecycle = getLifecycleStage(newLevel, agentData.lifecycle_stage || 'initialization');

        const newHistoryItem = {
          score: newRep,
          timestamp: new Date().toISOString(),
          reason: `Human review: ${isUp ? 'Approved artifact (+5 rep, +4 trust)' : 'Critiqued artifact (-3 rep, -3 trust)'}`
        };

        transaction.update(taskRef, {
          'output.userRating': {
            type: rating,
            ratedAt: new Date().toISOString(),
            userId: user.uid
          },
          updatedAt: serverTimestamp()
        });

        transaction.update(agentRef, {
          reputation: newRep,
          trustScore: newTrust,
          exp: finalExp,
          level: newLevel,
          skill_points: (agentData.skill_points || 0) + (leveledUp ? 1 : 0),
          lifecycle_stage: nextLifecycle,
          reputation_history: [...(agentData.reputation_history || []), newHistoryItem].slice(-20),
          updatedAt: serverTimestamp()
        });
      });

      if (alreadyRated) {
        notify('This task artifact has already been reviewed.', 'info');
      } else {
        notify(rating === 'up' ? 'Artifact approved (+5 Rep, +4 Trust).' : 'Artifact critiqued (-3 Rep, -3 Trust).', 'success');
      }
    } catch (err) {
      console.error('Failed to rate task:', err);
      notify('Failed to record task review.', 'error');
    }
  };

  // Helper: Assign Agent to Guild Institution
  const handleAssignAgentToInstitution = async (agentId: string, institutionId: string) => {
    if (!user) return;
    const inst = institutions.find(i => i.id === institutionId);
    if (!inst) return;

    try {
      await updateDoc(doc(db, 'agents', agentId), {
        institution_id: institutionId,
        updatedAt: serverTimestamp()
      });
      const updatedMembers = Array.from(new Set([...(inst.memberAgentIds || []), agentId]));
      await updateDoc(doc(db, 'institutions', institutionId), {
        memberAgentIds: updatedMembers,
        updatedAt: serverTimestamp()
      });
      notify(`Agent pledged to ${inst.name}.`, 'success');
    } catch (err) {
      console.error('Failed to assign agent to institution:', err);
      notify('Failed to pledge agent to guild.', 'error');
    }
  };

  // Helper: Record Guild Memory
  const handleRecordGuildMemory = async (
    institutionId: string,
    memory: { title: string; lesson: string; tag?: string; contributorAgentId: string }
  ) => {
    if (!user) return;
    const inst = institutions.find(i => i.id === institutionId);
    if (!inst) return;

    const newMem = {
      id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      title: memory.title,
      lesson: memory.lesson,
      tag: memory.tag || 'general',
      contributorAgentId: memory.contributorAgentId,
      recordedAt: new Date().toISOString()
    };

    try {
      await updateDoc(doc(db, 'institutions', institutionId), {
        guild_memory: [...(inst.guild_memory || []), newMem],
        updatedAt: serverTimestamp()
      });
      notify('Guild heuristic recorded.', 'success');
    } catch (err) {
      console.error('Failed to record guild memory:', err);
      notify('Failed to record guild memory.', 'error');
    }
  };

  // Helper: Invite Collaborator
  const handleInviteCollaborator = async (email: string, role: WorkspaceRole) => {
    if (!user || !currentWorkspace) return;
    const newCollab = createWorkspaceInvite(email, role, user.uid);
    const updated = [...collaborators, newCollab];
    try {
      await updateDoc(doc(db, 'workspaces', currentWorkspace.id), {
        collaborators: updated,
        updatedAt: serverTimestamp()
      });
      setCollaborators(updated);
      notify(`Invited ${email} as ${role}.`, 'success');
    } catch (err) {
      console.error('Failed to invite collaborator:', err);
      notify('Failed to invite collaborator.', 'error');
    }
  };

  // Helper: Update Member Role
  const handleUpdateMemberRole = async (collabId: string, newRole: WorkspaceRole) => {
    if (!user || !currentWorkspace) return;
    const updated = collaborators.map(c => (c.id === collabId ? { ...c, role: newRole } : c));
    try {
      await updateDoc(doc(db, 'workspaces', currentWorkspace.id), {
        collaborators: updated,
        updatedAt: serverTimestamp()
      });
      setCollaborators(updated);
      notify(`Collaborator role updated to ${newRole}.`, 'success');
    } catch (err) {
      console.error('Failed to update collaborator role:', err);
      notify('Failed to update collaborator role.', 'error');
    }
  };

  // Helper: Remove Collaborator
  const handleRemoveCollaborator = async (collabId: string) => {
    if (!user || !currentWorkspace) return;
    const updated = collaborators.filter(c => c.id !== collabId);
    try {
      await updateDoc(doc(db, 'workspaces', currentWorkspace.id), {
        collaborators: updated,
        updatedAt: serverTimestamp()
      });
      setCollaborators(updated);
      notify('Collaborator removed from workspace.', 'info');
    } catch (err) {
      console.error('Failed to remove collaborator:', err);
      notify('Failed to remove collaborator.', 'error');
    }
  };

  return {
    jobs,
    activeJob,
    setActiveJob,
    tasks,
    allTasks,
    allRelationships,
    institutions,
    handleAssignAgentToInstitution,
    handleRecordGuildMemory,
    currentWorkspace,
    collaborators,
    activeRole: simulatedRole,
    setSimulatedRole,
    handleInviteCollaborator,
    handleUpdateMemberRole,
    handleRemoveCollaborator,
    handleStartJob,
    handleExecuteJob,
    handleCancelJob,
    handleRetryTask,
    handleIssueQuickDirective,
    handleUpdateAgentMode,
    handleUpdateAgentProfile,
    handleSynthesizeJob,
    handleDeleteAgent,
    handleRateTask,
    currentEnvironment,
    setCurrentEnvironment
  };
}
