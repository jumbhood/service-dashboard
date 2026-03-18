'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../../../context/AuthContext';
import { getService, togglePublish, deleteService, updateService } from '../../../../api/services';
import { listVersions, getVersion, deleteVersion } from '../../../../api/versions';
import { VersionNav } from '../../../../components/VersionNav';
import { VersionDetail } from '../../../../components/VersionDetail';
import { Button } from '../../../../components/Button';
import { DeleteServiceModal } from '../../../../components/DeleteServiceModal';
import { DeleteVersionModal } from '../../../../components/DeleteVersionModal/DeleteVersionModal';
import { PublishConfirmModal } from '../../../../components/PublishConfirmModal';
import { AddVersionModal } from '../../../../components/AddVersionModal';
import { EditVersionModal } from '../../../../components/EditVersionModal';
import { useResponsiveGrid } from '../../../../hooks/useResponsiveGrid';
import { VersionDropdown } from '../../../../components/VersionDropdown';

export default function ServiceDetailPage() {
  const { orgSlug, id } = useParams<{ orgSlug: string; id: string }>();
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN' && user?.orgSlug === orgSlug;
  const router = useRouter();
  const queryClient = useQueryClient();

  const { cols } = useResponsiveGrid();
  const isMobile = cols === 1;

  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [deleteVersionId, setDeleteVersionId] = useState<string | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [showAddVersionModal, setShowAddVersionModal] = useState(false);
  const [showEditVersionModal, setShowEditVersionModal] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');

  const { data: service, isLoading: serviceLoading } = useQuery({
    queryKey: ['service', id, user?.role],
    queryFn: () => getService(id, orgSlug),
    enabled: !authLoading,
  });

  const { data: versions, isLoading: versionsLoading } = useQuery({
    queryKey: ['versions', id, user?.role],
    queryFn: () => listVersions(id, orgSlug),
    enabled: !authLoading,
    select: (data) => {
      if (!selectedVersionId && data.length > 0) {
        setSelectedVersionId(data[0].id);
      }
      return data;
    },
  });

  const activeVersionId = selectedVersionId ?? versions?.[0]?.id;

  const { data: activeVersion, isLoading: versionLoading } = useQuery({
    queryKey: ['version', id, activeVersionId],
    queryFn: () => getVersion(id, activeVersionId!, orgSlug),
    enabled: !!activeVersionId,
  });

  async function handlePublishToggle() {
    if (!service) return;
    setPublishing(true);
    await togglePublish(service.id);
    queryClient.invalidateQueries({ queryKey: ['service', id] });
    queryClient.invalidateQueries({ queryKey: ['services', orgSlug] });
    queryClient.invalidateQueries({ queryKey: ['services-stats', orgSlug] });
    setPublishing(false);
  }

  async function handleDelete() {
    await deleteService(id);
    queryClient.invalidateQueries({ queryKey: ['services', orgSlug] });
    queryClient.invalidateQueries({ queryKey: ['services-stats', orgSlug] });
    router.push(`/${orgSlug}`);
  }

  function startRename() {
    setNameInput(service?.name ?? '');
    setEditingName(true);
  }

  async function handleRename() {
    const trimmed = nameInput.trim();
    if (!trimmed || trimmed === service?.name) { setEditingName(false); return; }
    await updateService(id, trimmed);
    queryClient.invalidateQueries({ queryKey: ['service', id] });
    queryClient.invalidateQueries({ queryKey: ['services', orgSlug] });
    setEditingName(false);
  }

  async function handleDeleteVersion(versionId: string) {
    await deleteVersion(id, versionId);
    if (selectedVersionId === versionId) setSelectedVersionId(null);
    queryClient.invalidateQueries({ queryKey: ['versions', id] });
    queryClient.invalidateQueries({ queryKey: ['services', orgSlug] });
  }

  const isLoading = serviceLoading || versionsLoading;

  return (
    <div>
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-400 mb-6">
        <Link href={`/${orgSlug}`} className="hover:text-[#1755C8] transition-colors">
          Services
        </Link>
        <span>/</span>
        <span className="text-gray-700">{service?.name ?? '…'}</span>
      </nav>

      {isLoading ? (
        <div className="flex gap-8 animate-pulse">
          <div className="w-48 shrink-0 flex flex-col gap-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 bg-gray-100 rounded-md" />
            ))}
          </div>
          <div className="flex-1 flex flex-col gap-3">
            <div className="h-8 w-48 bg-gray-100 rounded" />
            <div className="h-4 w-full bg-gray-100 rounded" />
            <div className="h-4 w-3/4 bg-gray-100 rounded" />
          </div>
        </div>
      ) : (
        <>
          {/* Service header */}
          <div className={`mb-8 ${isMobile ? 'flex flex-col gap-3' : 'flex items-center justify-between gap-4'}`}>
            <div className="flex items-center gap-3">
              {isAdmin && editingName ? (
                <form onSubmit={(e) => { e.preventDefault(); handleRename(); }} className="flex items-center gap-2">
                  <input
                    autoFocus
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Escape' && setEditingName(false)}
                    onBlur={handleRename}
                    className="text-2xl font-semibold text-gray-900 border-b-2 border-[#1755C8] bg-transparent outline-none w-64"
                  />
                </form>
              ) : (
                <h1 className="text-2xl font-semibold text-gray-900">{service?.name}</h1>
              )}
              {isAdmin && service && !editingName && (
                <button
                  onClick={startRename}
                  title="Rename service"
                  className="p-1 rounded text-gray-400 hover:text-[#1755C8] hover:bg-[#EEF3FC] transition-colors"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4Z" />
                  </svg>
                </button>
              )}
              {isAdmin && service && !isMobile && (
                <span
                  className={[
                    'text-xs px-2 py-1 rounded-full font-medium',
                    service.published
                      ? 'bg-green-50 text-green-700'
                      : 'bg-yellow-50 text-yellow-700',
                  ].join(' ')}
                >
                  {service.published ? 'Published' : 'Unpublished'}
                </span>
              )}
            </div>

            {isAdmin && service && (
              <div className="flex items-center gap-2">
                {/* Status badge on its own row on mobile */}
                {isMobile && (
                  <span
                    className={[
                      'text-xs px-2 py-1 rounded-full font-medium',
                      service.published
                        ? 'bg-green-50 text-green-700'
                        : 'bg-yellow-50 text-yellow-700',
                    ].join(' ')}
                  >
                    {service.published ? 'Published' : 'Unpublished'}
                  </span>
                )}
                <div className="flex items-center gap-2 ml-auto">
                <button
                  disabled={publishing}
                  onClick={service.published ? handlePublishToggle : () => setShowPublishModal(true)}
                  className={[
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-sm font-medium border transition-colors disabled:opacity-50',
                    service.published
                      ? 'border-green-300 text-green-700 hover:bg-green-50'
                      : 'border-[#1755C8] text-[#1755C8] hover:bg-[#EEF3FC]',
                  ].join(' ')}
                >
                  {publishing ? (
                    '…'
                  ) : service.published ? (
                    <>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                      Unpublish
                    </>
                  ) : (
                    <>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      Publish
                    </>
                  )}
                </button>

                <button
                  onClick={() => setShowDeleteModal(true)}
                  title="Delete service"
                  className="p-1.5 rounded text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
                    <path d="M10 11v6M14 11v6" />
                    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
                  </svg>
                </button>
                </div>
              </div>
            )}
          </div>

          {/* Versions */}
          {versions && versions.length === 0 && (
            <div className="w-48">
              <VersionNav
                versions={[]}
                selectedId=""
                onSelect={() => {}}
                onAdd={isAdmin ? () => setShowAddVersionModal(true) : undefined}
              />
            </div>
          )}

          {versions && versions.length > 0 && (
            <>
              {/* Mobile: dropdown + add button */}
              {isMobile && (
                <div className="flex items-center gap-2 mb-4">
                  <VersionDropdown
                    versions={versions}
                    selectedId={activeVersionId ?? ''}
                    onSelect={setSelectedVersionId}
                  />
                  {isAdmin && (
                    <Button onClick={() => setShowAddVersionModal(true)} className="shrink-0">
                      + Add
                    </Button>
                  )}
                </div>
              )}

              <div className={isMobile ? '' : 'flex gap-10'}>
                {/* Desktop sidebar */}
                {!isMobile && (
                  <div className="w-48 shrink-0">
                    <VersionNav
                      versions={versions}
                      selectedId={activeVersionId ?? ''}
                      onSelect={setSelectedVersionId}
                      onAdd={isAdmin ? () => setShowAddVersionModal(true) : undefined}
                      onDelete={isAdmin ? setDeleteVersionId : undefined}
                    />
                  </div>
                )}

                {/* Version detail */}
                <div className="flex-1 min-w-0">
                  {versionLoading && (
                    <div className="animate-pulse flex flex-col gap-3">
                      <div className="h-8 w-32 bg-gray-100 rounded" />
                      <div className="h-4 w-full bg-gray-100 rounded" />
                      <div className="h-4 w-2/3 bg-gray-100 rounded" />
                    </div>
                  )}
                  {activeVersion && !versionLoading && (
                    <VersionDetail
                      version={activeVersion}
                      onEdit={isAdmin ? () => setShowEditVersionModal(true) : undefined}
                    />
                  )}
                </div>
              </div>
            </>
          )}
        </>
      )}

      {showPublishModal && service && (
        <PublishConfirmModal
          serviceName={service.name}
          onClose={() => setShowPublishModal(false)}
          onConfirm={async () => {
            await handlePublishToggle();
            setShowPublishModal(false);
          }}
        />
      )}

      {showDeleteModal && service && (
        <DeleteServiceModal
          serviceName={service.name}
          onClose={() => setShowDeleteModal(false)}
          onConfirm={handleDelete}
        />
      )}

      {deleteVersionId && versions && (
        <DeleteVersionModal
          versionNumber={versions.find(v => v.id === deleteVersionId)?.versionNumber ?? ''}
          onClose={() => setDeleteVersionId(null)}
          onConfirm={async () => {
            await handleDeleteVersion(deleteVersionId);
            setDeleteVersionId(null);
          }}
        />
      )}

      {showEditVersionModal && activeVersion && (
        <EditVersionModal
          version={activeVersion}
          serviceId={id}
          onClose={() => setShowEditVersionModal(false)}
          onSaved={() => {
            setShowEditVersionModal(false);
            queryClient.invalidateQueries({ queryKey: ['version', id, activeVersion.id] });
            queryClient.invalidateQueries({ queryKey: ['versions', id] });
            queryClient.invalidateQueries({ queryKey: ['services', orgSlug] });
          }}
        />
      )}

      {showAddVersionModal && (
        <AddVersionModal
          serviceId={id}
          onClose={() => setShowAddVersionModal(false)}
          onCreated={() => {
            setShowAddVersionModal(false);
            queryClient.invalidateQueries({ queryKey: ['versions', id] });
            queryClient.invalidateQueries({ queryKey: ['services', orgSlug] });
          }}
        />
      )}
    </div>
  );
}
