'use client';

import { useState } from 'react';

// ── Types ─────────────────────────────────────────────────────────────────────

interface SchemaProperty {
  type?: string;
  format?: string;
  description?: string;
  enum?: string[];
  items?: { type?: string };
}

interface SchemaObject {
  type?: string;
  properties?: Record<string, SchemaProperty>;
  required?: string[];
}

interface MediaTypeObject {
  schema?: SchemaObject;
}

interface OpenApiSchema {
  openapi?: string;
  swagger?: string;
  info?: { title?: string; version?: string; description?: string };
  paths?: Record<string, Record<string, OpenApiOperation>>;
}

interface OpenApiOperation {
  summary?: string;
  description?: string;
  parameters?: OpenApiParameter[];
  requestBody?: {
    description?: string;
    required?: boolean;
    content?: Record<string, MediaTypeObject>;
  };
  responses?: Record<string, {
    description?: string;
    content?: Record<string, MediaTypeObject>;
  }>;
  tags?: string[];
}

interface OpenApiParameter {
  name: string;
  in: string;
  required?: boolean;
  description?: string;
  schema?: { type?: string; enum?: string[] };
}

// ── Helpers ───────────────────────────────────────────────────────────────────

const HTTP_METHODS = ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'];

const METHOD_COLORS: Record<string, string> = {
  get:     'bg-green-100 text-green-700',
  post:    'bg-blue-100 text-blue-700',
  put:     'bg-orange-100 text-orange-700',
  patch:   'bg-yellow-100 text-yellow-700',
  delete:  'bg-red-100 text-red-700',
  head:    'bg-gray-100 text-gray-600',
  options: 'bg-gray-100 text-gray-600',
};

const STATUS_COLORS: Record<string, string> = {
  '2': 'text-green-600',
  '3': 'text-blue-600',
  '4': 'text-orange-600',
  '5': 'text-red-600',
};

function statusColor(code: string) {
  return STATUS_COLORS[code[0]] ?? 'text-gray-500';
}

function isOpenApi(schema: unknown): schema is OpenApiSchema {
  if (!schema || typeof schema !== 'object') return false;
  const s = schema as Record<string, unknown>;
  return (typeof s.openapi === 'string' || typeof s.swagger === 'string') && typeof s.paths === 'object';
}

function extractSchema(content?: Record<string, MediaTypeObject>): SchemaObject | null {
  if (!content) return null;
  const mediaType = content['application/json'] ?? Object.values(content)[0];
  return mediaType?.schema ?? null;
}

// ── Schema properties table ───────────────────────────────────────────────────

