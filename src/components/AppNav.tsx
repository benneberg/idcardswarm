/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Users,
  ClipboardList,
  Settings,
  Share2,
  BookOpen,
  HelpCircle,
  Shield,
  UserCheck,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Compass,
  Gauge
} from 'lucide-react';
import { AppViewTarget } from '../data/appInfoContent';
import { WorkspaceRole } from '../types';

export interface NavItemConfig {
  id: AppViewTarget;
  label: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  description: string;
  icon: React.FC<{ size?: number; className?: string }>;
}

export const NAV_ITEMS: NavItemConfig[] = [
  {
    id: 'agents',
    label: 'Agent Directory',
    eyebrow: '01 // Overview & Registry',
    title: 'Agent Directory',
    subtitle: 'Monitor active citizens, compare capabilities, deploy role templates, and inspect live swarm metrics.',
    description: 'Overview metrics, citizen registry, and templates',
    icon: Users
  },
  {
    id: 'swarm',
    label: 'Task Swarm',
    eyebrow: '02 // Orchestration',
    title: 'Task Swarm',
    subtitle: 'Launch multi-agent objectives, inspect dependency graphs, review outputs, and synthesize final reports.',
    description: 'Plan, run, graph, and review multi-agent jobs',
    icon: ClipboardList
  },
  {
    id: 'jobs',
    label: 'Benchmarks',
    eyebrow: '03 // Evaluation Scenarios',
    title: 'Benchmarks',
    subtitle: 'Load structured simulation scenarios into the Task Swarm and jump back into recent runs.',
    description: 'Scenario presets and past simulation runs',
    icon: Gauge
  },
  {
    id: 'visualizer',
    label: 'System Map',
    eyebrow: '04 // Sociometric Network',
    title: 'System Map',
    subtitle: 'Explore emergent trust networks, collaboration edges, and force-directed dynamics between citizens.',
    description: 'Interactive trust graph and DNA network',
    icon: Share2
  },
  {
    id: 'insights',
    label: 'User Insights',
    eyebrow: '05 // Audience Lab',
    title: 'User Insights',
    subtitle: 'Compare target user personas, test workspace perspectives, and map qualitative research themes.',
    description: 'Audience personas, comparison table, affinity map',
    icon: Users
  },
  {
    id: 'blueprint',
    label: 'Simulation Specs',
    eyebrow: '06 // Methodology',
    title: 'Simulation Specs',
    subtitle: 'Reference the architectural methodology, lifecycle stages, and behavioral rules governing the swarm.',
    description: 'Swarm architecture guide and lifecycle rules',
    icon: BookOpen
  },
  {
    id: 'about',
    label: 'About',
    eyebrow: '07 // Documentation & Help',
    title: 'About & Manual',
    subtitle: 'Read the product overview, step-by-step operating manual, and frequently asked questions.',
    description: 'Overview, detailed manual, and FAQ',
    icon: HelpCircle
  }
];

interface AppNavProps {
  view: AppViewTarget;
  onSelectView: (view: AppViewTarget) => void;
  institutionCount: number;
  collaboratorCount: number;
  activeRole: WorkspaceRole;
  onOpenGuilds: () => void;
  onOpenWorkspace: () => void;
  onOpenSettings: () => void;
  onReplayOnboarding: () => void;
}

