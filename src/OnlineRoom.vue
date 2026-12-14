<script setup lang="ts">
import type { RealtimeChannel, SupabaseClient } from '@supabase/supabase-js'
import { computed, onUnmounted, ref } from 'vue'
import { COLUMNS, dropDisc, isDraw, newBoard, winningLine } from './game'
import type { Board, Player, Position } from './game'

type Seat = Player
type Member = { user_id: string; seat: Seat }
type Snapshot = { board: Board; current: Player; winner: Player | null; drawn: boolean; winning: Position[]; moves: number; started: boolean; version: number; seats: Seat[] }
const props = defineProps<{ client: SupabaseClient<any>; playerId: string; invite: string }>()
defineEmits<{ exit: [] }>()

const seat = ref<Seat>()
const inviteToken = ref(props.invite)
const inviteLink = ref('')
const copyStatus = ref('')
const busy = ref(false)
const notice = ref('')
const actionReady = ref(false)
const snapshot = ref<Snapshot>()
const host = computed(() => seat.value === 'red')
const myTurn = computed(() => snapshot.value?.started && !snapshot.value.winner && !snapshot.value.drawn && snapshot.value.current === seat.value)
const theme = computed(() => snapshot.value?.drawn ? 'draw' : snapshot.value?.winner ?? snapshot.value?.current ?? 'red')
const status = computed(() => snapshot.value?.winner ? `${snapshot.value.winner === 'red' ? 'Red' : 'Yellow'} wins!` : snapshot.value?.drawn ? 'It’s a draw!' : snapshot.value?.started ? `${snapshot.value.current === 'red' ? 'Red' : 'Yellow'}’s turn` : 'Waiting for your opponent')

const subscriptions: RealtimeChannel[] = []
const listened = new Set<string>()
let roomId = ''
let members: Member[] = []
let publicChannel: RealtimeChannel | undefined
let actionChannel: RealtimeChannel | undefined
let timer: number | undefined
let state: Snapshot = fresh(false)

function fresh(started: boolean): Snapshot { return { board: newBoard(), current: 'red', winner: null, drawn: false, winning: [], moves: 0, started, version: 0, seats: members.map(m => m.seat) } }
function channel(suffix: string) { const next = props.client.channel(`connect4:${roomId}:${suffix}`, { config: { private: true, broadcast: { ack: true } } }); subscriptions.push(next); return next }
function send(connection: RealtimeChannel | undefined, event: string, payload: object) { if (connection?.state === 'joined') return connection.send({ type: 'broadcast', event, payload }) }
function publish() { state.seats = members.map(m => m.seat); snapshot.value = structuredClone(state); void send(publicChannel, 'snapshot', state) }

function applyMove(actor: Seat, column: unknown, version: unknown) {
  if (!state.started || state.winner || state.drawn || actor !== state.current || version !== state.version || typeof column !== 'number') return
  const result = dropDisc(state.board, column, actor)
  if (!result) return
  state.board = result.board; state.moves++; state.winning = winningLine(result.board, result.position)
  if (state.winning.length) state.winner = actor
  else if (isDraw(result.board)) state.drawn = true
  else state.current = actor === 'red' ? 'yellow' : 'red'
  state.version++; publish()
}

async function refreshLobby() {
  const result = await props.client.rpc('connect4_room_roster', { target_room: roomId })
  if (result.error) { notice.value = 'Could not refresh the room. Retrying…'; return }
  members = result.data as Member[]
  for (const member of members) {
    if (member.user_id === props.playerId || listened.has(member.user_id)) continue
    listened.add(member.user_id)
    channel(`action:${member.user_id}`).on('broadcast', { event: 'move' }, ({ payload }) => applyMove(member.seat, payload.column, payload.version)).subscribe()
  }
  publish()
}

function connectRoom() {
  publicChannel = channel('board').on('broadcast', { event: 'snapshot' }, ({ payload }) => {
    if (!host.value && payload.version >= (snapshot.value?.version ?? 0)) { snapshot.value = payload as Snapshot; notice.value = '' }
  }).subscribe()
  if (host.value) { void refreshLobby(); timer = window.setInterval(refreshLobby, 2500) }
  else actionChannel = channel(`action:${props.playerId}`).subscribe(status => { actionReady.value = status === 'SUBSCRIBED'; if (status === 'CHANNEL_ERROR') notice.value = 'The move channel disconnected. Reload to rejoin.' })
}

async function enterRoom(create: boolean) {
  if (busy.value || roomId) return
  busy.value = true; notice.value = ''
  try {
    const result = create ? await props.client.rpc('create_connect4_room') : await props.client.rpc('join_connect4_room', { invite_token: inviteToken.value.trim() })
    if (result.error || !result.data?.[0]) throw result.error
    const room = result.data[0]; roomId = room.room_id; seat.value = create ? 'red' : room.seat
    if (create) { const url = new URL(location.href); url.searchParams.set('room', room.invite_token); inviteLink.value = url.href; state = fresh(false) }
    connectRoom()
  } catch { notice.value = create ? 'Could not create a room. Check the Supabase setup.' : 'Could not join that room. It may be full or expired.' }
  finally { busy.value = false }
}

