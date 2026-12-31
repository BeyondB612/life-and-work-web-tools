import Link from 'next/link';
import { ToolDirectory } from '@/components/ToolDirectory';

export default function NotFound() {
  return (
    <div className="relative flex min-h-dvh flex-col bg-[#090d16]">
      <div
        aria-hidden
        className="pointer-events-none fixed inset-x-0 top-0 h-80 bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.12),transparent_65%)]"
      />
      <main className="safe-top relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6">
        <p className="font-code text-xs font-semibold uppercase tracking-widest text-emerald-400">
          404 · Not Found
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
          Page not found
        </h1>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-400">
          The page you requested does not exist or has moved. Choose one of the browser tools below
          or return to the full tool directory.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-emerald-400"
        >
          Browse all tools →
        </Link>
      </main>
      <ToolDirectory />
    </div>
  );
}
