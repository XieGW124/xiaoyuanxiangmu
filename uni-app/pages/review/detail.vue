<template>
  <view class="container">
    <view v-if="!application.id" class="empty">加载中...</view>
    <view v-else>
      <view class="card">
        <view class="row-between">
          <view class="card-title">{{ application.studentName }}</view>
          <view class="status-tag" :class="'status-' + application.status">{{ statusText(application.status) }}</view>
        </view>
        <view class="muted">studentNo：{{ application.studentNo }}</view>
        <view class="muted">applicationNo：{{ application.applicationNo }}</view>
        <view class="muted">recruitmentName：{{ application.recruitmentName }}</view>
        <view class="muted">version：{{ application.version }}</view>
        <view v-if="application.waitlistRank" class="tag">候补序号 {{ application.waitlistRank }}</view>
      </view>

      <view class="card">
        <view class="card-title">formData</view>
        <view v-for="entry in formEntries" :key="entry.key" class="kv">
          <text class="k">{{ entry.key }}</text>
          <text class="v">{{ entry.value }}</text>
        </view>
        <view class="section-title">attachmentIds</view>
        <view class="wrap">
          <view v-for="id in application.attachmentIds" :key="id" class="tag">{{ id }}</view>
          <view v-if="application.attachmentIds.length === 0" class="muted">无附件</view>
        </view>
      </view>

      <view class="card">
        <view class="card-title">审核操作</view>
        <view class="form-item">
          <text class="form-label">comment（拒绝时必填）</text>
          <textarea v-model="comment" class="form-textarea" placeholder="填写审核意见" />
        </view>
        <view class="actions">
          <button class="btn-ghost" @click="approve">通过</button>
          <button class="btn-ghost" @click="waitlist">候补</button>
          <button class="btn-primary" @click="reject">拒绝</button>
        </view>
      </view>

      <view class="card">
        <view class="card-title">审核记录</view>
        <view v-for="log in application.logs" :key="log.id" class="log-item">
          <view class="row-between">
            <text class="tag">{{ log.action }}</text>
            <text class="muted">{{ formatTime(log.createdAt) }}</text>
          </view>
          <view class="muted">{{ log.fromStatus }} → {{ log.toStatus }}</view>
          <view class="muted">comment：{{ log.comment || '-' }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getReviewApplication, reviewDecision, reviewWaitlist } from '@/utils/api.js'
import { statusText, formatTime } from '@/utils/format.js'

export default {
  data() {
    return {
      id: null,
      application: { attachmentIds: [], logs: [] },
      comment: ''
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
        this.application = await getReviewApplication(this.id)
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    async approve() {
      await this.decision('APPROVE')
    },
    async reject() {
      await this.decision('REJECT')
    },
    async decision(action) {
      try {
        await reviewDecision(this.application.id, {
          decision: action,
          comment: this.comment,
          version: this.application.version
        })
        uni.showToast({ title: '处理成功', icon: 'success' })
        this.load()
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    async waitlist() {
      try {
        await reviewWaitlist(this.application.id, {
          comment: this.comment,
          version: this.application.version
        })
        uni.showToast({ title: '已设为候补', icon: 'success' })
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

.actions {
  display: flex;
  gap: var(--space-xs);
  margin-top: var(--space-md);
}

.actions button {
  flex: 1;
  font-size: var(--font-sm);
  padding: 12rpx 0;
}

.log-item {
  padding: var(--space-sm) 0;
  border-bottom: 2rpx solid var(--color-border);
}
</style>
