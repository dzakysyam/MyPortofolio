// Ikon SVG ringan, menggantikan pustaka ikon
export function make(d: string) {
  return function Icon({ size = 24 }: { size?: number }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d={d} />
      </svg>
    )
  }
}
export const ArrowUpRight = make('M7 17 17 7M7 7h10v10')
export const ArrowDownRight = make('m7 7 10 10M17 7v10H7')
export const ArrowLeft = make('M19 12H5M12 19l-7-7 7-7')
export const ArrowRight = make('M5 12h14M12 5l7 7-7 7')
export const ArrowUp = make('M12 19V5M5 12l7-7 7 7')
export const Plus = make('M5 12h14M12 5v14')
export const X = make('M18 6 6 18M6 6l12 12')
export const Menu = make('M4 6h16M4 12h16M4 18h16')
export const Moon = make('M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z')
export const Sun = make(
  'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
)
export const Volume2 = make(
  'M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14',
)
export const VolumeX = make('M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6')
export const Download = make(
  'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3',
)
export const Pause = make('M8 5v14M16 5v14')
export const Play = make('M7 4l13 8-13 8z')
export const LayoutGrid = make(
  'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
)
export const Orbit = make(
  'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM21 12c0 2.5-4 4.5-9 4.5S3 14.5 3 12s4-4.5 9-4.5 9 2 9 4.5z',
)
export const Copy = make(
  'M9 9h11v11H9zM5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1',
)
export const Check = make('M20 6 9 17l-5-5')
export const Command = make(
  'M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3',
)
export const Network = make(
  'M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM5 16v-3h14v3M12 8v5',
)
export const ScanLine = make(
  'M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10',
)
export const Panels = make('M3 3h18v18H3zM3 9h18M9 21V9')
