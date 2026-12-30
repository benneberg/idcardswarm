/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

export const Header: React.FC = () => {
  return (
    <header className="flex justify-between items-end gap-4 border-b-2 border-[#1A1A1A] pb-4 sm:pb-6 mb-6 sm:mb-12 min-w-0">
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
        <p className="font-mono text-sm uppercase">Issue 012 / v.2024</p>
        <p className="font-serif italic text-2xl">The Human Element</p>
      </div>
    </header>
  );
};
