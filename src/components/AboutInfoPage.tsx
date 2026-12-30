import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Compass,
  HelpCircle,
  Lightbulb,
  PlayCircle,
} from 'lucide-react';
import {
  APP_OVERVIEW,
  AppViewTarget,
  FAQ_CATEGORIES,
  MANUAL_SECTIONS,
  ManualSection,
} from '../data/appInfoContent';

type InfoTab = 'overview' | 'manual' | 'faq';

interface Props {
  onStartOnboarding: () => void;
  onNavigateView: (view: AppViewTarget) => void;
  initialTab?: InfoTab;
}

const ManualDiagram: React.FC<{ type: NonNullable<ManualSection['diagramType']> }> = ({ type }) => {
  if (type === 'agent-card') {
    return (
      <figure className="bg-[#FBF9F5] border border-black/20 p-4 sm:p-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs font-mono">
          <div className="bg-white border border-black p-3 space-y-1">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Identity Layer</p>
            <p className="font-serif font-bold text-sm text-black">Role & Mode</p>
            <p className="font-sans text-xs text-zinc-600">Executor or Critic, skills, and bio rules.</p>
          </div>
          <div className="bg-white border border-black p-3 space-y-1">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Capability Vector</p>
            <p className="font-serif font-bold text-sm text-black">5% – 95% Bounds</p>
            <p className="font-sans text-xs text-zinc-600">Tech depth, creativity, reliability, leadership.</p>
          </div>
          <div className="bg-white border border-black p-3 space-y-1">
            <p className="text-[10px] uppercase tracking-wider text-zinc-500">Reputation Ledger</p>
            <p className="font-serif font-bold text-sm text-black tabular-nums">100 TKN · Trust</p>
            <p className="font-sans text-xs text-zinc-600">Updated by auctions and human ratings.</p>
          </div>
        </div>
        <figcaption className="mt-3 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          Diagram A · Structure of a persistent Agent Card
        </figcaption>
      </figure>
    );
  }

  if (type === 'swarm-dag') {
    const stages = ['Objective', 'Decompose', 'Bid / Delegate', 'Execute', 'Rate Output'];
    return (
      <figure className="bg-[#FBF9F5] border border-black/20 p-4 sm:p-5">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-1.5 overflow-x-auto">
          {stages.map((label, idx) => (
            <React.Fragment key={label}>
              <div className="bg-white border border-black px-3 py-2.5 text-center shrink-0 flex-1 min-w-[100px]">
                <span className="font-mono text-[9px] text-zinc-400 block tabular-nums">
                  0{idx + 1}
                </span>
                <span className="font-serif text-xs font-bold text-black">{label}</span>
              </div>
              {idx < stages.length - 1 && (
                <ArrowRight
                  size={14}
                  className="text-black/40 shrink-0 self-center rotate-90 sm:rotate-0"
                  aria-hidden="true"
                />
              )}
            </React.Fragment>
          ))}
        </div>
        <figcaption className="mt-3 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          Diagram B · End-to-end Task Swarm execution lifecycle
        </figcaption>
      </figure>
    );
  }

  if (type === 'trust-network') {
    return (
      <figure className="bg-[#FBF9F5] border border-black/20 p-4 sm:p-5">
        <svg
          viewBox="0 0 420 120"
          className="w-full h-28 sm:h-32"
          role="img"
          aria-label="Illustration of solid pheromone trails and dashed trust bonds connecting agent nodes"
        >
          <line x1="65" y1="62" x2="210" y2="30" stroke="#D97706" strokeWidth="3" />
          <line x1="210" y1="30" x2="355" y2="62" stroke="#2563EB" strokeWidth="2" strokeDasharray="5 4" />
          <line x1="65" y1="62" x2="355" y2="62" stroke="#2563EB" strokeWidth="1.5" strokeDasharray="4 4" />
          <g>
            <rect x="25" y="40" width="80" height="44" fill="#FFFFFF" stroke="#000000" strokeWidth="2" />
            <text x="65" y="60" textAnchor="middle" fontFamily="Space Grotesk, sans-serif" fontSize="11" fontWeight="700">Executor A</text>
            <text x="65" y="74" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#52525B">Lead · 84 Rep</text>
          </g>
          <g>
            <rect x="170" y="10" width="80" height="44" fill="#1A1A1A" stroke="#000000" strokeWidth="2" />
            <text x="210" y="30" textAnchor="middle" fontFamily="Space Grotesk, sans-serif" fontSize="11" fontWeight="700" fill="#FFFFFF">Executor B</text>
            <text x="210" y="44" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#D4D4D8">Peer · 78 Rep</text>
          </g>
          <g>
            <rect x="315" y="40" width="80" height="44" fill="#F2EFE9" stroke="#000000" strokeWidth="2" />
            <text x="355" y="60" textAnchor="middle" fontFamily="Space Grotesk, sans-serif" fontSize="11" fontWeight="700">Critic C</text>
            <text x="355" y="74" textAnchor="middle" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#52525B">QA · 91 Rep</text>
          </g>
          <text x="128" y="34" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#B45309">Pheromone</text>
          <text x="268" y="34" fontFamily="JetBrains Mono, monospace" fontSize="8" fill="#1D4ED8">Trust Bond</text>
        </svg>
        <figcaption className="mt-2 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
          Diagram C · Solid amber trails represent active collaboration; dashed blue edges show persistent trust
        </figcaption>
      </figure>
    );
  }

  return (
    <figure className="bg-[#FBF9F5] border border-black/20 p-4 sm:p-5">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="bg-white border border-black/20 p-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-500 mb-1">Viewer</p>
          <p className="font-sans text-zinc-700 leading-snug">Read-only access to directory, telemetry, maps, and completed outputs.</p>
        </div>
        <div className="bg-white border border-black/40 p-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-zinc-700 font-bold mb-1">Contributor</p>
          <p className="font-sans text-zinc-700 leading-snug">Launch swarm jobs, rate artifacts, and build agent capabilities.</p>
        </div>
        <div className="bg-black text-white border border-black p-3">
          <p className="font-mono text-[10px] uppercase tracking-wider text-stone-300 font-bold mb-1">Admin</p>
          <p className="font-sans text-stone-200 leading-snug">Full governance: invite collaborators, edit roles, authorize heirs.</p>
        </div>
      </div>
      <figcaption className="mt-3 font-mono text-[10px] uppercase tracking-wider text-zinc-500">
        Diagram D · Workspace role-based access tiers
      </figcaption>
    </figure>
  );
};

