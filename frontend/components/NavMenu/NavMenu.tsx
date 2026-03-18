'use client';

import { useRouter } from 'next/navigation';

interface Props {
  email: string;
  isAccountManager: boolean;
  isOrgAdmin: boolean;
  orgSlug: string;
  /** 'desktop' uses tighter padding; 'mobile' uses looser padding + bottom borders */
  variant: 'desktop' | 'mobile';
  onClose: () => void;
  onLogout: () => void;
}

export function NavMenu({ email, isAccountManager, isOrgAdmin, orgSlug, variant, onClose, onLogout }: Props) {
  const router = useRouter();
  const isDesktop = variant === 'desktop';

  const headerPx = isDesktop ? 'px-4 py-2' : 'px-5 py-3';
  const itemClass = isDesktop
    ? 'w-full flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors'
    : 'w-full flex items-center gap-2 px-5 py-3.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors border-b border-gray-100';

  function navigate(path: string) {
    onClose();
    router.push(path);
  }

  return (
    <>
      {/* Signed-in header */}
      <div className={`${headerPx} border-b border-gray-100`}>
        <p className="text-xs text-gray-400">Signed in as</p>
        <p className="text-sm font-medium text-gray-800 truncate">{email}</p>
        {isAccountManager && (
          <p className="text-xs text-[#1755C8] font-medium mt-0.5">Account Manager</p>
        )}
      </div>

      {/* Role-specific nav items */}
      {isAccountManager ? (
        <button onClick={() => navigate('/account-manager')} className={itemClass}>
          <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 12h18M3 6h18M3 18h18" />
          </svg>
          Back to Dashboard
        </button>
      ) : isOrgAdmin ? (
        <>
          <button onClick={() => navigate(`/${orgSlug}/team`)} className={itemClass}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            Team
          </button>
          <button onClick={() => navigate(`/${orgSlug}/profile`)} className={itemClass}>
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
            </svg>
            Profile
          </button>
        </>
      ) : null}

      {/* Sign out — always last */}
      <button
        onClick={onLogout}
        className={isDesktop ? itemClass : 'w-full flex items-center gap-2 px-5 py-3.5 text-sm text-gray-700 hover:bg-gray-50 transition-colors'}
      >
        <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1" />
        </svg>
        Sign out
      </button>
    </>
  );
}
