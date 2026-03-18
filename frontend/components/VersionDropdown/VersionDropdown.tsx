'use client';

import { useState, useRef, useEffect } from 'react';
import { Version } from '../../types';

interface VersionDropdownProps {
  versions: Version[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function VersionDropdown({ versions, selectedId, onSelect }: VersionDropdownProps) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const selected = versions.find((v) => v.id === selectedId);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="relative flex-1" ref={ref}>
      {/* Trigger */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-sm border border-gray-200 rounded-lg bg-white text-gray-700 hover:border-[#1755C8] focus:outline-none focus:ring-2 focus:ring-[#1755C8]/30 focus:border-[#1755C8] transition-colors"
      >
        <span className="font-mono truncate">
          {selected ? selected.versionNumber : 'Select version'}
        </span>
        <svg
          className={`shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
          width="14" height="14" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {/* Dropdown list */}
      {open && (
        <div className="absolute left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-30 max-h-60 overflow-y-auto">
          {versions.map((v) => {
            const isSelected = v.id === selectedId;
            return (
              <button
                key={v.id}
                onClick={() => { onSelect(v.id); setOpen(false); }}
                className={[
                  'w-full flex items-center justify-between px-3 py-2.5 text-sm text-left transition-colors',
                  isSelected
                    ? 'bg-[#EEF3FC] text-[#1755C8]'
                    : 'text-gray-700 hover:bg-gray-50',
                ].join(' ')}
              >
                <span className="font-mono">{v.versionNumber}</span>
                <span className="text-xs text-gray-400 ml-2">
                  {new Date(v.releasedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
                </span>
                {isSelected && (
                  <svg className="ml-auto shrink-0 text-[#1755C8]" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
