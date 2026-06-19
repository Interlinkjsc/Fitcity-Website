<template>
  <div class="fc-carousel" role="region" aria-label="Chi nhánh FitCity">
    <div
      ref="track"
      class="fc-track"
      :style="{ transform: `translate3d(${offset}px,0,0)`, transition: dragging ? 'none' : 'transform .7s cubic-bezier(.22,1,.36,1)' }"
      @pointerdown="onDown"
      @pointermove="onMove"
      @pointerup="onUp"
      @pointercancel="onUp"
      @pointerleave="onUp"
    >
      <article v-for="(b, i) in slides" :key="b.slug + i" class="fc-slide">
        <div class="fc-media" :style="mediaStyle(i)">
          <span class="fc-status">{{ b.status }}</span>
          <div class="fc-cap">
            <span class="fc-city">{{ b.city }}</span>
            <h3 class="fc-name">{{ b.name }}</h3>
            <a :href="b.url" class="fc-link">Khám phá ngay →</a>
          </div>
        </div>
      </article>
    </div>

    <div class="fc-dots">
      <button
        v-for="(b, i) in branches"
        :key="'dot' + i"
        class="fc-dot"
        :class="{ active: i === index }"
        :aria-label="`Tới ${b.name}`"
        @click="go(i)"
      ></button>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  branches: { type: Array, required: true },
  base: { type: String, default: '' },
});

// gradient nhẹ khác nhau cho từng slide (chưa có ảnh thật) — tông xanh #016F44 / cam #EC6B25 brand
const GRADS = [
  'linear-gradient(135deg,#016F44,#EC6B25)',
  'linear-gradient(135deg,#EC6B25,#016F44)',
  'linear-gradient(135deg,#016F44,#014d2f)',
  'linear-gradient(135deg,#EC6B25,#d8551f)',
];

const slides = computed(() =>
  props.branches.map((b) => ({
    ...b,
    status: 'Đã khai trương',
    url: (props.base || '') + '/chi-nhanh/' + b.slug,
  }))
);

const index = ref(0);
const track = ref(null);
const slideW = ref(0);
const dragging = ref(false);
let startX = 0;
let dragDX = 0;
let timer = null;

const offset = computed(() => -index.value * slideW.value + dragDX);

function mediaStyle(i) {
  const img = slides.value[i]?.img;
  // Ảnh hero chi nhánh THẬT (slot) phủ lên gradient — gradient là nền fallback khi ảnh chưa có.
  if (img) return { backgroundImage: `url("${img}"), ${GRADS[i % GRADS.length]}` };
  return { backgroundImage: GRADS[i % GRADS.length] };
}

function measure() {
  const el = track.value?.querySelector('.fc-slide');
  if (el) slideW.value = el.getBoundingClientRect().width;
}

function go(i) {
  index.value = Math.max(0, Math.min(props.branches.length - 1, i));
}
function next() {
  index.value = (index.value + 1) % props.branches.length;
}

function onDown(e) {
  dragging.value = true;
  startX = e.clientX;
  stopAuto();
  track.value?.setPointerCapture?.(e.pointerId);
}
function onMove(e) {
  if (!dragging.value) return;
  dragDX = e.clientX - startX;
}
function onUp() {
  if (!dragging.value) return;
  dragging.value = false;
  if (dragDX < -slideW.value * 0.18) next();
  else if (dragDX > slideW.value * 0.18) go(index.value - 1);
  dragDX = 0;
  startAuto();
}

function startAuto() {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || timer) return;
  timer = setInterval(next, 4500);
}
function stopAuto() {
  if (timer) { clearInterval(timer); timer = null; }
}

onMounted(() => {
  measure();
  window.addEventListener('resize', measure);
  startAuto();
});
onBeforeUnmount(() => {
  window.removeEventListener('resize', measure);
  stopAuto();
});
</script>

<style scoped>
.fc-carousel { width: 100%; overflow: hidden; }
.fc-track { display: flex; touch-action: pan-y; cursor: grab; }
.fc-track:active { cursor: grabbing; }
.fc-slide { flex: 0 0 100%; padding-right: 0; }
.fc-media {
  position: relative; aspect-ratio: 16/10; border-radius: 26px; overflow: hidden;
  background-size: cover; background-position: center; display: flex; align-items: flex-end;
}
.fc-media::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, transparent 35%, rgba(17,32,46,.55)); }
.fc-status {
  position: absolute; top: 18px; left: 18px; z-index: 2;
  background: rgba(255,255,255,.92); color: #1f9b56; font-weight: 700; font-size: 12px;
  padding: 6px 12px; border-radius: 999px; letter-spacing: .04em;
}
.fc-cap { position: relative; z-index: 2; padding: 26px; color: #fff; }
.fc-city { font-size: 12px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; opacity: .9; }
.fc-name { font-size: clamp(24px, 3vw, 38px); font-weight: 800; line-height: 1.1; margin-top: 4px; }
.fc-link { display: inline-block; margin-top: 12px; font-weight: 700; color: #fff; border-bottom: 2px solid rgba(255,255,255,.6); }
.fc-link:hover { border-color: #fff; }
.fc-dots { display: flex; gap: 8px; justify-content: center; margin-top: 18px; }
.fc-dot { width: 9px; height: 9px; border-radius: 999px; background: #3a3a34; transition: all .3s; }
.fc-dot.active { width: 26px; background: #EC6B25; }
@media (min-width: 768px) {
  .fc-slide { flex-basis: 64%; padding-right: 22px; }
}
</style>
