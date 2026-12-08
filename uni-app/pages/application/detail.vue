<template>
  <view class="container">
    <view v-if="!application.id" class="empty">加载中...</view>
    <view v-else class="card">
      <view class="row-between">
        <view class="card-title">{{ application.recruitmentName }}</view>
        <view class="status-tag" :class="'status-' + application.status">{{ statusText(application.status) }}</view>
      </view>
      <view class="muted">applicationNo：{{ application.applicationNo }}</view>
      <view class="muted">submittedAt：{{ formatTime(application.submittedAt) }}</view>
      <view class="muted">reviewedAt：{{ formatTime(application.reviewedAt) }}</view>
      <view class="muted">version：{{ application.version }}</view>

      <view class="section-title">formData</view>
      <view v-for="entry in formEntries" :key="entry.key" class="kv">
        <text class="k">{{ entry.key }}</text>
        <text class="v">{{ entry.value }}</text>
      </view>

      <view class="section-title">attachmentIds</view>
      <view class="wrap">
        <view v-for="id in application.attachmentIds" :key="id" class="tag">{{ id }}</view>
        <view v-if="application.attachmentIds.length === 0" class="muted">无附件</view>
      </view>

      <view v-if="application.rejectReason" class="reason">
        拒绝原因：{{ application.rejectReason }}
      </view>
      <view v-if="application.waitlistRank" class="muted">
        waitlistRank：{{ application.waitlistRank }}
      </view>

      <view class="actions">
        <button class="btn-ghost" @click="withdraw">撤销报名</button>
        <button class="btn-primary" @click="confirm">确认录取</button>
      </view>
    </view>
  </view>
</template>

<script>
import { getApplication, withdrawApplication, confirmApplication } from '@/utils/api.js'
import { statusText, formatTime } from '@/utils/format.js'

export default {
  data() {
    return {
      id: null,
      application: { attachmentIds: [] }
    }
  },
  computed: {
    formEntries() {
      const data = this.application.formData || {}
      return Object.keys(data).map((key) => ({ key, value: String(data[key]) }))
    }
  },
  onLoad(options) {
    this.id = options.id
    this.load()
  },
  methods: {
    statusText,
    formatTime,
    async load() {
      try {
        this.application = await getApplication(this.id)
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    async withdraw() {
      try {
        await withdrawApplication(this.application.id, { version: this.application.version })
        uni.showToast({ title: '已撤销', icon: 'success' })
        this.load()
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    async confirm() {
      try {
        await confirmApplication(this.application.id, { version: this.application.version })
        uni.showToast({ title: '已确认', icon: 'success' })
        this.load()
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    }
  }
}
</script>

<style scoped>
.kv {
  display: flex;
  justify-content: space-between;
  padding: var(--space-xs) 0;
  border-bottom: 2rpx solid var(--color-border);
  font-size: var(--font-sm);
}

.k {
  color: var(--color-muted);
}

.v {
  color: var(--color-text);
}

.reason {
  margin-top: var(--space-md);
  padding: var(--space-sm);
  border-radius: var(--radius-md);
  background: #fee2e2;
  color: var(--color-danger);
  font-size: var(--font-sm);
}

.actions {
  display: flex;
  gap: var(--space-sm);
  margin-top: var(--space-lg);
}

.actions button {
  flex: 1;
}
</style>
