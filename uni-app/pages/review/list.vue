<template>
  <view class="container">
    <scroll-view scroll-x class="filters">
      <view
        v-for="item in filters"
        :key="item.value"
        class="filter-item"
        :class="{ active: currentStatus === item.value }"
        @click="changeStatus(item.value)"
      >
        {{ item.label }}
      </view>
    </scroll-view>

    <view v-if="list.length === 0" class="empty">暂无报名记录</view>
    <view v-for="item in list" :key="item.id" class="card" @click="openDetail(item.id)">
      <view class="row-between">
        <view class="card-title">{{ item.studentName }}</view>
        <view class="status-tag" :class="'status-' + item.status">{{ statusText(item.status) }}</view>
      </view>
      <view class="muted">studentNo：{{ item.studentNo }}</view>
      <view class="muted">{{ item.collegeCode }} · {{ item.grade }} · {{ item.className }}</view>
      <view class="muted">{{ item.recruitmentName }} · {{ item.clubName }}</view>
      <view class="muted">applicationNo：{{ item.applicationNo }}</view>
      <view v-if="item.waitlistRank" class="tag">候补序号 {{ item.waitlistRank }}</view>
    </view>
  </view>
</template>

<script>
import { getReviewApplications } from '@/utils/api.js'
import { statusText } from '@/utils/format.js'

export default {
  data() {
    return {
      currentStatus: '',
      list: [],
      filters: [
        { label: '全部', value: '' },
        { label: '待审核', value: 'PENDING_REVIEW' },
        { label: '候补中', value: 'WAITLISTED' },
        { label: '已通过', value: 'APPROVED' },
        { label: '已拒绝', value: 'REJECTED' }
      ]
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    statusText,
    changeStatus(value) {
      this.currentStatus = value
      this.load()
    },
    async load() {
      try {
        const params = this.currentStatus ? { status: this.currentStatus } : {}
        this.list = await getReviewApplications(params)
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    openDetail(id) {
      uni.navigateTo({ url: `/pages/review/detail?id=${id}` })
    }
  }
}
</script>

<style scoped>
.filters {
  white-space: nowrap;
  margin-bottom: var(--space-sm);
}

.filter-item {
  display: inline-block;
  padding: 10rpx 24rpx;
  margin-right: var(--space-xs);
  border-radius: 999rpx;
  background: var(--color-card);
  color: var(--color-muted);
  font-size: var(--font-sm);
}

.filter-item.active {
  background: var(--color-primary);
  color: var(--color-card);
}
</style>
