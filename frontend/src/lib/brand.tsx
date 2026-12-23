import { brands } from './brandPaths'
// Ikon teknologi, pustaka tanpa logo resmi memakai lambang umum
const generic: Record<string, string> = {
  SQL: 'M12 3c4.4 0 8 1.3 8 3s-3.6 3-8 3-8-1.3-8-3 3.600-3 8-3zM4 6v12c0 1.700 3.600 3 8 3s8-1.300 8-3V6M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3',
  NLP: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
  Matplotlib: 'M4 4v16h16M7 15l4-5 3 3 5-7',
  Seaborn: 'M4 4v16h16M8 16v-4M12 16V8M16 16v-6',
  'REST API': 'M8 4c-3 0-1 7-4 8 3 1 1 8 4 8M16 4c3 0 1 7 4 8-3 1-1 8-4 8',
}
const fallback = 'm8 7-5 5 5 5M16 7l5 5-5 5'
export function Brand({ name }: { name: string }) {
  const b = brands[name]
  return b ? (
    <svg className="brand" viewBox={b.box} fill="currentColor" aria-hidden="true">
      <path d={b.d} />
    </svg>
  ) : (
    <svg className="brand" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={generic[name] || fallback} />
    </svg>
  )
}
