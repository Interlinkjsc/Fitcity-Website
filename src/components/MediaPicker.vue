<template>
  <div class="mp">
    <!-- Hidden input: form submit key (backend GIỮ NGUYÊN, value đến từ picker) -->
    <input type="hidden" :name="name" :value="current" />

    <!-- Trạng thái field: có ảnh → thumbnail; chưa → khung trống -->
    <div v-if="current" class="mp-cur">
      <img :src="mediaUrl(current)" :alt="name" class="mp-thumb" />
      <div class="mp-cur-actions">
        <button type="button" class="mp-btn" @click="openModal">Đổi ảnh</button>
        <button type="button" class="mp-btn ghost" @click="clearSel">Xoá chọn</button>
      </div>
    </div>
    <div v-else class="mp-empty">
      <span class="mp-empty-txt">Chưa có ảnh</span>
      <button type="button" class="mp-btn" @click="openModal">Chọn ảnh</button>
    </div>

    <!-- MODAL -->
    <teleport to="body">
      <div v-if="open" class="mp-overlay" @click.self="closeModal" @keydown.esc="closeModal">
        <div class="mp-modal" role="dialog" aria-modal="true">
          <div v-if="label" class="mp-for">Chọn ảnh cho: <strong>{{ label }}</strong></div>
          <div class="mp-head">
            <div class="mp-tabs">
              <button
                type="button"
                class="mp-tab"
                :class="{ on: tab === 'lib' }"
                @click="tab = 'lib'"
              >Thư viện</button>
              <button
                type="button"
                class="mp-tab"
                :class="{ on: tab === 'up' }"
                @click="tab = 'up'"
              >Tải ảnh mới</button>
            </div>
            <button type="button" class="mp-x" aria-label="Đóng" @click="closeModal">✕</button>
          </div>

          <!-- TAB: Thư viện -->
          <div v-show="tab === 'lib'" class="mp-body">
            <p v-if="loading" class="mp-note">Đang tải thư viện…</p>
            <p v-else-if="loadErr" class="mp-note err">{{ loadErr }}</p>
            <p v-else-if="items.length === 0" class="mp-note">
              Chưa có ảnh trong nhóm này. Chuyển qua “Tải ảnh mới”.
            </p>
            <ul v-else class="mp-grid">
              <li v-for="m in items" :key="m.key">
                <button
                  type="button"
                  class="mp-cell"
                  :class="{ sel: m.key === current }"
                  :title="m.filename || ''"
                  @click="pick(m.key)"
                >
                  <img :src="m.url" :alt="m.alt" loading="lazy" />
                </button>
              </li>
            </ul>
          </div>

          <!-- TAB: Tải ảnh mới -->
          <div v-show="tab === 'up'" class="mp-body">
            <label class="mp-file">
              <input type="file" accept="image/*" @change="onFile" />
              <span>{{ fileName || 'Chọn tệp ảnh từ máy…' }}</span>
            </label>
            <div v-if="previewUrl" class="mp-preview">
              <img :src="previewUrl" alt="xem trước" />
            </div>
            <p v-if="upErr" class="mp-note err">{{ upErr }}</p>
            <button
              type="button"
              class="mp-btn"
              :disabled="!fileObj || uploading"
              @click="doUpload"
            >{{ uploading ? 'Đang tải…' : 'Tải lên & chọn' }}</button>
            <p class="mp-hint">Nén ảnh ≤ ~300KB trước khi tải để site nhẹ.</p>
          </div>
        </div>
      </div>
    </teleport>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue';

const props = defineProps({
  name: { type: String, required: true },
  group: { type: String, default: 'general' },
  value: { type: String, default: '' },
  // Nói rõ ảnh này dùng cho CHỖ NÀO (vd "Ảnh hero cơ sở") → hiện ở tiêu đề modal.
  label: { type: String, default: '' },
});

const apiBase = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
const current = ref(props.value || '');
const open = ref(false);
const tab = ref('lib');

// Thư viện
const items = ref([]);
const loading = ref(false);
const loadErr = ref('');

// Upload
const fileObj = ref(null);
const fileName = ref('');
const previewUrl = ref('');
const uploading = ref(false);
const upErr = ref('');

function mediaUrl(key) {
  return apiBase + '/media/' + String(key).replace(/^\/+/, '');
}

async function loadLib() {
  loading.value = true;
  loadErr.value = '';
  try {
    const res = await fetch(`${apiBase}/admin/api/media?group=${encodeURIComponent(props.group)}`, {
      headers: { accept: 'application/json' },
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    if (data && data.error) throw new Error(data.error);
    items.value = Array.isArray(data) ? data : [];
  } catch (e) {
    loadErr.value = 'Không tải được thư viện: ' + (e?.message || e);
  } finally {
    loading.value = false;
  }
}

function openModal() {
  open.value = true;
  tab.value = 'lib';
  loadLib();
}
function closeModal() {
  open.value = false;
}
function pick(key) {
  current.value = key;
  closeModal();
}
function clearSel() {
  current.value = '';
}

function onFile(ev) {
  const f = ev.target.files && ev.target.files[0];
  upErr.value = '';
  if (!f) {
    fileObj.value = null;
    fileName.value = '';
    previewUrl.value = '';
    return;
  }
  fileObj.value = f;
  fileName.value = f.name;
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
  previewUrl.value = URL.createObjectURL(f);
}

async function doUpload() {
  if (!fileObj.value) return;
  uploading.value = true;
  upErr.value = '';
  try {
    const fd = new FormData();
    fd.append('file', fileObj.value);
    fd.append('group', props.group);
    const res = await fetch(`${apiBase}/admin/api/upload`, { method: 'POST', body: fd });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.error) throw new Error(data.error || 'HTTP ' + res.status);
    // Ảnh mới vào grid + tự chọn luôn → đóng modal.
    items.value = [{ key: data.key, url: data.url, group: props.group, filename: data.filename, alt: data.alt }, ...items.value.filter((m) => m.key !== data.key)];
    current.value = data.key;
    fileObj.value = null;
    fileName.value = '';
    if (previewUrl.value) { URL.revokeObjectURL(previewUrl.value); previewUrl.value = ''; }
    closeModal();
  } catch (e) {
    upErr.value = 'Tải ảnh lỗi: ' + (e?.message || e);
  } finally {
    uploading.value = false;
  }
}

function onKey(e) {
  if (e.key === 'Escape' && open.value) closeModal();
}
onMounted(() => document.addEventListener('keydown', onKey));
onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKey);
  if (previewUrl.value) URL.revokeObjectURL(previewUrl.value);
});
</script>

