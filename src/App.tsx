import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { CafeScene, Cat, Decor, Icon, decorations } from './art'
import { campaign, daily, dayKey, dayNumber, logic, roomNames, sizeFor } from './puzzles'
import type { Deduction, Puzzle } from './puzzles'
import { roomTone, sound } from './audio'

type Screen = 'play' | 'home' | 'map' | 'cafe' | 'learn'
type Overlay = 'pause' | 'settings' | 'restart' | 'won' | 'lost'
type Mark = 0 | 1 | 2
type Save = { stars: Record<string, number>; days: Record<string, number>; decor: Record<string, number>; muted: boolean; ambience: boolean }
const storage = 'cat-nap-cafe-v1'
const initial: Save = { stars: {}, days: {}, decor: {}, muted: false, ambience: true }
function load(): Save {
  try { return { ...initial, ...JSON.parse(localStorage.getItem(storage) || '{}') } } catch { return initial }
}
const roomColors = [
  { tint: '#ffc9bd', accent: '#f57160', motif: '<circle cx="4" cy="4" r="1.15" fill="#752b25" stroke="none"/>' },
  { tint: '#b5efd3', accent: '#3db88d', motif: '<path d="M-3 3l6-6M0 12 12 0m-3 15 6-6"/>' },
  { tint: '#bde7ff', accent: '#42a4ee', motif: '<path d="M0 3h12M0 9h12"/>' },
  { tint: '#ffe98b', accent: '#eeb52e', motif: '<path d="M6 3v6M3 6h6"/>' },
  { tint: '#dfccff', accent: '#9b75e3', motif: '<path d="M6 2l4 4-4 4-4-4z"/>' },
  { tint: '#ffddb2', accent: '#f79042', motif: '<path d="M3 2v4m6 0v4"/>' },
  { tint: '#f9c8e8', accent: '#e56bb0', motif: '<circle cx="6" cy="6" r="2.15"/>' },
  { tint: '#b9eeed', accent: '#38aebc', motif: '<path d="m0 4 3 3 3-3 3 3 3-3"/>' },
].map(({ tint, accent, motif }) => ({
  tint, accent,
  pattern: `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12"><g fill="none" stroke="#30324e" stroke-width=".8" stroke-linecap="round" opacity=".25">${motif}</g></svg>`)}")`,
}))
const sections = [
  { title: 'The Window Nook', start: 1, end: 10, note: 'Easy evenings', tone: roomColors[0], icon: 'spark' },
  { title: 'The Fireside', start: 11, end: 25, note: 'Warm-ups & rocks', tone: roomColors[3], icon: 'cup' },
  { title: 'The Reading Corner', start: 26, end: 40, note: 'Quieter corners', tone: roomColors[2], icon: 'book' },
  { title: 'The Moonlit Loft', start: 41, end: 60, note: 'After-hours puzzles', tone: roomColors[4], icon: 'moon' },
]
const decorSpots = [[22, 52], [83, 51], [28, 76], [73, 83]]
const card = 'rounded-[24px] border border-line bg-card shadow-[0_3px_14px_#1e292a06,0_1px_2px_#1e292a06]'
const press = 'transition-[background-color,transform] duration-200 active:scale-[.96]'
const soft = `inline-flex min-h-11 items-center justify-center gap-2 rounded-[13px] border border-line bg-card px-4 text-sm font-semibold text-ink hover:bg-peach disabled:cursor-not-allowed disabled:opacity-50 ${press}`
const primary = `inline-flex min-h-11 items-center justify-center gap-2 rounded-[13px] bg-action px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#164caa] focus-visible:outline-action ${press}`
const actionColors = {
  undo: '!border-[#e0d0fb] !bg-[#efe5ff] !text-[#54308c] hover:!bg-[#e6d7fc]',
  hint: '!border-[#f2df92] !bg-[#fff1b0] !text-[#664a08] hover:!bg-[#ffeb98]',
  restart: '!border-[#f5d3cd] !bg-[#ffebe6] !text-[#8b3b36] hover:!bg-[#ffdfd6]',
}
const label = 'text-xs font-bold tracking-[.12em] uppercase'
const rules = [
  { icon: 'grid', title: 'One per room, row & column', text: 'Every colored room, row and column gets exactly one cat.' },
  { icon: 'paw', title: 'No touching paws', text: 'Cats need a little space, even diagonally.' },
]

const boardRules = [
  { id: 'line', text: '1 cat per row & column' },
  { id: 'color', text: '1 cat per color' },
  { id: 'space', text: "Cats can't touch" },
] as const
type BoardRule = typeof boardRules[number]['id']
type Mistake = { cell: number; conflict?: number; reason: string; rule?: BoardRule; attempt: number }
function explainMistake(cell: number, cats: number[], { n, rooms }: Puzzle): Pick<Mistake, 'reason' | 'conflict' | 'rule'> {
  const row = (i: number) => Math.floor(i / n), col = (i: number) => i % n
  const checks: { rule: BoardRule; reason: string; test: (i: number) => boolean }[] = [
    { rule: 'line', reason: 'Already a cat in this row.', test: (i: number) => row(i) === row(cell) },
    { rule: 'line', reason: 'Already a cat in this column.', test: (i: number) => col(i) === col(cell) },
    { rule: 'space', reason: "Cats can't touch, even diagonally.", test: (i: number) => Math.abs(row(i) - row(cell)) === 1 && Math.abs(col(i) - col(cell)) === 1 },
    { rule: 'color', reason: 'Already a cat in this room.', test: (i: number) => rooms[i] === rooms[cell] },
  ]
  for (const { rule, reason, test } of checks) {
    const conflict = cats.find(test)
    if (conflict !== undefined) return { reason, conflict, rule }
  }
  return { reason: 'A cat here makes the puzzle impossible.' }
}

