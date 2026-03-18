'use client';

import { useState, useCallback, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../context/AuthContext';
import { listServices, getServiceStats, ListServicesParams } from '../../api/services';
import { ServiceCard } from '../../components/ServiceCard';
import { SearchBar } from '../../components/SearchBar';
import { Pagination } from '../../components/Pagination';
import { Button } from '../../components/Button';
import { AddServiceModal } from '../../components/AddServiceModal';
import { useResponsiveGrid } from '../../hooks/useResponsiveGrid';

export default function OrgDashboardPage() {
  const { orgSlug } = useParams<{ orgSlug: string }>();
  const { user, isLoading: authLoading } = useAuth();
  const isAdmin = user?.role === 'ADMIN' && user?.orgSlug === orgSlug;
  const queryClient = useQueryClient();
  const { cols, limit, gridClass } = useResponsiveGrid();

  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [publishedFilter, setPublishedFilter] = useState<boolean | undefined>(undefined);
  const [showAddModal, setShowAddModal] = useState(false);

  // Reset to page 1 whenever the responsive limit changes
  useEffect(() => {
    setPage(1);
  }, [limit]);

  // Smooth scroll to top on page change
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  const params: ListServicesParams = {
    search: search || undefined,
    sort: 'createdAt',
    order: 'desc',
    page,
    limit,
    published: publishedFilter,
    orgSlug,
  };

  const { data, isLoading, isError } = useQuery({
    queryKey: ['services', orgSlug, user?.role, params],
    queryFn: () => listServices(params),
    enabled: !authLoading,
  });

  const { data: stats } = useQuery({
    queryKey: ['services-stats', orgSlug, user?.role],
    queryFn: () => getServiceStats(orgSlug),
    enabled: !authLoading && isAdmin,
  });

  const handleSearch = useCallback((value: string) => {
    setSearch(value);
    setPage(1);
    setPublishedFilter(undefined);
  }, []);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ['services', orgSlug] });
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-gray-900">Services</h1>
        {isAdmin && (
          cols === 1 ? (
            <Button
              onClick={() => setShowAddModal(true)}
              className="text-xl leading-none"
              aria-label="Add New Service"
            >
              +
            </Button>
          ) : (
            <Button onClick={() => setShowAddModal(true)}>Add New Service</Button>
          )
        )}
      </div>

      {isAdmin && stats && (
        <div className="flex gap-3 mb-6">
          {([
            { label: 'Total',       value: stats.total,       filterVal: undefined,  numColor: 'text-gray-700',   activeRing: 'ring-gray-300',   activeBg: 'bg-gray-100' },
            { label: 'Published',   value: stats.published,   filterVal: true,       numColor: 'text-green-600',  activeRing: 'ring-green-300',  activeBg: 'bg-green-50' },
            { label: 'Unpublished', value: stats.unpublished, filterVal: false,      numColor: 'text-yellow-600', activeRing: 'ring-yellow-300', activeBg: 'bg-yellow-50' },
          ] as const).map(({ label, value, filterVal, numColor, activeRing, activeBg }) => {
            const isActive = publishedFilter === filterVal;
            return (
              <button
                key={label}
                onClick={() => { setPublishedFilter(isActive ? undefined : filterVal); setPage(1); }}
                className={[
                  'flex-1 sm:flex-none flex flex-col sm:flex-row items-center gap-0.5 sm:gap-2 rounded-lg px-3 sm:px-4 py-2.5 border transition-all',
                  isActive
                    ? `${activeBg} border-transparent ring-2 ${activeRing}`
                    : 'bg-gray-50 border-gray-100 hover:bg-gray-100',
                ].join(' ')}
              >
                <span className={`text-xl font-semibold leading-none ${numColor}`}>{value}</span>
                <span className="text-xs text-gray-400">{label}</span>
              </button>
            );
          })}
        </div>
      )}

      <div className="mb-6">
        <SearchBar
          value={search}
          onChange={handleSearch}
          placeholder="Search"
          className={cols <= 2 ? 'w-full' : 'w-72'}
        />
      </div>

      {(isLoading || authLoading) && (
        <div className={`grid ${gridClass} gap-4`}>
          {Array.from({ length: limit }).map((_, i) => (
            <div key={i} className="h-[200px] bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
      )}

      {isError && (
        <div className="text-center py-16 text-red-500 text-sm">
          Failed to load services. Please try again.
        </div>
      )}

      {!isLoading && !authLoading && !isError && data && (
        <>
          {data.data.length === 0 ? (
            <div className="text-center py-16">
              <p className="text-gray-400 text-sm">
                {search ? `No services match "${search}"` : 'No services yet.'}
              </p>
            </div>
          ) : (
            <div className={`grid ${gridClass} gap-4`}>
              {data.data.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  orgSlug={orgSlug}
                  isAdmin={isAdmin}
                />
              ))}
              {/* empty placeholders to fill the remaining slots so the grid height stays fixed */}
              {Array.from({ length: limit - data.data.length }).map((_, i) => (
                <div key={`placeholder-${i}`} className="h-[200px]" />
              ))}
            </div>
          )}

          <Pagination
            page={page}
            totalPages={data.meta.totalPages}
            total={data.meta.total}
            limit={limit}
            onPageChange={setPage}
          />
        </>
      )}

      {showAddModal && (
        <AddServiceModal
          onClose={() => setShowAddModal(false)}
          onCreated={() => {
            setShowAddModal(false);
            invalidate();
          }}
        />
      )}
    </div>
  );
}
