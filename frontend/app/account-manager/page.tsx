'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { listOrgs } from '../../api/organizations';
import { Organization } from '../../types';
import { Button } from '../../components/Button';
import { CreateOrgModal } from '../../components/CreateOrgModal/CreateOrgModal';

export default function AccountManagerPage() {
  const queryClient = useQueryClient();
  const [showCreateOrg, setShowCreateOrg] = useState(false);

  const { data: orgs = [], isLoading, isError } = useQuery({
    queryKey: ['orgs'],
    queryFn: listOrgs,
    staleTime: 30_000,
  });

  function handleOrgCreated(org: Organization) {
    queryClient.invalidateQueries({ queryKey: ['orgs'] });
    setShowCreateOrg(false);
  }

  return (
    <div>
      {/* Header row */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Organizations</h1>
          {!isLoading && (
            <p className="text-sm text-gray-400 mt-0.5">
              {orgs.length} {orgs.length === 1 ? 'organization' : 'organizations'}
            </p>
          )}
        </div>
        <Button onClick={() => setShowCreateOrg(true)}>
          New Organization
        </Button>
      </div>

      {/* Loading state */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-[160px] bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {/* Error */}
      {isError && (
        <div className="text-center py-16 text-red-500 text-sm">
          Failed to load organizations. Please refresh.
        </div>
      )}

      {/* Empty */}
      {!isLoading && !isError && orgs.length === 0 && (
        <div className="text-center py-24">
          <p className="text-gray-400 text-sm">No organizations yet.</p>
          <button
            onClick={() => setShowCreateOrg(true)}
            className="mt-3 text-sm text-[#1755C8] hover:underline"
          >
            Create the first one →
          </button>
        </div>
      )}

      {/* Org grid */}
      {!isLoading && !isError && orgs.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {orgs.map((org) => (
            <OrgCard key={org.id} org={org} />
          ))}
        </div>
      )}

      {/* Modals */}
      {showCreateOrg && (
        <CreateOrgModal
          onClose={() => setShowCreateOrg(false)}
          onCreated={handleOrgCreated}
        />
      )}
    </div>
  );
}

function OrgCard({ org }: { org: Organization }) {
  const createdDate = new Date(org.createdAt).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <Link
      href={`/account-manager/orgs/${org.id}`}
      className="border border-gray-200 rounded-xl p-5 flex flex-col gap-4 bg-white hover:border-[#1755C8]/40 hover:shadow-sm transition-all cursor-pointer"
    >
      {/* Org info */}
      <div className="flex-1">
        <div className="flex items-start justify-between gap-2 mb-1">
          <h2 className="text-base font-semibold text-[#1755C8] leading-snug">{org.name}</h2>
        </div>
        <p className="text-xs font-mono text-gray-400 mb-3">/{org.slug}</p>
        <p className="text-xs text-gray-400">Created {createdDate}</p>
      </div>

      {/* Footer */}
      <div className="flex items-center pt-3 border-t border-gray-100">
        <span className="text-sm text-[#1755C8] font-medium flex items-center gap-1">
          Manage
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7" />
          </svg>
        </span>
      </div>
    </Link>
  );
}
