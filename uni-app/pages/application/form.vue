<template>
  <view class="container">
    <view class="card">
      <view class="card-title">报名：{{ recruitment.name }}</view>
      <view class="muted">recruitmentId：{{ recruitmentId }}</view>

      <view v-for="field in formSchema.fields" :key="field.key" class="form-item">
        <text class="form-label">{{ field.label }}<text v-if="field.required" class="required"> *</text></text>

        <input
          v-if="field.type === 'input'"
          v-model="formData[field.key]"
          class="form-input"
          :maxlength="field.maxLength || 200"
          :placeholder="'请输入' + field.label"
        />

        <textarea
          v-else-if="field.type === 'textarea'"
          v-model="formData[field.key]"
          class="form-textarea"
          :maxlength="field.maxLength || 500"
          :placeholder="'请输入' + field.label"
        />

        <picker
          v-else-if="field.type === 'select'"
          :range="field.options || []"
          @change="onPickerChange(field, $event)"
        >
          <view class="form-picker">
            {{ formData[field.key] || '请选择' + field.label }}
          </view>
        </picker>
      </view>

      <view class="form-item">
        <text class="form-label">attachmentIds（逗号分隔）</text>
        <input v-model="attachmentText" class="form-input" placeholder="如 1,2" />
      </view>

      <view class="consent-row">
        <switch :checked="agreed" color="var(--color-primary)" @change="onConsentChange" />
        <text class="muted">我已阅读并同意隐私政策，consentVersion = v1.0</text>
      </view>

      <button class="btn-primary submit-btn" :disabled="submitting" @click="submit">
        {{ submitting ? '提交中...' : '提交报名' }}
      </button>
    </view>
  </view>
</template>

<script>
import { getRecruitment, getFormSchema, precheckApplication, submitApplication } from '@/utils/api.js'

export default {
  data() {
    return {
      recruitmentId: null,
      recruitment: {},
      formSchema: { fields: [] },
      formData: {},
      attachmentText: '',
      agreed: false,
      submitting: false
    }
  },
  onLoad(options) {
    this.recruitmentId = Number(options.recruitmentId)
    this.load()
  },
  methods: {
    async load() {
      try {
        const [recruitment, formSchema] = await Promise.all([
          getRecruitment(this.recruitmentId),
          getFormSchema(this.recruitmentId)
        ])
        this.recruitment = recruitment
        this.formSchema = formSchema
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      }
    },
    onPickerChange(field, event) {
      const index = Number(event.detail.value)
      const options = field.options || []
      this.$set(this.formData, field.key, options[index] || '')
    },
    onConsentChange(event) {
      this.agreed = Boolean(event.detail.value)
    },
    async submit() {
      if (!this.agreed) {
        uni.showToast({ title: '请先同意隐私政策', icon: 'none' })
        return
      }
      this.submitting = true
      try {
        await precheckApplication(this.recruitmentId)
        const attachmentIds = this.attachmentText
          .split(',')
          .map((item) => Number(item.trim()))
          .filter((item) => Number.isInteger(item) && item > 0)

        const application = await submitApplication({
          recruitmentId: this.recruitmentId,
          formData: this.formData,
          attachmentIds,
          consentVersion: 'v1.0'
        })
        uni.redirectTo({ url: `/pages/application/detail?id=${application.id}` })
      } catch (error) {
        uni.showToast({ title: error.message, icon: 'none' })
      } finally {
        this.submitting = false
      }
    }
  }
}
</script>

<style scoped>
.required {
  color: var(--color-danger);
}

.consent-row {
  display: flex;
  align-items: center;
  gap: var(--space-xs);
  margin: var(--space-md) 0;
}

.submit-btn {
  margin-top: var(--space-sm);
}
</style>
