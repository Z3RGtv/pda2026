import test from 'node:test'
import assert from 'node:assert/strict'
import { list, needs, emptyBoard, suggestions, matches, simulate, toText, norm } from '../src/model.ts'

function fixture() {
  const board = {
    me: '0',
    people: [
      { id: '0', name: 'A' },
      { id: '1', name: 'B' },
    ],
    items: [],
  }
  const create = (name, category, wants, brings) => ({
    id: name,
    name,
    category,
    wants,
    brings,
    quantity: '',
    buyer: null,
    packed: false,
    creator: '0',
  })
  board.items = [
    create('Pizzas', 'Jantar', ['0'], ['1']),
    create('Copos', 'Material', [], []),
    create('Colunas de som', 'Material', ['1'], ['0']),
  ]
  return board
}
test('An empty board has no members or items. Suggestions do not insert data', () => {
  const board = emptyBoard()
  const ideas = suggestions(board.items, 'Diversão', '')
  assert.ok(ideas.some((i) => i.name === 'Jogos de tabuleiro'))
  assert.deepEqual(board, { me: '', people: [], items: [] })
  assert.deepEqual(suggestions(fixture().items, 'Jantar', 'Pizzas'), [])
  assert.deepEqual(suggestions([], 'Jantar', 'agua'), [{ name: 'Água', category: 'Bebidas' }])
})
test('All tabs sort by Portuguese category and item name regardless of completion', () => {
  const board = fixture()
  for (const [name, category] of [
    ['Espumante', 'Bebidas'],
    ['Arroz', 'Jantar'],
    ['Água', 'Bebidas'],
  ]) {
    board.items.push({ ...board.items[0], name, category, id: name, brings: [], wants: ['0'] })
  }
  const names = (tab) => list(board, tab).map((i) => i.name)
  assert.deepEqual(names('all'), ['Água', 'Espumante', 'Arroz', 'Pizzas', 'Colunas de som', 'Copos'])
  board.items.at(-1).buyer = '1'
  assert.deepEqual(names('shop'), ['Água', 'Espumante', 'Arroz'])
  assert.match(
    toText(list(board, 'shop'), 'shop'),
    /Bebidas\n☑ Água .*\n☐ Espumante .*\n\nJantar\n☐ Arroz/,
  )
  board.items.forEach((i) => (i.brings = ['0']))
  assert.deepEqual(names('mine'), names('all'))
})
test('Wanted only uses the current person and combines with status', () => {
  const board = fixture()
  const chosen = list(board, 'all').filter((i) => matches(i, '0', 'wanted', 'all'))
  assert.deepEqual(
    chosen.map((i) => i.name),
    ['Pizzas'],
  )
  assert.equal(matches(chosen[0], '0', 'bringing', 'all'), true)
  assert.equal(matches(chosen[0], '0', 'missing', 'all'), false)
  assert.equal(matches(chosen[0], '0', 'pending', 'mine'), true)
})
test('A shopping request stays open until one person offers to bring it', () => {
  let board = fixture()
  const item = board.items.find((i) => i.name === 'Copos')
  assert.equal(needs(item), false)
  const toggle = (op, value) => {
    board = simulate(board, { id: item.id, op, value })
  }
  const pending = () => list(board, 'shop').some((i) => i.id === item.id)
  toggle('wants', true)
  assert.ok(pending())
  toggle('brings', true)
  assert.ok(!pending())
  assert.ok(list(board, 'mine').some((i) => i.id === item.id))
  toggle('packed', true)
  toggle('brings', false)
  assert.equal(board.items.find((i) => i.id === item.id).packed, false)
  assert.ok(pending())
  toggle('buy', true)
  assert.ok(!needs(list(board, 'shop').at(-1)))
  assert.match(toText(list(board, 'shop'), 'shop'), /☑ Copos \(1 pessoa\)/)
  toggle('buy', false)
  assert.ok(pending())
})
test('Personal packing list only includes my offers, with quantities', () => {
  const board = simulate(fixture(), {
    op: 'add',
    name: 'Extensões',
    category: 'Material',
    quantity: '2',
    wants: false,
    brings: true,
  })
  const text = toText(list(board, 'mine'), 'mine')
  assert.match(text, /Extensões — 2/)
  assert.match(text, /Colunas de som/)
  assert.doesNotMatch(text, /Pizzas/)
  assert.equal(norm('  Diversão '), 'diversao')
})
test('Another participant can cover a request without cancelling my interest', () => {
  let board = fixture()
  const id = board.items[0].id
  board = simulate(board, { op: 'brings', id, value: true })
  board = simulate(board, { op: 'brings', id, value: false })
  assert.deepEqual(board.items[0].brings, ['1'])
  assert.equal(needs(board.items[0]), false)
  assert.ok(board.items[0].wants.includes(board.me))
})

test('Changing the category preserves the item and everyone’s choices until explicitly deleted', () => {
  const board = fixture()
  const original = board.items[0]
  const edit = {
    op: 'edit',
    id: original.id,
    category: 'Petiscos',
    name: original.name,
    quantity: original.quantity,
  }
  const moved = simulate(board, edit)
  const updated = moved.items.find((i) => i.id === original.id)
  assert.equal(updated.category, 'Petiscos')
  assert.deepEqual(updated.wants, original.wants)
  assert.deepEqual(updated.brings, original.brings)
  assert.equal(moved.items.length, board.items.length)
  assert.equal(needs(updated), false)
  const removed = simulate(moved, { op: 'delete', id: original.id })
  assert.deepEqual(removed.items, board.items.slice(1))
})
