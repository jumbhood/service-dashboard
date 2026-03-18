'use client';

import { useState, FormEvent } from 'react';
import { Button } from '../Button';

interface DeleteServiceModalProps {
  serviceName: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function DeleteServiceModal({
  serviceName,
  onClose,
  onConfirm,
}: DeleteServiceModalProps) {
  const [input, setInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const confirmed = input === 'DELETE';

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!confirmed) return;
    setSubmitting(true);
    setError('');
    try {
      await onConfirm();
    } catch (err: any) {
      setError(err?.message ?? 'Failed to delete service.');
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl border border-gray-200 p-6 w-full max-w-md mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">Delete service</h2>
            <p className="text-sm text-gray-500">This action cannot be undone.</p>
          </div>
        </div>

        <p className="text-sm text-gray-600 mb-4">
          You are about to delete <span className="font-medium text-gray-900">"{serviceName}"</span> and all its versions. Type <span className="font-mono font-semibold text-red-600">DELETE</span> to confirm.
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type DELETE to confirm"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 font-mono"
          />

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="danger"
              disabled={!confirmed || submitting}
            >
              {submitting ? 'Deleting…' : 'Delete service'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
