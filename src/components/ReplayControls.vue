<template>
  <div class="flex flex-wrap items-center gap-2">
    <button class="btn btn-secondary" @click="back" :disabled="index===0">⏮</button>
    <button class="btn btn-primary" @click="toggle">{{ playing ? '暫停' : '播放' }}</button>
    <button class="btn btn-secondary" @click="step" :disabled="!canStep">⏭</button>
    <button class="btn btn-secondary" @click="reset" :disabled="index===0 && !playing">重設</button>
    <input class="min-w-0 flex-[1_1_12rem]" type="range" min="0" :max="max" v-model="slider" />
    <select class="border rounded h-9 px-2" v-model.number="speedMs">
      <option :value="1200">0.8x</option>
      <option :value="800">1x</option>
      <option :value="400">2x</option>
      <option :value="200">4x</option>
    </select>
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
