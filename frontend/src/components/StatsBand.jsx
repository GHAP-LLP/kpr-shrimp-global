// Row of headline figures. `dark` is for frost-900 bands (neon-500 passes
// contrast there); the light variant uses ink-900 on white.
export default function StatsBand({ stats, dark = false, testId = 'stats-band' }) {
  return (
    <section className={dark ? 'bg-frost-900 border-y border-white/10' : 'bg-white border-b border-ice-300'} data-testid={testId}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <dl className={`grid grid-cols-2 lg:grid-cols-4 gap-px ${dark ? 'bg-white/10' : 'bg-ice-300'}`}>
          {stats.map(stat => (
            <div key={stat.label} className={`${dark ? 'bg-frost-900' : 'bg-white'} px-4 sm:px-6 py-7 flex flex-col-reverse`}>
              <dt className={`text-[11px] uppercase tracking-widest font-inter ${dark ? 'text-frost-500' : 'text-frost-700'}`}>{stat.label}</dt>
              <dd className={`font-fraunces text-3xl sm:text-4xl mb-1 ${dark ? 'text-neon-500' : 'text-ink-900'}`}>{stat.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
