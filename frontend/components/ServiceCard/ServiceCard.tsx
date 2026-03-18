import Link from 'next/link';
import { Badge } from '../Badge';
import { Service } from '../../types';

interface ServiceCardProps {
  service: Service;
  orgSlug: string;
  isAdmin?: boolean;
}

export function ServiceCard({ service, orgSlug, isAdmin = false }: ServiceCardProps) {
  return (
    <Link
      href={`/${orgSlug}/services/${service.id}`}
      className="group flex flex-col bg-white border border-gray-200 rounded-lg p-5 hover:border-[#1755C8] hover:shadow-sm transition-all h-[200px] overflow-hidden"
    >
      {/* Title row — max 2 lines, fixed height */}
      <div className="flex items-start justify-between gap-2 h-[44px] overflow-hidden shrink-0">
        <h3 className="text-[#1755C8] font-medium text-sm group-hover:underline leading-snug line-clamp-2">
          {service.name}
        </h3>
        {isAdmin && (
          <span
            className={[
              'shrink-0 text-xs px-2 py-0.5 rounded-full font-medium',
              service.published
                ? 'bg-green-50 text-green-700'
                : 'bg-yellow-50 text-yellow-700',
            ].join(' ')}
          >
            {service.published ? 'Published' : 'Unpublished'}
          </span>
        )}
      </div>

      {/* Description — max 3 lines, fixed height */}
      <div className="h-[60px] overflow-hidden shrink-0 mt-2">
        {service.latestDescription ? (
          <p className="text-gray-500 text-xs leading-5 line-clamp-3">
            {service.latestDescription}
          </p>
        ) : (
          <p className="text-gray-300 text-xs italic">No description</p>
        )}
      </div>

      {/* Badge — always at bottom */}
      <div className="mt-auto pt-3 border-t border-gray-100 shrink-0">
        <Badge count={service.versionCount} />
      </div>
    </Link>
  );
}
