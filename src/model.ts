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

export const categories = ['Jantar', 'Petiscos', 'Bebidas', 'Sobremesas', 'Diversão', 'Material']
export const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase()
export const needs = (i: Item) => !!i.wants.length && !i.brings.length && !i.buyer
export const done = (i: Item, tab: Tab) => (tab === 'shop' ? !!i.buyer : tab === 'mine' && i.packed)
export function list(board: Board, tab: Tab) {
  if (tab === 'all') return board.items
  const rows = board.items.filter((i) =>
    tab === 'shop' ? needs(i) || i.buyer : i.brings.includes(board.me),
  )
  return rows.sort((a, b) => Number(done(a, tab)) - Number(done(b, tab)))
}
export const personCount = (n: number) => (n === 1 ? '1 pessoa' : n + ' pessoas')
export function toText(rows: Item[], tab: Tab) {
  const title = tab === 'shop' ? 'Compras do grupo' : 'O que levo'
  return [
    'Passagem de Ano · ' + title,
    ...rows.map(
      (i) =>
        (done(i, tab) ? '☑ ' : '☐ ') +
        i.name +
        (i.quantity ? ' — ' + i.quantity : '') +
        (tab === 'shop' ? ' (' + personCount(i.wants.length) + ')' : ''),
    ),
  ].join('\n')
}

export function preview(): Board {
  const people = ['Inês', 'João', 'Rita', 'Miguel', 'Sofia', 'Tiago', 'Ana', 'Pedro'].map((name, i) => ({
    name,
    id: String(i),
  }))
  const ideas = [
    ['Pizzas', 'Jantar', '0123456', '1'],
    ['Tábua de queijos', 'Petiscos', '3415', ''],
    ['Espumante', 'Bebidas', '14056', '0'],
    ['Jogos de tabuleiro', 'Diversão', '32016', '20'],
    ['Colunas de som', 'Material', '156', '0'],
    ['Bolo de chocolate', 'Sobremesas', '04235', '4'],
    ['Gelo', 'Bebidas', '51', ''],
    ['Batatas fritas', 'Petiscos', '0324', ''],
    ['Água', 'Bebidas', '15340', '5'],
    ['Passas', 'Petiscos', '34', ''],
    ['Copos', 'Material', '', ''],
    ['Cartas', 'Diversão', '1', '7'],
  ]
  return {
    me: '0',
    people,
    items: ideas.map(([name, category, wants, brings], idx) => ({
      id: 'i' + idx,
      name,
      category,
      quantity: '',
      wants: [...wants],
      brings: [...brings],
      creator: '0',
      packed: false,
      buyer: null,
    })),
  }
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
