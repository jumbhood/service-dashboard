'use client';

import { useState, FormEvent, useId } from 'react';
import { createOrgUser } from '../../api/organizations';
import { Button } from '../Button';

interface Props {
  orgId: string;
  orgName: string;
  onClose: () => void;
  onCreated: () => void;
}

export function AddAdminModal({ orgId, orgName, onClose, onCreated }: Props) {
  const emailId = useId();
  const passwordId = useId();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await createOrgUser(orgId, { email: email.trim(), password, role: 'ADMIN' });
      onCreated();
    } catch (err: any) {
      setError(err?.message ?? 'Failed to create admin.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-sm bg-black/30"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md p-8 border border-gray-100">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors p-1 rounded"
          aria-label="Close"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <h2 className="text-xl font-semibold text-gray-900 mb-1">Add Admin</h2>
        <p className="text-sm text-gray-400 mb-6">
          New admin for <span className="font-medium text-gray-600">{orgName}</span>
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor={emailId} className="block text-sm font-medium text-gray-700 mb-1.5">
              Email
            </label>
            <input
              id={emailId}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@acme-corp.local"
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1755C8]/30 focus:border-[#1755C8]"
            />
          </div>

          <div>
            <label htmlFor={passwordId} className="block text-sm font-medium text-gray-700 mb-1.5">
              Password <span className="text-gray-400 font-normal">(min. 6 characters)</span>
            </label>
            <input
              id={passwordId}
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1755C8]/30 focus:border-[#1755C8]"
            />
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <div className="flex gap-2 justify-end mt-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={submitting || !email || password.length < 6}>
              {submitting ? 'Adding…' : 'Add Admin'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
