import test from 'node:test'
import assert from 'node:assert/strict'
import { list, needs, preview, simulate, toText, norm } from '../src/model.ts'

test('A shopping request stays open until one person offers to bring it', () => {
  let board = preview()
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
  const board = simulate(preview(), {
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
  let board = preview()
  const id = board.items[0].id
  board = simulate(board, { op: 'brings', id, value: true })
  board = simulate(board, { op: 'brings', id, value: false })
  assert.deepEqual(board.items[0].brings, ['1'])
  assert.equal(needs(board.items[0]), false)
  assert.ok(board.items[0].wants.includes(board.me))
})
