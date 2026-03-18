import { Version } from '../../types';
import { ApiSchemaViewer } from '../ApiSchemaViewer';

interface VersionDetailProps {
  version: Version;
  onEdit?: () => void;
}

export function VersionDetail({ version, onEdit }: VersionDetailProps) {
  return (
    <div className="flex-1 min-w-0">
      <div className="flex items-center gap-3 mb-6">
        <h2 className="text-xl font-semibold text-gray-900 font-mono">
          {version.versionNumber}
        </h2>
        <span className="text-sm text-gray-400">
          Released{' '}
          {new Date(version.releasedAt).toLocaleDateString('en-US', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </span>
        {onEdit && (
          <button
            onClick={onEdit}
            title="Edit version"
            className="ml-1 p-1 rounded text-gray-400 hover:text-[#1755C8] hover:bg-[#EEF3FC] transition-colors"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4Z" />
            </svg>
          </button>
        )}
      </div>

      {version.description && (
        <section className="mb-8">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-2">
            Description
          </h3>
          <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap">
            {version.description}
          </p>
        </section>
      )}

      {version.apiSchema && (
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-gray-400 mb-3">
            API Schema
          </h3>
          <ApiSchemaViewer schema={version.apiSchema} />
        </section>
      )}

      {!version.description && !version.apiSchema && (
        <p className="text-gray-400 text-sm">No details available for this version.</p>
      )}
    </div>
  );
}
