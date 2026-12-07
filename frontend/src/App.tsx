export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <header style={{ backgroundColor: 'var(--color-brand)', color: 'var(--color-brand-foreground)' }}>
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <img src="/assets/brand/logo.png" alt="Ryder" className="h-9 w-auto object-contain" />
          <span className="text-sm opacity-90">Musanze, Rwanda</span>
        </div>
      </header>
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8">
        <h1 className="text-xl font-semibold">Ride Discovery</h1>
        <p className="text-sm mt-2" style={{ color: 'var(--color-muted)' }}>
          Application foundation initialized.
        </p>
      </main>
    </div>
  );
}
