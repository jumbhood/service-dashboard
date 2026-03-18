export default function DashboardLoading() {
  return (
    <div className="animate-pulse">
      <div className="flex items-center justify-between mb-6">
        <div className="h-8 w-32 bg-gray-100 rounded" />
        <div className="h-9 w-36 bg-gray-100 rounded" />
      </div>
      <div className="h-9 w-72 bg-gray-100 rounded mb-6" />
      <div className="grid grid-cols-4 gap-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-40 bg-gray-100 rounded-lg" />
        ))}
      </div>
    </div>
  );
}
