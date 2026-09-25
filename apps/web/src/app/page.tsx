import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-mira-900 mb-4">MIRA OS</h1>
        <p className="text-lg text-gray-600 mb-2">Système d&apos;exploitation numérique</p>
        <p className="text-sm text-gray-400">v0.1.0 — Phase 1</p>
        <Link
          href="/login"
          className="mt-8 inline-flex rounded-lg bg-mira-600 px-5 py-3 font-semibold text-white hover:bg-mira-700"
        >
          Accéder à MIRA OS
        </Link>
      </div>
    </main>
  );
}
