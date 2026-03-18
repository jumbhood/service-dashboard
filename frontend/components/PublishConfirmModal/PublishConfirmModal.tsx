'use client';

import { useState } from 'react';
import { Button } from '../Button';

interface PublishConfirmModalProps {
  serviceName: string;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export function PublishConfirmModal({ serviceName, onClose, onConfirm }: PublishConfirmModalProps) {
  const [submitting, setSubmitting] = useState(false);

  async function handleConfirm() {
    setSubmitting(true);
    await onConfirm();
    setSubmitting(false);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <div className="relative bg-white rounded-xl shadow-xl border border-gray-200 p-6 w-full max-w-md mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center shrink-0">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-green-600">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </div>
          <div>
            <h2 className="text-base font-semibold text-gray-900">Publish service</h2>
            <p className="text-sm text-gray-500">This will make the service visible to all guests.</p>
          </div>
        </div>

        <p className="text-sm text-gray-600 mb-6">
          Are you sure you want to publish{' '}
          <span className="font-medium text-gray-900">"{serviceName}"</span>?
          Once published, anyone with the org link can view it and its versions.
        </p>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <button
            onClick={handleConfirm}
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded text-sm font-medium border border-green-300 text-green-700 hover:bg-green-50 transition-colors disabled:opacity-50"
          >
            {submitting ? 'Publishing…' : 'Yes, publish'}
          </button>
        </div>
      </div>
    </div>
  );
}
