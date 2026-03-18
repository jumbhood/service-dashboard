'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../context/AuthContext';
import { listOrgUsers, removeOrgUser } from '../../../api/organizations';
import { Button } from '../../../components/Button';
import { AddAdminModal } from '../../../components/AddAdminModal/AddAdminModal';
import { SwipeableUserRow } from '../../../components/SwipeableUserRow/SwipeableUserRow';

export default function TeamPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [showAddAdmin, setShowAddAdmin] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  const orgId = user?.organizationId ?? '';

  const { data: members = [], isLoading, isError } = useQuery({
    queryKey: ['org-users', orgId],
    queryFn: () => listOrgUsers(orgId),
    enabled: !!orgId,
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

  // Guard: only org admins can access this page
  if (!user || user.role !== 'ADMIN') {
    return (
      <div className="text-center py-24 text-gray-400 text-sm">
        You don't have permission to view this page.
      </div>
    );
  }

  return (
    <div>
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-400 mb-6">
        <Link href={`/${orgSlug}`} className="hover:text-gray-600 transition-colors">
          Services
        </Link>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 18l6-6-6-6" />
        </svg>
        <span className="text-gray-700 font-medium">Team</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-8">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Team</h1>
          {!isLoading && (
            <p className="text-sm text-gray-400 mt-0.5">
              {members.length} {members.length === 1 ? 'admin' : 'admins'} in this organization
            </p>
          )}
        </div>
        <Button onClick={() => setShowAddAdmin(true)}>Add Admin</Button>
      </div>

      {/* Error */}
      {isError && (
        <div className="text-center py-16 text-red-500 text-sm">
          Failed to load team members. Please refresh.
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      )}

      {/* Members list */}
      {!isLoading && !isError && (
        members.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-gray-400 text-sm">No team members yet.</p>
            <button
              onClick={() => setShowAddAdmin(true)}
              className="mt-3 text-sm text-[#1755C8] hover:underline"
            >
              Add the first admin →
            </button>
          </div>
        ) : (
          <div className="border border-gray-200 rounded-xl overflow-hidden">
            {members.map((member, index) => (
              <SwipeableUserRow
                key={member.id}
                user={member}
                isCurrentUser={member.id === user.sub}
                isLast={index === members.length - 1}
                isRemoving={removingId === member.id}
                onConfirmRemove={() => handleRemove(member.id)}
              />
            ))}
          </div>
        )
      )}

      {showAddAdmin && (
        <AddAdminModal
          orgId={orgId}
          orgName={orgSlug}
          onClose={() => setShowAddAdmin(false)}
          onCreated={handleAdminCreated}
        />
      )}
    </div>
  );
}