function RuleDiagram({ rule }: { rule: BoardRule }) {
  return <svg aria-hidden="true" className="size-[18px] shrink-0 min-[481px]:size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" strokeLinejoin="round">
    {rule === 'line' && <>
      <path d="M5 3h7v18H5zM3 7h18v7H3z" fill="#dfeee7"/>
      <path d="M7 11V8.5l2 1h1.5l2-1V11a2.75 2.75 0 0 1-5.5 0Z" fill="currentColor" stroke="none"/>
    </>}
    {rule === 'color' && <>
      <rect x="3" y="3" width="18" height="18" rx="3" fill="#e6d8fa"/>
      <path d="M7 12v-4l3 1.5h4L17 8v4a5 5 0 1 1-10 0Z" fill="currentColor" stroke="none"/>
    </>}
    {rule === 'space' && <>
      <path d="M2 2h7v7H2zM15 15h7v7h-7z" fill="#ffe8c8"/>
      <path d="m10 14 4-4m-4 0 4 4"/>
      <path d="M3.5 6V4l1.5.8h1L7.5 4v2a2 2 0 1 1-4 0Zm13 13v-2l1.5.8h1l1.5-.8v2a2 2 0 1 1-4 0Z" fill="currentColor" stroke="none"/>
    </>}
  </svg>
}

function RuleStrip({ mistake }: { mistake: Mistake | null }) {
  const [flash, setFlash] = useState<number | null>(null)
  useEffect(() => {
    if (!mistake?.rule) return
    setFlash(mistake.attempt)
    const timer = window.setTimeout(() => setFlash(null), 1050)
    return () => window.clearTimeout(timer)
  }, [mistake])
  return <ul aria-label="Puzzle rules" className="rule-strip grid grid-cols-3 gap-1.5">
    {boardRules.map(rule => {
      const active = mistake?.rule === rule.id && mistake.attempt === flash
      return <li key={rule.id} data-rule={rule.id} data-highlighted={active || undefined}
        className={`flex min-w-0 items-center justify-center gap-1.5 rounded-[10px] border px-1 py-1 text-center text-sm font-semibold leading-[1.15] transition-colors max-[480px]:flex-col max-[480px]:gap-0.5 ${active ? 'border-[#bd344b] bg-[#fff0f1] text-[#9b2538]' : 'border-line bg-surface text-ink'}`}>
        <RuleDiagram rule={rule.id}/><span className="text-balance">{rule.text}</span>
      </li>
    })}
  </ul>
}

function Modal({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const el = ref.current; el?.showModal(); return () => el?.close() }, [])
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }} className="fixed inset-x-0 top-auto bottom-0 mx-auto mb-0 max-h-[90dvh] w-[min(100%,480px)] max-w-none overflow-y-auto rounded-t-[28px] border border-line bg-card px-6 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-ink shadow-[0_-10px_60px_#141a2722] open:animate-[sheet_.46s_linear_both] backdrop:bg-[#17222e]/35 backdrop:backdrop-blur-[3px] sm:bottom-4 sm:rounded-[28px] sm:px-7">
    <div aria-hidden="true" className="mx-auto mb-5 h-1 w-9 rounded-full bg-[#ced4da]"/>
    <div className="mb-4 flex items-start justify-between gap-3">
      <h2 className="text-3xl font-bold leading-tight tracking-tight">{title}</h2>
      <button type="button" className={`${soft} -mr-2 -mt-2 !rounded-full !border-transparent !bg-surface !px-2.5`} onClick={close} aria-label="Close"><Icon name="close" size={19}/></button>
    </div>
    {children}
  </dialog>
}

function Switch({ title, on, toggle }: { title: string; on: boolean; toggle: () => void }) {
  return <button type="button" role="switch" aria-checked={on} onClick={toggle} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-xl px-3 text-left text-sm font-semibold hover:bg-surface">
    {title}
    <span aria-hidden="true" className={`relative h-[31px] w-[51px] rounded-full border border-[#0e34261a] transition-colors ${on ? 'bg-[#167b60]' : 'bg-[#d8dde2]'}`}>
      <span className={`absolute top-[2px] left-[2px] size-[25px] rounded-full bg-white shadow-[0_1px_4px_#0003] transition-transform duration-300 ease-[cubic-bezier(.34,1.4,.64,1)] ${on ? 'translate-x-5' : ''}`}/>
    </span>
  </button>
}

function Stars({ count, size = 15 }: { count: number; size?: number }) {
  return <span role="img" className="inline-flex gap-0.5" aria-label={`${count} out of 3 stars`}>{[0, 1, 2].map(i => <Icon key={i} name="star" size={size} className={i < count ? 'fill-[#ffc94d] text-[#7f4c11]' : 'text-[#687583]'}/>)}</span>
}

function WinConfetti() {
  return <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden rounded-[20px] motion-reduce:hidden">
    {Array.from({ length: 24 }, (_, i) => {
      const angle = i * 2.4, x = Math.cos(angle), y = Math.sin(angle)
      return <span key={i} className={`absolute top-[48%] left-1/2 size-2 animate-[confetti_1.25s_cubic-bezier(.19,.72,.43,1)_both] ${i % 3 === 0 ? 'rounded-full' : 'rounded-[2px]'}`} style={{
        '--p-x': `${Math.round(x * (66 + (i % 6) * 17))}px`,
        '--p-y': `${Math.round(y * (46 + (i % 5) * 12))}px`,
        '--p-turn': `${(i % 2 ? 1 : -1) * (115 + i * 18)}deg`,
        animationDelay: `${(i % 4) * 28}ms`, backgroundColor: roomColors[i % roomColors.length].accent,
      } as CSSProperties}/>
    })}
  </div>
}

function Heading({ kicker, title, text }: { kicker: string; title: string; text: ReactNode }) {
  return <div className="page-heading mb-6 max-sm:mb-4">
    <span className={`${label} inline-flex items-center gap-1.5 rounded-full bg-peach px-3 py-1.5 text-rust`}><Icon name="moon" size={14}/>{kicker}</span>
    <h1 className="mt-2 text-[clamp(2rem,5vw,3.45rem)] font-bold leading-[1.06] tracking-[-.055em]">{title}</h1>
    <div className="mt-2 text-sm text-muted sm:text-[16px]">{text}</div>
  </div>
}

