const drawings: Readonly<Record<string, string>> = {
  processor: 'M6 6h12v12H6z M9 9h6v6H9z M8 2v4 M12 2v4 M16 2v4 M8 18v4 M12 18v4 M16 18v4 M2 8h4 M2 12h4 M2 16h4 M18 8h4 M18 12h4 M18 16h4',
  memory: 'M3 6h18v11H3z M6 9h3v5H6z M11 9h3v5h-3z M16 9h2v5h-2z M6 17v3 M10 17v3 M14 17v3 M18 17v3',
  storage: 'M4 4h16v16H4z M4 15h16 M7 18h1 M11 18h1',
  display: 'M3 3h18v14H3z M12 17v4 M8 21h8',
  convertible: 'M4 3h16v13H4z M4 16l-2 5h20l-2-5 M9 19h6',
  hinge: 'M6 3h4v18H6z M14 3h4v18h-4z M10 7h4 M10 12h4 M10 17h4',
  information: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 11v6 M12 7h.01',
  check: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M7 12l3 3 7-7',
  battery: 'M2 6h18v12H2z M20 10h2v4h-2 M6 10h3 M7.5 8.5v3 M13 10h3',
  'shield-check': 'M12 2l9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6z M7 12l3 3 7-7',
  truck: 'M2 5h12v12H2z M14 9h4l4 4v4h-8 M7 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4 M18 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4',
  zap: 'M13 2L3 14h8l-1 8 11-13h-8z',
  clock: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20 M12 6v6l4 2',
  card: 'M3 5h18v14H3z M3 9h18 M6 15h4',
  package: 'M12 2l9 5v10l-9 5-9-5V7z M3 7l9 5 9-5 M12 12v10 M7.5 4.5l9 5v5',
  copy: 'M9 9h12v12H9z M5 15H3V3h12v2',
  upi: 'M4 4h5v5H4z M15 4h5v5h-5z M4 15h5v5H4z M15 15h2v2h3v3h-5 M12 4v5 M4 12h5 M12 12h8 M12 15v5',
  cod: 'M2 6h20v12H2z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6 M5 9h1 M18 15h1',
  shield: 'M12 2l9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6z',
  return: 'M3 10a9 9 0 1 1 2 8 M3 3v7h7',
}
const aliases: Readonly<Record<string, string>> = {
  cpu: 'processor', ram: 'memory', ssd: 'storage', screen: 'display',
  'hard-drive': 'storage', monitor: 'display', laptop: 'convertible', 'form factor': 'convertible',
}

export function ProductIcon({ kind }: { readonly kind: string }) {
  const key = kind.trim().toLowerCase()
  const name = Object.hasOwn(aliases, key) ? aliases[key]! : key
  return <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
    strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
    <path d={Object.hasOwn(drawings, name) ? drawings[name] : drawings.information} />
  </svg>
}
