<script>
export default {
  onLaunch() {
    const userId = uni.getStorageSync('xUserId')
    if (!userId) {
      uni.setStorageSync('xUserId', 1)
    }
  }
}
</script>

<style>
@import './styles/variables.css';

page {
  background: var(--color-bg);
  color: var(--color-text);
  font-size: var(--font-md);
  font-family: -apple-system, BlinkMacSystemFont, 'Helvetica Neue', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

view,
text,
input,
textarea,
button {
  box-sizing: border-box;
}

.container {
  padding: var(--space-md);
}

.card {
  background: var(--color-card);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: var(--space-md);
  margin-bottom: var(--space-md);
}

.card-title {
  font-size: var(--font-lg);
  font-weight: 700;
  color: var(--color-text);
  margin-bottom: var(--space-sm);
}

.muted {
  color: var(--color-muted);
  font-size: var(--font-sm);
}

.primary-text {
  color: var(--color-primary);
}

.row {
  display: flex;
  align-items: center;
}

.row-between {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.wrap {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.tag {
  padding: 6rpx 16rpx;
  border-radius: 999rpx;
  background: var(--color-primary-light);
  color: var(--color-primary);
  font-size: var(--font-sm);
}

.status-tag {
  padding: 4rpx 14rpx;
  border-radius: 999rpx;
  background: var(--color-primary-light);
  color: var(--color-primary);
  font-size: var(--font-sm);
}

.status-APPROVED,
.status-ACTIVE,
.status-CONFIRMED,
.status-SUCCESS {
  background: #dcfce7;
  color: var(--color-success);
}

.status-REJECTED,
.status-DISABLED,
.status-FAILED {
  background: #fee2e2;
  color: var(--color-danger);
}

.status-WAITLISTED,
.status-PENDING_REVIEW,
.status-PAUSED {
  background: #fef3c7;
  color: var(--color-warning);
}

.btn-primary {
  background: var(--color-primary);
  color: var(--color-card);
  border-radius: var(--radius-md);
  font-size: var(--font-md);
  padding: 18rpx 0;
}

.btn-primary::after {
  border: none;
}

.btn-ghost {
  background: var(--color-primary-light);
  color: var(--color-primary);
  border-radius: var(--radius-md);
  font-size: var(--font-md);
  padding: 18rpx 0;
}

.btn-ghost::after {
  border: none;
}

.form-item {
  margin-bottom: var(--space-md);
}

.form-label {
  display: block;
  margin-bottom: var(--space-xs);
  font-size: var(--font-sm);
  color: var(--color-muted);
}

.form-input,
.form-textarea,
.form-picker {
  width: 100%;
  min-height: 84rpx;
  padding: 18rpx;
  border: 2rpx solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-card);
  color: var(--color-text);
  font-size: var(--font-md);
}

.form-textarea {
  min-height: 180rpx;
}

.section-title {
  font-size: var(--font-lg);
  font-weight: 700;
  margin: var(--space-lg) 0 var(--space-sm);
  color: var(--color-text);
}

.empty {
  padding: var(--space-lg);
  text-align: center;
  color: var(--color-muted);
  font-size: var(--font-sm);
}
</style>