export const AppNav: React.FC<AppNavProps> = ({
  view,
  onSelectView,
  institutionCount,
  collaboratorCount,
  activeRole,
  onOpenGuilds,
  onOpenWorkspace,
  onOpenSettings,
  onReplayOnboarding
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);

  const activeItem = NAV_ITEMS.find(item => item.id === view) || NAV_ITEMS[0];
  const ActiveIcon = activeItem.icon;

  const updateScrollState = useCallback(() => {
    const el = scrollerRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollState();
    const el = scrollerRef.current;
    if (!el) return;

    const handleResize = () => updateScrollState();
    window.addEventListener('resize', handleResize);
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);
      observer.observe(el);
    }
    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [updateScrollState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const scrollTabs = (direction: 'left' | 'right') => {
    const el = scrollerRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === 'left' ? -200 : 200, behavior: 'smooth' });
  };

  const handleSelect = (next: AppViewTarget) => {
    onSelectView(next);
    setMobileMenuOpen(false);
  };

  const roleBadgeClass =
    activeRole === 'admin'
      ? 'bg-amber-400 text-black font-bold'
      : activeRole === 'contributor'
        ? 'bg-blue-400 text-black font-bold'
        : 'bg-zinc-600 text-white';

  return (
    <nav aria-label="Primary navigation" className="mb-6 sm:mb-10">
      {/* Mobile Menu Trigger Bar */}
      <div className="md:hidden flex items-center justify-between gap-3 mb-3 p-2.5 bg-white border-2 border-black editorial-shadow-sm">
        <button
          type="button"
          onClick={() => setMobileMenuOpen(prev => !prev)}
          aria-expanded={mobileMenuOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
        >
          <span className="w-8 h-8 bg-black text-white flex items-center justify-center shrink-0">
            {mobileMenuOpen ? <X size={16} /> : <Menu size={16} />}
          </span>
          <span className="min-w-0">
            <span className="block text-[8px] font-mono uppercase tracking-[0.2em] opacity-50 leading-none mb-0.5">
              Menu // {activeItem.eyebrow.split('//')[0].trim()}
            </span>
            <span className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase tracking-wider truncate">
              <ActiveIcon size={12} className="shrink-0" />
              {activeItem.label}
            </span>
          </span>
        </button>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(prev => !prev)}
            className="px-2.5 py-1.5 border border-black bg-[#F7F4F0] text-[9px] font-mono font-bold uppercase tracking-wider"
          >
            {mobileMenuOpen ? 'Close' : 'All Views'}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 border border-black bg-white hover:bg-stone-100"
            aria-label="Open settings"
            title="Settings"
          >
            <Settings size={13} />
          </button>
        </div>
      </div>

      {/* Collapsible Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="md:hidden overflow-hidden mb-4"
          >
            <div className="bg-white border-2 border-black editorial-shadow p-3 space-y-2">
              <p className="px-2 pt-1 text-[9px] font-mono uppercase tracking-[0.2em] opacity-50">
                Navigate Workspace
              </p>
              <div className="grid grid-cols-1 gap-1.5">
                {NAV_ITEMS.map(item => {
                  const Icon = item.icon;
                  const isActive = item.id === view;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      aria-current={isActive ? 'page' : undefined}
                      className={`w-full text-left p-3 border transition-all flex items-start gap-3 ${
                        isActive
                          ? 'bg-black text-white border-black'
                          : 'bg-[#F7F4F0]/60 text-black border-black/15 hover:border-black'
                      }`}
                    >
                      <Icon size={15} className="mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[10px] font-mono font-bold uppercase tracking-widest">
                          {item.label}
                        </div>
                        <div className={`text-[11px] leading-snug mt-0.5 ${isActive ? 'text-white/75' : 'text-black/60'}`}>
                          {item.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="pt-3 mt-2 border-t border-black/10 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenGuilds();
                  }}
                  className="px-3 py-2.5 border border-black bg-white hover:bg-stone-100 flex items-center justify-center gap-1.5 text-[9px] font-mono font-bold uppercase tracking-wider text-indigo-900"
                >
                  <Shield size={12} className="text-indigo-600" />
                  Guilds ({institutionCount})
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenWorkspace();
                  }}
                  className="px-3 py-2.5 border border-black bg-black text-white hover:bg-zinc-800 flex items-center justify-center gap-1.5 text-[9px] font-mono font-bold uppercase tracking-wider"
                >
                  <UserCheck size={12} />
                  Team ({collaboratorCount})
                  <span className={`px-1 py-0.5 rounded text-[7px] uppercase ${roleBadgeClass}`}>
                    {activeRole}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onReplayOnboarding();
                  }}
                  className="px-3 py-2 border border-black/20 bg-stone-50 hover:border-black flex items-center justify-center gap-1.5 text-[9px] font-mono font-bold uppercase tracking-wider"
                >
                  <Compass size={12} />
                  Quick Guide
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    onOpenSettings();
                  }}
                  className="px-3 py-2 border border-black/20 bg-stone-50 hover:border-black flex items-center justify-center gap-1.5 text-[9px] font-mono font-bold uppercase tracking-wider"
                >
                  <Settings size={12} />
                  Settings
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Horizontal Swipeable Tab Bar with Explicit Scroll Affordances */}
      <div className="flex items-center gap-3 border-b border-black/15">
        <div className="relative flex-1 min-w-0 flex items-center">
          {/* Left scroll fade + button */}
          {canScrollLeft && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-0 top-0 bottom-0 w-10 bg-gradient-to-r from-[#F7F4F0] to-transparent z-10"
              />
              <button
                type="button"
                onClick={() => scrollTabs('left')}
                aria-label="Scroll navigation left"
                className="absolute left-0 top-1/2 -translate-y-1/2 z-20 w-7 h-7 bg-white border border-black flex items-center justify-center shadow-sm hover:bg-black hover:text-white transition-colors"
              >
                <ChevronLeft size={14} />
              </button>
            </>
          )}

          <div
            ref={scrollerRef}
            onScroll={updateScrollState}
            role="tablist"
            aria-label="Workspace sections"
            className="flex gap-5 sm:gap-7 font-mono text-[10px] uppercase tracking-widest font-bold overflow-x-auto no-scrollbar touch-pan-x items-center px-1 pr-10 scroll-smooth w-full"
          >
            {NAV_ITEMS.map(item => {
              const Icon = item.icon;
              const isActive = item.id === view;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => handleSelect(item.id)}
                  className={`pb-3.5 pt-2 border-b-2 transition-all shrink-0 whitespace-nowrap flex items-center gap-1.5 ${
                    isActive
                      ? 'border-black text-black opacity-100'
                      : 'border-transparent text-black opacity-45 hover:opacity-85'
                  }`}
                >
                  <Icon size={12} />
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Right scroll fade + chevron cue */}
          {canScrollRight && (
            <>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute right-0 top-0 bottom-0 w-14 bg-gradient-to-l from-[#F7F4F0] via-[#F7F4F0]/90 to-transparent z-10"
              />
              <button
                type="button"
                onClick={() => scrollTabs('right')}
                aria-label="Scroll navigation right"
                className="absolute right-0 top-1/2 -translate-y-1/2 z-20 h-7 px-1.5 bg-white border border-black flex items-center gap-0.5 text-[8px] font-mono uppercase font-bold shadow-sm hover:bg-black hover:text-white transition-colors"
              >
                <span className="hidden sm:inline">More</span>
                <ChevronRight size={13} />
              </button>
            </>
          )}
        </div>

        {/* Desktop utility actions pinned outside scroll area */}
        <div className="hidden md:flex items-center gap-2 pb-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenGuilds}
            className="px-3 py-1.5 border border-black bg-white hover:bg-stone-100 transition-colors flex items-center gap-1.5 text-[9px] font-mono font-bold uppercase tracking-wider text-indigo-900 shadow-sm whitespace-nowrap"
            title="View Institutional Culture & Guild Memory Vectors"
          >
            <Shield size={12} className="text-indigo-600" />
            <span>Guilds ({institutionCount})</span>
          </button>
          <button
            type="button"
            onClick={onOpenWorkspace}
            className="px-3 py-1.5 border border-black bg-black text-white hover:bg-zinc-800 transition-colors flex items-center gap-1.5 text-[9px] font-mono font-bold uppercase tracking-wider shadow-sm whitespace-nowrap"
            title="Manage Workspace Collaborators & RBAC"
          >
            <UserCheck size={12} />
            <span>Team ({collaboratorCount})</span>
            <span className={`px-1.5 py-0.5 rounded text-[8px] uppercase ${roleBadgeClass}`}>
              {activeRole}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-1.5 border border-black bg-white hover:bg-stone-100 transition-colors flex items-center justify-center text-black shadow-sm"
            title="Settings & Onboarding Guide"
            aria-label="Open settings"
          >
            <Settings size={13} />
          </button>
        </div>
      </div>

      {/* Subtle discovery cue on small screens when horizontal tabs overflow */}
      {(canScrollRight || canScrollLeft) && (
        <div className="md:hidden flex justify-between items-center mt-1.5 px-1 text-[8px] font-mono uppercase tracking-[0.18em] text-black/45">
          <span>Swipe tabs horizontally</span>
          <span className="flex items-center gap-1">
            {canScrollLeft && <ChevronLeft size={10} />}
            {canScrollRight && <ChevronRight size={10} />}
          </span>
        </div>
      )}
    </nav>
  );
};
