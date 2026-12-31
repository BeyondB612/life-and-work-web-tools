import { ToolShell } from '@/components/ToolShell';
import { PngToJpgTool } from '@/components/tools/PngToJpgTool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('png-to-jpg');
  return (
    <ToolShell tool={tool}>
      <PngToJpgTool />
    </ToolShell>
  );
}