interface BadgeProps {
  count: number;
  label?: string;
}

export function Badge({ count, label = 'Versions' }: BadgeProps) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#EEF3FC] text-[#1755C8] text-xs font-semibold">
        {count}
      </span>
      <span className="text-sm text-gray-600">{label}</span>
    </div>
  );
}
