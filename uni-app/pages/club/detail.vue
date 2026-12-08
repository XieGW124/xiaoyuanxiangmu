<template>
  <view class="container">
    <view class="card">
      <view class="row">
        <image v-if="club.logoUrl" class="logo" :src="club.logoUrl" mode="aspectFill" />
        <view v-else class="logo placeholder">{{ club.name.slice(0, 1) }}</view>
        <view class="info">
          <view class="card-title">{{ club.name }}</view>
          <view class="wrap">
            <view class="tag">{{ club.categoryCode }}</view>
            <view class="tag">{{ club.collegeCode }}</view>
            <view class="status-tag" :class="'status-' + club.status">{{ statusText(club.status) }}</view>
          </view>
        </view>
      </view>
      <view class="section-title">社团简介</view>
      <view class="intro">{{ club.intro || '-' }}</view>
      <view class="section-title">联系方式</view>
      <view class="muted">contactPhone：{{ club.contactPhone || '-' }}</view>
    </view>

    <view class="section-title">该社团的招新活动</view>
    <view v-if="recruitments.length === 0" class="empty">暂无招新活动</view>
    <view v-for="item in recruitments" :key="item.id" class="card" @click="openRecruitment(item.id)">
      <view class="row-between">
        <view class="card-title">{{ item.name }}</view>
        <view class="status-tag" :class="'status-' + item.status">{{ statusText(item.status) }}</view>
      </view>
      <view class="muted">报名时间：{{ formatTime(item.startAt) }} 至 {{ formatTime(item.endAt) }}</view>
      <view class="muted">quota：{{ item.quota }}</view>
    </view>
  </view>
</template>

<script>
import { getClub, getRecruitments } from '@/utils/api.js'
import { statusText, formatTime } from '@/utils/format.js'

export default {
  data() {
    return {
      id: null,
      club: {},
      recruitments: []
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
        const [club, recruitments] = await Promise.all([
          getClub(this.id),
          getRecruitments({ clubId: this.id })
        ])
        this.club = club
        this.recruitments = recruitments
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    openRecruitment(id) {
      uni.navigateTo({ url: `/pages/recruitment/detail?id=${id}` })
    }
  }
}
</script>

<style scoped>
.logo {
  width: 120rpx;
  height: 120rpx;
  border-radius: var(--radius-md);
  margin-right: var(--space-md);
  background: var(--color-primary-light);
}

.placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-primary);
  font-size: var(--font-xl);
  font-weight: 700;
}

.info {
  flex: 1;
}

.intro {
  line-height: 1.7;
  color: var(--color-text);
}
</style>
