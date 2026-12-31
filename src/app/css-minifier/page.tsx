import { ToolShell } from '@/components/ToolShell';
import { CssMinifierTool } from '@/components/tools/CssMinifierTool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('css-minifier');
  return (
    <ToolShell tool={tool}>
      <CssMinifierTool />
    </ToolShell>
  );
}