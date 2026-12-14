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
const theme = computed(() => drawn.value ? 'draw' : winner.value ?? player.value)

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
  <main class="page" :class="`theme-${theme}`">
    <header class="topbar"><button class="back-link" @click="$emit('exit')">← Lobby</button><span>VIBE ARCADE <span class="slash">/</span> CONNECT 4</span><span class="tag">LOCAL PLAY</span></header>
    <section class="turn-banner" aria-live="polite" aria-atomic="true">
      <div class="banner-inner">
        <span class="banner-disc" aria-hidden="true" />
        <div><p class="banner-label">{{ winner || drawn ? 'GAME OVER' : 'NOW PLAYING' }}</p><h1>{{ status }}</h1><p class="banner-note">{{ winner ? 'Four in a row. Nicely played!' : drawn ? 'A full board and a perfectly matched game.' : 'Choose a column and drop your disc.' }}</p></div>
        <span class="banner-moves">{{ moves }} {{ moves === 1 ? 'MOVE' : 'MOVES' }}</span>
      </div>
    </section>
    <section class="game-shell">
      <div class="instructions"><span class="instructions-icon" aria-hidden="true">✳</span><div><h2>How to play</h2><p>Take turns dropping discs into a column. Connect four horizontally, vertically, or diagonally to win.</p></div></div>
      <div class="game-layout">
        <div class="board-area">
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
          <div v-if="winner || drawn" class="result" role="status">
            <span class="result-sparkle" aria-hidden="true">✦</span><div><p class="result-label">{{ drawn ? 'WELL PLAYED' : 'WE HAVE A WINNER' }}</p><h2>{{ status }}</h2><p>{{ drawn ? 'Ready for a rematch?' : 'Ready to play again?' }}</p></div>
            <button class="result-button" @click="reset">Play again <span aria-hidden="true">↗</span></button>
          </div>
        </div>
        <aside class="sidebar">
          <div class="panel"><p class="panel-label">AT THE TABLE</p><div class="player-row" :class="{ active: player === 'red' && !winner && !drawn }"><span class="player-disc red" /><span><strong>Red player</strong><small>PLAYER 01</small></span><span v-if="player === 'red' && !winner && !drawn" class="turn-pill">TURN</span></div><div class="player-row" :class="{ active: player === 'yellow' && !winner && !drawn }"><span class="player-disc yellow" /><span><strong>Yellow player</strong><small>PLAYER 02</small></span><span v-if="player === 'yellow' && !winner && !drawn" class="turn-pill">TURN</span></div></div>
          <button class="reset" @click="reset">↻ <span>New game</span></button>
          <p class="local-note">✦ &nbsp; Made for playing together.</p>
        </aside>
      </div>
    </section>
  </main>
</template>
