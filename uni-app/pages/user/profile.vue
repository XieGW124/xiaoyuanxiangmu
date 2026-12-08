<template>
  <view class="container">
    <view class="card profile-card">
      <view class="row">
        <view class="avatar">{{ (profile.displayName || '学').slice(0, 1) }}</view>
        <view>
          <view class="card-title">{{ profile.displayName || '-' }}</view>
          <view class="muted">username：{{ profile.username }}</view>
        </view>
      </view>
      <view class="wrap roles">
        <view v-for="role in profile.roles" :key="role" class="tag">{{ role }}</view>
        <view v-for="scope in profile.dataScopes" :key="scope" class="tag">{{ scope }}</view>
      </view>
    </view>

    <view class="card">
      <view class="card-title">学籍信息</view>
      <view class="kv"><text class="k">studentNo</text><text class="v">{{ student.studentNo }}</text></view>
      <view class="kv"><text class="k">collegeCode</text><text class="v">{{ student.collegeCode }}</text></view>
      <view class="kv"><text class="k">majorCode</text><text class="v">{{ student.majorCode }}</text></view>
      <view class="kv"><text class="k">grade</text><text class="v">{{ student.grade }}</text></view>
      <view class="kv"><text class="k">className</text><text class="v">{{ student.className }}</text></view>
      <view class="kv"><text class="k">enrollmentStatus</text><text class="v">{{ student.enrollmentStatus }}</text></view>
      <view class="kv"><text class="k">identityVerified</text><text class="v">{{ profile.identityVerified ? '是' : '否' }}</text></view>
    </view>

    <view class="card">
      <view class="card-title">联系方式</view>
      <view class="form-item">
        <text class="form-label">displayName</text>
        <input v-model="form.displayName" class="form-input" />
      </view>
      <view class="form-item">
        <text class="form-label">phone</text>
        <input v-model="form.phone" class="form-input" />
      </view>
      <view class="form-item">
        <text class="form-label">email</text>
        <input v-model="form.email" class="form-input" />
      </view>
      <button class="btn-primary" @click="save">保存资料</button>
    </view>

    <button class="btn-ghost" @click="agree">同意隐私政策 v1.0</button>
    <button v-if="isAdmin" class="btn-ghost admin-entry" @click="openAdmin">进入管理概览</button>
    <button class="btn-ghost admin-entry" @click="openRoleSwitch">切换身份</button>
  </view>
</template>

<script>
import { getProfile, updateProfile, addConsent } from '@/utils/api.js'

export default {
  data() {
    return {
      profile: { roles: [], dataScopes: [], student: null },
      form: {
        displayName: '',
        phone: '',
        email: ''
      }
    }
  },
  computed: {
    student() {
      return this.profile.student || {}
    },
    isAdmin() {
      const roles = this.profile.roles || []
      return roles.indexOf('UNI_ADMIN') >= 0 || roles.indexOf('SYS_ADMIN') >= 0
    }
  },
  onShow() {
    this.load()
  },
  methods: {
    async load() {
      try {
        this.profile = await getProfile()
        this.form.displayName = this.profile.displayName || ''
        this.form.phone = this.profile.phone || ''
        this.form.email = this.profile.email || ''
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    async save() {
      try {
        await updateProfile(this.form)
        uni.showToast({ title: '已保存', icon: 'success' })
        this.load()
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    async agree() {
      try {
        await addConsent({ agreed: true })
        uni.showToast({ title: '已记录授权', icon: 'success' })
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    openAdmin() {
      uni.navigateTo({ url: '/pages/admin/dashboard' })
    },
    openRoleSwitch() {
      uni.navigateTo({ url: '/pages/login/login' })
    }
  }
}
</script>

<style scoped>
.avatar {
  width: 110rpx;
  height: 110rpx;
  margin-right: var(--space-md);
  border-radius: 999rpx;
  background: var(--color-primary-light);
  color: var(--color-primary);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--font-xl);
  font-weight: 700;
}

.roles {
  margin-top: var(--space-sm);
}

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

.admin-entry {
  margin-top: var(--space-sm);
}
</style>
