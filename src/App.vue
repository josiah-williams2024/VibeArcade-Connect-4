<script setup lang="ts">
import { computed, ref } from 'vue'
import { COLUMNS, dropDisc, isDraw, newBoard, winningLine } from './game'
import type { Player, Position } from './game'

const board = ref(newBoard())
const player = ref<Player>('red')
const winner = ref<Player | null>(null)
const drawn = ref(false)
const winning = ref<Position[]>([])
const moves = ref(0)
const status = computed(() => winner.value ? `${winner.value === 'red' ? 'Red' : 'Yellow'} wins!` : drawn.value ? 'It’s a draw!' : `${player.value === 'red' ? 'Red' : 'Yellow'}’s turn`)

function play(column: number) {
  if (winner.value || drawn.value) return
  const result = dropDisc(board.value, column, player.value)
  if (!result) return
  board.value = result.board
  moves.value++
  winning.value = winningLine(result.board, result.position)
  if (winning.value.length) winner.value = player.value
  else if (isDraw(result.board)) drawn.value = true
  else player.value = player.value === 'red' ? 'yellow' : 'red'
}

function reset() {
  board.value = newBoard()
  player.value = 'red'
  winner.value = null
  drawn.value = false
  winning.value = []
  moves.value = 0
}

function isWinning(row: number, column: number) {
  return winning.value.some((cell) => cell.row === row && cell.column === column)
}
</script>

<template>
  <main class="page">
    <header class="topbar"><span class="brand-mark" aria-hidden="true">✦</span><span>VIBE ARCADE <span class="slash">/</span> CONNECT 4</span><span class="tag">LOCAL PLAY</span></header>
    <section class="game-shell">
      <div class="intro"><p class="eyebrow">THE CLASSIC, REIMAGINED</p><h1>Four in a row.<br /><span>One way to win.</span></h1><p>Take turns dropping your discs. Line up four before your opponent does.</p></div>
      <div class="game-layout">
        <div class="board-area">
          <div class="board-top"><div><span class="live-dot" /> <span class="status" role="status" aria-live="polite">{{ status }}</span></div><span class="move-count">{{ moves }} {{ moves === 1 ? 'MOVE' : 'MOVES' }}</span></div>
          <div class="board" role="group" aria-label="Connect 4 board">
            <div class="column-controls">
              <button v-for="column in COLUMNS" :key="column" :disabled="!!winner || drawn || board[0]?.[column - 1] !== null" :aria-label="`Drop ${player} disc in column ${column}`" @click="play(column - 1)"><span aria-hidden="true">↓</span></button>
            </div>
            <div class="slots" aria-hidden="true">
              <template v-for="(row, rowIndex) in board" :key="rowIndex">
                <div v-for="(cell, columnIndex) in row" :key="`${rowIndex}-${columnIndex}`" class="slot"><div class="disc" :class="[cell, { winning: isWinning(rowIndex, columnIndex) }]" /></div>
              </template>
            </div>
            <table class="sr-only" aria-label="Current board">
              <caption>Current board, columns 1 to 7</caption>
              <tbody><tr v-for="(row, rowIndex) in board" :key="rowIndex"><td v-for="(cell, columnIndex) in row" :key="columnIndex">Row {{ rowIndex + 1 }}, column {{ columnIndex + 1 }}: {{ cell ?? 'empty' }}</td></tr></tbody>
            </table>
          </div>
          <p class="board-hint">CHOOSE A COLUMN TO DROP YOUR DISC</p>
        </div>
        <aside class="sidebar">
          <div class="panel"><p class="panel-label">AT THE TABLE</p><div class="player-row" :class="{ active: player === 'red' && !winner && !drawn }"><span class="player-disc red" /><span><strong>Red player</strong><small>PLAYER 01</small></span><span v-if="player === 'red' && !winner && !drawn" class="turn-pill">TURN</span></div><div class="player-row" :class="{ active: player === 'yellow' && !winner && !drawn }"><span class="player-disc yellow" /><span><strong>Yellow player</strong><small>PLAYER 02</small></span><span v-if="player === 'yellow' && !winner && !drawn" class="turn-pill">TURN</span></div></div>
          <div class="panel how"><p class="panel-label">HOW TO PLAY</p><p>Connect four discs horizontally, vertically, or diagonally. Block your opponent and make your move count.</p></div>
          <button class="reset" @click="reset">↻ <span>New game</span></button>
          <p class="local-note">✦ &nbsp; Made for playing together.</p>
        </aside>
      </div>
    </section>
  </main>
</template>
