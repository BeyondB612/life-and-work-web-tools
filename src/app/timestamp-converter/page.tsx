import { ToolShell } from '@/components/ToolShell';
import { TimestampConverterTool } from '@/components/tools/TimestampConverterTool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('timestamp-converter');
  return (
    <ToolShell tool={tool}>
      <TimestampConverterTool />
    </ToolShell>
  );
}