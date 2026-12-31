const paths = {
  arrow: 'M7 17 17 7M9 7h8v8', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', pause: 'M9 6v12M15 6v12', play: 'M8 5.5v13l10-6.5z', menu: 'M4 8h16M4 16h16', close: 'M6 6l12 12M18 6 6 18', mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
}
export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
