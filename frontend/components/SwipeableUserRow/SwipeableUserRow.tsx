'use client';

import { useState, useEffect, useRef } from 'react';
import { User } from '../../types';
import { Button } from '../Button';

interface Props {
  user: User;
  isCurrentUser?: boolean;
  isLast: boolean;
  isRemoving: boolean;
  onConfirmRemove: () => void;
}

function AnimateIn({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const rafRef = useRef<number>();

  useEffect(() => {
    rafRef.current = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(rafRef.current!);
  }, []);

  return (
    <div
      className={`flex items-center gap-2 transition-all duration-200 ease-out ${
        ready ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-3'
      }`}
    >
      {children}
    </div>
  );
}

export function SwipeableUserRow({ user, isCurrentUser, isLast, isRemoving, onConfirmRemove }: Props) {
  const [confirming, setConfirming] = useState(false);

  const joinedDate = new Date(user.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <div
      className={`flex items-center gap-4 px-5 py-4 transition-colors${
        confirming ? ' bg-red-50' : ' bg-white hover:bg-gray-50'
      }${!isLast ? ' border-b border-gray-100' : ''}`}
    >
      {/* Avatar */}
      <div className="w-8 h-8 rounded-full bg-[#1755C8]/10 text-[#1755C8] flex items-center justify-center text-sm font-semibold flex-shrink-0">
        {user.email[0].toUpperCase()}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-900 truncate">{user.email}</p>
          {isCurrentUser && (
            <span className="text-xs font-medium text-[#1755C8] bg-[#1755C8]/10 px-1.5 py-0.5 rounded">
              You
            </span>
          )}
        </div>
        <p className="text-xs text-gray-400">Admin · Joined {joinedDate}</p>
      </div>

      {/* Right side */}
      {!isCurrentUser && (
        <div className="flex-shrink-0">
          {confirming ? (
            <AnimateIn>
              <span className="text-xs text-gray-500 hidden sm:inline">Remove this admin?</span>
              <Button size="sm" variant="danger" disabled={isRemoving} onClick={onConfirmRemove}>
                {isRemoving ? 'Removing…' : 'Remove'}
              </Button>
              <Button size="sm" variant="secondary" disabled={isRemoving} onClick={() => setConfirming(false)}>
                Cancel
              </Button>
            </AnimateIn>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              className="p-1 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
              aria-label="Remove admin"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6" />
                <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
                <path d="M10 11v6M14 11v6" />
                <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
              </svg>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
