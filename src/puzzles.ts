export type Puzzle = { n: number; rooms: number[]; rocks: number[]; solution: number[] }
type Layout = Omit<Puzzle, 'solution'>
export type Deduction = { cells: number[]; cat: boolean; text: string }

export const roomNames = ['Coral', 'Mint', 'Sky Blue', 'Sunny Yellow', 'Lavender', 'Orange', 'Pink', 'Aqua']
export const sizeFor = (level: number) => level <= 10 ? 5 : level <= 25 ? 6 : level <= 40 ? 7 : 8
export const dayKey = (date = new Date()) => date.toISOString().slice(0, 10)
export const dayNumber = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / 86400000)

function rng(seed: number) {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0
    let x = Math.imul(seed ^ seed >>> 15, 1 | seed)
    x ^= x + Math.imul(x ^ x >>> 7, 61 | x)
    return ((x ^ x >>> 14) >>> 0) / 4294967296
  }
}

const indices = (n: number) => Array.from({ length: n }, (_, i) => i)
const row = (i: number, n: number) => Math.floor(i / n)
const col = (i: number, n: number) => i % n
const neighbors = (i: number, n: number) => [i - n, i + n, col(i, n) ? i - 1 : -1, col(i, n) < n - 1 ? i + 1 : -1].filter(j => j >= 0 && j < n * n)

export function conflicts(a: number, b: number, { n, rooms }: Layout) {
  if (a === b) return false
  const dr = Math.abs(row(a, n) - row(b, n)), dc = Math.abs(col(a, n) - col(b, n))
  return !dr || !dc || rooms[a] === rooms[b] || (dr === 1 && dc === 1)
}

// Independent exhaustive checker: one row at a time, stopping after two solutions.
export function enumerate({ n, rooms, rocks }: Layout) {
  const blocked = new Set(rocks), results: number[][] = [], path: number[] = []
  function visit(r: number, columns: number, regions: number, previous: number) {
    if (results.length >= 2) return
    if (r === n) { results.push([...path]); return }
    for (let c = 0; c < n; c++) {
      const i = r * n + c, bit = 1 << c, region = 1 << rooms[i]
      if (blocked.has(i) || columns & bit || regions & region || Math.abs(c - previous) <= 1) continue
      path.push(i)
      visit(r + 1, columns | bit, regions | region, c)
      path.pop()
    }
  }
  visit(0, 0, 0, -2)
  return results
}

export function logic(puzzle: Layout, placed: number[] = []) {
  const { n, rooms, rocks } = puzzle, cells = indices(n * n)
  const remaining = new Set(cells.filter(i => !rocks.includes(i) && !placed.includes(i)))
  const cats = [...placed], steps: Deduction[] = []
  const units = [row, col, (i: number) => rooms[i]].flatMap((fn, type) =>
    indices(n).map(k => ({
      cells: cells.filter(i => fn(i, n) === k),
      name: type === 0 ? `row ${k + 1}` : type === 1 ? `column ${k + 1}` : `the ${roomNames[k]} room`,
    })),
  )
  function remove(items: number[], text: string) {
    if (!items.length) return
    items.forEach(i => remaining.delete(i))
    steps.push({ cells: items, cat: false, text })
  }
  function exclude(i: number) {
    remove([...remaining].filter(j => conflicts(i, j, puzzle)), `The cat at row ${row(i, n) + 1}, column ${col(i, n) + 1} rules out the highlighted spots by the row, column, room, or touching rule.`)
  }
  cats.forEach(exclude)
  while (cats.length < n) {
    const open = units.filter(u => !u.cells.some(i => cats.includes(i))).map(u => ({ ...u, options: u.cells.filter(i => remaining.has(i)) }))
    if (open.some(u => !u.options.length)) break
    const sole = open.find(u => u.options.length === 1)
    if (sole) {
      const i = sole.options[0]
      cats.push(i)
      remaining.delete(i)
      steps.push({ cells: [i], cat: true, text: `The highlighted tile is the only possible spot for a cat in ${sole.name}.` })
      exclude(i)
      continue
    }
    // Each open unit needs a cat: a tile conflicting with every option in it is impossible.
    let found = false
    for (const unit of open) {
      const ruledOut = [...remaining].filter(i => unit.options.every(j => conflicts(i, j, puzzle)))
      if (ruledOut.length) {
        remove(ruledOut, `Every possible cat spot in ${unit.name} conflicts with the highlighted tiles, so those tiles must be empty.`)
        found = true
        break
      }
    }
    if (!found) break
  }
  return { cats, steps }
}