<style scoped>
.mp { --mp-brand: #ec6b25; --mp-brand-dk: #d8551f; --mp-line: #2c2d26; --mp-card: #16170f; --mp-bg: #0d0e0a; }
.mp-cur { display: flex; align-items: flex-start; gap: 12px; }
.mp-thumb {
  width: 120px; height: 120px; object-fit: cover; border-radius: 10px;
  border: 1px solid var(--mp-line); background: var(--mp-bg);
}
.mp-cur-actions { display: flex; flex-direction: column; gap: 8px; }
.mp-empty {
  display: flex; align-items: center; gap: 14px;
  border: 1px dashed var(--mp-line); border-radius: 10px; padding: 18px;
  background: var(--mp-bg);
}
.mp-empty-txt { color: #8c8c84; font-size: 14px; }
.mp-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 6px;
  cursor: pointer; border: none; border-radius: 9px; padding: 9px 16px;
  font-size: 14px; font-weight: 700; background: var(--mp-brand); color: #fff;
  font-family: inherit;
}
.mp-btn:hover { background: var(--mp-brand-dk); }
.mp-btn:disabled { opacity: .5; cursor: not-allowed; }
.mp-btn.ghost { background: transparent; color: #c8cbbf; border: 1px solid var(--mp-line); }
.mp-btn.ghost:hover { background: transparent; color: #fff; border-color: #3a3b33; }

.mp-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,.66); z-index: 1000;
  display: flex; align-items: center; justify-content: center; padding: 20px;
}
.mp-modal {
  width: 100%; max-width: 720px; max-height: 86vh; display: flex; flex-direction: column;
  background: var(--mp-card); border: 1px solid var(--mp-line); border-radius: 16px;
  overflow: hidden; box-shadow: 0 30px 80px -20px rgba(0,0,0,.7);
}
.mp-for {
  padding: 12px 16px 0; font-size: 14px; color: #c8cbbf;
}
.mp-for strong { color: #fff; }
.mp-head {
  display: flex; align-items: center; justify-content: space-between;
  padding: 12px 14px; border-bottom: 1px solid var(--mp-line);
}
.mp-tabs { display: flex; gap: 6px; }
.mp-tab {
  cursor: pointer; border: none; background: transparent; color: #a9ad9f;
  font-size: 14px; font-weight: 700; padding: 7px 14px; border-radius: 9px; font-family: inherit;
}
.mp-tab:hover { color: #fff; background: #1b1c18; }
.mp-tab.on { background: var(--mp-brand); color: #fff; }
.mp-x {
  cursor: pointer; border: none; background: transparent; color: #a9ad9f;
  font-size: 18px; line-height: 1; padding: 6px 10px; border-radius: 8px;
}
.mp-x:hover { color: #fff; background: #1b1c18; }
.mp-body { padding: 16px; overflow: auto; }
.mp-note { color: #8c8c84; font-size: 14px; text-align: center; padding: 28px 0; }
.mp-note.err { color: #ffb3a6; }
.mp-grid {
  list-style: none; margin: 0; padding: 0; display: grid;
  grid-template-columns: repeat(auto-fill, minmax(110px, 1fr)); gap: 10px;
}
.mp-cell {
  display: block; width: 100%; padding: 0; cursor: pointer; overflow: hidden;
  border-radius: 10px; border: 2px solid var(--mp-line); background: var(--mp-bg);
  aspect-ratio: 1; transition: border-color .15s;
}
.mp-cell:hover { border-color: var(--mp-brand); }
.mp-cell.sel { border-color: var(--mp-brand); box-shadow: 0 0 0 3px rgba(236,107,37,.35); }
.mp-cell img { width: 100%; height: 100%; object-fit: cover; display: block; }

.mp-file {
  display: flex; align-items: center; gap: 10px; cursor: pointer;
  border: 1px dashed var(--mp-line); border-radius: 10px; padding: 14px; color: #c8cbbf;
  font-size: 14px; margin-bottom: 12px;
}
.mp-file input { display: none; }
.mp-preview { margin-bottom: 12px; }
.mp-preview img {
  max-width: 240px; max-height: 200px; border-radius: 10px; border: 1px solid var(--mp-line);
  display: block; object-fit: contain;
}
.mp-hint { color: #8c8c84; font-size: 12px; margin: 10px 0 0; }
</style>
