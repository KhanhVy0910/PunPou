interface PkAvatarProps {
  name: string;
  color?: string;
  size?: 'sm' | 'md' | 'lg';
  online?: boolean;
  showStatusDot?: boolean;
}

export function PkAvatar({
  name,
  color = '#4f46e5',
  size = 'md',
  online = true,
  showStatusDot = false,
}: PkAvatarProps) {
  const initial = (name.trim().charAt(0) || 'P').toUpperCase();

  const sizeClass =
    size === 'sm'
      ? 'h-9 w-9 text-sm'
      : size === 'lg'
        ? 'h-16 w-16 text-2xl'
        : 'h-11 w-11 text-base';

  const dotSizeClass = size === 'lg' ? 'h-4 w-4 border-2' : 'h-3 w-3 border-2';

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`flex items-center justify-center rounded-2xl font-bold text-white shadow-xs select-none ${sizeClass}`}
        style={{ backgroundColor: color }}
      >
        {initial}
      </div>
      {showStatusDot && (
        <span
          className={`absolute -bottom-0.5 -right-0.5 rounded-full border-white ${dotSizeClass} ${
            online ? 'bg-emerald-500' : 'bg-rose-500'
          }`}
          title={online ? 'Đang kết nối' : 'Mất kết nối'}
        />
      )}
    </div>
  );
}