function signature(p: Layout) {
  const names = new Map<number, number>(), rocks = new Set(p.rocks)
  return p.rooms.map((r, i) => {
    if (!names.has(r)) names.set(r, names.size)
    return `${names.get(r)}${rocks.has(i) ? 'x' : '.'}`
  }).join('')
}

function create(n: number, seed: number, rockCount: number, used: Set<string>, day?: number): Puzzle {
  const random = rng(seed), cells = indices(n * n)
  const choose = (length: number) => Math.floor(random() * length)
  const shuffle = <T,>(values: T[]) => {
    for (let i = values.length - 1; i > 0; i--) {
      const j = choose(i + 1)
      ;[values[i], values[j]] = [values[j], values[i]]
    }
    return values
  }
  for (;;) {
    const columns = day === undefined ? shuffle(indices(n)) : [0, 2, 4, 6, 1, 3, 5, 7]
    if (columns.some((c, r) => r && Math.abs(c - columns[r - 1]) <= 1)) continue
    const roots = columns.map((c, r) => r * n + c), rooms = cells.map(() => -1)
    const colors = shuffle(indices(n))
    roots.forEach((i, r) => { rooms[i] = colors[r] })
    const groups = roots.map(i => [i])
    const narrow = n > 5 ? shuffle(indices(n)).slice(0, n - 4) : []
    const caps = new Map(narrow.map((r, i) => [r, i < n - 5 ? 1 : 2]))
    let vacancies = n * n - n
    // Grow connected rooms from each cat, favoring balanced but irregular shapes.
    while (vacancies > 0) {
      const fronts = groups.map(group => [...new Set(group.flatMap(i => neighbors(i, n)).filter(i => rooms[i] < 0))])
      const candidates = indices(n).filter(r => fronts[r].length)
      const uncapped = candidates.filter(r => groups[r].length < (caps.get(r) ?? Infinity))
      const available = uncapped.length ? uncapped : candidates
      const smallest = Math.min(...available.map(r => groups[r].length))
      const pool = random() < .67 ? available.filter(r => groups[r].length <= smallest + 1) : available
      const r = pool[choose(pool.length)], spot = fronts[r][choose(fronts[r].length)]
      rooms[spot] = colors[r]
      groups[r].push(spot)
      vacancies--
    }
    const empty = cells.filter(i => !roots.includes(i))
    // The fixed rock prefix separates daily layouts from campaign layouts; the
    // remaining fixed positions encode the UTC day, even if room shapes recur.
    const rocks = day === undefined ? shuffle(empty).slice(0, rockCount) : [
      ...empty.slice(0, 6),
      ...empty.slice(6, 38).filter((_, bit) => ((day >>> bit) & 1) === 1),
    ]
    const layout = { n, rooms, rocks }, key = signature(layout)
    if (used.has(key)) continue
    const results = enumerate(layout)
    if (results.length !== 1 || logic(layout).cats.length !== n) continue
    used.add(key)
    return { ...layout, solution: results[0] }
  }
}

const levels: Puzzle[] = [], used = new Set<string>()
const dailyCache = new Map<string, Puzzle>()
export function campaign(level: number) {
  while (levels.length < level) {
    const l = levels.length + 1
    levels.push(create(sizeFor(l), 830 + l * 19661, l < 15 ? 0 : l < 26 ? 2 : l < 41 ? 3 : 5, used))
  }
  return levels[level - 1]
}
export function daily(day: string) {
  if (!dailyCache.has(day)) dailyCache.set(day, create(8, dayNumber(day) * 91771, 0, new Set(), dayNumber(day)))
  return dailyCache.get(day)!
}

export function checkPuzzles() {
  const seen = new Set<string>()
  function check(p: Puzzle) {
    const id = `${p.n}:${signature(p)}`
    if (seen.has(id) || enumerate(p).length !== 1 || logic(p).cats.sort((a, b) => a - b).join() !== p.solution.join()) throw Error('Invalid or repeated layout')
    seen.add(id)
    for (const k of indices(p.n)) {
      const group = p.rooms.flatMap((r, i) => r === k ? [i] : [])
      const visited = new Set(group.slice(0, 1))
      for (const i of visited) neighbors(i, p.n).filter(j => p.rooms[j] === k).forEach(j => visited.add(j))
      if (visited.size !== group.length || !group.length) throw Error('Disconnected room')
    }
  }
  for (let l = 1; l <= 60; l++) {
    const p = campaign(l)
    if (p.n !== sizeFor(l) || !!p.rocks.length !== (l >= 15)) throw Error(`Invalid progression at level ${l}`)
    check(p)
  }
  for (let i = 0; i < 90; i++) check(daily(dayKey(new Date(Date.UTC(2026, 0, i + 1)))))
  return seen.size
}