function SchemaPropertiesTable({ schema, label }: { schema: SchemaObject; label: string }) {
  const props = schema.properties;
  if (!props || Object.keys(props).length === 0) return null;
  const required = new Set(schema.required ?? []);

  return (
    <div>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">{label}</p>
      <div className="rounded-md border border-gray-200 overflow-hidden">
        {Object.entries(props).map(([name, prop], i) => (
          <div
            key={name}
            className={[
              'flex items-start gap-2 px-3 py-2 text-xs',
              i % 2 === 0 ? 'bg-white' : 'bg-gray-50/60',
            ].join(' ')}
          >
            {/* Field name */}
            <span className="font-mono text-gray-800 font-medium w-32 shrink-0">{name}</span>

            {/* Type */}
            <span className="text-blue-500 font-mono w-16 shrink-0">
              {prop.format ? `${prop.type}(${prop.format})` : (prop.type ?? '—')}
            </span>

            {/* Required badge */}
            <span className="w-14 shrink-0">
              {required.has(name) && (
                <span className="text-red-400 font-medium">required</span>
              )}
            </span>

            {/* Description / enum values */}
            <span className="text-gray-500 leading-relaxed min-w-0">
              {prop.description}
              {prop.enum && (
                <span className="ml-1 text-gray-400">
                  ({prop.enum.map(v => <code key={v} className="bg-gray-100 px-1 rounded">{v}</code>
                  ).reduce((a, b) => <>{a} | {b}</>)})
                </span>
              )}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Endpoint row ──────────────────────────────────────────────────────────────

function EndpointRow({ method, path, op }: { method: string; path: string; op: OpenApiOperation }) {
  const [open, setOpen] = useState(false);
  const hasDetails =
    (op.parameters && op.parameters.length > 0) ||
    op.requestBody ||
    (op.responses && Object.keys(op.responses).length > 0) ||
    op.description;

  const reqSchema = extractSchema(op.requestBody?.content);
  const hasRichBody = reqSchema?.properties && Object.keys(reqSchema.properties).length > 0;

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={() => hasDetails && setOpen((o) => !o)}
        className={[
          'w-full flex items-center gap-3 px-4 py-3 text-left transition-colors',
          hasDetails ? 'hover:bg-gray-50 cursor-pointer' : 'cursor-default',
          open ? 'bg-gray-50' : 'bg-white',
        ].join(' ')}
      >
        {/* Method badge */}
        <span className={`shrink-0 text-xs font-bold uppercase px-2 py-0.5 rounded font-mono w-16 text-center ${METHOD_COLORS[method] ?? 'bg-gray-100 text-gray-600'}`}>
          {method}
        </span>

        {/* Path */}
        <span className="font-mono text-sm text-gray-800 truncate flex-1">{path}</span>

        {/* Summary */}
        {op.summary && (
          <span className="text-xs text-gray-400 truncate hidden sm:block max-w-[200px]">{op.summary}</span>
        )}

        {/* Chevron */}
        {hasDetails && (
          <svg
            className={`shrink-0 text-gray-400 transition-transform ${open ? 'rotate-180' : ''}`}
            width="14" height="14" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        )}
      </button>

      {open && hasDetails && (
        <div className="px-4 pb-4 pt-3 border-t border-gray-100 bg-gray-50 space-y-4">
          {op.description && (
            <p className="text-gray-600 text-xs leading-relaxed">{op.description}</p>
          )}

          {/* Parameters */}
          {op.parameters && op.parameters.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Parameters</p>
              <div className="rounded-md border border-gray-200 overflow-hidden">
                {op.parameters.map((p, i) => (
                  <div
                    key={i}
                    className={[
                      'flex items-start gap-2 px-3 py-2 text-xs',
                      i % 2 === 0 ? 'bg-white' : 'bg-gray-50/60',
                    ].join(' ')}
                  >
                    <span className="font-mono text-gray-800 font-medium w-32 shrink-0">{p.name}</span>
                    <span className="text-gray-400 w-16 shrink-0">{p.in}</span>
                    <span className="text-blue-500 font-mono w-16 shrink-0">{p.schema?.type ?? '—'}</span>
                    <span className="w-14 shrink-0">
                      {p.required && <span className="text-red-400 font-medium">required</span>}
                    </span>
                    <span className="text-gray-500">
                      {p.description}
                      {p.schema?.enum && (
                        <span className="ml-1 text-gray-400">
                          ({p.schema.enum.join(' | ')})
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Request body */}
          {op.requestBody && (
            hasRichBody
              ? <SchemaPropertiesTable schema={reqSchema!} label="Request Body" />
              : (
                <div>
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1">Request Body</p>
                  <p className="text-xs text-gray-500">
                    {op.requestBody.description ?? Object.keys(op.requestBody.content ?? {}).join(', ')}
                  </p>
                </div>
              )
          )}

          {/* Responses */}
          {op.responses && Object.keys(op.responses).length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">Responses</p>
              {Object.entries(op.responses).map(([code, resp]) => {
                const respSchema = extractSchema(resp.content);
                const hasRespBody = respSchema?.properties && Object.keys(respSchema.properties).length > 0;
                return (
                  <div key={code} className="space-y-2">
                    <div className="flex items-center gap-3 text-xs">
                      <span className={`font-mono font-semibold w-10 shrink-0 ${statusColor(code)}`}>{code}</span>
                      <span className="text-gray-500">{resp.description ?? '—'}</span>
                    </div>
                    {hasRespBody && (
                      <div className="ml-14">
                        <SchemaPropertiesTable schema={respSchema!} label="Response Body" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface ApiSchemaViewerProps {
  schema: unknown;
}

export function ApiSchemaViewer({ schema }: ApiSchemaViewerProps) {
  if (!isOpenApi(schema)) {
    return (
      <pre className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-xs text-gray-700 overflow-auto max-h-[500px] leading-relaxed">
        {JSON.stringify(schema, null, 2)}
      </pre>
    );
  }

  const { info, paths } = schema;
  const endpoints: { method: string; path: string; op: OpenApiOperation }[] = [];

  for (const [path, methods] of Object.entries(paths ?? {})) {
    for (const method of HTTP_METHODS) {
      if (methods[method]) {
        endpoints.push({ method, path, op: methods[method] });
      }
    }
  }

  return (
    <div className="space-y-3">
      {/* Info header */}
      {info && (info.title || info.description) && (
        <div className="flex items-center gap-3 mb-1">
          {info.title && <span className="text-sm font-medium text-gray-700">{info.title}</span>}
          {info.version && (
            <span className="text-xs font-mono bg-gray-100 text-gray-500 px-2 py-0.5 rounded">
              {info.version}
            </span>
          )}
          {info.description && <span className="text-xs text-gray-400">{info.description}</span>}
        </div>
      )}

      {/* Endpoints */}
      {endpoints.length === 0 ? (
        <p className="text-sm text-gray-400">No endpoints defined.</p>
      ) : (
        <div className="space-y-2">
          {endpoints.map((e, i) => (
            <EndpointRow key={i} method={e.method} path={e.path} op={e.op} />
          ))}
        </div>
      )}
    </div>
  );
}
