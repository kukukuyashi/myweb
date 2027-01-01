<template>
  <PlatformHomeNav :signed-in="hasToken" :unread="unreadCount" />
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import { getPlatformToken, fetchNotificationUnread } from '../api/platform.js'
import PlatformHomeNav from './PlatformHomeNav.vue'

const hasToken = ref(!!getPlatformToken())
const unreadCount = ref(0)

async function loadUnread() {
  if (!getPlatformToken()) {
    unreadCount.value = 0
    return
  }
  try {
    const json = await fetchNotificationUnread()
    unreadCount.value = json.data?.unread || 0
  } catch {
    /* ignore */
  }
}

function syncToken() {
  hasToken.value = !!getPlatformToken()
  loadUnread()
}

onMounted(() => {
  window.addEventListener('platform-auth-changed', syncToken)
  window.addEventListener('platform-notify-changed', loadUnread)
  loadUnread()
})

onUnmounted(() => {
  window.removeEventListener('platform-auth-changed', syncToken)
  window.removeEventListener('platform-notify-changed', loadUnread)
})
</script>
