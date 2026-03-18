'use client';

import { useState } from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useAuth } from '../../../context/AuthContext';
import { getProfile, changePassword } from '../../../api/auth';
import { Button } from '../../../components/Button';

const ROLE_LABEL: Record<string, string> = {
  ACCOUNT_MANAGER: 'Account Manager',
  ADMIN: 'Admin',
};

export default function ProfilePage() {
  const { user, isLoading: authLoading } = useAuth();

  const { data: profile, isLoading: profileLoading } = useQuery({
    queryKey: ['profile'],
    queryFn: getProfile,
    enabled: !authLoading && !!user,
  });

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [formError, setFormError] = useState('');
  const [success, setSuccess] = useState(false);

  const { mutate, isPending } = useMutation({
    mutationFn: () => changePassword(currentPassword, newPassword),
    onSuccess: () => {
      setSuccess(true);
      setFormError('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    },
    onError: (err: Error) => {
      setFormError(err.message || 'Failed to change password');
      setSuccess(false);
    },
  });

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSuccess(false);
    setFormError('');
    if (newPassword !== confirmPassword) {
      setFormError('New passwords do not match');
      return;
    }
    if (newPassword.length < 6) {
      setFormError('New password must be at least 6 characters');
      return;
    }
    mutate();
  }

  const isLoading = authLoading || profileLoading;

  return (
    <div className="max-w-lg">
      <h1 className="text-2xl font-semibold text-gray-900 mb-8">Profile</h1>

      {/* Info card */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 mb-8">
        {/* Avatar */}
        <div className="flex items-center gap-4 mb-6">
          <div className="w-14 h-14 rounded-full bg-[#1755C8] text-white flex items-center justify-center text-2xl font-semibold select-none">
            {profile?.email?.[0]?.toUpperCase() ?? '?'}
          </div>
          <div>
            <p className="text-base font-medium text-gray-900">{profile?.email ?? '—'}</p>
            <p className="text-sm text-gray-400">{profile ? ROLE_LABEL[profile.role] ?? profile.role : '—'}</p>
          </div>
        </div>

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-400">Email</dt>
            <dd className="text-gray-800 font-medium">{isLoading ? '…' : (profile?.email ?? '—')}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-400">Role</dt>
            <dd className="text-gray-800 font-medium">
              {isLoading ? '…' : (profile ? ROLE_LABEL[profile.role] ?? profile.role : '—')}
            </dd>
          </div>
          {profile?.orgSlug && (
            <div className="flex justify-between">
              <dt className="text-gray-400">Organization</dt>
              <dd className="text-gray-800 font-medium">{profile.orgSlug}</dd>
            </div>
          )}
          <div className="flex justify-between">
            <dt className="text-gray-400">Member since</dt>
            <dd className="text-gray-800 font-medium">
              {isLoading ? '…' : profile?.createdAt
                ? new Date(profile.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
                : '—'}
            </dd>
          </div>
        </dl>
      </div>

      {/* Change password */}
      <div className="bg-white border border-gray-200 rounded-xl p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Change Password</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm text-gray-600 mb-1">Current password</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1755C8]/30 focus:border-[#1755C8]"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">New password</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1755C8]/30 focus:border-[#1755C8]"
            />
          </div>
          <div>
            <label className="block text-sm text-gray-600 mb-1">Confirm new password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1755C8]/30 focus:border-[#1755C8]"
            />
          </div>

          {formError && <p className="text-sm text-red-500">{formError}</p>}
          {success && <p className="text-sm text-green-600">Password changed successfully.</p>}

          <Button type="submit" disabled={isPending}>
            {isPending ? 'Saving…' : 'Update password'}
          </Button>
        </form>
      </div>
    </div>
  );
}
