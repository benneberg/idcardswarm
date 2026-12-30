/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface HeaderProps {
  compact?: boolean;
  activeViewLabel?: string;
  onNavigateHome?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  compact = false,
  activeViewLabel,
  onNavigateHome
}) => {
  if (compact) {
    return (
      <header className="flex justify-between items-center gap-4 border-b-2 border-[#1A1A1A] pb-3 sm:pb-4 mb-4 sm:mb-6 min-w-0">
        <button
          type="button"
          onClick={onNavigateHome}
          className="text-left group min-w-0 flex items-baseline gap-2.5"
          title="Return to Agent Directory overview"
        >
          <span className="text-xl sm:text-2xl font-serif italic tracking-tighter leading-none group-hover:opacity-75 transition-opacity">
            Persona
          </span>
          <span className="text-2xl sm:text-3xl font-serif font-extrabold tracking-tighter leading-none group-hover:opacity-75 transition-opacity">
            SWARM
          </span>
          <span className="hidden sm:inline-block text-[9px] font-mono uppercase tracking-[0.22em] text-black/45 ml-2">
            / Civitas AI
          </span>
        </button>

        {activeViewLabel && (
          <div className="text-right shrink-0">
            <p className="font-mono text-[9px] sm:text-[10px] uppercase tracking-[0.2em] text-black/55">
              Active View
            </p>
            <p className="font-serif italic text-base sm:text-lg leading-none">
              {activeViewLabel}
            </p>
          </div>
        )}
      </header>
    );
  }

  return (
    <header className="flex justify-between items-end gap-4 border-b-2 border-[#1A1A1A] pb-4 sm:pb-6 mb-5 sm:mb-8 min-w-0">
      <div className="min-w-0 max-w-full">
        <p className="text-[10px] sm:text-xs font-mono uppercase tracking-[0.2em] sm:tracking-[0.3em] mb-1.5 sm:mb-2 opacity-60">
          Project Index / Core Identities
        </p>
        <h1 className="text-[clamp(2.25rem,10vw,4.5rem)] font-serif italic tracking-tighter leading-none text-balance">
          Persona{' '}
          <span className="not-italic font-extrabold text-[clamp(2.85rem,16vw,8rem)] leading-[0.85] md:leading-[0.55] block mt-1 sm:mt-3 md:mt-4 tracking-tighter">
            SWARM
          </span>
        </h1>
      </div>
      <div className="text-right hidden md:block shrink-0">
        <p className="font-mono text-sm uppercase">Issue 012 / Civitas AI</p>
        <p className="font-serif italic text-2xl">The Human Element</p>
      </div>
    </header>
  );
};
