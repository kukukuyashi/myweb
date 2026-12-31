<template>
  <div class="sidebar-backdrop-ctrl">
    <label class="sidebar-switch">
      <span>隐藏背景图</span>
      <input
        type="checkbox"
        :checked="bgHidden"
        @change="setForumBgHidden($event.target.checked)"
      />
    </label>
    <label class="sidebar-switch">
      <span>卡片不透明</span>
      <input
        type="checkbox"
        :checked="cardSolid"
        @change="setForumCardSolid($event.target.checked)"
      />
    </label>
    <label class="sidebar-slider" :class="{ 'is-disabled': bgHidden }">
      <span class="sidebar-slider-label">背景模糊 <em>{{ backdropBlur }}</em></span>
      <input
        type="range"
        :min="BLUR_RANGE.min"
        :max="BLUR_RANGE.max"
        :value="backdropBlur"
        :disabled="bgHidden"
        @input="setForumBlur($event.target.value)"
      />
    </label>
    <label class="sidebar-slider" :class="{ 'is-disabled': bgHidden }">
      <span class="sidebar-slider-label">背景暗度 <em>{{ backdropDark }}</em></span>
      <input
        type="range"
        :min="DARK_RANGE.min"
        :max="DARK_RANGE.max"
        :value="backdropDark"
        :disabled="bgHidden"
        @input="setForumDark($event.target.value)"
      />
    </label>
    <label class="sidebar-slider" :class="{ 'is-disabled': cardSolid }">
      <span class="sidebar-slider-label">卡片不透明度 <em>{{ cardSolid ? 100 : cardOpacity }}</em></span>
      <input
        type="range"
        :min="CARD_RANGE.min"
        :max="CARD_RANGE.max"
        :value="cardOpacity"
        :disabled="cardSolid"
        @input="setForumCardOpacity($event.target.value)"
      />
    </label>
  </div>
</template>

<script setup>
import { useForumBackdrop, BLUR_RANGE, DARK_RANGE, CARD_RANGE } from '../composables/useForumBackdrop.js'

const {
  blur: backdropBlur,
  dark: backdropDark,
  cardOpacity,
  bgHidden,
  cardSolid,
  setForumBlur,
  setForumDark,
  setForumCardOpacity,
  setForumBgHidden,
  setForumCardSolid,
} = useForumBackdrop()
</script>

<style scoped>
.sidebar-backdrop-ctrl {
  display: grid;
  gap: 0.5rem;
  margin-bottom: 0.15rem;
}

.sidebar-switch {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: var(--mono);
  font-size: 0.66rem;
  color: var(--text-muted);
  cursor: pointer;
}

.sidebar-switch input[type='checkbox'] {
  width: 14px;
  height: 14px;
  accent-color: var(--orange);
  cursor: pointer;
}

.sidebar-slider {
  display: grid;
  gap: 0.25rem;
}

.sidebar-slider.is-disabled {
  opacity: 0.4;
  pointer-events: none;
}

.sidebar-slider-label {
  font-family: var(--mono);
  font-size: 0.66rem;
  color: var(--text-muted);
  display: flex;
  justify-content: space-between;
}

.sidebar-slider-label em {
  font-style: normal;
  color: var(--orange);
}

.sidebar-slider input[type='range'] {
  width: 100%;
  height: 3px;
  -webkit-appearance: none;
  appearance: none;
  background: var(--border);
  border-radius: 2px;
  cursor: pointer;
}

.sidebar-slider input[type='range']::-webkit-slider-thumb {
  -webkit-appearance: none;
  appearance: none;
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: var(--orange);
  border: 2px solid var(--bg-paper);
  cursor: pointer;
}

.sidebar-slider input[type='range']::-moz-range-thumb {
  width: 13px;
  height: 13px;
  border-radius: 50%;
  background: var(--orange);
  border: 2px solid var(--bg-paper);
  cursor: pointer;
}
</style>
