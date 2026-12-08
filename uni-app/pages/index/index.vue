<template>
  <view class="container">
    <view class="banner">
      <view class="banner-title">发现适合你的社团</view>
      <view class="banner-subtitle">查看招新信息，在线完成报名</view>
    </view>

    <input
      v-model="keyword"
      class="form-input search-input"
      placeholder="搜索社团或招新活动"
      @confirm="loadAll"
    />

    <view class="section-title">进行中的招新</view>
    <view v-if="recruitments.length === 0" class="empty">暂无进行中的招新活动</view>
    <view
      v-for="item in recruitments"
      :key="item.id"
      class="card"
      @click="openRecruitment(item.id)"
    >
      <view class="row-between">
        <view class="card-title">{{ item.name }}</view>
        <view class="status-tag status-REGISTRATION_OPEN">{{ statusText(item.status) }}</view>
      </view>
      <view class="muted">{{ item.clubName }}</view>
      <view class="muted">报名截止：{{ formatTime(item.endAt) }}</view>
      <view class="wrap meta">
        <view class="tag">名额 {{ item.quota }}</view>
        <view class="tag">{{ item.semesterName }}</view>
      </view>
    </view>

    <view class="section-title">推荐社团</view>
    <view v-if="clubs.length === 0" class="empty">暂无社团数据</view>
    <view v-for="club in clubs" :key="club.id" class="card" @click="openClub(club.id)">
      <view class="row">
        <image v-if="club.logoUrl" class="club-logo" :src="club.logoUrl" mode="aspectFill" />
        <view v-else class="club-logo placeholder">{{ club.name.slice(0, 1) }}</view>
        <view class="club-info">
          <view class="card-title">{{ club.name }}</view>
          <view class="muted">{{ club.intro }}</view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { getClubs, getRecruitments } from '@/utils/api.js'
import { statusText, formatTime } from '@/utils/format.js'

export default {
  data() {
    return {
      keyword: '',
      clubs: [],
      recruitments: []
    }
  },
  onLoad() {
    this.loadAll()
  },
  onShow() {
    this.loadAll()
  },
  onPullDownRefresh() {
    this.loadAll().then(() => uni.stopPullDownRefresh())
  },
  methods: {
    statusText,
    formatTime,
    async loadAll() {
      try {
        const params = this.keyword ? { keyword: this.keyword } : {}
        const [clubs, recruitments] = await Promise.all([
          getClubs({ ...params, status: 'ACTIVE' }),
          getRecruitments({ ...params, status: 'REGISTRATION_OPEN' })
        ])
        this.clubs = clubs
        this.recruitments = recruitments
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    openClub(id) {
      uni.navigateTo({ url: `/pages/club/detail?id=${id}` })
    },
    openRecruitment(id) {
      uni.navigateTo({ url: `/pages/recruitment/detail?id=${id}` })
    }
  }
}
</script>

<style scoped>
.banner {
  padding: var(--space-lg);
  border-radius: var(--radius-lg);
  background: var(--color-primary);
  color: var(--color-card);
  margin-bottom: var(--space-md);
}

.banner-title {
  font-size: var(--font-xl);
  font-weight: 700;
}

.banner-subtitle {
  margin-top: var(--space-xs);
  font-size: var(--font-sm);
  opacity: 0.85;
}

.search-input {
  margin-bottom: var(--space-sm);
}

.meta {
  margin-top: var(--space-sm);
}

.club-logo {
  width: 96rpx;
  height: 96rpx;
  border-radius: var(--radius-md);
  margin-right: var(--space-sm);
  background: var(--color-primary-light);
}

.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary);
  font-size: var(--font-lg);
  font-weight: 700;
}

.club-info {
  flex: 1;
}
</style>
