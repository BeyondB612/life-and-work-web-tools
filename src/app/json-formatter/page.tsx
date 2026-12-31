import { ToolShell } from '@/components/ToolShell';
import { JsonFormatterTool } from '@/components/tools/JsonFormatterTool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('json-formatter');
  return (
    <ToolShell tool={tool}>
      <JsonFormatterTool />
    </ToolShell>
  );
}