import React, { useEffect, useRef, useMemo, useState } from 'react';
import * as d3 from 'd3';
import { AgentCard, EntityRelationship, SwarmTask } from '../types';
import { SWARM_RULES, SwarmConnection } from '../data/interactionRules';
import { ProductivityHeatmap } from './ProductivityHeatmap.tsx';
import { LineageVisualizer } from './LineageVisualizer.tsx';
import { computeSwarmMetrics, formatTimestamp } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Info, Activity, LayoutGrid, Network, BarChart3, Fingerprint, GitBranch } from 'lucide-react';

interface Props {
  agents?: AgentCard[];
  tasks?: SwarmTask[];
  relationships?: EntityRelationship[];
}

type ViewMode = 'graph' | 'cluster' | 'heatmap' | 'genealogy';

type SimNode = AgentCard & d3.SimulationNodeDatum;
interface SimLink extends d3.SimulationLinkDatum<SimNode> {
  type: SwarmConnection['type'];
  strength: number;
}

export const SwarmVisualizer: React.FC<Props> = ({
  agents = [] as AgentCard[],
  tasks = [] as SwarmTask[],
  relationships = [] as EntityRelationship[]
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const simulationRef = useRef<d3.Simulation<SimNode, SimLink> | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('graph');
  const [fluxFrequency, setFluxFrequency] = useState(50);
  const [hoveredAgent, setHoveredAgent] = useState<AgentCard | null>(null);

  const liveMetrics = useMemo(
    () => computeSwarmMetrics(agents, relationships, tasks),
    [agents, relationships, tasks]
  );

  // Derive connections based on ecosystem dynamics
  const connections = useMemo<SwarmConnection[]>(() => {
    const links: SwarmConnection[] = [];
    const agentIds = new Set(agents.map(a => a.id));

    // 1. Pheromone Signals (Based on recent successful tasks)
    tasks
      .filter(t => t.status === 'done')
      .forEach(task => {
        const ids = task.assigned_agents || [];
        for (let i = 0; i < ids.length; i++) {
          for (let j = i + 1; j < ids.length; j++) {
            if (agentIds.has(ids[i]) && agentIds.has(ids[j])) {
              links.push({
                source: ids[i],
                target: ids[j],
                type: 'pheromone',
                strength: (task.confidence || 0.8) * 1.5
              });
            }
          }
        }
      });

    // 2. Persistent Trust (From Firestore Relationships)
    relationships.forEach(rel => {
      if (rel.sourceId && rel.targetId && agentIds.has(rel.sourceId) && agentIds.has(rel.targetId)) {
        links.push({
          source: rel.sourceId,
          target: rel.targetId,
          type: 'trust',
          strength: rel.trust ?? 0.5
        });
      }
    });

    // 3. Spontaneous affinity preview when no explicit relationship edges exist yet
    if (relationships.length === 0) {
      agents.forEach((a1, i) => {
        agents.slice(i + 1).forEach(a2 => {
          const p1 = a1.persona_metadata?.personality;
          const p2 = a2.persona_metadata?.personality;

          if (p1 && p2) {
            const similarity =
              1 -
              (Math.abs(p1.openness - p2.openness) +
                Math.abs(p1.conscientiousness - p2.conscientiousness)) /
                200;

            if (similarity > 0.8) {
              links.push({
                source: a1.id,
                target: a2.id,
                type: 'trust',
                strength: similarity * 0.5
              });
            }
          }
        });
      });
    }

    return links;
  }, [agents, tasks, relationships]);

  // Adjust simulation velocity decay & reheat when Flux Frequency slider moves
  useEffect(() => {
    const sim = simulationRef.current;
    if (!sim) return;
    const decay = Math.max(0.1, Math.min(0.85, 0.9 - (fluxFrequency / 100) * 0.75));
    sim.velocityDecay(decay).alpha(0.35).restart();
  }, [fluxFrequency]);

  useEffect(() => {
    if (!svgRef.current || agents.length === 0 || viewMode === 'heatmap' || viewMode === 'genealogy') return;

    const width = 800;
    const height = 450;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const nodes: SimNode[] = agents.map(a => ({ ...a }));
    const links: SimLink[] = connections.map(l => ({ ...l }));

    const initialDecay = Math.max(0.1, Math.min(0.85, 0.9 - (fluxFrequency / 100) * 0.75));
    const simulation = d3
      .forceSimulation<SimNode>(nodes)
      .velocityDecay(initialDecay)
      .force('charge', d3.forceManyBody().strength(viewMode === 'graph' ? -400 : -100))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(50));

    simulationRef.current = simulation;

    if (viewMode === 'graph') {
      simulation.force(
        'link',
        d3.forceLink<SimNode, SimLink>(links).id(d => d.id).distance(120)
      );
    } else if (viewMode === 'cluster') {
      const distinctOccupations: string[] = Array.from(
        new Set(nodes.map(a => a.persona_metadata?.occupation || a.role))
      );
      const occupationScale = d3
        .scalePoint<string>()
        .domain(distinctOccupations)
        .range([100, width - 100]);

      simulation.force(
        'x',
        d3
          .forceX<SimNode>()
          .x(d => occupationScale(d.persona_metadata?.occupation || d.role) || width / 2)
          .strength(0.5)
      );
    }

    const g = svg.append('g');

    // Draw links
    if (viewMode === 'graph') {
      g.append('g')
        .selectAll('line')
        .data(links)
        .join('line')
        .attr('stroke', d => (d.type === 'pheromone' ? '#FBBF24' : '#60A5FA'))
        .attr('stroke-opacity', d => d.strength * 0.4)
        .attr('stroke-width', d => d.strength * 3)
        .attr('stroke-dasharray', d => (d.type === 'trust' ? '3,3' : '0'));
    }

    // Citizen Nodes
    const node = g
      .append('g')
      .selectAll<SVGGElement, SimNode>('g')
      .data(nodes)
      .join('g')
      .on('mouseover', (_event, d) => setHoveredAgent(d))
      .on('mouseout', () => setHoveredAgent(null))
      .call(
        d3
          .drag<SVGGElement, SimNode>()
          .on('start', (event, d) => {
            if (!event.active) simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on('drag', (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on('end', (event, d) => {
            if (!event.active) simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          })
      );

    // Persona Card Frame
    node
      .append('rect')
      .attr('x', -30)
      .attr('y', -40)
      .attr('width', 60)
      .attr('height', 80)
      .attr('rx', 2)
      .attr('fill', d => (d.mode === 'simulator' ? '#111' : '#fff'))
      .attr('stroke', '#000')
      .attr('stroke-width', 1.5)
      .attr('class', 'cursor-pointer editorial-shadow-sm');

    // Top Header for card
    node
      .append('rect')
      .attr('x', -30)
      .attr('y', -40)
      .attr('width', 60)
      .attr('height', 10)
      .attr('fill', d => {
        const stage = d.lifecycle_stage;
        if (stage === 'leadership') return '#FBBF24';
        if (stage === 'mentorship') return '#A78BFA';
        return '#000';
      });

    // Identity Label
    node
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', 15)
      .attr('fill', d => (d.mode === 'simulator' ? '#fff' : '#000'))
      .attr('font-family', 'JetBrains Mono')
      .attr('font-size', '6px')
      .attr('font-weight', 'bold')
      .text(d => {
        const name = d.persona_metadata?.name?.split(' ')[0] || d.role;
        return name.length > 8 ? name.slice(0, 6) + '..' : name;
      });

    // Sub-title
    node
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('y', 25)
      .attr('fill', d => (d.mode === 'simulator' ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)'))
      .attr('font-family', 'JetBrains Mono')
      .attr('font-size', '4px')
      .text(d => d.persona_metadata?.occupation?.slice(0, 12) || 'IDENTITY');

    // Central Icon/Graphic
    node
      .append('circle')
      .attr('r', 12)
      .attr('cy', -10)
      .attr('fill', d => (d.mode === 'simulator' ? '#222' : '#f9f9f9'))
      .attr('stroke', d => (d.mode === 'simulator' ? '#333' : '#eee'));

    node
      .append('text')
      .attr('text-anchor', 'middle')
      .attr('cy', -10)
      .attr('fill', d => (d.mode === 'simulator' ? '#666' : '#999'))
      .attr('font-family', 'serif')
      .attr('font-size', '10px')
      .attr('font-style', 'italic')
      .attr('dy', '3px')
      .text(d => (d.persona_metadata?.name?.[0] || d.role[0] || '?').toUpperCase());

    // Progress Bar (Tech proficiency)
    const techG = node.append('g').attr('transform', 'translate(-20, 32)');
    techG.append('rect').attr('width', 40).attr('height', 1.5).attr('fill', 'rgba(0,0,0,0.1)');
    techG
      .append('rect')
      .attr('width', d => (d.persona_metadata?.tech_proficiency || 50) * 0.4)
      .attr('height', 1.5)
      .attr('fill', '#60A5FA');

    simulation.on('tick', () => {
      if (viewMode === 'graph') {
        g.selectAll<SVGLineElement, SimLink>('line')
          .attr('x1', d => (d.source as SimNode).x ?? 0)
          .attr('y1', d => (d.source as SimNode).y ?? 0)
          .attr('x2', d => (d.target as SimNode).x ?? 0)
          .attr('y2', d => (d.target as SimNode).y ?? 0);
      }
      node.attr('transform', d => `translate(${d.x ?? 0},${d.y ?? 0})`);
    });

    return () => {
      simulation.stop();
      simulationRef.current = null;
    };
  }, [agents, connections, viewMode]);

  return (
    <div className="space-y-12">
      {/* Network Graph Section */}
      <section>
        <div className="flex flex-col md:flex-row md:items-center justify-between mb-8 border-b border-black pb-4 gap-4">
          <div className="flex items-center gap-4">
            <Fingerprint size={20} className="text-blue-500" />
            <div>
              <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Civitas Observatory</h3>
              <p className="text-[9px] font-mono opacity-40 uppercase tracking-tighter">Sociodynamic Visualizer</p>
            </div>
          </div>

          <div className="flex p-1 bg-zinc-100 border border-black/5 rounded-sm overflow-x-auto max-w-full">
            <button
              onClick={() => setViewMode('graph')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 font-mono text-[10px] uppercase tracking-widest transition-all whitespace-nowrap shrink-0 min-h-[40px] ${
                viewMode === 'graph' ? 'bg-black text-white' : 'opacity-40 hover:opacity-100'
              }`}
            >
              <Network size={14} /> Network
            </button>
            <button
              onClick={() => setViewMode('cluster')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 font-mono text-[10px] uppercase tracking-widest transition-all whitespace-nowrap shrink-0 min-h-[40px] ${
                viewMode === 'cluster' ? 'bg-black text-white' : 'opacity-40 hover:opacity-100'
              }`}
            >
              <LayoutGrid size={14} /> Swarm
            </button>
            <button
              onClick={() => setViewMode('heatmap')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 font-mono text-[10px] uppercase tracking-widest transition-all whitespace-nowrap shrink-0 min-h-[40px] ${
                viewMode === 'heatmap' ? 'bg-black text-white' : 'opacity-40 hover:opacity-100'
              }`}
            >
              <Activity size={14} /> Yield
            </button>
            <button
              onClick={() => setViewMode('genealogy')}
              className={`flex items-center gap-2 px-3 sm:px-4 py-2 font-mono text-[10px] uppercase tracking-widest transition-all whitespace-nowrap shrink-0 min-h-[40px] ${
                viewMode === 'genealogy' ? 'bg-black text-white' : 'opacity-40 hover:opacity-100'
              }`}
            >
              <GitBranch size={14} /> Genealogy
            </button>
          </div>
        </div>

        {viewMode === 'genealogy' ? (
          <div className="w-full">
            <LineageVisualizer agents={agents} />
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 sm:gap-8">
            <div className="lg:col-span-3 bg-[#fdfdfd] border-2 sm:border-4 border-black editorial-shadow relative h-[320px] sm:h-[450px] overflow-hidden">
              <AnimatePresence mode="wait">
                {viewMode !== 'heatmap' ? (
                  <motion.svg
                    key="viz"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    ref={svgRef}
                    width="800"
                    height="450"
                    viewBox="0 0 800 450"
                    className="w-full h-full bg-[#fdfdfd] cursor-grab active:cursor-grabbing"
                  />
                ) : (
                  <motion.div
                    key="heat"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="w-full h-full p-8 overflow-y-auto"
                  >
                    <ProductivityHeatmap tasks={tasks} />
                  </motion.div>
                )}
              </AnimatePresence>

              {hoveredAgent && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="absolute bottom-4 left-4 right-4 bg-white border-2 border-black p-4 editorial-shadow-sm z-50 pointer-events-none flex gap-4 sm:gap-6 items-center"
                >
                  <div className="w-10 h-10 sm:w-12 sm:h-12 bg-black text-white flex items-center justify-center font-serif italic text-xl sm:text-2xl shrink-0">
                    {hoveredAgent.persona_metadata?.name?.[0] || hoveredAgent.role[0] || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <h4 className="text-sm font-bold font-mono uppercase truncate">
                        {hoveredAgent.persona_metadata?.name || hoveredAgent.role}
                      </h4>
                      <span className="text-[8px] font-mono bg-blue-100 text-blue-800 px-2 uppercase py-0.5 shrink-0">
                        {hoveredAgent.mode}
                      </span>
                    </div>
                    <p className="text-[10px] opacity-60 font-serif italic line-clamp-1">
                      {hoveredAgent.persona_metadata?.bio}
                    </p>
                  </div>
                  <div className="hidden sm:flex gap-8 text-right pr-2 shrink-0 tabular-nums">
                    <div>
                      <p className="text-[8px] font-mono uppercase opacity-40">Tech Proficiency</p>
                      <p className="font-mono text-sm font-bold">{hoveredAgent.persona_metadata?.tech_proficiency || 50}%</p>
                    </div>
                    <div>
                      <p className="text-[8px] font-mono uppercase opacity-40">Reputation</p>
                      <p className="font-mono text-sm font-bold">{hoveredAgent.reputation || 50}</p>
                    </div>
                  </div>
                </motion.div>
              )}

              <div className="absolute top-4 left-4 bg-white/80 border border-black p-2 text-[8px] font-mono uppercase tracking-widest pointer-events-none">
                Projection: {viewMode.toUpperCase()} // LIVE SYNC
              </div>
            </div>

            <div className="space-y-6">
              <div className="bg-stone-50 border-2 border-black p-6 editorial-shadow-sm h-full flex flex-col justify-between">
                <div className="space-y-6">
                  <div className="flex items-center gap-2 border-b border-black pb-2">
                    <BarChart3 size={14} />
                    <h4 className="text-[10px] font-mono uppercase font-bold tracking-[0.2em]">Live Analysis</h4>
                  </div>

                  <div className="space-y-2">
                    <p className="text-[8px] font-mono uppercase opacity-40">Cluster Dynamics</p>
                    <div className="flex justify-between items-end">
                      <span className="text-3xl font-serif font-bold italic tracking-tighter tabular-nums">
                        {agents.length}
                      </span>
                      <span className="text-[10px] font-mono pb-1 opacity-60">Citizen Nodes</span>
                    </div>
                  </div>

                  <div className="space-y-3 pt-4 border-t border-black/5">
                    <div className="flex justify-between text-[10px] font-mono uppercase tabular-nums">
                      <span>Trust Density</span>
                      <span className="font-bold">{liveMetrics.trustDensityPct}%</span>
                    </div>
                    <div className="w-full h-1 bg-black/5 overflow-hidden">
                      <div
                        className="h-full bg-black transition-all duration-300"
                        style={{ width: `${liveMetrics.trustDensityPct}%` }}
                      />
                    </div>
                    <p className="text-[9px] font-mono opacity-45 tabular-nums">
                      {connections.length} active graph edge{connections.length === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div className="pt-4 space-y-3">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest border-b border-black/5 pb-2">
                      Legend
                    </p>
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-yellow-400 border border-black/10" />
                      <span className="text-[9px] font-mono uppercase opacity-60">Pheromone Bond</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-blue-400 border border-black/10" />
                      <span className="text-[9px] font-mono uppercase opacity-60">Persistent Trust</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 bg-white border-2 border-black" />
                      <span className="text-[9px] font-mono uppercase opacity-60">Executor / Critic</span>
                    </div>
                  </div>
                </div>

                <div className="mt-8 space-y-2">
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-[8px] font-mono uppercase font-bold tracking-widest opacity-40">
                      Physics Energy
                    </span>
                    <span className="text-[10px] font-mono tabular-nums">{fluxFrequency}%</span>
                  </div>
                  <input
                    type="range"
                    aria-label="Physics energy level"
                    min="5"
                    max="100"
                    className="w-full h-1 bg-black/10 appearance-none cursor-pointer accent-black"
                    value={fluxFrequency}
                    onChange={e => setFluxFrequency(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      <section>
        <div className="flex items-center gap-2 mb-6 border-b border-black pb-2">
          <Activity size={16} />
          <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Productivity Yield Analysis</h3>
        </div>
        <ProductivityHeatmap tasks={tasks} />
      </section>

      {/* Rules & Timeline Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        <section>
          <div className="flex items-center gap-2 mb-6 border-b border-black pb-2">
            <Info size={16} />
            <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Protocol Parameters</h3>
          </div>
          <div className="space-y-4">
            {SWARM_RULES.map(rule => (
              <div key={rule.id} className="border-l-2 border-black pl-4 group hover:bg-black/5 p-2 transition-colors">
                <p className="text-[10px] font-mono uppercase font-bold opacity-40 group-hover:opacity-100">
                  {rule.name}
                </p>
                <p className="text-sm font-serif italic mb-1">{rule.description}</p>
                <p className="text-[9px] font-mono text-zinc-400">Trigger: {rule.factor}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="flex items-center gap-2 mb-6 border-b border-black pb-2">
            <Clock size={16} />
            <h3 className="font-mono text-xs uppercase tracking-widest font-bold">Transaction History</h3>
          </div>
          <div className="space-y-6">
            {tasks.length > 0 ? (
              tasks.slice(0, 5).map(task => (
                <div key={task.id} className="relative pl-8 pb-4 border-l border-black/10 last:border-0">
                  <div className="absolute left-[-5px] top-0 w-2 h-2 bg-black rounded-full" />
                  <p className="text-[10px] font-mono uppercase opacity-40">
                    {formatTimestamp(task.createdAt, 'time')}
                  </p>
                  <p className="text-xs font-bold leading-tight underline decoration-1">{task.type}</p>
                  <p className="text-[11px] opacity-70 mt-1 line-clamp-1">{task.description}</p>
                  <div className="flex gap-1 mt-2">
                    {(task.assigned_agents || []).map(id => (
                      <span key={id} className="bg-black text-white text-[8px] px-1 font-mono">
                        {id.slice(0, 4)}
                      </span>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-12 border-2 border-dashed border-black/10">
                <p className="font-serif italic text-sm opacity-40">Awaiting swarm activation...</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
