export default function App() {
  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 flex items-center justify-center px-6">
      <div className="max-w-xl w-full border border-neutral-800 bg-neutral-900/60 p-8 sm:p-10">
        <p className="text-xs uppercase tracking-[0.2em] text-neutral-400 mb-3">
          Hasaan-akh / -Halden-Sudio-WaaS
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-white mb-3">
          Halden Studio WaaS
        </h1>
        <p className="text-base text-neutral-300 leading-relaxed mb-6">
          The website-as-a-service Platform.
        </p>
        <div className="border-t border-neutral-800 pt-5 text-sm text-neutral-400 leading-relaxed">
          The imported repository only contained <code className="text-neutral-200">README.md</code>,
          so a minimal Vite + React server has been initialized on port 3000 to boot the app.
          Add your platform modules or ask to build out specific features.
        </div>
      </div>
    </main>
  );
}
