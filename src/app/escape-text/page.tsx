import { ToolShell } from '@/components/ToolShell';
import { EscapeTextTool } from '@/components/tools/EscapeTextTool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('escape-text');
  return (
    <ToolShell tool={tool}>
      <EscapeTextTool />
    </ToolShell>
  );
}