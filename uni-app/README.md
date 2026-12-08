# 校园社团报名 uni-app 前端

基于 uni-app Vue2 选项式 API 的前端项目，页面使用标准 `template(HTML) + script(JS) + style(CSS)` 结构，不依赖 TypeScript 或 SCSS。

## 打开方式

使用 HBuilderX 打开 `uni-app` 目录，运行到浏览器、微信小程序或 App 即可。

后端默认地址写在 `utils/request.js`：

```js
const BASE_URL = 'http://localhost:3000/api/v1'
```

如后端端口不同，请修改该常量。

## 页面清单

| 页面 | 路径 | 说明 |
|---|---|---|
| 选择身份 | `pages/login/login` | 切换学生、社团管理员、校级管理员 |
| 社团发现 | `pages/index/index` | 首页、社团与招新推荐 |
| 社团详情 | `pages/club/detail` | 社团资料与该社团招新 |
| 招新列表 | `pages/recruitment/list` | 招新活动筛选 |
| 招新详情 | `pages/recruitment/detail` | 活动字段与表单字段预览 |
| 报名表单 | `pages/application/form` | 动态表单、附件 ID、隐私授权 |
| 我的报名 | `pages/application/list` | 报名状态筛选 |
| 报名详情 | `pages/application/detail` | 表单数据、撤销、确认录取 |
| 报名审核 | `pages/review/list` | 社团端审核列表 |
| 审核详情 | `pages/review/detail` | 通过、拒绝、候补与审核日志 |
| 消息通知 | `pages/message/list` | 站内消息与已读状态 |
| 个人中心 | `pages/user/profile` | 学籍信息、联系方式、身份切换 |
| 管理概览 | `pages/admin/dashboard` | 统计指标与招新状态管理 |

## 字段约定

页面字段与 `校园社团报名项目-SRS.md` 保持一致，使用驼峰命名，例如：

`recruitmentId`、`clubId`、`formData`、`attachmentIds`、`consentVersion`、`applicationNo`、`studentNo`、`waitlistRank`、`needReview`、`allowWithdraw`、`waitlistEnabled`、`version`。

后端数据库返回的下划线字段由 `utils/mapper.js` 统一映射为 SRS 字段。

## 样式约定

全局 CSS 变量定义在 `styles/variables.css`，所有页面样式使用 `var(--xxx)` 引用，包括颜色、圆角、间距、字号和阴影。
