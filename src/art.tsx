import type { ReactNode } from 'react'

const glyphs: Record<string, ReactNode> = {
  paw: <><ellipse cx="6.4" cy="9.2" rx="2" ry="2.6" transform="rotate(-24 6.4 9.2)"/><ellipse cx="10.5" cy="6.7" rx="1.9" ry="2.5"/><ellipse cx="15" cy="7.1" rx="1.9" ry="2.5" transform="rotate(14 15 7.1)"/><ellipse cx="18.6" cy="10.4" rx="1.8" ry="2.4" transform="rotate(27 18.6 10.4)"/><path d="M7 17.5c-.3-2.5 2.6-5.8 5.1-5.8s5.5 3.3 5.1 5.8c-.4 2.7-3.5 1.2-5.1 1.2S7.4 20.2 7 17.5Z"/></>,
  cat: <><path d="M4.5 12V5l5 3h5l5-3v7a5 5 0 0 1-5 7h-5a5 5 0 0 1-5-7Z"/><path d="M8.4 13h.7m5.8 0h.7M11.4 15.5h1.2"/></>,
  heart: <path d="M20.5 5.9c-2.3-2-5.8-1.3-8.5 1.5C9.3 4.6 5.8 3.9 3.5 5.9c-2.4 2.2-2 5.8.2 8.2 2 2.2 5 4.5 8.3 6.7 3.3-2.2 6.3-4.5 8.3-6.7 2.2-2.4 2.6-6 .2-8.2Z"/>,
  undo: <path d="M9 6 4 11l5 4m-5-4h10a5 5 0 0 1 0 10h-2"/>,
  restart: <><path d="M4.2 10a8 8 0 1 1 1.4 7M4 5v5h5"/></>,
  hint: <><path d="M8.5 15.5c0-2-2.5-2.7-2.5-6a6 6 0 1 1 12 0c0 3.3-2.5 4-2.5 6Zm1 3h5m-4 2.7h3"/></>,
  sound: <><path d="M3 10v4h4l5 4V6l-5 4Zm12.4-1.3a4.5 4.5 0 0 1 0 6.6m2.7-9.2a8 8 0 0 1 0 11.8"/></>,
  mute: <path d="M3 10v4h4l5 4V6l-5 4Zm13 0 5 5m0-5-5 5"/>,
  pause: <path d="M9 5H6v14h3Zm9 0h-3v14h3Z"/>,
  moon: <path d="M20.5 14A8.5 8.5 0 0 1 10 3.5 8.8 8.8 0 1 0 20.5 14Z"/>,
  star: <path d="m12 2.7 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z"/>,
  spark: <path d="M12 2c0 6.6 3.4 10 10 10-6.6 0-10 3.4-10 10 0-6.6-3.4-10-10-10 6.6 0 10-3.4 10-10Z"/>,
  grid: <><rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 4v16M4 12h16"/></>,
  cup: <><path d="M4 9h12v4a6 6 0 0 1-12 0Zm12 1h2a2.5 2.5 0 0 1 0 5h-2M3 21h17M8 3v3m4-3v3"/></>,
  book: <><path d="M12 6c-3-3-6-3-9-2v14c3-1 6-1 9 2 3-3 6-3 9-2V4c-3-1-6-1-9 2Zm0 0v14"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  lock: <><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></>,
  settings: <><path d="m10 3-.5 2.5-1.7 1L5.4 5.7 3.5 9l2 1.7v2.6l-2 1.7 1.9 3.3 2.4-.8 1.7 1 .5 2.5h4l.5-2.5 1.7-1 2.4.8 1.9-3.3-2-1.7v-2.6l2-1.7-1.9-3.3-2.4.8-1.7-1L14 3Z"/><circle cx="12" cy="12" r="3.2"/></>,
  check: <path d="m4 12 5 5L20 6"/>,
  rock: <path d="m3 16 3-7 7-4 5 3 3 8-4 3H7Zm3-7 6 4 6-5m-6 5 5 6"/>,
  game: <><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M9 4.4v15.2m5.7-15.2v15.2M4.4 9h15.2M4.4 14.7h15.2"/></>,
  alert: <><circle cx="12" cy="12" r="9"/><path d="M12 7.5v5.2m0 3.5h.01"/></>,
}

