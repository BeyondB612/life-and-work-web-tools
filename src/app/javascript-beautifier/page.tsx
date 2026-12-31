import { ToolShell } from '@/components/ToolShell';
import { JavascriptBeautifierTool } from '@/components/tools/JavascriptBeautifierTool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('javascript-beautifier');
  return (
    <ToolShell tool={tool}>
      <JavascriptBeautifierTool />
    </ToolShell>
  );
}