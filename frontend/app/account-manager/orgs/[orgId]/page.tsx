'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getOrgById, listOrgUsers, removeOrgUser } from '../../../../api/organizations';
import { Button } from '../../../../components/Button';
import { AddAdminModal } from '../../../../components/AddAdminModal/AddAdminModal';
import { SwipeableUserRow } from '../../../../components/SwipeableUserRow/SwipeableUserRow';

export default function OrgDetailPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const queryClient = useQueryClient();
  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const { data: org, isLoading: orgLoading, isError: orgError } = useQuery({
    queryKey: ['org', orgId],
    queryFn: () => getOrgById(orgId),
    staleTime: 30_000,
  });

  const { data: users = [], isLoading: usersLoading, isError: usersError } = useQuery({
    queryKey: ['org-users', orgId],
    queryFn: () => listOrgUsers(orgId),
    staleTime: 30_000,
  });

  async function handleRemove(userId: string) {
    setRemovingId(userId);
    try {
      await removeOrgUser(orgId, userId);
      queryClient.invalidateQueries({ queryKey: ['org-users', orgId] });
    } finally {
      setRemovingId(null);
    }
  }

  function handleAdminCreated() {
    queryClient.invalidateQueries({ queryKey: ['org-users', orgId] });
    setShowAddAdmin(false);
  }

  const isLoading = orgLoading || usersLoading;

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-6">
        <Link href="/account-manager" className="hover:text-gray-600 transition-colors">
          Organizations
        </Link>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18l6-6-6-6" />
        </svg>
        <span className="text-gray-700 font-medium">
          {orgLoading ? '…' : (org?.name ?? orgId)}
        </span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {orgLoading ? (
              <span className="inline-block w-40 h-7 bg-gray-100 rounded animate-pulse" />
            ) : org?.name}
          </h1>
          {org && (
            <div className="flex items-center gap-3 mt-1">
              <p className="text-sm font-mono text-gray-400">/{org.slug}</p>
              <Link
                href={`/${org.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm text-[#1755C8] hover:text-[#1447A8] font-medium transition-colors flex items-center gap-1"
              >
                View Services
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 13v6a2 2 0 01-2 2H5a2 2 0 01-2-2V8a2 2 0 012-2h6M15 3h6v6M10 14L21 3" />
                </svg>
              </Link>
            </div>
          )}
        </div>

        {!orgError && (
          <Button onClick={() => setShowAddAdmin(true)}>
            Add Admin
          </Button>
        )}
      </div>

      {/* Error */}
      {(orgError || usersError) && (
        <div className="text-center py-16 text-red-500 text-sm">
          Failed to load data. Please refresh.
        </div>
      )}

      {/* Loading */}
      {isLoading && !orgError && !usersError && (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {/* Users list */}
      {!isLoading && !orgError && !usersError && (
        <>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-gray-400">
              {users.length} {users.length === 1 ? 'admin' : 'admins'}
            </p>
          </div>

          {users.length === 0 ? (
            <div className="text-center py-20">
              <p className="text-gray-400 text-sm">No admins yet.</p>
              <button
                onClick={() => setShowAddAdmin(true)}
                className="mt-3 text-sm text-[#1755C8] hover:underline"
              >
                Add the first admin →
              </button>
            </div>
          ) : (
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              {users.map((user, index) => (
                <SwipeableUserRow
                  key={user.id}
                  user={user}
                  isLast={index === users.length - 1}
                  isRemoving={removingId === user.id}
                  onConfirmRemove={() => handleRemove(user.id)}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Add Admin Modal */}
      {showAddAdmin && org && (
        <AddAdminModal
          orgId={orgId}
          orgName={org.name}
          onClose={() => setShowAddAdmin(false)}
          onCreated={handleAdminCreated}
        />
      )}
    </div>
  );
}