async function copyInvite() { try { await navigator.clipboard.writeText(inviteLink.value); copyStatus.value = 'Invite copied!' } catch { copyStatus.value = 'Select and copy the link manually.' } }
function start() { if (!host.value || !state.seats.includes('yellow')) return; state.started = true; state.version++; publish() }
function rematch() { if (!host.value) return; const nextVersion = state.version + 1; state = fresh(true); state.version = nextVersion; publish() }
async function play(column: number) {
  if (!myTurn.value || !seat.value) return
  if (host.value) applyMove(seat.value, column, snapshot.value?.version)
  else if (actionReady.value) await send(actionChannel, 'move', { column, version: snapshot.value?.version })
}
function isWinning(row: number, column: number) { return snapshot.value?.winning.some(cell => cell.row === row && cell.column === column) }

onUnmounted(() => { clearInterval(timer); for (const sub of subscriptions) void props.client.removeChannel(sub) })
</script>

<template>
  <main class="page online-page" :class="`theme-${theme}`">
    <header class="topbar"><button class="back-link" @click="$emit('exit')">← Lobby</button><span>VIBE ARCADE <span class="slash">/</span> CONNECT 4</span><span class="tag">ONLINE ROOM</span></header>
    <section v-if="!seat" class="room-entry">
      <p class="eyebrow">ONLINE PLAY</p><h1>{{ invite ? 'Join your friend' : 'Start a private room' }}</h1><p>Room links are private and seat exactly two players.</p>
      <button v-if="!invite" class="room-button primary" :disabled="busy" @click="enterRoom(true)">Create a room</button>
      <form class="join-form" @submit.prevent="enterRoom(false)"><label>Invite code or room link<input v-model="inviteToken" required placeholder="Paste the code from your friend" /></label><button class="room-button" :disabled="busy">Join room</button></form>
      <p v-if="notice" class="setup-note error" role="status">{{ notice }}</p>
    </section>
    <template v-else>
      <section class="turn-banner"><div class="banner-inner"><span class="banner-disc"/><div><p class="banner-label">{{ snapshot?.started ? (snapshot.winner || snapshot.drawn ? 'GAME OVER' : myTurn ? 'YOUR TURN' : 'OPPONENT’S TURN') : 'ROOM LOBBY' }}</p><h1>{{ status }}</h1><p class="banner-note">You are playing {{ seat === 'red' ? 'Red' : 'Yellow' }}.</p></div><span class="banner-moves">{{ snapshot?.moves ?? 0 }} MOVES</span></div></section>
      <section v-if="!snapshot?.started" class="lobby-card">
        <div><p class="eyebrow">ROOM READY</p><h2>{{ snapshot?.seats.includes('yellow') ? 'Your opponent joined!' : 'Waiting for Yellow…' }}</h2><p>Keep this tab open while you play. The host keeps the game in sync.</p></div>
        <div v-if="inviteLink" class="invite-box"><input :value="inviteLink" readonly @click="copyInvite"/><button @click="copyInvite">Copy invite</button><small>{{ copyStatus }}</small></div>
        <div class="seat-list"><div class="seat filled"><span class="player-disc red"/><strong>Red</strong><small>HOST · READY</small></div><div class="seat" :class="{ filled: snapshot?.seats.includes('yellow') }"><span class="player-disc yellow"/><strong>Yellow</strong><small>{{ snapshot?.seats.includes('yellow') ? 'JOINED · READY' : 'WAITING…' }}</small></div></div>
        <button v-if="host" class="room-button primary" :disabled="!snapshot?.seats.includes('yellow')" @click="start">Start match</button><p v-else>Waiting for the host to start the match.</p>
      </section>
      <section v-else class="game-shell"><div class="game-layout"><div class="board-area"><div class="board"><div class="column-controls"><button v-for="column in COLUMNS" :key="column" :disabled="!myTurn || snapshot.board[0]?.[column - 1] !== null" @click="play(column - 1)">↓</button></div><div class="slots"><template v-for="(row, rowIndex) in snapshot.board" :key="rowIndex"><div v-for="(cell, columnIndex) in row" :key="`${rowIndex}-${columnIndex}`" class="slot"><div class="disc" :class="[cell, { winning: isWinning(rowIndex, columnIndex) }]"/></div></template></div></div><p class="board-hint">{{ myTurn ? 'CHOOSE A COLUMN' : 'WAITING FOR YOUR OPPONENT' }}</p></div><aside class="sidebar"><div class="panel"><p class="panel-label">IN THIS ROOM</p><div class="player-row" :class="{ active: snapshot.current === 'red' }"><span class="player-disc red"/><span><strong>Red</strong><small>{{ seat === 'red' ? 'YOU' : 'OPPONENT' }}</small></span></div><div class="player-row" :class="{ active: snapshot.current === 'yellow' }"><span class="player-disc yellow"/><span><strong>Yellow</strong><small>{{ seat === 'yellow' ? 'YOU' : 'OPPONENT' }}</small></span></div></div><button v-if="host && (snapshot.winner || snapshot.drawn)" class="reset" @click="rematch">↻ Rematch</button><p v-else-if="snapshot.winner || snapshot.drawn" class="local-note">Waiting for the host to start a rematch.</p></aside></div></section>
      <p v-if="notice" class="connection-notice" role="status">{{ notice }}</p>
    </template>
  </main>
</template>
