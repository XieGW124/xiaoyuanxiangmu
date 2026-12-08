const BASE_URL = 'http://localhost:3000/api/v1'

let currentUserId = uni.getStorageSync('xUserId') || 1

export function setUserId(userId) {
  currentUserId = Number(userId)
  uni.setStorageSync('xUserId', currentUserId)
}

export function getUserId() {
  return currentUserId
}

export function request(options) {
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',
      data: options.data || {},
      header: {
        'Content-Type': 'application/json',
        'x-user-id': String(currentUserId),
        ...(options.header || {})
      },
      success(response) {
        const body = response.data
        if (response.statusCode >= 200 && response.statusCode < 300 && body && body.code === 0) {
          resolve(body.data)
          return
        }
        reject(new Error((body && body.message) || '请求失败'))
      },
      fail(error) {
        reject(new Error(error.errMsg || '网络异常'))
      }
    })
  })
}

export default request