type Gesture = { pointer: number; start: number; x: number; y: number; dragged: boolean; erase: boolean; cells: Set<number> }
type Trail = { cells: Set<number>; erase: boolean }
type Tap = { cell: number; time: number; earlier: Mark; token: symbol }
type HistoryEntry = { marks: Mark[]; tap?: symbol }
const doubleTapMs = 350
function Board({ puzzle, marks, mistake, hint, disabled, practiceTargets, onToggle, onPlace, onDrag }: { puzzle: Puzzle; marks: Mark[]; mistake: Mistake | null; hint: Deduction | null; disabled: boolean; practiceTargets?: number[]; onToggle: (i: number, tap?: symbol) => void; onPlace: (i: number, firstTap?: Tap) => void; onDrag: (cells: number[], erase: boolean) => void }) {
  const { n, rooms, rocks } = puzzle
  const ref = useRef<HTMLDivElement>(null), gesture = useRef<Gesture | null>(null)
  const [trail, setTrail] = useState<Trail | null>(null)
  const lastTap = useRef<Tap | null>(null)
  const pointerType = useRef('')
  useEffect(() => {
    if (disabled) {
      lastTap.current = null
      gesture.current = null
      setTrail(null)
    }
  }, [disabled])
  function tap(i: number) {
    const first = lastTap.current, time = performance.now()
    lastTap.current = null
    if (disabled || rocks.includes(i) || marks[i] === 2) return
    if (first?.cell === i && time - first.time <= doubleTapMs) { onPlace(i, first); return }
    const token = Symbol()
    lastTap.current = { cell: i, time, earlier: marks[i] ?? 0, token }
    onToggle(i, token)
  }
  function locate(x: number, y: number) {
    const rect = ref.current!.getBoundingClientRect()
    const c = Math.floor(((x - rect.left) / rect.width) * n), r = Math.floor(((y - rect.top) / rect.height) * n)
    return r >= 0 && r < n && c >= 0 && c < n ? r * n + c : -1
  }
  function move(e: ReactPointerEvent<HTMLDivElement>) {
    const g = gesture.current
    if (!g || e.pointerId !== g.pointer) return
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) < 9 && !g.dragged) return
    if (!g.dragged) {
      g.dragged = true
      lastTap.current = null
      try { ref.current?.setPointerCapture(e.pointerId) } catch { /* pointer may already be released */ }
    }
    const x = e.clientX, y = e.clientY, count = Math.max(1, Math.ceil(Math.hypot(x - g.x, y - g.y) / 9))
    for (let s = 1; s <= count; s++) {
      const i = locate(g.x + (x - g.x) * s / count, g.y + (y - g.y) * s / count)
      if (i >= 0) g.cells.add(i)
    }
    g.x = x
    g.y = y
    setTrail({ cells: new Set(g.cells), erase: g.erase })
  }
  function finish(e: ReactPointerEvent<HTMLDivElement>, cancel = false) {
    const g = gesture.current
    if (!g || g.pointer !== e.pointerId) return
    if (!cancel) {
      move(e)
      if (g.dragged) onDrag([...g.cells], g.erase)
      else tap(g.start)
    } else lastTap.current = null
    gesture.current = null
    setTrail(null)
  }
  return <div ref={ref} role="group" aria-label={`${n} by ${n} puzzle board`} onPointerMove={move} onPointerUp={finish} onPointerCancel={e => finish(e, true)} onPointerLeave={e => { if (!gesture.current?.dragged) finish(e, true) }} onLostPointerCapture={e => { if (e.target === e.currentTarget) finish(e, true) }}
    className="puzzle-grid grid aspect-square w-full touch-manipulation select-none overflow-hidden rounded-[14px] border border-[#77818a]" style={{ gridTemplateColumns: `repeat(${n},minmax(0,1fr))`, gridTemplateRows: `repeat(${n},minmax(0,1fr))` }}>
    {rooms.map((room, i) => {
      const rock = rocks.includes(i), current = marks[i] ?? 0
      const mark = current !== 2 && !rock && trail?.cells.has(i) ? (trail.erase ? 0 : 1) : current
      const hot = hint?.cells.includes(i) || practiceTargets?.includes(i)
      const wrong = mistake?.cell === i, conflict = mistake?.conflict === i
      const stroke = (j: number) => rooms[j] === room ? '1px solid #39415a28' : '1.5px solid #565a73'
      const style: CSSProperties = { backgroundColor: roomColors[room].tint, backgroundImage: roomColors[room].pattern, borderRight: i % n < n - 1 ? stroke(i + 1) : undefined, borderBottom: i < n * (n - 1) ? stroke(i + n) : undefined }
      return <button key={i} type="button" disabled={disabled} tabIndex={rock ? -1 : undefined} aria-disabled={rock || undefined} aria-keyshortcuts={rock ? undefined : 'C'} data-mistake={wrong || undefined} data-conflict={conflict || undefined} aria-label={`Row ${Math.floor(i / n) + 1}, column ${i % n + 1}, ${roomNames[room]} room: ${rock ? 'rock' : mark === 2 ? 'cat, locked' : mark === 1 ? 'paw mark' : 'empty'}${wrong ? ', invalid placement' : conflict ? ', conflicting cat' : hot ? practiceTargets ? ', practice tile' : ', hinted tile' : ''}`}
        onPointerDown={e => {
          if (disabled || (gesture.current && gesture.current.pointer !== e.pointerId)) return
          pointerType.current = e.pointerType
          if (e.button !== 0) return
          gesture.current = { pointer: e.pointerId, start: i, x: e.clientX, y: e.clientY, dragged: false, erase: current === 1, cells: new Set([i]) }
        }}
        onClick={e => {
          // Keyboard and assistive activations have no pointer. Pointer taps are handled on release.
          if (!rock && e.detail === 0 && !('pointerType' in e.nativeEvent && e.nativeEvent.pointerType)) {
            lastTap.current = null
            onToggle(i)
          }
        }}
        onContextMenu={e => {
          e.preventDefault()
          const source = 'pointerType' in e.nativeEvent && e.nativeEvent.pointerType || pointerType.current
          if (e.button !== 2 || source === 'touch' || source === 'pen') return
          lastTap.current = null
          if (!rock && !disabled) onPlace(i)
        }}
        onKeyDown={e => {
          if (e.key.toLowerCase() === 'c' && !e.repeat && !e.altKey && !e.ctrlKey && !e.metaKey && !rock) {
            e.preventDefault()
            lastTap.current = null
            onPlace(i)
            return
          }
          const directions: Partial<Record<string, number>> = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }
          const direction = directions[e.key]
          if (direction === undefined) return
          e.preventDefault()
          for (let j = i + direction; j >= 0 && j < rooms.length; j += direction) {
            if (Math.abs(direction) === 1 && Math.floor(i / n) !== Math.floor(j / n)) break
            if (!rocks.includes(j)) { (ref.current?.children[j] as HTMLButtonElement | undefined)?.focus(); break }
          }
        }}
        className={`relative grid min-h-0 min-w-0 touch-none place-items-center text-[#29334d] focus-visible:z-10 focus-visible:!outline-offset-[-4px] ${rock ? 'cursor-not-allowed' : 'hover:brightness-[.97]'} ${hot ? 'z-[1] ring-[2px] ring-inset ring-rust' : ''}`} style={style}>
        {wrong && <span key={mistake.attempt} className="pointer-events-none absolute inset-0 z-[2] grid animate-[tile-shake_.36s_ease-out] place-items-center bg-[#f8cdd0] text-[#a52035] ring-2 ring-inset ring-[#bf3249]"><Icon name="close" className="size-[37%]"/></span>}
        {conflict && <span className="pointer-events-none absolute inset-0 z-[2] bg-[#ffe7b759] ring-2 ring-inset ring-[#aa641d]"/>}
        {rock ? <Icon name="rock" size={23}/> : mark === 2 ? <span className="pointer-events-none absolute inset-[12%]"><Cat pose={Math.floor(i / n)} lively/></span> : mark === 1 ? <Icon name="paw" className="pointer-events-none size-[34%] max-w-6"/> : null}
      </button>
    })}
  </div>
}

