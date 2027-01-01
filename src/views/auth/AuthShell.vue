<template>
  <div class="account-page container">
    <div class="account-form">
      <h1 class="account-title">{{ title }}</h1>
      <p class="account-lead">{{ subtitle }}</p>
      <slot />
      <p v-if="$slots.switch" class="switch"><slot name="switch" /></p>
    </div>
    <figure class="snapshot">
      <img :src="imgUrl(image)" width="1280" height="720" alt="">
      <figcaption>{{ caption }}<span aria-hidden="true">✳</span></figcaption>
    </figure>
  </div>
</template>

<script setup>
import { imgUrl } from '../../data/profile'

defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, required: true },
  image: { type: String, required: true },
  caption: { type: String, required: true },
})
</script>

<style scoped>
.account-page {
  --auth-text: var(--ink);
  --auth-text-muted: var(--muted-ink);
  --auth-accent: var(--accent);
  --auth-border: var(--rule);
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0, 410px) minmax(0,1fr);
  column-gap: clamp(3rem, 8vw, 7.5rem);
  max-width: 1080px;
  min-height: max(32rem, calc(100dvh - 21rem));
}
.account-lead { color: var(--muted-ink); margin-bottom: 1.75rem; line-height: 1.7; }
.account-form { min-width: 0; }
.account-form :deep(.auth-form) { display: grid; grid-template-columns: minmax(0,1fr); gap: 1rem; }
.account-form :deep(.auth-field) { min-width: 0; }
.account-form :deep(.auth-field__label) { font: 1rem var(--sans); color: var(--ink); letter-spacing: 0; }
.account-form :deep(.auth-field__wrap) { min-width: 0; }
.account-form :deep(.auth-field__wrap input) { min-height: 46px; }
.account-form :deep(.auth-field__wrap input::placeholder) { color: var(--muted-ink); opacity: .8; }
.account-form :deep(.auth-field__icon-btn) { color: var(--ink); font-size: .9rem; right: .45rem; opacity: 1; min-width: 44px; min-height: 44px; }
.account-form :deep(.auth-field__icon:not(button)) { display: none; }
.account-form :deep(.auth-form-text) { margin-top: -.6rem; font: .88rem/1.5 var(--sans); overflow-wrap: anywhere; }
.account-form :deep(.auth-submit), .account-form :deep(.auth-code-btn) {
  background: var(--accent);
  color: var(--on-accent);
  border: 0;
  border-radius: 5px;
  min-height: 46px;
  font: bold 1rem var(--sans);
  letter-spacing: 0;
}
.account-form :deep(.auth-code-btn) { width: auto; padding: 0 .8rem; min-width: 0; white-space: nowrap; flex-shrink: 0; }
.account-form :deep(.auth-row) { display: flex; flex-direction: row; gap: .75rem; align-items: end; }
@media (max-width: 365px) {
  .account-form :deep(.auth-row) { flex-direction: column; align-items: stretch; }
}
.account-form :deep(.auth-row input) { padding-right: .5rem; }
.account-form :deep(.auth-submit:hover:not(:disabled)), .account-form :deep(.auth-code-btn:hover:not(:disabled)) { background: var(--ink); color: var(--paper); }
.account-form :deep(.auth-submit__icon) { display: none; }
.account-form :deep(.auth-remember) { font: .95rem var(--sans); }
.account-form :deep(.auth-remember input) { accent-color: var(--accent); }
.switch { margin-top: 1.25rem; text-align: center; color: var(--muted-ink); font-size: 1rem; }
.switch :deep(a) { text-decoration: none; color: var(--accent); }
.switch :deep(a:hover) { text-decoration: underline; }
.snapshot {
  position: relative;
  border: 1px solid var(--rule);
  background: var(--photo);
  transform: rotate(2.5deg);
  box-shadow: 0 2px 3px #37251619,1px 8px 12px #37251612;
  padding: .75em .75em 0;
}
.snapshot::before { content: ''; position: absolute; top: -1.1rem; left: 37%; width: 26%; height: 2rem; transform: rotate(-7deg); background: repeating-linear-gradient(100deg,#dcba764a 0 2px,transparent 2px 5px),#e6c68cbd; }
.snapshot img { display: block; width: 100%; height: auto; }
.snapshot figcaption { display: flex; justify-content: space-between; align-items: center; padding: .3em .65em; color: var(--muted-ink); }
.snapshot span { font-size: 1.6em; color: #f27222; }
@media(max-width: 860px) {
  .account-page { display: block; max-width: 440px; min-height: 0; }
  .snapshot { margin: 3rem auto 0; width: 94%; }
}
</style>
