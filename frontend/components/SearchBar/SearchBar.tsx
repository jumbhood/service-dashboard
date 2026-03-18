'use client';

import { useState, useEffect } from 'react';

interface SearchBarProps {
  value?: string;
  onChange: (value: string) => void;
  placeholder?: string;
  debounceMs?: number;
  className?: string;
}

export function SearchBar({
  value = '',
  onChange,
  placeholder = 'Search',
  debounceMs = 300,
  className,
}: SearchBarProps) {
  const [local, setLocal] = useState(value);

  // Sync external value changes (e.g. reset)
  useEffect(() => {
    setLocal(value);
  }, [value]);

  // Debounce: fire onChange after user stops typing
  useEffect(() => {
    const timer = setTimeout(() => {
      onChange(local);
    }, debounceMs);
    return () => clearTimeout(timer);
  }, [local, debounceMs, onChange]);

  return (
    <div className={`relative ${className ?? 'w-72'}`}>
      <svg
        className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4 pointer-events-none"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        viewBox="0 0 24 24"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="m21 21-4.35-4.35" />
      </svg>
      <input
        type="text"
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-9 pr-4 py-2 text-sm border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#1755C8]/30 focus:border-[#1755C8] placeholder-gray-400"
      />
    </div>
  );
}
