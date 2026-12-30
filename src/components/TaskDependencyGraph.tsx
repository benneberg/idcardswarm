/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import { AgentCard, SwarmTask } from '../types';
import { CheckCircle2, AlertCircle, Loader2, GitFork, Circle } from 'lucide-react';

interface TaskDependencyGraphProps {
  tasks: SwarmTask[];
  agents: AgentCard[];
  onRetryTask?: (taskId: string) => void;
  isViewer?: boolean;
}

interface PositionedNode {
  task: SwarmTask;
  index: number;
  tier: number;
  row: number;
  x: number;
  y: number;
}

const NODE_W = 216;
const NODE_H = 88;
const TIER_GAP_X = 76;
const ROW_GAP_Y = 26;
const PAD_X = 28;
const PAD_Y = 36;

export const TaskDependencyGraph: React.FC<TaskDependencyGraphProps> = ({
  tasks,
  agents,
  onRetryTask,
  isViewer = false
}) => {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const layout = useMemo(() => {
    const taskMap = new Map<string, SwarmTask>();
    tasks.forEach(t => taskMap.set(t.id, t));

    const tierMemo = new Map<string, number>();
    const visiting = new Set<string>();

    const computeTier = (taskId: string): number => {
      if (tierMemo.has(taskId)) return tierMemo.get(taskId)!;
      if (visiting.has(taskId)) return 0; // Guard against cyclic references
      visiting.add(taskId);
      const t = taskMap.get(taskId);
      const validDeps = (t?.dependencies || []).filter(d => taskMap.has(d) && d !== taskId);
      const tier = validDeps.length === 0 ? 0 : Math.max(...validDeps.map(d => computeTier(d) + 1));
      visiting.delete(taskId);
      tierMemo.set(taskId, tier);
      return tier;
    };

    const tiers = new Map<number, { task: SwarmTask; index: number }[]>();
    let maxTier = 0;
    tasks.forEach((task, index) => {
      const tier = computeTier(task.id);
      if (tier > maxTier) maxTier = tier;
      const bucket = tiers.get(tier) || [];
      bucket.push({ task, index });
      tiers.set(tier, bucket);
    });

    const maxRows = Math.max(1, ...Array.from(tiers.values()).map(b => b.length));
    const width = Math.max(520, PAD_X * 2 + (maxTier + 1) * NODE_W + maxTier * TIER_GAP_X);
    const height = Math.max(240, PAD_Y * 2 + maxRows * NODE_H + (maxRows - 1) * ROW_GAP_Y);

    const nodes: PositionedNode[] = [];
    const nodeById = new Map<string, PositionedNode>();

    for (let t = 0; t <= maxTier; t++) {
      const bucket = tiers.get(t) || [];
      const colHeight = bucket.length * NODE_H + Math.max(0, bucket.length - 1) * ROW_GAP_Y;
      const startY = (height - colHeight) / 2;

      bucket.forEach(({ task, index }, row) => {
        const node: PositionedNode = {
          task,
          index,
          tier: t,
          row,
          x: PAD_X + t * (NODE_W + TIER_GAP_X),
          y: startY + row * (NODE_H + ROW_GAP_Y)
        };
        nodes.push(node);
        nodeById.set(task.id, node);
      });
    }

    const edges: { from: PositionedNode; to: PositionedNode }[] = [];
    nodes.forEach(node => {
      (node.task.dependencies || []).forEach(depId => {
        const from = nodeById.get(depId);
        if (from && from.task.id !== node.task.id) {
          edges.push({ from, to: node });
        }
      });
    });

    return { nodes, edges, maxTier, width, height };
  }, [tasks]);

  const activeNode = selectedTaskId ? layout.nodes.find(n => n.task.id === selectedTaskId) || null : null;

  const isEdgeHighlighted = (fromId: string, toId: string) =>
    selectedTaskId !== null && (fromId === selectedTaskId || toId === selectedTaskId);

  const statusColors = (status: SwarmTask['status']) => {
    switch (status) {
      case 'done':
        return { border: '#16A34A', bg: '#F0FDF4', badge: 'text-emerald-800', label: 'Done' };
      case 'in_progress':
        return { border: '#2563EB', bg: '#EFF6FF', badge: 'text-blue-800', label: 'Running' };
      case 'failed':
        return { border: '#DC2626', bg: '#FEF2F2', badge: 'text-red-800', label: 'Failed' };
      default:
        return { border: '#1A1A1A', bg: '#FFFFFF', badge: 'text-black/70', label: 'Pending' };
    }
  };

  if (tasks.length === 0) {
    return (
      <div className="border-2 border-dashed border-black/15 p-10 text-center bg-white">
        <GitFork className="mx-auto mb-3 opacity-25" size={28} />
        <p className="font-serif italic text-lg opacity-50">No tasks in graph yet.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-[#FAF9F6] border-2 border-black editorial-shadow overflow-x-auto">
        <div className="px-4 py-2.5 border-b border-black/10 flex flex-wrap items-center justify-between gap-2 text-[9px] font-mono uppercase tracking-widest text-black/60 bg-white">
          <span className="flex items-center gap-1.5 font-bold text-black">
            <GitFork size={12} /> Execution Dependency Graph ({layout.maxTier + 1} Tier{layout.maxTier === 0 ? '' : 's'} // {layout.edges.length} Edge{layout.edges.length === 1 ? '' : 's'})
          </span>
          <span>Click any node to inspect upstream/downstream links</span>
        </div>

        <svg
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          role="img"
          aria-label="Task dependency directed acyclic graph"
          className="block min-w-full"
        >
          <defs>
            <marker id="dag-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#1A1A1A" fillOpacity="0.45" />
            </marker>
            <marker id="dag-arrow-active" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#2563EB" />
            </marker>
          </defs>

          {/* Tier Column Labels */}
          {Array.from({ length: layout.maxTier + 1 }).map((_, t) => (
            <text
              key={`tier-${t}`}
              x={PAD_X + t * (NODE_W + TIER_GAP_X) + NODE_W / 2}
              y={18}
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
              fontSize="9"
              fill="rgba(26,26,26,0.45)"
            >
              {`TIER ${t + 1}`}
            </text>
          ))}

          {/* Dependency Edges */}
          {layout.edges.map((edge, idx) => {
            const x1 = edge.from.x + NODE_W;
            const y1 = edge.from.y + NODE_H / 2;
            const x2 = edge.to.x;
            const y2 = edge.to.y + NODE_H / 2;
            const dx = Math.max(36, (x2 - x1) * 0.5);
            const active = isEdgeHighlighted(edge.from.task.id, edge.to.task.id);
            return (
              <path
                key={`${edge.from.task.id}-${edge.to.task.id}-${idx}`}
                d={`M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`}
                fill="none"
                stroke={active ? '#2563EB' : '#1A1A1A'}
                strokeOpacity={active ? 0.95 : selectedTaskId ? 0.15 : 0.35}
                strokeWidth={active ? 2.5 : 1.5}
                markerEnd={active ? 'url(#dag-arrow-active)' : 'url(#dag-arrow)'}
              />
            );
          })}

          {/* Task Nodes */}
          {layout.nodes.map(node => {
            const colors = statusColors(node.task.status);
            const isSelected = selectedTaskId === node.task.id;
            const assigned = agents.find(a => a.id === node.task.assigned_agents?.[0]);
            const rawTitle = node.task.type || node.task.id;
            const displayTitle = rawTitle.length > 22 ? rawTitle.slice(0, 20) + '…' : rawTitle;
            const ownerLabel = (assigned?.persona_metadata?.name || assigned?.role || 'Unassigned').slice(0, 24);

            return (
              <g
                key={node.task.id}
                transform={`translate(${node.x}, ${node.y})`}
                role="button"
                tabIndex={0}
                aria-label={`Task ${node.index + 1}: ${node.task.description}, status ${node.task.status}`}
                onClick={() => setSelectedTaskId(isSelected ? null : node.task.id)}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedTaskId(isSelected ? null : node.task.id);
                  }
                }}
                className="cursor-pointer focus:outline-none"
              >
                <rect
                  width={NODE_W}
                  height={NODE_H}
                  fill={colors.bg}
                  stroke={isSelected ? '#2563EB' : colors.border}
                  strokeWidth={isSelected ? 3 : 1.5}
                />
                <rect width={NODE_W} height={18} fill={isSelected ? '#2563EB' : '#1A1A1A'} />
                <text
                  x={8}
                  y={12}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="8.5"
                  fill="#FFFFFF"
                  fontWeight="700"
                >
                  {`#${String(node.index + 1).padStart(2, '0')} // ${colors.label.toUpperCase()}`}
                </text>
                {typeof node.task.confidence === 'number' && (
                  <text
                    x={NODE_W - 8}
                    y={12}
                    textAnchor="end"
                    fontFamily="JetBrains Mono, monospace"
                    fontSize="8.5"
                    fill="#FDE047"
                  >
                    {`${Math.round(node.task.confidence * 100)}%`}
                  </text>
                )}
                <text
                  x={10}
                  y={42}
                  fontFamily="Space Grotesk, sans-serif"
                  fontSize="12"
                  fontWeight="700"
                  fill="#1A1A1A"
                >
                  {displayTitle}
                </text>
                <text
                  x={10}
                  y={60}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="8.5"
                  fill="rgba(26,26,26,0.6)"
                >
                  {ownerLabel}
                </text>
                <text
                  x={10}
                  y={76}
                  fontFamily="JetBrains Mono, monospace"
                  fontSize="8"
                  fill="rgba(26,26,26,0.45)"
                >
                  {`Deps: ${(node.task.dependencies || []).length}`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Inspector */}
      {activeNode && (
        <div className="bg-white border-2 border-black p-4 editorial-shadow-sm space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {activeNode.task.status === 'done' ? (
                <CheckCircle2 size={15} className="text-emerald-600" />
              ) : activeNode.task.status === 'failed' ? (
                <AlertCircle size={15} className="text-red-600" />
              ) : activeNode.task.status === 'in_progress' ? (
                <Loader2 size={15} className="animate-spin text-blue-600" />
              ) : (
                <Circle size={15} className="opacity-40" />
              )}
              <span className="font-mono text-[10px] font-bold uppercase tracking-widest">
                Task #{activeNode.index + 1} // {activeNode.task.type} (Tier {activeNode.tier + 1})
              </span>
            </div>
            <div className="flex items-center gap-2">
              {activeNode.task.status === 'failed' && onRetryTask && !isViewer && (
                <button
                  type="button"
                  onClick={() => onRetryTask(activeNode.task.id)}
                  className="px-2.5 py-1 border border-black bg-white hover:bg-black hover:text-white font-mono text-[9px] uppercase font-bold"
                >
                  Retry Task
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedTaskId(null)}
                className="text-[9px] font-mono uppercase underline opacity-60 hover:opacity-100"
              >
                Clear
              </button>
            </div>
          </div>
          <p className="text-sm font-sans text-black/80">{activeNode.task.description}</p>
          {activeNode.task.output?.content && (
            <div className="p-3 bg-stone-50 border border-black/10 font-mono text-[11px] max-h-36 overflow-y-auto whitespace-pre-wrap">
              {activeNode.task.output.content}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
