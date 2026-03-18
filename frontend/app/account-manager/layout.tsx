'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '../../context/AuthContext';

export default function AccountManagerLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Guard: only ACCOUNT_MANAGER can access this section
  useEffect(() => {
    if (!isLoading && user?.role !== 'ACCOUNT_MANAGER') {
      router.replace('/login');
    }
  }, [isLoading, user, router]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  async function handleLogout() {
    setDropdownOpen(false);
    await logout();
    router.push('/login');
  }

  const initial = user?.email ? user.email[0].toUpperCase() : 'A';

  if (isLoading || user?.role !== 'ACCOUNT_MANAGER') return null;

  return (
    <div className="min-h-screen bg-white">
      <header className="border-b border-gray-200" ref={dropdownRef}>
        <div className="px-8 flex items-center justify-between h-14">
          <span className="font-bold text-xl tracking-tight text-gray-900">
            Service Dashboard
          </span>

          <div className="relative">
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="w-8 h-8 rounded-full bg-[#1755C8] text-white flex items-center justify-center text-sm font-semibold select-none hover:bg-[#1447A8] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1755C8]/40"
              aria-label="Profile menu"
            >
              {initial}
            </button>

            {dropdownOpen && (
              <div className="absolute right-0 mt-2 w-52 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50">
                <div className="px-4 py-2 border-b border-gray-100">
                  <p className="text-xs text-gray-400">Signed in as</p>
                  <p className="text-sm font-medium text-gray-800 truncate">{user?.email}</p>
                  <p className="text-xs text-[#1755C8] font-medium mt-0.5">Account Manager</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1" />
                  </svg>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-8 py-8">{children}</main>
    </div>
  );
}
