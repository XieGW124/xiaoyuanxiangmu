<template>
  <view class="container">
    <input v-model="keyword" class="form-input search" placeholder="搜索招新活动" @confirm="load" />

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

    <view v-if="list.length === 0" class="empty">暂无符合条件的招新活动</view>
    <view v-for="item in list" :key="item.id" class="card" @click="openDetail(item.id)">
      <view class="row-between">
        <view class="card-title">{{ item.name }}</view>
        <view class="status-tag" :class="'status-' + item.status">{{ statusText(item.status) }}</view>
      </view>
      <view class="muted">{{ item.clubName }} · {{ item.semesterName }}</view>
      <view class="desc">{{ item.description || '-' }}</view>
      <view class="row-between meta">
        <view class="muted">截止：{{ formatTime(item.endAt) }}</view>
        <view class="tag">剩余名额 {{ item.quota }}</view>
      </view>
    </view>
  </view>
</template>

<script>
import { getRecruitments } from '@/utils/api.js'
import { statusText, formatTime } from '@/utils/format.js'

export default {
  data() {
    return {
      keyword: '',
      currentStatus: '',
      list: [],
      filters: [
        { label: '全部', value: '' },
        { label: '报名中', value: 'REGISTRATION_OPEN' },
        { label: '已发布', value: 'PUBLISHED' },
        { label: '报名结束', value: 'REGISTRATION_CLOSED' }
      ]
    }
  },
  onLoad() {
    this.load()
  },
  onShow() {
    this.load()
  },
  methods: {
    statusText,
    formatTime,
    changeStatus(value) {
      this.currentStatus = value
      this.load()
    },
    async load() {
      try {
        const params = {}
        if (this.keyword) params.keyword = this.keyword
        if (this.currentStatus) params.status = this.currentStatus
        this.list = await getRecruitments(params)
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    openDetail(id) {
      uni.navigateTo({ url: `/pages/recruitment/detail?id=${id}` })
    }
  }
}
</script>

<style scoped>
.search {
  margin-bottom: var(--space-sm);
}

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

.desc {
  margin-top: var(--space-xs);
  color: var(--color-muted);
  font-size: var(--font-sm);
}

.meta {
  margin-top: var(--space-sm);
}
</style>
