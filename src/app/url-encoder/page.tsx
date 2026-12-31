import { ToolShell } from '@/components/ToolShell';
import { UrlEncoderTool } from '@/components/tools/UrlEncoderTool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('url-encoder');
  return (
    <ToolShell tool={tool}>
      <UrlEncoderTool />
    </ToolShell>
  );
}