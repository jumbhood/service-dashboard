export default function ServiceDetailLoading() {
  return (
    <div className="animate-pulse">
      <div className="h-4 w-40 bg-gray-100 rounded mb-6" />
      <div className="h-8 w-48 bg-gray-100 rounded mb-8" />
      <div className="flex gap-10">
        <div className="w-48 shrink-0 flex flex-col gap-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="h-12 bg-gray-100 rounded-md" />
          ))}
        </div>
        <div className="flex-1 flex flex-col gap-3">
          <div className="h-8 w-32 bg-gray-100 rounded" />
          <div className="h-4 w-full bg-gray-100 rounded" />
          <div className="h-4 w-3/4 bg-gray-100 rounded" />
          <div className="h-4 w-1/2 bg-gray-100 rounded" />
        </div>
      </div>
    </div>
  );
}
