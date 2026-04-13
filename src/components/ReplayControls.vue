<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-2">
      <button class="icon-btn" @click="back" :disabled="index===0" aria-label="上一步">⏮</button>
      <button class="btn btn-primary min-w-[108px]" @click="toggle">{{ playing ? '暫停' : '播放' }}</button>
      <button class="icon-btn" @click="step" :disabled="!canStep" aria-label="下一步">⏭</button>
      <button class="btn btn-secondary" @click="reset" :disabled="index===0 && !playing">重設</button>
    </div>

    <div class="rounded-[1.25rem] border border-white/10 bg-slate-950/45 p-4">
      <div class="mb-3 flex items-center justify-between text-xs text-slate-400">
        <span>事件進度</span>
        <span>{{ index }} / {{ max }}</span>
      </div>
      <input class="range min-w-0 w-full" type="range" min="0" :max="max" v-model="slider" />
    </div>

    <div class="flex items-center justify-between gap-3 rounded-[1.25rem] border border-white/10 bg-slate-950/45 p-4">
      <div>
        <div class="text-[11px] uppercase tracking-[0.2em] text-slate-500">播放速度</div>
        <div class="mt-1 text-sm text-slate-200">{{ speedLabel }}</div>
      </div>
      <select class="field w-auto min-w-[120px]" v-model.number="speedMs">
      <option :value="1200">0.8x</option>
      <option :value="800">1x</option>
      <option :value="400">2x</option>
      <option :value="200">4x</option>
      </select>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, watch, onUnmounted } from 'vue'
import { store } from '../state'

const playing = computed(() => store.state.playing)
const index = computed(() => store.state.index)
const max = computed(() => (store.state.session?.events.length ?? 0))
const canStep = computed(() => index.value < max.value)
const speedMs = computed({
  get: () => store.state.speedMs,
  set: (v: number) => (store.state.speedMs = v)
})
const speedLabel = computed(() => {
  if (speedMs.value === 1200) return '0.8x'
  if (speedMs.value === 400) return '2x'
  if (speedMs.value === 200) return '4x'
  return '1x'
})
const slider = computed({
  get: () => index.value,
  set: (v: number) => (store.state.index = v)
})

let timer: any
watch(playing, (p) => {
  clearInterval(timer)
  if (p) {
    timer = setInterval(() => {
      if (store.state.index < max.value) {
        store.state.index += 1
      } else {
        store.state.playing = false
      }
    }, store.state.speedMs)
  }
})

onUnmounted(() => clearInterval(timer))

function toggle() {
  if (!store.state.session) return
  store.state.playing = !store.state.playing
}
function step() {
  if (store.state.index < max.value) store.state.index += 1
}
function back() {
  if (store.state.index > 0) store.state.index -= 1
}

function reset() {
  store.state.playing = false
  store.state.index = 0
}
</script>
