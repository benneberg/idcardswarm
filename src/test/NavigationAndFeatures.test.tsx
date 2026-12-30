import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AppNav } from '../components/AppNav';
import { PageHeader } from '../components/PageHeader';
import { Header } from '../components/Header';
import { TaskDependencyGraph } from '../components/TaskDependencyGraph';
import { AgentLog } from '../components/AgentLog';
import type { AgentCard, SwarmTask } from '../types';

vi.mock('../lib/firebase', () => ({
  db: {},
  auth: {},
  handleFirestoreError: vi.fn(),
  OperationType: { UPDATE: 'update', CREATE: 'create', DELETE: 'delete', WRITE: 'write', LIST: 'list' }
}));

const sampleAgent: AgentCard = {
  id: 'agent_alpha',
  role: 'Systems Architect',
  mode: 'executor',
  skills: ['Architecture', 'TypeScript'],
  experience_level: 'senior',
  strengths: ['Scalability'],
  weaknesses: [],
  tools: ['docs'],
  behavior_rules: ['Cite evidence'],
  context_budget: 4000,
  priority_bias: { correctness: 0.5, speed: 0.3, elegance: 0.2 },
  capability_vector: { technical_depth: 0.8, creativity: 0.6 },
  ownerId: 'user_1',
  reputation: 70,
  trustScore: 75,
  level: 3,
  exp: 200,
  skill_points: 1,
  lifecycle_stage: 'collaboration',
  persona_metadata: {
    name: 'Elena Vance',
    age: 34,
    occupation: 'Principal Architect',
    bio: 'Designs resilient distributed platforms.',
    motivations: ['Clarity'],
    pain_points: ['Flaky CI'],
    tech_proficiency: 92,
    personality: { openness: 80, conscientiousness: 85, risk_tolerance: 55 }
  },
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z'
};

describe('Navigation & Page Header UX', () => {
  it('renders mobile menu toggle drawer and switches views', () => {
    const onSelectView = vi.fn();
    const onOpenGuilds = vi.fn();
    const onOpenWorkspace = vi.fn();
    const onOpenSettings = vi.fn();
    const onReplayOnboarding = vi.fn();

    render(
      <AppNav
        view="agents"
        onSelectView={onSelectView}
        institutionCount={3}
        collaboratorCount={2}
        activeRole="admin"
        onOpenGuilds={onOpenGuilds}
        onOpenWorkspace={onOpenWorkspace}
        onOpenSettings={onOpenSettings}
        onReplayOnboarding={onReplayOnboarding}
      />
    );

    const toggleBtn = screen.getByRole('button', { name: /open navigation menu/i });
    expect(toggleBtn).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(toggleBtn);
    expect(screen.getByRole('button', { name: /close navigation menu/i })).toHaveAttribute('aria-expanded', 'true');

    // Select Task Swarm inside the expanded drawer (second match alongside tablist button)
    const swarmButtons = screen.getAllByText('Task Swarm');
    fireEvent.click(swarmButtons[0]);
    expect(onSelectView).toHaveBeenCalledWith('swarm');
  });

  it('renders distinct PageHeader metadata and compact subpage Header', () => {
    const onNavigateHome = vi.fn();
    render(
      <>
        <Header compact activeViewLabel="Task Swarm" onNavigateHome={onNavigateHome} />
        <PageHeader view="swarm" meta="3 Tasks // EXECUTING" />
      </>
    );

    expect(screen.getByText('Active View')).toBeInTheDocument();
    expect(screen.getByText('3 Tasks // EXECUTING')).toBeInTheDocument();
    expect(screen.getByText(/02 \/\/ Orchestration/i)).toBeInTheDocument();

    fireEvent.click(screen.getByTitle(/return to agent directory/i));
    expect(onNavigateHome).toHaveBeenCalledTimes(1);
  });
});

describe('TaskDependencyGraph DAG', () => {
  it('computes tiers, guards against cycles, and opens node inspector on click', () => {
    const tasks: SwarmTask[] = [
      {
        id: 't1',
        jobId: 'j1',
        type: 'Research',
        description: 'Gather baseline benchmarks',
        dependencies: ['t3'], // Intentional cycle check
        assigned_agents: ['agent_alpha'],
        input: {},
        status: 'done',
        routing_tags: [],
        confidence: 0.91,
        output: { content: 'Baseline latency is 120ms.' },
        createdAt: '2026-01-01T00:00:00Z',
        updatedAt: '2026-01-01T00:00:00Z'
      },
      {
        id: 't2',
        jobId: 'j1',
        type: 'Architecture',
        description: 'Draft service topology',
        dependencies: ['t1'],
        assigned_agents: ['agent_alpha'],
        input: {},
        status: 'pending',
        routing_tags: [],
        createdAt: '2026-01-01T00:01:00Z',
        updatedAt: '2026-01-01T00:01:00Z'
      },
      {
        id: 't3',
        jobId: 'j1',
        type: 'Audit',
        description: 'Verify security boundaries',
        dependencies: ['t2'],
        assigned_agents: ['agent_alpha'],
        input: {},
        status: 'failed',
        routing_tags: [],
        createdAt: '2026-01-01T00:02:00Z',
        updatedAt: '2026-01-01T00:02:00Z'
      }
    ];

    render(<TaskDependencyGraph tasks={tasks} agents={[sampleAgent]} />);
    expect(screen.getByRole('img', { name: /task dependency directed acyclic graph/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /task 1: gather baseline benchmarks/i }));
    expect(screen.getByText('Baseline latency is 120ms.')).toBeInTheDocument();
  });
});

describe('AgentLog Profile Edit Form', () => {
  it('hides Edit Profile for non-owners and saves trimmed profile updates for owners', async () => {
    const onUpdateAgentProfile = vi.fn().mockResolvedValue(true);

    const { rerender } = render(
      <AgentLog
        agent={sampleAgent}
        currentUserId="someone_else"
        onUpdateAgentProfile={onUpdateAgentProfile}
      />
    );
    expect(screen.queryByRole('button', { name: /edit profile/i })).not.toBeInTheDocument();

    rerender(
      <AgentLog
        agent={sampleAgent}
        currentUserId="user_1"
        onUpdateAgentProfile={onUpdateAgentProfile}
      />
    );
    fireEvent.click(screen.getByRole('button', { name: /edit profile/i }));

    const roleInput = await screen.findByLabelText(/role title/i);
    fireEvent.change(roleInput, { target: { value: '  Staff Architect  ' } });

    const skillsInput = screen.getByLabelText(/skills \(comma-separated\)/i);
    fireEvent.change(skillsInput, { target: { value: 'Architecture, Rust, Security ' } });

    fireEvent.click(screen.getByRole('button', { name: /save profile/i }));

    await waitFor(() => {
      expect(onUpdateAgentProfile).toHaveBeenCalledWith('agent_alpha', {
        role: 'Staff Architect',
        name: 'Elena Vance',
        bio: 'Designs resilient distributed platforms.',
        skills: ['Architecture', 'Rust', 'Security'],
        behavior_rules: ['Cite evidence']
      });
    });
  });
});
