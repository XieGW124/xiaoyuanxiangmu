<template>
  <view class="container login-page">
    <view class="hero">
      <view class="hero-title">校园社团报名</view>
      <view class="hero-subtitle">选择一个身份进入系统</view>
    </view>

    <view
      v-for="item in roles"
      :key="item.userId"
      class="card role-card"
      :class="{ active: currentUserId === item.userId }"
      @click="chooseRole(item)"
    >
      <view class="row-between">
        <view>
          <view class="card-title">{{ item.name }}</view>
          <view class="muted">{{ item.desc }}</view>
        </view>
        <view class="tag">{{ item.roleCode }}</view>
      </view>
    </view>

    <button class="btn-primary enter-btn" @click="enter">进入系统</button>
  </view>
</template>

<script>
import { setUserId, getUserId } from '@/utils/request.js'

export default {
  data() {
    return {
      currentUserId: getUserId(),
      roles: [
        { userId: 1, roleCode: 'STU', name: '学生', desc: '浏览社团、提交报名、查看结果' },
        { userId: 2, roleCode: 'CLUB_ADMIN', name: '社团管理员', desc: '发布招新、审核报名、导出名单' },
        { userId: 3, roleCode: 'UNI_ADMIN', name: '校级管理员', desc: '审核活动、查看统计、管理配置' }
      ]
    }
  },
  methods: {
    chooseRole(item) {
      this.currentUserId = item.userId
      setUserId(item.userId)
    },
    enter() {
      uni.reLaunch({ url: '/pages/index/index' })
    }
  }
}
</script>

<style scoped>
.login-page {
  padding-top: var(--space-lg);
}

.hero {
  margin-bottom: var(--space-lg);
  padding: var(--space-lg);
  border-radius: var(--radius-lg);
  background: var(--color-primary);
  color: var(--color-card);
}

.hero-title {
  font-size: var(--font-xl);
  font-weight: 700;
}

.hero-subtitle {
  margin-top: var(--space-xs);
  font-size: var(--font-sm);
  opacity: 0.85;
}

.role-card {
  border: 2rpx solid transparent;
}

.role-card.active {
  border-color: var(--color-primary);
  background: var(--color-primary-light);
}

.enter-btn {
  margin-top: var(--space-lg);
}
</style>
