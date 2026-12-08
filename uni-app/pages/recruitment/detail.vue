<template>
  <view class="container">
    <view class="card">
      <view class="row-between">
        <view class="card-title">{{ recruitment.name }}</view>
        <view class="status-tag" :class="'status-' + recruitment.status">{{ statusText(recruitment.status) }}</view>
      </view>
      <view class="muted">{{ recruitment.clubName }} · {{ recruitment.semesterName }}</view>
      <view class="desc">{{ recruitment.description || '-' }}</view>

      <view class="section-title">报名信息</view>
      <view class="kv"><text class="k">startAt</text><text class="v">{{ formatTime(recruitment.startAt) }}</text></view>
      <view class="kv"><text class="k">endAt</text><text class="v">{{ formatTime(recruitment.endAt) }}</text></view>
      <view class="kv"><text class="k">quota</text><text class="v">{{ recruitment.quota }}</text></view>
      <view class="kv"><text class="k">needReview</text><text class="v">{{ recruitment.needReview ? '是' : '否' }}</text></view>
      <view class="kv"><text class="k">allowWithdraw</text><text class="v">{{ recruitment.allowWithdraw ? '是' : '否' }}</text></view>
      <view class="kv"><text class="k">waitlistEnabled</text><text class="v">{{ recruitment.waitlistEnabled ? '是' : '否' }}</text></view>

      <view class="section-title">表单字段</view>
      <view v-for="field in formSchema.fields" :key="field.key" class="field-row">
        <text class="field-label">{{ field.label }}</text>
        <text class="muted">{{ field.key }} · {{ field.type }}{{ field.required ? ' · 必填' : '' }}</text>
      </view>

      <button class="btn-primary apply-btn" @click="apply">立即报名</button>
    </view>
  </view>
</template>

<script>
import { getRecruitment, getFormSchema, precheckApplication } from '@/utils/api.js'
import { statusText, formatTime } from '@/utils/format.js'

export default {
  data() {
    return {
      id: null,
      recruitment: {},
      formSchema: { fields: [] }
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
        const [recruitment, formSchema] = await Promise.all([
          getRecruitment(this.id),
          getFormSchema(this.id)
        ])
        this.recruitment = recruitment
        this.formSchema = formSchema
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    async apply() {
      try {
        const result = await precheckApplication(this.recruitmentId)
        if (!result.eligible) {
          uni.showToast({ title: '当前不可报名', icon: 'none' })
          return
        }
        uni.navigateTo({
          url: `/pages/application/form?recruitmentId=${this.recruitmentId}`
        })
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    }
  },
  computed: {
    recruitmentId() {
      return Number(this.id)
    }
  }
}
</script>

<style scoped>
.desc {
  margin-top: var(--space-xs);
  color: var(--color-muted);
  line-height: 1.6;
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

.v {
  color: var(--color-text);
}

.field-row {
  display: flex;
  justify-content: space-between;
  padding: var(--space-xs) 0;
}

.field-label {
  font-weight: 600;
}

.apply-btn {
  margin-top: var(--space-lg);
}
</style>
