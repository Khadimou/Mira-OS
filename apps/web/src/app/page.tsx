export default function Home() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-mira-900 mb-4">MIRA OS</h1>
        <p className="text-lg text-gray-600 mb-2">
          Système d&apos;exploitation numérique
        </p>
        <p className="text-sm text-gray-400">v0.1.0 — Phase 0</p>
        <div className="mt-8 p-4 bg-white rounded-lg shadow-sm border">
          <p className="text-sm text-gray-500">
            API : <code className="bg-gray-100 px-2 py-1 rounded">localhost:3001/api/v1/health</code>
          </p>
          <p className="text-sm text-gray-500 mt-1">
            Docs : <code className="bg-gray-100 px-2 py-1 rounded">localhost:3001/docs</code>
          </p>
        </div>
      </div>
    </main>
  );
}
