import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dropDisc, isDraw, newBoard, winningLine } from './game.ts'

test('discs fall to the lowest empty row without mutating the board', () => {
  const board = newBoard()
  const first = dropDisc(board, 3, 'red')!
  const second = dropDisc(first.board, 3, 'yellow')!
  assert.deepEqual(first.position, { row: 5, column: 3 })
  assert.deepEqual(second.position, { row: 4, column: 3 })
  assert.equal(board[5]![3], null)
})

test('rejects full, out-of-range, and non-integer columns', () => {
  let board = newBoard()
  for (let i = 0; i < 6; i++) board = dropDisc(board, 0, 'red')!.board
  assert.equal(dropDisc(board, 0, 'yellow'), null)
  assert.equal(dropDisc(board, -1, 'red'), null)
  assert.equal(dropDisc(board, 7, 'red'), null)
  assert.equal(dropDisc(board, 1.5, 'red'), null)
})

test('finds horizontal, vertical and diagonal wins', () => {
  for (const positions of [
    [[5, 0], [5, 1], [5, 2], [5, 3]],
    [[2, 0], [3, 0], [4, 0], [5, 0]],
    [[2, 0], [3, 1], [4, 2], [5, 3]],
    [[2, 3], [3, 2], [4, 1], [5, 0]],
  ]) {
    const board = newBoard()
    for (const [row, column] of positions) board[row!]![column!] = 'red'
    const [row, column] = positions[2]!
    assert.equal(winningLine(board, { row: row!, column: column! }).length, 4)
  }
})

test('detects a full board and ignores empty cells for wins', () => {
  const board = newBoard()
  assert.deepEqual(winningLine(board, { row: 0, column: 0 }), [])
  assert.equal(isDraw(board), false)
  board[0]!.fill('red')
  assert.equal(isDraw(board), true)
})
