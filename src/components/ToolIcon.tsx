import type { ToolDefinition } from '@/lib/tools';

interface ToolIconProps {
  tool: ToolDefinition;
  size?: 'sm' | 'md';
}

export function ToolIcon({ tool, size = 'md' }: ToolIconProps) {
  const boxClass = size === 'sm' ? 'h-9 w-9' : 'h-10 w-10';

  return (
    <span
      className={`font-code flex ${boxClass} shrink-0 items-center justify-center rounded-xl text-xs font-bold tracking-tight ring-1 ring-white/15`}
      style={{ backgroundColor: `${tool.accentHex}26`, color: tool.accentHex }}
      aria-hidden
    >
      {tool.slug === 'timestamp-converter' ? (
        <svg
          className={size === 'sm' ? 'h-5 w-5' : 'h-5 w-5'}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15.5 14" />
        </svg>
      ) : (
        tool.iconGlyph
      )}
    </span>
  );
}