type Action = { icon: keyof typeof actionColors; text: string; shortcut?: string; run: () => void; disabled: boolean }
const keyCap = 'inline-grid min-h-6 min-w-6 place-items-center rounded-[6px] border border-line bg-white px-1.5 font-sans text-sm font-semibold text-muted'
function PuzzleActions({ actions, activeHint, desktop = false }: { actions: Action[]; activeHint: boolean; desktop?: boolean }) {
  return <div role="group" aria-label="Puzzle controls" className={desktop ? 'grid grid-cols-2 gap-2' : 'board-actions grid grid-cols-3 gap-2'}>
    {actions.map(a => <button type="button" key={a.icon} disabled={a.disabled} aria-keyshortcuts={a.shortcut} aria-pressed={a.icon === 'hint' ? activeHint : undefined} onClick={a.run} className={`${soft} !px-2 ${desktop && a.icon === 'restart' ? 'col-span-2' : ''} ${actionColors[a.icon]} ${a.icon === 'hint' && activeHint ? 'ring-2 ring-inset ring-[#a17a20]' : ''}`}>
      <Icon name={a.icon} size={17}/>{a.text}{desktop && a.shortcut && <kbd aria-hidden="true" className={`${keyCap} ml-auto max-[960px]:hidden`}>{a.shortcut}</kbd>}
    </button>)}
  </div>
}

const practiceBoard: Puzzle = { n: 3, rooms: [0, 0, 0, 1, 1, 1, 2, 2, 2], solution: [4], rocks: [] }
function Tutorial({ play }: { play: () => void }) {
  const [step, setStep] = useState(0), [progress, setProgress] = useState(0)
  const [placementPaw, setPlacementPaw] = useState(false)
  const copy = [
    { title: 'Add and remove a paw', text: 'Tap or click once to add or remove a paw mark. Paw marks show spots you want to rule out.' },
    { title: 'Drag to mark a row', text: 'Start on an empty tile to add paws. Start on a paw to erase them. Dragging never moves a cat.' },
    { title: 'Place a cat', text: 'Double-tap or double-click an empty or marked tile. On desktop, you can also right-click. Correct cats lock in place; only a wrong cat attempt costs a heart.' },
  ][step]
  const done = progress === [2, 4, 5][step]
  const prompt = ['Tap the highlighted tile once.', 'Now tap the paw to remove it.', 'Drag across the highlighted row.', 'Drag across it again, starting on a paw.', 'Double-tap, double-click or right-click the highlighted tile.'][progress]
  const marks: Mark[] = progress === 3 ? [1, 1, 1] : progress === 5 ? [0, 0, 0, 0, 2] : progress === 1 || (step === 2 && placementPaw) ? [0, 0, 0, 0, 1] : []
  return <section className={`${card} mx-auto max-w-md p-5 text-center sm:p-7`}>
    <p className={`${label} text-rust`}>Step {step + 1} of 3</p><h2 className="mt-2 font-display text-3xl font-bold tracking-tight">{copy.title}</h2><p className="mt-2 text-sm text-muted">{copy.text}</p>
    <div className="mx-auto my-5 w-54 max-w-full">
      <Board key={step} puzzle={practiceBoard} marks={marks} mistake={null} hint={null} disabled={done}
        practiceTargets={step === 1 ? [0, 1, 2] : [4]}
        onToggle={i => {
          if (i !== 4 || done) return
          if (step === 0) setProgress(progress + 1)
          if (step === 2) setPlacementPaw(v => !v)
        }}
        onPlace={i => { if (step === 2 && i === 4) setProgress(5) }}
        onDrag={(cells, erase) => {
          if (step === 1 && !done && erase === (progress === 3) && [0, 1, 2].every(i => cells.includes(i))) setProgress(progress + 1)
        }}/>
    </div>
    <p className="mb-4 text-sm font-bold" aria-live="polite">{done ? 'Nicely done!' : prompt}</p>
    {step === 1 && !done && <button className={`${soft} mb-3`} onClick={() => setProgress(progress + 1)}>{progress === 2 ? 'Add the practice paws' : 'Erase the practice paws'}</button>}
    <button className={primary + ' disabled:opacity-50'} disabled={!done} onClick={() => step < 2 ? setStep(step + 1) : play()}>{step < 2 ? 'Next step' : 'Play now'} <Icon name="arrow" size={17}/></button>
  </section>
}

