import { ToolShell } from '@/components/ToolShell';
import { UuidGeneratorTool } from '@/components/tools/UuidGeneratorTool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('uuid-generator');
  return (
    <ToolShell tool={tool}>
      <UuidGeneratorTool />
    </ToolShell>
  );
}