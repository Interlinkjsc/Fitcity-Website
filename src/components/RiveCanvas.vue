<template>
  <div
    class="rive-wrap"
    role="img"
    :aria-label="label"
    @click="poke"
    @mouseenter="poke"
  >
    <canvas ref="cv" :width="w" :height="h"></canvas>
    <span v-if="!loaded" class="rive-loading">Đang tải hiệu ứng…</span>
  </div>
</template>

<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue';

const props = defineProps({
  src: { type: String, required: true },
  stateMachine: { type: String, default: '' },
  w: { type: Number, default: 500 },
  h: { type: Number, default: 375 },
  label: { type: String, default: 'Hiệu ứng vector tương tác' },
});

const cv = ref(null);
const loaded = ref(false);
let rive = null;
let trigger = null;

onMounted(async () => {
  // import động — chỉ chạy client, tránh SSR nuốt CJS lúc build
  const { Rive } = await import('@rive-app/canvas');
  rive = new Rive({
    src: props.src,
    canvas: cv.value,
    autoplay: true,
    stateMachines: props.stateMachine || undefined,
    onLoad: () => {
      loaded.value = true;
      rive.resizeDrawingSurfaceToCanvas();
      if (props.stateMachine) {
        const inputs = rive.stateMachineInputs(props.stateMachine) || [];
        // input đầu tiên = trigger tương tác (vehicles.riv: "bump")
        trigger = inputs[0] || null;
      }
    },
  });
});

function poke() {
  try {
    if (trigger && typeof trigger.fire === 'function') trigger.fire();
    else if (trigger) trigger.value = true;
  } catch (_) { /* noop */ }
}

onBeforeUnmount(() => {
  try { rive && rive.cleanup && rive.cleanup(); } catch (_) {}
});
</script>

<style scoped>
.rive-wrap { position: relative; width: 100%; max-width: 500px; aspect-ratio: 4 / 3; cursor: pointer; }
.rive-wrap canvas { width: 100%; height: 100%; }
.rive-loading { position: absolute; inset: 0; display: grid; place-items: center; color: #6b7b8c; font-size: 14px; }
</style>
