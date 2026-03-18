'use client';

import { useState } from 'react';
import { Button } from '../Button';
import { createVersion } from '../../api/versions';

interface AddVersionModalProps {
  serviceId: string;
  onClose: () => void;
  onCreated: () => void;
}

type SchemaState = 'empty' | 'valid' | 'invalid';

function getSchemaState(value: string): SchemaState {
  if (!value.trim()) return 'empty';
  try {
    JSON.parse(value);
    return 'valid';
  } catch {
    return 'invalid';
  }
}

const schemaStyles: Record<SchemaState, string> = {
  empty: 'border-gray-300 bg-white',
  valid: 'border-green-400 bg-green-50',
  invalid: 'border-red-300 bg-red-50',
};

export function AddVersionModal({ serviceId, onClose, onCreated }: AddVersionModalProps) {
  const [versionNumber, setVersionNumber] = useState('');
  const [releasedAt, setReleasedAt] = useState('');
  const [description, setDescription] = useState('');
  const [apiSchema, setApiSchema] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const schemaState = getSchemaState(apiSchema);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (schemaState === 'invalid') return;

    setSubmitting(true);
    setError('');
    try {
      await createVersion(serviceId, {
        versionNumber: versionNumber.trim(),
        releasedAt: new Date(releasedAt).toISOString(),
        description: description.trim() || undefined,
        apiSchema: apiSchema.trim() ? JSON.parse(apiSchema) : undefined,
      });
      onCreated();
    } catch {
      setError('Failed to create version. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-lg mx-4 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-5">Add Version</h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Version Number <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={versionNumber}
                onChange={(e) => setVersionNumber(e.target.value)}
                placeholder="e.g. 1.0.0"
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1755C8] font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Released At <span className="text-red-500">*</span>
              </label>
              <input
                type="date"
                value={releasedAt}
                onChange={(e) => setReleasedAt(e.target.value)}
                required
                className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1755C8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what changed in this version..."
              rows={3}
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1755C8] resize-none"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-gray-700">
                API Schema{' '}
                <span className="text-gray-400 font-normal">(JSON, optional)</span>
              </label>
              {schemaState === 'valid' && (
                <span className="text-xs text-green-600 font-medium">Valid JSON</span>
              )}
              {schemaState === 'invalid' && (
                <span className="text-xs text-red-500 font-medium">Invalid JSON</span>
              )}
            </div>
            <textarea
              value={apiSchema}
              onChange={(e) => setApiSchema(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Tab') {
                  e.preventDefault();
                  const el = e.currentTarget;
                  const start = el.selectionStart;
                  const end = el.selectionEnd;
                  const next = apiSchema.slice(0, start) + '  ' + apiSchema.slice(end);
                  setApiSchema(next);
                  requestAnimationFrame(() => {
                    el.selectionStart = el.selectionEnd = start + 2;
                  });
                }
              }}
              placeholder={'{\n  "openapi": "3.0.0",\n  ...\n}'}
              rows={6}
              spellCheck={false}
              className={[
                'w-full border rounded-md px-3 py-2 text-xs font-mono focus:outline-none focus:ring-2 resize-y transition-colors',
                schemaState === 'valid'
                  ? 'focus:ring-green-400'
                  : schemaState === 'invalid'
                  ? 'focus:ring-red-300'
                  : 'focus:ring-[#1755C8]',
                schemaStyles[schemaState],
              ].join(' ')}
            />
          </div>

          {error && <p className="text-xs text-red-500">{error}</p>}

          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={submitting || schemaState === 'invalid'}
            >
              {submitting ? 'Creating…' : 'Create Version'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
