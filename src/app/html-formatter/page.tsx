import { ToolShell } from '@/components/ToolShell';
import { HtmlFormatterTool } from '@/components/tools/HtmlFormatterTool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('html-formatter');
  return (
    <ToolShell tool={tool}>
      <HtmlFormatterTool />
    </ToolShell>
  );
}