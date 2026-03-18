'use client';

import { useState, FormEvent, useId } from 'react';
import { createOrg } from '../../api/organizations';
import { Organization } from '../../types';
import { Button } from '../Button';

interface Props {
  onClose: () => void;
  onCreated: (org: Organization) => void;
}

function toSlug(name: string) {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function CreateOrgModal({ onClose, onCreated }: Props) {
  const nameId = useId();
  const slugId = useId();

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function handleNameChange(value: string) {
    setName(value);
    if (!slugTouched) setSlug(toSlug(value));
  }

  function handleSlugChange(value: string) {
    setSlugTouched(true);
    setSlug(value.toLowerCase().replace(/[^a-z0-9-]/g, ''));
  }

  const slugValid = /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!slugValid) { setError('Slug must be lowercase letters, numbers and hyphens only.'); return; }
    setError('');
    setSubmitting(true);
    try {
      const org = await createOrg({ name: name.trim(), slug });
      onCreated(org);
    } catch (err: any) {
      setError(err?.message ?? 'Failed to create organization.');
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

        <h2 className="text-xl font-semibold text-gray-900 mb-6">New Organization</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor={nameId} className="block text-sm font-medium text-gray-700 mb-1.5">
              Name
            </label>
            <input
              id={nameId}
              type="text"
              required
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              placeholder="Acme Corp"
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#1755C8]/30 focus:border-[#1755C8]"
            />
          </div>

          <div>
            <label htmlFor={slugId} className="block text-sm font-medium text-gray-700 mb-1.5">
              Slug <span className="text-gray-400 font-normal">(URL identifier)</span>
            </label>
            <div className="relative">
              <input
                id={slugId}
                type="text"
                required
                value={slug}
                onChange={(e) => handleSlugChange(e.target.value)}
                placeholder="acme-corp"
                className={[
                  'w-full px-3 py-2.5 border rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1755C8]/30',
                  slug && !slugValid
                    ? 'border-red-300 focus:border-red-400'
                    : 'border-gray-300 focus:border-[#1755C8]',
                ].join(' ')}
              />
            </div>
            {slug && !slugValid && (
              <p className="text-xs text-red-500 mt-1">Lowercase letters, numbers, and hyphens only.</p>
            )}
            {slug && slugValid && (
              <p className="text-xs text-gray-400 mt-1">
                Dashboard URL: <span className="font-mono">/{slug}</span>
              </p>
            )}
          </div>

          {error && <p className="text-red-600 text-sm">{error}</p>}

          <div className="flex gap-2 justify-end mt-2">
            <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
            <Button type="submit" disabled={submitting || !name || !slugValid}>
              {submitting ? 'Creating…' : 'Create Organization'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
