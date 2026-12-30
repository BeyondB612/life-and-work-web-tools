import { redirect } from 'next/navigation';
import { ToolDirectory } from '@/components/ToolDirectory';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ join?: string | string[] }>;
}) {
  const { join } = await searchParams;
  if (typeof join === 'string') {
    redirect(`/temp-file-transfer/?join=${encodeURIComponent(join)}`);
  }

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">Tools</h1>
        <p className="mt-3 text-slate-400">Independent tools for life and work.</p>
        <p className="mt-2 text-sm text-slate-500">Choose a tool below to get started.</p>
      </main>
      <ToolDirectory />
    </div>
  );
}
