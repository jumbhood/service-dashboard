'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { getOrgBySlug } from '../../api/organizations';
import { Button } from '../../components/Button';
import { LoginModal } from '../../components/LoginModal';
import { NavMenu } from '../../components/NavMenu/NavMenu';

export default function OrgLayout({ children }: { children: React.ReactNode }) {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { user, isLoading, logout, refresh } = useAuth();
  const router = useRouter();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const {
    data: org,
    isError: orgNotFound,
    isPending: orgLoading,
  } = useQuery({
    queryKey: ['org', orgSlug],
    queryFn: () => getOrgBySlug(orgSlug),
    enabled: !!orgSlug,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  // Update tab title with org name
  useEffect(() => {
    if (org?.name) {
      document.title = `${org.name} | Service Dashboard`;
    }
  }, [org?.name]);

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
    await refresh();
    router.push(`/${orgSlug}`);
  }

  const isOrgAdmin = user?.role === 'ADMIN' && user?.orgSlug === orgSlug;
  const isAccountManager = user?.role === 'ACCOUNT_MANAGER';
const initial = user?.email ? user.email[0].toUpperCase() : '?';

  // Org not found — show 404 before rendering anything
  if (orgNotFound) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="text-center">
          <p className="text-6xl font-bold text-gray-200 mb-4">404</p>
          <p className="text-lg font-medium text-gray-700 mb-1">Organization not found</p>
          <p className="text-sm text-gray-400">
            <span className="font-mono bg-gray-100 px-1.5 py-0.5 rounded">{orgSlug}</span> does not exist.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Mobile backdrop — dims the page when the profile menu is open */}
      {(isOrgAdmin || isAccountManager) && dropdownOpen && (
        <div
          className="sm:hidden fixed inset-0 bg-black/40 z-20"
          onClick={() => setDropdownOpen(false)}
        />
      )}

      <header className={`border-b border-gray-200 ${(isOrgAdmin || isAccountManager) && dropdownOpen ? 'relative z-30' : ''}`} ref={dropdownRef}>
        {/* Nav bar row */}
        <div className="px-8 flex items-center justify-between h-14">
          <Link href={`/${orgSlug}`} className="font-bold text-xl tracking-tight text-gray-900">
            {org?.name ?? orgSlug}
          </Link>

          <div className="flex items-center gap-3">
            {!isLoading && (
              <>
                {(isOrgAdmin || isAccountManager) ? (
                  <div className="relative">
                    {/* Avatar button */}
                    <button
                      onClick={() => setDropdownOpen((o) => !o)}
                      className="w-8 h-8 rounded-full bg-[#1755C8] text-white flex items-center justify-center text-sm font-semibold select-none hover:bg-[#1447A8] transition-colors focus:outline-none focus:ring-2 focus:ring-[#1755C8]/40"
                      aria-label="Profile menu"
                    >
                      {initial}
                    </button>

                    {/* Desktop floating dropdown (sm+) */}
                    {dropdownOpen && (
                      <div className="hidden sm:block absolute right-0 mt-2 w-52 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-50">
                        <NavMenu
                          email={user?.email ?? ''}
                          isAccountManager={isAccountManager}
                          isOrgAdmin={isOrgAdmin}
                          orgSlug={orgSlug}
                          variant="desktop"
                          onClose={() => setDropdownOpen(false)}
                          onLogout={handleLogout}
                        />
                      </div>
                    )}
                  </div>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowLoginModal(true)}
                  >
                    Sign in
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Mobile accordion panel (below sm) — always mounted for CSS transition */}
        {(isOrgAdmin || isAccountManager) && (
          <div className={[
            'sm:hidden overflow-hidden transition-all duration-300 ease-in-out',
            dropdownOpen ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0 pointer-events-none',
          ].join(' ')}>
            <div className="bg-white border-t border-gray-100">
              <NavMenu
                email={user?.email ?? ''}
                isAccountManager={isAccountManager}
                isOrgAdmin={isOrgAdmin}
                orgSlug={orgSlug}
                variant="mobile"
                onClose={() => setDropdownOpen(false)}
                onLogout={handleLogout}
              />
            </div>
          </div>
        )}
      </header>

      <main className="max-w-6xl mx-auto px-8 py-8">{children}</main>

      {showLoginModal && (
        <LoginModal onClose={() => setShowLoginModal(false)} orgName={org?.name} />
      )}
    </div>
  );
}
