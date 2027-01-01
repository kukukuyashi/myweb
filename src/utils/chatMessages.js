const chatTime = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

export function formatChatTime(iso) {
  if (!iso) return ''
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '' : chatTime.format(date).replaceAll('/', '-')
}

// 和接口的 before 游标保持一致，历史、实时和恢复的消息都按 ID 正序排列。
export function mergeChatMessages(current, items) {
  const byId = new Map(current.map(m => [m.id, m]))
  for (const item of items) {
    if (item?.id != null && !item.is_deleted) byId.set(item.id, item)
  }
  return [...byId.values()].sort((a, b) => a.id - b.id)
}
