import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { getLifecycleStage, toTimestampMs, formatTimestamp, computeSwarmMetrics } from '../lib/utils';
import { BenchmarkLab } from '../components/BenchmarkLab';
import type { AgentCard, EntityRelationship, SwarmJob, SwarmTask } from '../types';

const makeAgent = (overrides: Partial<AgentCard> = {}): AgentCard => ({
  id: 'a1',
  role: 'Systems Architect',
  mode: 'executor',
  skills: ['Architecture'],
  experience_level: 'senior',
  strengths: [],
  weaknesses: [],
  tools: [],
  behavior_rules: [],
  context_budget: 4000,
  priority_bias: { correctness: 0.5, speed: 0.5, elegance: 0.5 },
  capability_vector: { creativity: 0.8, curiosity: 0.8 },
  trustScore: 70,
  reputation: 65,
  level: 1,
  lifecycle_stage: 'initialization',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides
});

describe('utils — lifecycle, timestamps, and live swarm metrics', () => {
  it('maps levels to canonical lifecycle stages including leadership at level 10', () => {
    expect(getLifecycleStage(1)).toBe('initialization');
    expect(getLifecycleStage(3)).toBe('learning');
    expect(getLifecycleStage(6)).toBe('collaboration');
    expect(getLifecycleStage(10)).toBe('leadership');
    expect(getLifecycleStage(15)).toBe('mentorship');
    expect(getLifecycleStage(20)).toBe('legacy');
  });

  it('safely parses ISO strings, epochs, Dates, and Firestore Timestamp-like objects', () => {
    const iso = '2026-05-10T12:00:00.000Z';
    const expected = Date.parse(iso);
    expect(toTimestampMs(iso)).toBe(expected);
    expect(toTimestampMs(expected)).toBe(expected);
    expect(toTimestampMs(new Date(expected))).toBe(expected);
    expect(toTimestampMs({ toMillis: () => expected })).toBe(expected);
    expect(toTimestampMs({ seconds: Math.floor(expected / 1000) })).toBe(expected);
    expect(toTimestampMs(undefined)).toBe(0);
    expect(formatTimestamp(undefined)).toBe('Pending');
  });

  it('computes live metrics from agents, relationships, and tasks', () => {
    const agents: AgentCard[] = [
      makeAgent({ id: 'a1', level: 12, lifecycle_stage: 'leadership', capability_vector: { creativity: 0.8, curiosity: 0.6 } }),
      makeAgent({ id: 'a2', level: 2, lifecycle_stage: 'initialization', capability_vector: { creativity: 0.6, curiosity: 0.8 } })
    ];
    const rels: EntityRelationship[] = [
      {
        sourceId: 'a1',
        targetId: 'a2',
        trust: 0.8,
        influence: 0.5,
        collaborationSuccess: 3,
        agreementRate: 0.9,
        conflictRate: 0.1,
        reliability: 0.8,
        lastInteraction: '2026-05-10T12:00:00.000Z'
      }
    ];
    const tasks: SwarmTask[] = [
      {
        id: 't1',
        jobId: 'j1',
        description: 'Task 1',
        type: 'Analysis',
        dependencies: [],
        assigned_agents: ['a1'],
        input: {},
        status: 'done',
        routing_tags: [],
        createdAt: '2026-05-10T12:00:00.000Z',
        updatedAt: '2026-05-10T12:00:00.000Z'
      },
      {
        id: 't2',
        jobId: 'j1',
        description: 'Task 2',
        type: 'Review',
        dependencies: [],
        assigned_agents: ['a2'],
        input: {},
        status: 'failed',
        routing_tags: [],
        createdAt: '2026-05-10T12:00:00.000Z',
        updatedAt: '2026-05-10T12:00:00.000Z'
      }
    ];

    const metrics = computeSwarmMetrics(agents, rels, tasks);
    expect(metrics.innovationScorePct).toBe(70);
    expect(metrics.innovationLevel).toBe('High');
    expect(metrics.trustDensityPct).toBe(80);
    expect(metrics.conflictRatePct).toBe(10);
    expect(metrics.mentorshipRatioLabel).toBe('1:1');
    expect(metrics.taskCompletionPct).toBe(50);
  });
});

describe('BenchmarkLab — historical runs and scenario launch', () => {
  it('renders recent simulation runs and triggers onSelectJob & onLaunchScenario', () => {
    const onSelectJob = vi.fn();
    const onLaunchScenario = vi.fn();
    const jobs: SwarmJob[] = [
      {
        id: 'job_1',
        goal: 'Design resilient event bus',
        teamId: 'custom',
        status: 'completed',
        userId: 'u1',
        max_iterations: 3,
        current_iteration: 1,
        createdAt: '2026-05-10T12:00:00.000Z',
        updatedAt: '2026-05-10T12:05:00.000Z'
      }
    ];

    render(
      <BenchmarkLab
        agents={[makeAgent({ id: 'maya-chen', role: 'Lead Designer' })]}
        jobs={jobs}
        onSelectJob={onSelectJob}
        onLaunchScenario={onLaunchScenario}
      />
    );

    const runCard = screen.getByText('Design resilient event bus');
    expect(runCard).toBeInTheDocument();
    fireEvent.click(runCard);
    expect(onSelectJob).toHaveBeenCalledWith(jobs[0]);

    const initButtons = screen.getAllByRole('button', { name: /initialize run/i });
    fireEvent.click(initButtons[0]);
    expect(onLaunchScenario).toHaveBeenCalledTimes(1);
    expect(onLaunchScenario.mock.calls[0][1]).toContain('maya-chen');
  });
});
