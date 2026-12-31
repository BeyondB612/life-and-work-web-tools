import { ToolShell } from '@/components/ToolShell';
import { Base64Tool } from '@/components/tools/Base64Tool';
import { getToolBySlug } from '@/lib/tools';

export default function ToolPage() {
  const tool = getToolBySlug('base64');
  return (
    <ToolShell tool={tool}>
      <Base64Tool />
    </ToolShell>
  );
}