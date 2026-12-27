export type Person = { id: string; name: string }
export type Item = {
  id: string
  name: string
  category: string
  quantity: string
  creator: string | null
  buyer: string | null
  wants: string[]
  brings: string[]
  packed: boolean
}
export type Board = { me: string; people: Person[]; items: Item[] }
export type Tab = 'all' | 'shop' | 'mine'
export type FormFields = Pick<Item, 'name' | 'category' | 'quantity'>
export type Command =
  | ({ op: 'add'; wants: boolean; brings: boolean } & FormFields)
  | ({ op: 'edit'; id: string } & FormFields)
  | { op: 'wants' | 'brings' | 'packed' | 'buy'; id: string; value: boolean }
  | { op: 'delete'; id: string }
  | { op: 'profile'; name: string }

export const compare = new Intl.Collator('pt-PT', { sensitivity: 'base', numeric: true }).compare
const ideas = {
  Bebidas: ['Água', 'Cerveja', 'Espumante', 'Gelo', 'Sumos', 'Vinho'],
  Diversão: ['Cartas', 'Jogos de tabuleiro', 'Karaoke'],
  Jantar: ['Carne para grelhar', 'Massa', 'Pizzas', 'Salada'],
  Material: ['Colunas de som', 'Copos', 'Extensões', 'Guardanapos', 'Pratos'],
  Petiscos: ['Batatas fritas', 'Pão de alho', 'Passas', 'Tábua de queijos'],
  Sobremesas: ['Bolo de chocolate', 'Mousse', 'Tarte de maçã'],
}
export const categories = Object.keys(ideas).sort(compare)
const catalog = Object.entries(ideas).flatMap(([category, names]) =>
  names.map((name) => ({ name, category })),
)
export function suggestions(items: Item[], category: string, query: string) {
  const used = new Set(items.map((item) => norm(item.name)))
  const search = norm(query)
  return catalog.filter(
    (i) => !used.has(norm(i.name)) && (search ? norm(i.name).includes(search) : i.category === category),
  )
}
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
export const needs = (i: Item) => !!i.wants.length && !i.brings.length && !i.buyer
export const done = (i: Item, tab: Tab) => (tab === 'shop' ? !!i.buyer : tab === 'mine' && i.packed)
export function list(board: Board, tab: Tab) {
  return board.items
    .filter((i) => tab === 'all' || (tab === 'shop' ? needs(i) || i.buyer : i.brings.includes(board.me)))
    .sort(
      (a, b) =>
        compare(a.category, b.category) ||
        a.category.localeCompare(b.category, 'pt-PT') ||
        compare(a.name, b.name),
    )
}
export type Filter = 'all' | 'wanted' | 'bringing' | 'missing' | 'pending' | 'done'
export function matches(i: Item, me: string, filter: Filter, tab: Tab) {
  switch (filter) {
    case 'wanted':
      return i.wants.includes(me)
    case 'bringing':
      return i.brings.length > 0
    case 'missing':
      return needs(i)
    case 'pending':
      return !done(i, tab)
    case 'done':
      return done(i, tab)
    default:
      return true
  }
}
export const personCount = (n: number) => (n === 1 ? '1 pessoa' : n + ' pessoas')
export function toText(rows: Item[], tab: Tab) {
  const title = tab === 'shop' ? 'Compras do grupo' : 'O que levo'
  return [
    'Passagem de Ano · ' + title,
    ...rows.flatMap((i, index) => [
      ...(rows[index - 1]?.category !== i.category ? ['', i.category] : []),
      (done(i, tab) ? '☑ ' : '☐ ') +
        i.name +
        (i.quantity ? ' — ' + i.quantity : '') +
        (tab === 'shop' ? ' (' + personCount(i.wants.length) + ')' : ''),
    ]),
  ].join('\n')
}

export function emptyBoard(): Board {
  return { me: '', people: [], items: [] }
}

// Apply local previews and pending checkbox changes to the latest confirmed state.
export function simulate(board: Board, cmd: Command) {
  const next = structuredClone(board)
  const { me, items, people } = next
  if (cmd.op === 'profile') {
    people.find((p) => p.id === me)!.name = cmd.name
  } else if (cmd.op === 'add') {
    items.unshift({
      ...cmd,
      id: crypto.randomUUID(),
      creator: me,
      wants: cmd.wants ? [me] : [],
      brings: cmd.brings ? [me] : [],
      buyer: null,
      packed: false,
    })
  } else {
    const item = items.find((i) => i.id === cmd.id)
    if (!item) return board
    if (cmd.op === 'edit') Object.assign(item, cmd)
    else if (cmd.op === 'delete') next.items = items.filter((i) => i.id !== cmd.id)
    else if (cmd.op === 'packed') item.packed = cmd.value
    else if (cmd.op === 'buy') item.buyer = cmd.value ? me : null
    else {
      item[cmd.op] = item[cmd.op].filter((id) => id !== me)
      if (cmd.value) item[cmd.op].push(me)
      if (cmd.op === 'brings' && !cmd.value) item.packed = false
    }
  }
  return next
}