export const AboutInfoPage: React.FC<Props> = ({
  onStartOnboarding,
  onNavigateView,
  initialTab = 'overview',
}) => {
  const [activeTab, setActiveTab] = useState<InfoTab>(initialTab);
  const [activeManualId, setActiveManualId] = useState<string>(MANUAL_SECTIONS[0].id);
  const [selectedFaqCategory, setSelectedFaqCategory] = useState<string>('all');
  const [openFaqIds, setOpenFaqIds] = useState<string[]>(['faq-onboarding-again']);

  const visibleCategories =
    selectedFaqCategory === 'all'
      ? FAQ_CATEGORIES
      : FAQ_CATEGORIES.filter((cat) => cat.id === selectedFaqCategory);

  const allFaqIds = visibleCategories.flatMap((cat) => cat.items.map((item) => item.id));
  const allExpanded = allFaqIds.length > 0 && allFaqIds.every((id) => openFaqIds.includes(id));

  const toggleFaq = (id: string) => {
    setOpenFaqIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleExpandAll = () => {
    if (allExpanded) {
      setOpenFaqIds((prev) => prev.filter((id) => !allFaqIds.includes(id)));
    } else {
      setOpenFaqIds((prev) => Array.from(new Set([...prev, ...allFaqIds])));
    }
  };

  const tabs: { id: InfoTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <Compass size={15} /> },
    { id: 'manual', label: 'Detailed Manual', icon: <BookOpen size={15} /> },
    { id: 'faq', label: 'FAQ', icon: <HelpCircle size={15} /> },
  ];

  const handleJumpToSection = (sectionId: string) => {
    setActiveManualId(sectionId);
    const el = document.getElementById(`manual-section-${sectionId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="space-y-8 sm:space-y-10 max-w-6xl mx-auto pb-12 min-w-0">
      {/* Page Header */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b-2 border-black pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-zinc-500">
            Information Center · Guide & Reference
          </p>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold tracking-tight text-balance">
            About Civitas Persona Swarm
          </h2>
          <p className="font-sans text-sm sm:text-base text-zinc-600 leading-relaxed">
            Everything you need to understand the workspace, run effective multi-agent simulations, and troubleshoot common questions.
          </p>
        </div>

        <button
          type="button"
          onClick={onStartOnboarding}
          className="px-4 py-2.5 border-2 border-black bg-white hover:bg-black hover:text-white transition-colors font-mono text-xs uppercase tracking-wider font-bold inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 min-h-[44px] editorial-shadow-sm"
        >
          <PlayCircle size={15} />
          Launch Guided Tour
        </button>
      </section>

      {/* 3-Tab Navigation */}
      <div
        role="tablist"
        aria-label="About and information sections"
        className="flex gap-2 sm:gap-3 border-b border-black/15 pb-3 overflow-x-auto"
      >
        {tabs.map((tab) => {
          const isSelected = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 sm:px-5 py-2.5 font-mono text-xs uppercase tracking-wider font-bold transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 min-h-[44px] border-2 ${
                isSelected
                  ? 'bg-black text-white border-black'
                  : 'bg-white text-zinc-700 border-black/15 hover:border-black'
              }`}
            >
              {tab.icon}
              {tab.label}
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <motion.div
            key="overview"
            role="tabpanel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="space-y-10"
          >
            <div className="bg-white border-2 border-black editorial-shadow p-6 sm:p-10 space-y-4">
              <h3 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight leading-tight max-w-3xl text-balance">
                {APP_OVERVIEW.headline}
              </h3>
              <p className="font-sans text-sm sm:text-base text-zinc-700 leading-relaxed max-w-3xl">
                {APP_OVERVIEW.intro}
              </p>
              <div className="pt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => onNavigateView('swarm')}
                  className="px-5 py-2.5 bg-black text-white hover:bg-zinc-800 transition-colors font-mono text-xs uppercase tracking-wider font-bold inline-flex items-center gap-2 min-h-[44px]"
                >
                  Open Task Swarm
                  <ArrowRight size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('manual')}
                  className="px-5 py-2.5 border border-black bg-[#F7F4F0] hover:bg-stone-200 transition-colors font-mono text-xs uppercase tracking-wider font-bold inline-flex items-center gap-2 min-h-[44px]"
                >
                  Read Detailed Manual
                </button>
              </div>
            </div>

            {/* 4 Core Questions Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
              {APP_OVERVIEW.coreQuestions.map((item, idx) => (
                <article
                  key={item.title}
                  className="bg-white border border-black/20 p-5 sm:p-6 space-y-2"
                >
                  <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 tabular-nums">
                    0{idx + 1}
                  </p>
                  <h4 className="font-serif text-xl font-bold tracking-tight">{item.title}</h4>
                  <p className="font-sans text-sm text-zinc-700 leading-relaxed">{item.body}</p>
                </article>
              ))}
            </div>

            {/* How Users Interact */}
            <section className="space-y-4">
              <div className="border-b border-black pb-2">
                <h3 className="font-mono text-xs uppercase tracking-widest font-bold">
                  How a Typical Session Flows
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                {APP_OVERVIEW.quickStartFlow.map((step) => (
                  <div
                    key={step.label}
                    className="bg-[#FBF9F5] border border-black/20 p-4 space-y-1.5"
                  >
                    <p className="font-serif text-base font-bold">{step.label}</p>
                    <p className="font-sans text-xs text-zinc-600 leading-snug">{step.detail}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* Target Users */}
            <section className="space-y-4">
              <div className="border-b border-black pb-2">
                <h3 className="font-mono text-xs uppercase tracking-widest font-bold">
                  Who This Workspace Is Built For
                </h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {APP_OVERVIEW.targetUsers.map((audience) => (
                  <div
                    key={audience.role}
                    className="bg-white border border-black p-5 space-y-1.5"
                  >
                    <h4 className="font-serif text-lg font-bold">{audience.role}</h4>
                    <p className="font-sans text-sm text-zinc-700 leading-relaxed">
                      {audience.value}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </motion.div>
        )}

        {/* TAB 2: DETAILED MANUAL */}
        {activeTab === 'manual' && (
          <motion.div
            key="manual"
            role="tabpanel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >
            {/* Sidebar Table of Contents */}
            <aside className="lg:col-span-3 min-w-0">
              <div className="lg:sticky lg:top-6 bg-white border border-black/20 p-4 space-y-3">
                <p className="font-mono text-[11px] uppercase tracking-wider font-bold text-zinc-500">
                  Contents
                </p>
                <nav
                  aria-label="Manual sections"
                  className="flex lg:flex-col gap-1.5 overflow-x-auto pb-1 lg:pb-0"
                >
                  {MANUAL_SECTIONS.map((sec) => {
                    const isCurrent = activeManualId === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => handleJumpToSection(sec.id)}
                        className={`text-left px-3 py-2 text-xs font-sans transition-colors whitespace-nowrap lg:whitespace-normal shrink-0 flex items-center gap-2 min-h-[40px] border ${
                          isCurrent
                            ? 'bg-black text-white border-black font-medium'
                            : 'bg-transparent text-zinc-700 border-transparent hover:bg-stone-100'
                        }`}
                      >
                        <span className="font-mono text-[10px] opacity-60 tabular-nums">
                          {sec.number}
                        </span>
                        <span>{sec.title}</span>
                      </button>
                    );
                  })}
                </nav>
              </div>
            </aside>

            {/* Manual Chapters */}
            <div className="lg:col-span-9 space-y-8 min-w-0">
              {MANUAL_SECTIONS.map((section) => (
                <section
                  key={section.id}
                  id={`manual-section-${section.id}`}
                  className="bg-white border-2 border-black p-5 sm:p-8 space-y-6 scroll-mt-6"
                >
                  <div className="border-b border-black/15 pb-4 space-y-1.5">
                    <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-500 tabular-nums">
                      Chapter {section.number}
                    </p>
                    <h3 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight">
                      {section.title}
                    </h3>
                    <p className="font-sans text-sm sm:text-base text-zinc-700 leading-relaxed max-w-prose">
                      {section.summary}
                    </p>
                  </div>

                  {section.diagramType && <ManualDiagram type={section.diagramType} />}

                  {section.steps && (
                    <div className="space-y-4">
                      {section.steps.map((step, idx) => (
                        <div
                          key={step.heading}
                          className="flex items-start gap-3 sm:gap-4 pb-4 border-b border-black/10 last:border-b-0 last:pb-0"
                        >
                          <span className="font-mono text-xs font-bold text-black bg-[#F7F4F0] border border-black/20 w-7 h-7 flex items-center justify-center shrink-0 tabular-nums mt-0.5">
                            {idx + 1}
                          </span>
                          <div className="space-y-1 min-w-0">
                            <h4 className="font-serif text-base font-bold">{step.heading}</h4>
                            <p className="font-sans text-sm text-zinc-700 leading-relaxed">
                              {step.detail}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {section.workflows && (
                    <div className="space-y-2.5 pt-2">
                      <p className="font-mono text-[11px] uppercase tracking-wider font-bold text-zinc-500">
                        Example Workflows
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {section.workflows.map((wf) => (
                          <div
                            key={wf.title}
                            className="bg-[#FBF9F5] border border-black/20 p-4 space-y-1"
                          >
                            <p className="font-serif text-sm font-bold">{wf.title}</p>
                            <p className="font-mono text-[11px] text-zinc-700 leading-relaxed">
                              {wf.flow}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {section.bestPractices && (
                    <div className="space-y-2 pt-2">
                      <p className="font-mono text-[11px] uppercase tracking-wider font-bold text-zinc-500">
                        Best Practices
                      </p>
                      <ul className="space-y-1.5 font-sans text-sm text-zinc-700 list-disc pl-5">
                        {section.bestPractices.map((bp) => (
                          <li key={bp}>{bp}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {section.tip && (
                    <div className="p-4 bg-[#1A1A1A] text-white flex items-start gap-3">
                      <Lightbulb size={16} className="text-amber-300 shrink-0 mt-0.5" />
                      <p className="font-sans text-xs sm:text-sm leading-relaxed text-stone-100">
                        <span className="font-mono text-[10px] uppercase tracking-wider font-bold text-amber-300 mr-2">
                          Tip
                        </span>
                        {section.tip}
                      </p>
                    </div>
                  )}
                </section>
              ))}
            </div>
          </motion.div>
        )}

        {/* TAB 3: FAQ ACCORDION */}
        {activeTab === 'faq' && (
          <motion.div
            key="faq"
            role="tabpanel"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="space-y-6"
          >
            {/* Category Filter + Expand All */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-black/15 pb-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedFaqCategory('all')}
                  className={`px-3 py-2 font-mono text-[11px] uppercase tracking-wider border transition-colors min-h-[40px] whitespace-nowrap ${
                    selectedFaqCategory === 'all'
                      ? 'bg-black text-white border-black font-bold'
                      : 'bg-white text-zinc-700 border-black/20 hover:border-black'
                  }`}
                >
                  All Categories
                </button>
                {FAQ_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedFaqCategory(cat.id)}
                    className={`px-3 py-2 font-mono text-[11px] uppercase tracking-wider border transition-colors min-h-[40px] whitespace-nowrap ${
                      selectedFaqCategory === cat.id
                        ? 'bg-black text-white border-black font-bold'
                        : 'bg-white text-zinc-700 border-black/20 hover:border-black'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={toggleExpandAll}
                className="font-mono text-[11px] uppercase tracking-wider underline underline-offset-4 text-zinc-700 hover:text-black whitespace-nowrap self-start sm:self-center min-h-[40px]"
              >
                {allExpanded ? 'Collapse All' : 'Expand All'}
              </button>
            </div>

            {/* Accordion Groups */}
            <div className="space-y-8">
              {visibleCategories.map((category) => (
                <section key={category.id} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-black pb-2">
                    <h3 className="font-serif text-xl font-bold">{category.label}</h3>
                    <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                      {category.items.length} questions
                    </span>
                  </div>

                  <div className="divide-y divide-black/15 border-2 border-black bg-white">
                    {category.items.map((item) => {
                      const isOpen = openFaqIds.includes(item.id);
                      const panelId = `faq-panel-${item.id}`;
                      const buttonId = `faq-btn-${item.id}`;

                      return (
                        <div key={item.id}>
                          <button
                            id={buttonId}
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={panelId}
                            onClick={() => toggleFaq(item.id)}
                            className="w-full px-4 sm:px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#FBF9F5] transition-colors min-h-[52px]"
                          >
                            <span className="font-serif text-base sm:text-lg font-bold text-black leading-snug">
                              {item.question}
                            </span>
                            <ChevronDown
                              size={18}
                              className={`shrink-0 text-black transition-transform duration-200 ${
                                isOpen ? 'rotate-180' : ''
                              }`}
                              aria-hidden="true"
                            />
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                id={panelId}
                                role="region"
                                aria-labelledby={buttonId}
                                initial={{ opacity: 0, y: -4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -4 }}
                                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                                className="px-4 sm:px-6 pb-5 pt-0.5 text-sm sm:text-base font-sans text-zinc-700 leading-relaxed bg-[#FBF9F5]"
                              >
                                <p className="max-w-prose">{item.answer}</p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