export function Icon({ name, size = 22, className = '', fill = false }: { name: string; size?: number; className?: string; fill?: boolean }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill={fill || name === 'paw' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={name === 'paw' ? .55 : 1.65} strokeLinecap="round" strokeLinejoin="round">{glyphs[name]}</svg>
}

const fur = ['#e2ab84', '#b9c9df', '#c4c8bd', '#ddbf9a']
export function Cat({ pose = 0, lively = false }: { pose?: number; lively?: boolean }) {
  const p = pose % 4
  return <svg aria-hidden="true" viewBox="0 0 64 56" className={`h-full w-full overflow-visible ${lively ? 'animate-[arrive_.38s_cubic-bezier(.2,.85,.32,1.25)]' : ''}`}>
    <g className={lively ? 'origin-[50%_80%] animate-[breathe_3.6s_ease-in-out_infinite]' : ''} stroke="#33424d" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path className={lively ? 'origin-[74%_74%] animate-[tail_4.8s_ease-in-out_infinite]' : ''} d={p === 1 ? 'M48 36c9-6 8-16 1-20' : 'M48 42h4a7 7 0 0 0 7-7'} fill="none" strokeWidth="3.5"/>
      <path d={['M17 44v-5c0-10 9-17 19-17s17 7 17 16c0 5-4 8-9 8H21c-2 0-4-1-4-2Z','M11 34a21 18 0 1 1 42 0 21 15 0 0 1-42 0Z','M11 42c16-1 24-8 27-18 9-5 16 2 16 10 0 7-5 12-12 12H11a2 2 0 0 1 0-4Z','M16 38a17 15 0 0 1 34 0v8H16Z'][p]} fill={fur[p]}/>
      {p === 3 && <path d="M12 36h41l-4 13H16Z" fill="#f0e3d4"/>}
      <g transform={p === 1 ? 'translate(5 4)' : p === 2 ? 'translate(-1 7)' : p === 3 ? 'translate(5 -5)' : ''}>
        <path d="M12 30V15l9 6h11l9-6v15a10 10 0 0 1-10 10h-9a10 10 0 0 1-10-10Z" fill={fur[p]}/>
        <path d="M19 30h2m11 0h2m-9 4h3" fill="none"/>
      </g>
    </g>
  </svg>
}

export const decorations = [
  { id: 'lamp', name: 'Amber Lamp', cost: 3 }, { id: 'plant', name: 'Café Fern', cost: 6 },
  { id: 'cushion', name: 'Rose Cushion', cost: 10 }, { id: 'rug', name: 'Woven Rug', cost: 15 },
]

export function Decor({ id }: { id: string }) {
  return <svg aria-hidden="true" viewBox="0 0 70 60" className="h-full w-full" stroke="#526269" strokeWidth="1.5" strokeLinejoin="round">
    {id === 'lamp' && <><path d="M35 19v32m-12 3q12-8 24 0Z" fill="#a76c51"/><path d="M23 9q12-4 24 0l8 25q-21 5-40 0Z" fill="#efc57d"/><path d="m29 11-4 22m16-22 4 22" opacity=".45"/></>}
    {id === 'plant' && <><path d="M35 38q5-22-15-28 0 15 15 21-1-21 9-26 7 15-7 26 14-17 23-11-5 15-22 17-16-16-23-11 5 12 20 12Z" fill="#9ca47d"/><path d="m22 38 4 17q10 3 20 0l4-17Z" fill="#ca9075"/></>}
    {id === 'cushion' && <><path d="M15 21q17 3 40-4-2 13 4 26-22-3-44 2 4-12 0-24Z" fill="#d39b93"/><path d="M20 25q17 2 30-3l3 16q-16-2-33 2Z" fill="none" strokeDasharray="3 3"/></>}
    {id === 'rug' && <><ellipse cx="35" cy="32" rx="28" ry="15" fill="#b98c79"/><ellipse cx="35" cy="32" rx="23" ry="11" fill="#e8bf90"/><ellipse cx="35" cy="32" rx="15" ry="6" fill="#c99083"/></>}
  </svg>
}

export function CafeScene({ large = false }: { large?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 290 128" className={`w-full ${large ? '' : 'max-h-[132px]'}`} fill="none" stroke="#65817d" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
    <rect x="28" y="10" width="234" height="107" rx="24" fill="#f5faf7" stroke="none"/>
    <rect x="79" y="22" width="76" height="67" rx="12" fill="#a4bdcb"/>
    <path d="M117 22v67M79 55h76" stroke="#f5faf7" strokeWidth="2"/>
    <path d="M102 33a8 8 0 1 0 7 12 8 8 0 0 1-7-12Z" fill="#fff0cb" stroke="none"/>
    <path d="M213 10v17m-16 10 9-12h14l9 12Z" fill="#ecd6a7"/>
    <path d="M42 103h22l-3 13H45Z" fill="#d9a895"/>
    <path d="M53 103v-9m0 4c0-10 6-14 13-14 0 6-5 12-13 14Zm0 0c0-10-6-14-13-14 0 6 5 12 13 14Z" fill="#a8bf9e"/>
    <rect x="76" y="109" width="161" height="7" rx="3.5" fill="#97b1a9"/>
    <path d="M92 116v8m129-8v8" strokeWidth="2.3"/>
    <path d="M191 100h17v3a5 5 0 0 1-5 5h-7a5 5 0 0 1-5-5Zm17 1h2a2 2 0 0 1 0 4h-2" fill="#f2e5d7"/>
    <svg x="126" y="65" width="53" height="45"><Cat/></svg>
  </svg>
}
