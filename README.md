# 校园社团报名项目

零依赖 Node.js 三层后端示例：Controller 负责参数解析与响应，Service 承载业务规则，Repository 负责数据访问。数据库使用 Node 24 内置 `node:sqlite`，首次启动自动执行 `sql/schema.sql` 并写入演示数据。

## 启动

```bash
npm start
```

默认端口 `3000`，可通过 `PORT` 修改；数据库文件默认在 `data/campus.db`，可通过 `DB_PATH` 修改。

## 纯 HTML 前端

项目提供纯 HTML/CSS/JS 前端，无需 HBuilderX：

```bash
npm run start:web
```

浏览器访问：

```text
http://localhost:8082
```

前端源码位于 `web/`：

```text
web/
  index.html       页面入口
  css/             样式变量与全局样式
  js/api.js        fetch 接口封装与 SRS 字段映射
  js/pages.js      15 个页面视图，含发布招新与招新管理
  js/app.js        hash 路由
  server.js        静态文件服务器
```

HTML 前端入口包括：

```text
#/recruitments/new      发布招新报名
#/recruitments/manage   招新管理
```

后端接口地址在 `web/js/api.js` 的 `BASE_URL` 中配置。原来的 uni-app 源码仍保留在 `uni-app/` 目录。

## 身份模拟

演示环境通过请求头 `x-user-id` 指定当前用户：

- `1`：学生（已实名，学籍正常）
- `2`：社团管理员（管理社团 1）
- `3`：校级管理员

也可以使用 `Authorization: Bearer <userId>`。未指定时默认使用学生用户 1。

## 分层结构

```text
src/
  controllers/   参数解析、调用 Service、返回响应
  services/      业务规则、状态流转、权限判定、通知与审计
  repositories/  SQL 数据访问
  utils/         错误码、参数校验、幂等工具
```

## 主要接口

- 认证：`GET /api/v1/auth/me`
- 社团：`/api/v1/clubs`
- 招新活动：`/api/v1/recruitments`
- 报名：`/api/v1/applications`
- 审核：`/api/v1/review/applications`
- 通知：`/api/v1/notifications`
- 个人中心：`/api/v1/users/me`
- 统计：`GET /api/v1/stats/overview`
- 健康检查：`GET /api/v1/health`

完整接口定义见 `校园社团报名项目-SRS.md`。

## 验证

业务规则单元测试：

```bash
npm test
```

三阶段联调（只读接口 → 发布/报名 → 完整流程）：

```bash
npm run verify:integration
```

联调脚本位于 `scripts/integration-check.js`，会自动创建测试数据，并验证发布、报名、审核、候补递补、通知和审核日志。
