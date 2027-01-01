<template>
  <div class="platform-page container layout-single">
    <header class="room-heading">
      <div>
        <router-link v-if="backTo" class="room-back" :to="backTo">← {{ backLabel }}</router-link>
        <h1 class="room-title">{{ title }}</h1>
        <p v-if="lead" class="room-lead">{{ lead }}</p>
      </div>
      <div v-if="$slots.actions" class="room-actions"><slot name="actions" /></div>
    </header>
    <slot />
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  lead: { type: String, default: '' },
  backTo: { type: String, default: '' },
  backLabel: { type: String, default: '' },
})
</script>
