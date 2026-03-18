'use client';

import { Version } from '../../types';

interface VersionNavProps {
  versions: Version[];
  selectedId: string;
  onSelect: (id: string) => void;
  onAdd?: () => void;
  onDelete?: (id: string) => void;
}

export function VersionNav({ versions, selectedId, onSelect, onAdd, onDelete }: VersionNavProps) {
  const totalItems = (onAdd ? 1 : 0) + versions.length;

  return (
    <nav>
      <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3 pl-[30px]">
        Versions
      </h2>

      <div className="flex flex-col">
        {onAdd && (
          <>
            <button onClick={onAdd} className="group flex items-stretch w-full text-left">
              <LineColumn isFirst isLast={totalItems === 1}>
                <div className="w-5 h-5 rounded-full border-2 border-dashed border-gray-300 group-hover:border-[#1755C8] group-hover:text-[#1755C8] text-gray-400 flex items-center justify-center transition-colors">
                  <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <line x1="5" y1="1" x2="5" y2="9" />
                    <line x1="1" y1="5" x2="9" y2="5" />
                  </svg>
                </div>
              </LineColumn>
              <div className="flex-1 flex items-center py-[17px] px-2 rounded-md group-hover:bg-[#EEF3FC] transition-colors">
                <span className="text-sm leading-snug text-gray-400 group-hover:text-[#1755C8] transition-colors">
                  Add version
                </span>
              </div>
            </button>
          </>
        )}

        {versions.map((v, i) => {
          const index = (onAdd ? 1 : 0) + i;
          const isFirst = index === 0;
          const isLast = index === totalItems - 1;
          const isSelected = v.id === selectedId;

          return (
            <div key={v.id} className="group flex items-stretch w-full">
              <button
                onClick={() => onSelect(v.id)}
                className="flex items-stretch flex-1 min-w-0 text-left"
              >
                <LineColumn isFirst={isFirst} isLast={isLast}>
                  <div className={[
                    'rounded-full transition-all duration-150',
                    isSelected
                      ? 'w-3.5 h-3.5 bg-[#1755C8] ring-4 ring-[#1755C8]/15'
                      : 'w-2 h-2 bg-gray-300 group-hover:bg-[#1755C8]/50',
                  ].join(' ')} />
                </LineColumn>
                <div className="flex-1 py-2 px-2 rounded-md group-hover:bg-[#EEF3FC] transition-colors min-w-0">
                  <div className={[
                    'text-sm font-mono leading-snug transition-colors truncate',
                    isSelected
                      ? 'text-[#1755C8] font-medium'
                      : 'text-gray-600 group-hover:text-[#1755C8]',
                  ].join(' ')}>
                    {v.versionNumber}
                  </div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {new Date(v.releasedAt).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </div>
                </div>
              </button>
              {onDelete && (
                <button
                  onClick={() => onDelete(v.id)}
                  title="Delete version"
                  className="opacity-0 group-hover:opacity-100 px-1.5 flex items-center text-gray-300 hover:text-red-500 transition-all"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6M14 11v6" />
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                  </svg>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </nav>
  );
}

function LineColumn({
  isFirst,
  isLast,
  children,
}: {
  isFirst: boolean;
  isLast: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="w-[22px] shrink-0 flex flex-col items-center">
      <div className={['w-px flex-1', isFirst ? 'bg-transparent' : 'bg-gray-200'].join(' ')} />
      <div className="shrink-0 z-10 flex items-center justify-center">{children}</div>
      <div className={['w-px flex-1', isLast ? 'bg-transparent' : 'bg-gray-200'].join(' ')} />
    </div>
  );
}
