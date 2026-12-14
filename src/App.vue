<script setup lang="ts">
import { createClient } from '@supabase/supabase-js'
import type { SupabaseClient } from '@supabase/supabase-js'
import { computed, ref, shallowRef } from 'vue'
import LocalGame from './LocalGame.vue'
import OnlineRoom from './OnlineRoom.vue'

type Screen = 'home' | 'local' | 'online'
const screen = ref<Screen>(new URLSearchParams(location.search).has('room') ? 'online' : 'home')
const status = ref<'idle' | 'connecting' | 'ready' | 'error'>('idle')
const client = shallowRef<SupabaseClient<any>>()
const playerId = ref('')
const invite = computed(() => new URLSearchParams(location.search).get('room') ?? '')
const configured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)

async function connectOnline() {
  screen.value = 'online'
  if (!configured || status.value === 'connecting' || client.value) return
  status.value = 'connecting'
  try {
    const next = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
    const existing = await next.auth.getSession()
    if (existing.error) throw existing.error
    const guest = existing.data.session ? null : await next.auth.signInAnonymously()
    if (guest?.error) throw guest.error
    const session = existing.data.session ?? guest?.data.session
    if (!session) throw new Error('Guest session unavailable')
    await next.realtime.setAuth()
    playerId.value = session.user.id
    client.value = next
    status.value = 'ready'
  } catch { status.value = 'error' }
}

if (screen.value === 'online') void connectOnline()
</script>

<template>
  <LocalGame v-if="screen === 'local'" @exit="screen = 'home'" />
  <OnlineRoom v-else-if="screen === 'online' && client" :client="client" :player-id="playerId" :invite="invite" @exit="screen = 'home'" />
  <main v-else class="welcome">
    <header class="topbar"><span class="brand-mark">✦</span><span>VIBE ARCADE <span class="slash">/</span> CONNECT 4</span><span class="tag">2 PLAYERS</span></header>
    <section class="welcome-card">
      <div class="welcome-art" aria-hidden="true"><i class="red"/><i class="yellow"/><i class="red"/><i/><i class="yellow"/><i/><i class="red"/><i class="yellow"/></div>
      <p class="eyebrow">READY WHEN YOU ARE</p><h1>Connect with a friend.</h1>
      <p class="welcome-copy">Play together on this screen, or create a private room and invite a friend on another device.</p>
      <div class="play-options">
        <button class="option primary" :disabled="status === 'connecting'" @click="connectOnline"><span>◎</span><strong>{{ status === 'connecting' ? 'Connecting…' : 'Play online' }}</strong><small>Create or join a private room</small></button>
        <button class="option" @click="screen = 'local'"><span>◫</span><strong>Play locally</strong><small>Share this screen and take turns</small></button>
      </div>
      <p v-if="!configured" class="setup-note">Online rooms need Supabase configuration. Local play is ready now.</p>
      <p v-else-if="status === 'error'" class="setup-note error">Could not connect. Check your connection and try again.</p>
    </section>
  </main>
</template>