export default function App() {
  const [save, setSave] = useState(load)
  const [screen, setScreen] = useState<Screen>('play')
  const [today, setToday] = useState(dayKey)
  const [game, setGame] = useState<number | string>(() => Math.min(60, Object.keys(load().stars).length + 1))
  const [overlay, setOverlay] = useState<Overlay | null>(null)
  const puzzle = useMemo(() => typeof game === 'number' ? campaign(game) : daily(game), [game])
  const [marks, setMarks] = useState<Mark[]>([])
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [hearts, setHearts] = useState(3)
  const [hints, setHints] = useState(0)
  const [hint, setHint] = useState<Deduction | null>(null)
  const [mistake, setMistake] = useState<Mistake | null>(null)
  const [rating, setRating] = useState(0)
  const [selected, setSelected] = useState<string | null>(null)
  const wrongTimer = useRef<number>(0)
  const attempts = useRef(0)
  const activeAudio = useRef(false)
  const mainRef = useRef<HTMLElement>(null)
  const cats = marks.flatMap((m, i) => m === 2 ? [i] : [])
  const cells = Array.from({ length: puzzle.n ** 2 }, (_, i) => i)
  let undoIndex = history.length - 1
  while (undoIndex >= 0 && !cells.some(i => marks[i] !== 2 && (marks[i] ?? 0) !== (history[undoIndex].marks[i] ?? 0))) undoIndex--
  const won = cats.length === puzzle.n, lost = hearts === 0
  const dailyGame = typeof game === 'string'
  const total = Object.values(save.stars).reduce((a, b) => a + b, 0) + Object.values(save.days).reduce((a, b) => a + b, 0)
  const nextLevel = Math.min(60, Math.max(0, ...Object.keys(save.stars).map(Number)) + 1)
  let streak = 0
  let date = dayNumber(today) - (save.days[today] ? 0 : 1)
  while (save.days[dayKey(new Date(date-- * 86400000))]) streak++

  useEffect(() => { try { localStorage.setItem(storage, JSON.stringify(save)) } catch { /* storage may be disabled */ } }, [save])
  useEffect(() => {
    const clock = window.setInterval(() => setToday(dayKey()), 15000)
    return () => { window.clearInterval(clock); window.clearTimeout(wrongTimer.current); roomTone(false) }
  }, [])
  function activate() {
    if (!activeAudio.current) {
      activeAudio.current = true
      roomTone(!save.muted && save.ambience)
    }
  }
  function toggle(key: 'muted' | 'ambience') {
    activeAudio.current = true
    const settings = { ...save, [key]: !save[key] }
    setSave(settings)
    roomTone(!settings.muted && settings.ambience)
  }
  function go(next: Screen) { window.clearTimeout(wrongTimer.current); setOverlay(next === 'play' && lost ? 'lost' : null); setScreen(next); window.scrollTo(0, 0) }
  function start(which: number | string) {
    window.clearTimeout(wrongTimer.current)
    setGame(which); setMarks([]); setHistory([]); setHearts(3); setHints(0); setHint(null); setMistake(null); setRating(0); setOverlay(null); setScreen('play'); window.scrollTo(0, 0)
  }
  function replace(next: Mark[], tap?: symbol) {
    setHistory(h => [...h, { marks, tap }]); setMarks(next); setHint(null); setMistake(null)
  }
  function togglePaw(i: number, tap?: symbol) {
    if (overlay || won || lost || puzzle.rocks.includes(i) || marks[i] === 2) return
    const next = cells.map(j => marks[j] ?? 0)
    next[i] = next[i] === 1 ? 0 : 1
    replace(next, tap)
    sound('tap', !save.muted)
  }
  function placeCat(i: number, firstTap?: Tap) {
    if (overlay || won || lost || puzzle.rocks.includes(i) || marks[i] === 2) return
    const next = cells.map(j => marks[j] ?? 0)
    // The first tap was a preview of the mark change, not a separate undoable move.
    if (firstTap) setHistory(h => h.filter(entry => entry.tap !== firstTap.token))
    if (!puzzle.solution.includes(i)) {
      if (firstTap) setMarks(current => cells.map(j => j === i ? firstTap.earlier : current[j] ?? 0))
      const remaining = hearts - 1
      setHint(null)
      setMistake({ cell: i, attempt: ++attempts.current, ...explainMistake(i, cats, puzzle) })
      setHearts(remaining)
      window.clearTimeout(wrongTimer.current)
      if (!remaining) wrongTimer.current = window.setTimeout(() => setOverlay('lost'), 430)
      sound('hiss', !save.muted)
      return
    }
    next[i] = 2
    setMarks(next); setHint(null); setMistake(null)
    if (next.filter(m => m === 2).length === puzzle.n) {
      const stars = Math.max(1, hearts - (hints > 0 ? 1 : 0) - (hints > 2 ? 1 : 0))
      setRating(stars)
      setSave(s => {
        const key = dailyGame ? 'days' : 'stars'
        return { ...s, [key]: { ...s[key], [game]: Math.max(stars, s[key][game] || 0) } }
      })
      sound('purr', !save.muted)
      setOverlay('won')
    } else sound('cat', !save.muted)
  }
  function drag(items: number[], erase: boolean) {
    if (overlay || won || lost) return
    const next = cells.map(j => marks[j] ?? 0)
    const changed = items.filter(i => next[i] === (erase ? 1 : 0) && !puzzle.rocks.includes(i))
    if (changed.length) { changed.forEach(i => { next[i] = erase ? 0 : 1 }); replace(next); sound('tap', !save.muted) }
  }
  function undo() {
    if (undoIndex < 0 || won || lost) return
    setMarks(cells.map(i => marks[i] === 2 ? 2 : history[undoIndex].marks[i] ?? 0)); setHistory(history.slice(0, undoIndex)); setHint(null); setMistake(null); sound('tap', !save.muted)
  }
  function reveal() {
    if (won || lost || hint) return
    const step = logic(puzzle, cats).steps.map(s => ({ ...s, cells: s.cat ? s.cells : s.cells.filter(i => marks[i] !== 1) })).find(s => s.cells.length > 0)
    if (step) { setMistake(null); setHint(step); setHints(hints + 1); sound('tap', !save.muted) }
  }
  function place(slot: number) {
    if (!selected) return
    setSave(s => {
      const next = { ...s.decor }
      const previous = next[selected], old = Object.keys(next).find(id => id !== selected && next[id] === slot)
      if (old) { if (previous === undefined) delete next[old]; else next[old] = previous }
      next[selected] = slot
      return { ...s, decor: next }
    })
    setSelected(null)
  }
  const actions: Action[] = [
    { icon: 'undo', text: 'Undo', shortcut: 'Z', run: undo, disabled: undoIndex < 0 || won || lost },
    { icon: 'hint', text: 'Hint', shortcut: 'H', run: hint ? () => setHint(null) : reveal, disabled: won || lost },
    { icon: 'restart', text: 'Restart', run: () => setOverlay('restart'), disabled: false },
  ]
  useEffect(() => {
    if (screen !== 'play' || overlay || lost || won) return
    function shortcut(e: KeyboardEvent) {
      if (e.defaultPrevented || e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey ||
        (e.target instanceof Element && e.target.closest('input, textarea, select, [contenteditable], [role="textbox"]'))) return
      const action = actions.find(a => a.shortcut?.toLowerCase() === e.key.toLowerCase())
      if (!action || action.disabled) return
      e.preventDefault()
      activate()
      action.run()
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  })
  const tabs: { screen: Screen; icon: string; name: string }[] = [{ screen: 'play', icon: 'paw', name: 'Play' }, { screen: 'map', icon: 'grid', name: 'Level Map' }, { screen: 'cafe', icon: 'cup', name: 'My Café' }]
  const stage = dailyGame ? 'Daily puzzle' : `Level ${game}`
  const best = (dailyGame ? save.days[game] : save.stars[game]) || 0
  const resumeDaily = game === today && !won && !lost
  function closeOverlay() { setOverlay(null) }
  function backToMap() {
    go('map')
    window.requestAnimationFrame(() => mainRef.current?.focus({ preventScroll: true }))
  }
  return <div onPointerDown={activate} onKeyDown={activate} className={`app-shell relative min-h-dvh text-ink ${screen === 'play' ? 'play-shell' : ''}`}>
    <header className="app-header border-b border-line bg-white/80">
      <div className="mx-auto flex min-h-[64px] max-w-[1120px] items-center justify-between gap-3 px-5 max-sm:min-h-[54px] max-sm:px-4">
        <div className="flex min-w-0 items-center gap-2 max-sm:gap-1">
          {screen === 'play' && <button type="button" onClick={backToMap} aria-label="Back to Level Map" className={`${soft} size-11 shrink-0 !px-0`}><Icon name="arrow" className="rotate-180" size={19}/></button>}
          <button onClick={() => go('home')} aria-label="Cat Nap Café home" className="flex min-h-11 w-fit items-center gap-2.5 rounded-lg text-left">
            <span className={`grid size-9 place-items-center rounded-[11px] bg-rust text-white max-sm:size-8 ${screen === 'play' ? 'max-[359px]:hidden' : ''}`}><Icon name="cat" size={22}/></span>
            <span className="whitespace-nowrap text-[19px] font-bold leading-none tracking-[-.035em] max-sm:text-[17px]">Cat Nap Café</span>
          </button>
        </div>
        {screen !== 'play' && <nav aria-label="Main navigation" className="hidden gap-1 min-[840px]:flex">
          {tabs.map(t => <button key={t.screen} aria-current={screen === t.screen ? 'page' : undefined} onClick={() => go(t.screen)} className={`flex min-h-11 items-center gap-2 rounded-[12px] px-3.5 text-sm font-semibold ${press} ${screen === t.screen ? 'bg-peach text-rust' : 'text-muted hover:bg-surface'}`}><Icon name={t.screen === 'play' ? 'game' : t.icon} size={18}/>{t.name}</button>)}
        </nav>}
        <div className="flex justify-end gap-2 max-sm:gap-1">
          <button className={`${soft} !px-2.5`} aria-label={save.muted ? 'Unmute sound' : 'Mute sound'} aria-pressed={save.muted} onClick={() => toggle('muted')}><Icon name={save.muted ? 'mute' : 'sound'} size={19}/></button>
          <button className={`${soft} !px-2.5`} aria-label={screen === 'play' ? 'Pause and settings' : 'Settings'} onClick={() => setOverlay(screen === 'play' ? 'pause' : 'settings')}><Icon name={screen === 'play' ? 'pause' : 'settings'} size={17}/></button>
        </div>
      </div>
    </header>

    <main ref={mainRef} tabIndex={-1} className={`relative mx-auto w-full max-w-[980px] px-4 pb-8 pt-7 sm:px-7 ${screen === 'play' ? 'play-main' : ''}`}>
      {screen === 'play' && <>
        <div className="play-layout grid items-start gap-5">
          <section aria-label="Puzzle" className={`${card} board-card relative min-w-0 p-3 sm:p-4`}>
            <div className="board-top mb-1.5 flex items-center justify-between gap-2 px-0.5">
              <h1 className="whitespace-nowrap text-sm font-bold text-rust">{stage}</h1>
              <span className="grid-size rounded-full bg-surface px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-muted">{puzzle.n} × {puzzle.n}</span>
              <div className="ml-auto flex items-center gap-1.5 pl-1 min-[840px]:hidden"><span className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-bold text-rust" aria-label={`${cats.length} of ${puzzle.n} cats tucked in`}><Icon name="cat" size={14}/>{cats.length}/{puzzle.n}</span><span className="flex gap-0.5" aria-label={`${hearts} hearts left`}>{[0, 1, 2].map(i => <Icon key={i} name="heart" size={15} fill={i < hearts} className={i < hearts ? 'text-[#bd344b]' : 'text-[#65717c]'}/>)}</span></div>
            </div>
            <RuleStrip mistake={mistake}/>
            <Board key={game} puzzle={puzzle} marks={marks} mistake={mistake} hint={hint} disabled={won || lost || !!overlay} onToggle={togglePaw} onPlace={placeCat} onDrag={drag}/>
            <div className={`board-notice mt-2 flex min-h-10 items-center gap-2 rounded-[11px] px-2.5 py-1 text-sm leading-tight ${mistake ? 'bg-[#fff0f1] font-semibold text-[#9b2538]' : hint ? 'bg-peach font-semibold text-rust' : 'bg-surface text-muted'}`}>
              {mistake ? <><Icon name="alert" size={17}/><span role="alert" key={mistake.attempt}>{mistake.reason}<span className="sr-only"> {hearts} hearts left.</span></span></> : hint ? <><Icon name="hint" size={17}/><span role="status">{hint.text}</span></> : <><Icon name="paw" size={15}/><span>Tap for paws · Double-tap for cats</span></>}
            </div>
            <PuzzleActions actions={actions} activeHint={!!hint}/>
            <p className="sr-only" role="status">{cats.length} of {puzzle.n} cats tucked in.</p>
          </section>
          <aside className="game-aside self-stretch space-y-3" aria-label="Level and puzzle controls">
            <section className={`${card} p-5`}>
              <div className="flex items-center justify-between gap-1 text-sm">
                <span className="font-bold">Cats tucked in</span><span className="font-extrabold text-rust">{cats.length} / {puzzle.n}</span>
              </div>
              <div aria-hidden="true" className="mt-2 flex gap-1.5">{Array.from({ length: puzzle.n }, (_, i) => <span key={i} className={`h-1.5 flex-1 rounded-full ${i < cats.length ? 'bg-rust' : 'bg-[#e6eceb]'}`}/>)}</div>
              <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-sm"><span className="font-semibold">Hearts left</span><span className="flex gap-1.5" aria-label={`${hearts} of 3 hearts`}>{[0, 1, 2].map(i => <Icon key={i} name="heart" size={20} fill={i < hearts} className={i < hearts ? 'text-[#bd344b]' : 'text-[#65717c]'}/>)}</span></div>
              <div className="mt-2.5 flex items-center justify-between gap-2 text-sm"><span className="font-semibold">Best stars</span><Stars count={best}/></div>
            </section>
            <section className={`${card} p-4`}>
              <PuzzleActions actions={actions} activeHint={!!hint} desktop/>
            </section>
            <section className={`${card} px-4 pt-3 pb-1`}>
              <h2 className="text-base font-bold tracking-tight">Desktop shortcuts</h2>
              <dl className="mt-2 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-sm">
                <dt className="font-semibold">Left click</dt><dd className="text-muted">Toggle a paw</dd>
                <dt className="font-semibold">Double/right click</dt><dd className="text-muted">Place a cat (or press C)</dd>
                <dt className="flex gap-1 min-[961px]:hidden"><kbd className={keyCap}>Z</kbd><kbd className={keyCap}>H</kbd></dt><dd className="text-muted min-[961px]:hidden">Undo / hint</dd>
              </dl>
              <button onClick={() => go('learn')} className="mt-1 flex min-h-11 w-fit items-center gap-1 whitespace-nowrap rounded text-sm font-bold text-rust hover:underline">How to play <Icon name="arrow" size={16}/></button>
            </section>
            <section className={`${card} daily-card flex flex-wrap items-center justify-between gap-2 !border-[#d9e3fb] !bg-[#e9f2ff] p-4`}>
              <div className="flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-white text-action"><Icon name="moon" size={19}/></span><div><h2 className="text-sm font-bold">Daily puzzle</h2><p className="text-sm text-muted">{streak} day streak</p></div></div>
              <button className={`${soft} !border-transparent !px-3 !text-action`} onClick={() => game === today && !lost && !won ? go('play') : start(today)} aria-label={save.days[today] ? 'Replay daily puzzle' : 'Play daily puzzle'}>{save.days[today] ? 'Replay' : 'Play'}<Icon name="arrow" size={14}/></button>
            </section>
          </aside>
        </div>
      </>}

      {screen === 'home' && <>
        <Heading kicker="A little logic after dark" title="Cat Nap Café" text="The last cups are cleared, and the cats are ready to find their spots."/>
        <section className={`${card} mx-auto max-w-[640px] overflow-hidden text-center`}>
          <div className="bg-peach px-5 pt-8 sm:px-12"><CafeScene large/></div>
          <div className="flex flex-wrap justify-center gap-3 p-5">
            <button className={primary} onClick={() => go('play')}><Icon name="paw" size={17}/> Continue playing</button>
            <button className={soft} onClick={() => start(today)}><Icon name="moon" size={17}/> Daily puzzle</button>
            <button className={soft} onClick={() => go('learn')}><Icon name="book" size={17}/> How to play</button>
          </div>
          <p className="pb-5 text-sm text-muted">{streak} day daily streak · {total} stars earned</p>
        </section>
      </>}

      {screen === 'learn' && <>
        <Heading kicker="The café handbook" title="How to play" text="Practice marking tiles and placing cats."/>
        <Tutorial play={() => go('play')}/>
        <ul className="mx-auto mt-5 max-w-md space-y-1.5 px-1 text-center text-sm text-muted">
          {rules.map(rule => <li key={rule.icon}>{rule.text}</li>)}
          <li>Rock tiles are always empty. With a keyboard, focus a tile and press C to place a cat.</li>
        </ul>
      </>}

      {screen === 'map' && <>
        <Heading kicker="Pick a table" title="The Level Map" text="Sixty evening puzzles, from the window nook to the moonlit loft."/>
        <section className={`${card} mb-5 flex flex-wrap items-center justify-between gap-3 !border-[#d9e3fb] !bg-[#e9f2ff] p-5`}>
          <div><h2 className="flex items-center gap-2 font-display text-2xl font-bold tracking-tight"><Icon name="moon" className="text-action"/> Daily Nook</h2><p className="mt-1 text-sm text-muted">{today} UTC · {streak} day streak {save.days[today] ? '· Completed' : '· New puzzle'}</p></div>
          <button onClick={() => resumeDaily ? go('play') : start(today)} className={primary}>{resumeDaily ? 'Continue daily' : save.days[today] ? 'Replay daily' : 'Play daily'}<Icon name="arrow" size={17}/></button>
        </section>
        <div className="grid gap-5 sm:grid-cols-2">
          {sections.map(s => <section key={s.start} className={`${card} overflow-hidden`}>
            <div className="flex min-h-[86px] items-center gap-3 px-5 py-3" style={{ backgroundColor: s.tone.tint }}>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-black/10 bg-white/70 text-[#29334d]"><Icon name={s.icon} size={19}/></span>
              <div><h2 className="font-display text-2xl font-bold leading-tight tracking-tight">{s.title}</h2><p className="mt-0.5 text-sm font-semibold text-[#3d4759]">{sizeFor(s.start)} × {sizeFor(s.start)} · {s.note}</p></div>
            </div>
            <div className="grid grid-cols-4 gap-2 p-4 min-[410px]:grid-cols-5 sm:grid-cols-4 min-[900px]:grid-cols-5">
              {Array.from({ length: s.end - s.start + 1 }, (_, i) => {
                const level = s.start + i, locked = level > nextLevel
                return <button key={level} type="button" disabled={locked} aria-label={`Level ${level}${locked ? ', locked' : `, ${save.stars[level] || 0} stars`}`} onClick={() => game === level && !won && !lost ? go('play') : start(level)} style={{ backgroundColor: locked ? 'var(--color-surface)' : s.tone.tint, borderColor: locked ? undefined : s.tone.accent }} className={`flex min-h-[62px] flex-col items-center justify-center gap-0.5 rounded-[14px] border border-line text-sm font-bold enabled:hover:brightness-95 disabled:cursor-not-allowed disabled:text-muted ${press}`}><span>{level}</span>{locked ? <Icon name="lock" size={13}/> : <Stars count={save.stars[level] || 0}/>}</button>
              })}
            </div>
          </section>)}
        </div>
      </>}

      {screen === 'cafe' && <>
        <Heading kicker={`${total} stars earned`} title="My Café" text="Make the nook your own with decorations earned while you play."/>
        <section className={`${card} mx-auto max-w-[700px] overflow-hidden`}>
          <div className="bg-peach px-5 pt-5"><div className="relative">
            <CafeScene large/>
            {decorations.filter(d => save.decor[d.id] !== undefined).map(d => {
              const [left, top] = decorSpots[save.decor[d.id]]
              return <span key={d.id} className="pointer-events-none absolute w-[14%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${left}%`, top: `${top}%` }}><Decor id={d.id}/></span>
            })}
          </div></div>
          <div className="grid grid-cols-2 gap-2 border-y border-line bg-surface p-4 sm:grid-cols-4">
            {Array.from({ length: 4 }, (_, slot) => {
              const item = decorations.find(d => save.decor[d.id] === slot)
              return <button type="button" key={slot} aria-label={`Spot ${slot + 1}${item ? `: ${item.name}` : ', empty'}`} aria-pressed={!!item && selected === item.id} onClick={() => selected ? place(slot) : item && setSelected(item.id)} disabled={!selected && !item} className={`grid min-h-[85px] place-items-center rounded-xl border border-dashed border-[#8b9b9e] bg-card p-2 text-sm font-semibold ${selected ? 'hover:bg-peach' : ''}`}>{item ? <span className="h-12 w-16"><Decor id={item.id}/></span> : `Spot ${slot + 1}`}</button>
            })}
          </div>
          <div className="p-4">
            <p className="mb-3 text-center text-sm text-muted" aria-live="polite">{selected ? `Choose a spot for ${decorations.find(d => d.id === selected)?.name}.` : 'Select an unlocked decoration, then choose where to place it.'}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {decorations.map(d => <button key={d.id} disabled={d.cost > total} aria-pressed={selected === d.id} onClick={() => setSelected(selected === d.id ? null : d.id)} className={`${soft} flex-col !gap-1 !px-2 py-2 ${selected === d.id ? '!border-rust !bg-peach' : ''}`}><span className="h-11 w-14"><Decor id={d.id}/></span>{d.name}<span className="flex items-center gap-1 text-xs">{d.cost > total ? <><Icon name="lock" size={12}/>{d.cost} stars</> : save.decor[d.id] === undefined ? 'Unlocked' : 'Placed'}</span></button>)}
            </div>
            {selected && save.decor[selected] !== undefined && <button className={`${soft} mt-3`} onClick={() => { setSave(s => { const decor = { ...s.decor }; delete decor[selected]; return { ...s, decor } }); setSelected(null) }}>Remove decoration</button>}
          </div>
        </section>
      </>}
    </main>

    {screen !== 'play' && <footer className="app-toolbar fixed inset-x-0 bottom-0 z-20 border-t border-[#dfe5e8] bg-white/85 px-3 pb-[var(--safe-bottom)] shadow-[0_-4px_24px_#24348408] backdrop-blur-xl min-[840px]:hidden">
      <nav aria-label="Main navigation" className="mx-auto grid max-w-[468px] grid-cols-3 gap-2 py-1.5">
        {tabs.map(t => <button key={t.screen} aria-current={screen === t.screen ? 'page' : undefined} onClick={() => go(t.screen)} className={`flex min-h-[54px] flex-col items-center justify-center gap-1 rounded-[14px] text-sm font-semibold ${press} ${screen === t.screen ? 'bg-peach text-rust' : 'text-muted hover:bg-surface'}`}><Icon name={t.screen === 'play' ? 'game' : t.icon} size={21}/>{t.name}</button>)}
      </nav>
    </footer>}
    {overlay && <Modal key={overlay} close={closeOverlay} title={{ pause: 'Puzzle paused', settings: 'Café settings', restart: 'Start over?', won: 'Level complete', lost: 'Try again' }[overlay]}>
      {overlay === 'pause' && <><p className="mb-5 text-sm text-muted">Your cats can wait while you take a break.</p><div className="grid grid-cols-2 gap-2"><button className={`${primary} col-span-2`} onClick={closeOverlay}>Resume puzzle</button><button className={soft} onClick={() => setOverlay('settings')}><Icon name="settings" size={17}/> Settings</button><button className={soft} onClick={() => go('learn')}><Icon name="book" size={17}/> How to play</button><button className={`${soft} col-span-2`} onClick={() => go('home')}>Back to home</button></div></>}
      {overlay === 'settings' && <div className="grid gap-3"><div className="divide-y divide-line rounded-2xl border border-line"><Switch title="Sound" on={!save.muted} toggle={() => toggle('muted')}/><Switch title="Café ambience" on={save.ambience} toggle={() => toggle('ambience')}/></div><p className="text-sm text-muted">Settings and progress are saved in this browser.</p><button className={primary} onClick={closeOverlay}>Done</button></div>}
      {overlay === 'restart' && <><p className="mb-5 text-sm text-muted">This clears the board and gives you three fresh hearts.</p><div className="flex flex-wrap gap-3"><button className={primary} onClick={() => start(game)}>Restart puzzle</button><button className={soft} onClick={closeOverlay}>Keep playing</button></div></>}
      {overlay === 'lost' && <><p className="mb-2 text-sm font-semibold text-[#9b2538]">{mistake?.reason}</p><p className="mb-5 text-sm text-muted">You’re out of hearts. Restart this puzzle with three fresh hearts.</p><div className="grid gap-2"><button className={primary} onClick={() => start(game)}>Try again</button><button className={soft} onClick={() => go('map')}>Level map</button></div></>}
      {overlay === 'won' && <><div className="relative mb-3 rounded-[20px] border border-[#f4e0ab] bg-[#fff5d6] py-3 text-center">
        <WinConfetti/>
        <div className="relative mx-auto h-24 w-32"><Cat pose={1} lively/></div>
        <div className="relative"><Stars count={rating} size={27}/></div>
      </div><p className="mb-4 text-center text-sm text-muted">{hearts} hearts left · {hints} {hints === 1 ? 'hint' : 'hints'} used{dailyGame ? ` · ${streak} day streak` : ''}</p><div className="flex flex-wrap justify-center gap-3">{!dailyGame && game < 60 && <button className={primary} onClick={() => start(game + 1)}>Next level <Icon name="arrow" size={17}/></button>}<button className={soft} onClick={() => go('map')}>Level map</button><button className={soft} onClick={() => go('cafe')}>My Café</button></div></>}
    </Modal>}
  </div>
}
