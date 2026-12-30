/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { NAV_ITEMS } from './AppNav';
import { AppViewTarget } from '../data/appInfoContent';

interface PageHeaderProps {
  view: AppViewTarget;
  meta?: string;
}

export const PageHeader: React.FC<PageHeaderProps> = ({ view, meta }) => {
  const item = NAV_ITEMS.find(n => n.id === view);
  if (!item) return null;
  const Icon = item.icon;

  return (
    <div className="border-l-4 border-black pl-4 sm:pl-6 mb-6 sm:mb-10 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[9px] sm:text-[10px] font-mono uppercase tracking-[0.22em] text-black/50 mb-1.5 flex items-center gap-1.5">
          <Icon size={11} />
          {item.eyebrow}
        </p>
        <h2 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight leading-tight">
          {item.title}
        </h2>
        <p className="text-xs sm:text-sm font-sans text-black/65 mt-1.5 max-w-2xl leading-relaxed">
          {item.subtitle}
        </p>
      </div>
      {meta && (
        <div className="shrink-0">
          <span className="inline-block px-3 py-1.5 border border-black/20 bg-white font-mono text-[9px] uppercase tracking-widest text-black/70">
            {meta}
          </span>
        </div>
      )}
    </div>
  );
};
