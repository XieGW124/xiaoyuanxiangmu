<template>
  <view class="container">
    <view class="row-between header">
      <view class="card-title">消息通知</view>
      <view class="tag">未读 {{ unread }}</view>
    </view>

    <button class="btn-ghost mark-all" @click="markAll">全部标记已读</button>

    <view v-if="list.length === 0" class="empty">暂无消息</view>
    <view v-for="item in list" :key="item.id" class="card" @click="markRead(item)">
      <view class="row-between">
        <view class="title">{{ item.title }}</view>
        <view class="status-tag" :class="'status-' + item.status">{{ statusText(item.status) }}</view>
      </view>
      <view class="content">{{ item.content }}</view>
      <view class="muted">createdAt：{{ formatTime(item.createdAt) }}</view>
      <view class="muted">relatedType：{{ item.relatedType }} · relatedId：{{ item.relatedId }}</view>
    </view>
  </view>
</template>

<script>
import { getNotifications, getUnreadCount, markNotificationRead, markAllNotificationsRead } from '@/utils/api.js'
import { statusText, formatTime } from '@/utils/format.js'

export default {
  data() {
    return {
      list: [],
      unread: 0
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    statusText,
    formatTime,
    async load() {
      try {
        const [list, unread] = await Promise.all([getNotifications(), getUnreadCount()])
        this.list = list
        this.unread = unread.count
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    async markRead(item) {
      if (item.status === 'READ') return
      try {
        await markNotificationRead(item.id)
        this.load()
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    async markAll() {
      try {
        await markAllNotificationsRead()
        this.load()
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    }
  }
}
</script>

<style scoped>
.header {
  margin-bottom: var(--space-sm);
}

.title {
  font-size: var(--font-md);
  font-weight: 700;
  color: var(--color-text);
}

.content {
  margin: var(--space-xs) 0;
  color: var(--color-muted);
  line-height: 1.6;
}

.mark-all {
  margin-bottom: var(--space-md);
}
</style>
