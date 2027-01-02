const paths = {
  arrow: 'M7 17 17 7M9 7h8v8', plus: 'M12 5v14M5 12h14', sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5', hint: 'M9 17h6M10 20.500h4M12 3.500a6 6 0 0 0-3.500 10.900c.4.300.5.700.5 1.100V17h6v-1.500c0-.4.1-.8.5-1.100A6 6 0 0 0 12 3.500z', medal: 'M8 3l4 7 4-7M12 10a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11z', minus: 'M5 12h14', pause: 'M9 6v12M15 6v12', play: 'M8 5.5v13l10-6.5z', menu: 'M4 8h16M4 16h16', close: 'M6 6l12 12M18 6 6 18', next: 'M6 6l8 6-8 6zM18 6v12', replay: 'M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5', phone: 'M6.5 3.5 9 4l1 4-2 1.7a12 12 0 0 0 6.3 6.3L16 14l4 1 .5 2.500c0 1.700-1.400 3-3 3C10 20.500 3.500 14 3.500 6.500c0-1.600 1.300-3 3-3z', chat: 'M4 20l1.300-4A8 8 0 1 1 8.500 19zM9 9.500c.3 2.800 2.700 5.200 5.500 5.500l1-1.600-2-1-1 .8a5 5 0 0 1-2-2l.8-1-1-2z', github: 'M9 19c-4 1.300-4-2-6-2.500M15 21v-3.500c0-1 .1-1.400-.5-2 2.800-.3 5.500-1.400 5.500-6a4.600 4.600 0 0 0-1.300-3.200 4.200 4.200 0 0 0-.1-3.200s-1-.3-3.500 1.300a12 12 0 0 0-6.200 0C6.500 2.800 5.400 3.100 5.400 3.100a4.200 4.200 0 0 0-.1 3.200A4.600 4.600 0 0 0 4 9.500c0 4.600 2.700 5.700 5.500 6-.6.6-.6 1.200-.5 2V21', mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
}
export function Icon({ name, size = 20 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={name === 'play' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  )
}
