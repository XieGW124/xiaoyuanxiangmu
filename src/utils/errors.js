class HttpError extends Error {
  constructor(code, status, message) {
    super(message);
    this.name = 'HttpError';
    this.code = code;
    this.status = status;
  }
}

const Errors = {
  badRequest: (message = '参数校验失败') => new HttpError(400001, 400, message),
  invalidFile: (message = '文件格式或大小不符合要求') => new HttpError(400002, 400, message),
  unauthorized: (message = '未登录或令牌无效') => new HttpError(401001, 401, message),
  tokenExpired: (message = '令牌已过期') => new HttpError(401002, 401, message),
  forbidden: (message = '无权限访问') => new HttpError(403001, 403, message),
  outOfScope: (message = '超出数据访问范围') => new HttpError(403002, 403, message),
  notFound: (message = '资源不存在') => new HttpError(404001, 404, message),
  duplicate: (message = '当前活动已存在有效报名记录') => new HttpError(409001, 409, message),
  quotaFull: (message = '活动名额已满') => new HttpError(409002, 409, message),
  notInWindow: (message = '当前不在报名时间内') => new HttpError(409003, 409, message),
  invalidStatus: (message = '当前状态不允许该操作') => new HttpError(409004, 409, message),
  conflict: (message = '并发冲突，请重试') => new HttpError(409005, 409, message),
  locked: (message = '报名记录已锁定') => new HttpError(409006, 409, message),
  unverified: (message = '身份未实名认证') => new HttpError(422001, 422, message),
  badEnrollment: (message = '学籍状态异常') => new HttpError(422002, 422, message),
  schemaMismatch: (message = '表单配置与提交数据不匹配') => new HttpError(422003, 422, message),
  rateLimited: (message = '请求过于频繁') => new HttpError(429001, 429, message),
  internal: (message = '系统内部错误') => new HttpError(500001, 500, message),
  dependency: (message = '依赖服务不可用') => new HttpError(503001, 503, message)
};

module.exports = { HttpError, Errors };
