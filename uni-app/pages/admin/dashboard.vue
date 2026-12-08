<template>
  <view class="container">
    <view class="card hero-card">
      <view class="card-title">校级管理概览</view>
      <view class="muted">字段对应 stats/overview 接口</view>
    </view>

    <view class="stats-grid">
      <view v-for="item in statCards" :key="item.key" class="stat-card">
        <view class="stat-value">{{ overview[item.key] }}</view>
        <view class="stat-label">{{ item.label }}</view>
        <view class="stat-field">{{ item.key }}</view>
      </view>
    </view>

    <button class="btn-ghost" @click="openReview">前往报名审核</button>

    <view class="section-title">招新活动状态管理</view>
    <view v-if="recruitments.length === 0" class="empty">暂无招新活动</view>
    <view v-for="item in recruitments" :key="item.id" class="card">
      <view class="row-between">
        <view class="card-title">{{ item.name }}</view>
        <view class="status-tag" :class="'status-' + item.status">{{ statusText(item.status) }}</view>
      </view>
      <view class="muted">recruitmentId：{{ item.id }} · clubId：{{ item.clubId }}</view>
      <view class="muted">quota：{{ item.quota }} · status：{{ item.status }}</view>
      <view class="actions">
        <button class="btn-ghost" @click="publish(item.id)">发布/开报名</button>
        <button class="btn-ghost" @click="pause(item.id)">暂停</button>
        <button class="btn-primary" @click="end(item.id)">结束</button>
      </view>
    </view>
  </view>
</template>

<script>
import { getStatsOverview, getRecruitments, publishRecruitment, pauseRecruitment, endRecruitment } from '@/utils/api.js'
import { statusText } from '@/utils/format.js'

export default {
  data() {
    return {
      overview: {},
      recruitments: [],
      statCards: [
        { key: 'clubCount', label: '活跃社团' },
        { key: 'recruitmentCount', label: '招新活动' },
        { key: 'openRecruitmentCount', label: '报名中' },
        { key: 'applicationCount', label: '报名总数' },
        { key: 'approvedCount', label: '已通过' },
        { key: 'pendingReviewCount', label: '待审核' }
      ]
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    statusText,
    async load() {
      try {
        const [overview, recruitments] = await Promise.all([
          getStatsOverview(),
          getRecruitments()
        ])
        this.overview = overview
        this.recruitments = recruitments
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    openReview() {
      uni.navigateTo({ url: '/pages/review/list' })
    },
    async publish(id) {
      await this.act(() => publishRecruitment(id))
    },
    async pause(id) {
      await this.act(() => pauseRecruitment(id))
    },
    async end(id) {
      await this.act(() => endRecruitment(id))
    },
    async act(fn) {
      try {
        await fn()
        uni.showToast({ title: '操作成功', icon: 'success' })
        this.load()
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    }
  }
}
</script>

<style scoped>
.hero-card {
  background: var(--color-primary);
  color: var(--color-card);
}

.hero-card .card-title {
  color: var(--color-card);
}

.hero-card .muted {
  color: var(--color-card);
  opacity: 0.8;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: var(--space-sm);
  margin-bottom: var(--space-md);
}

.stat-card {
  padding: var(--space-md);
  border-radius: var(--radius-lg);
  background: var(--color-card);
  box-shadow: var(--shadow-card);
}

.stat-value {
  font-size: var(--font-xl);
  font-weight: 700;
  color: var(--color-primary);
}

.stat-label {
  margin-top: var(--space-xs);
  font-size: var(--font-sm);
  color: var(--color-text);
}

.stat-field {
  margin-top: 4rpx;
  font-size: 20rpx;
  color: var(--color-muted);
}

.actions {
  display: flex;
  gap: var(--space-xs);
  margin-top: var(--space-md);
}

.actions button {
  flex: 1;
  font-size: 22rpx;
  padding: 10rpx 0;
}
</style>
