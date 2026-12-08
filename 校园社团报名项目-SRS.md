# 校园社团报名项目 — 软件需求规格说明书（SRS）

| 项目 | 内容 |
|---|---|
| 文档名称 | 校园社团报名项目软件需求规格说明书 |
| 版本 | v0.1（评审草稿） |
| 更新日期 | 2026-12-08 |
| 编写依据 | `校园社团报名项目-业务梳理清单.md` |
| 文档状态 | 待需求方、校方管理员、技术负责人评审 |
| 适用范围 | 产品、设计、前端、后端、测试、验收 |

> 说明：本文中标注 **【待确认】** 的条目表示业务方尚未给出最终结论；标注 **P0/P1/P2** 的条目表示建议优先级，其中 P0 为一期闭环必需，P1 为一期增强或二期首选，P2 为可选/远期。

---

## 1. 引言

### 1.1 编写目的

本文档用于明确“校园社团报名项目”的软件范围、用户角色、功能需求、数据需求、接口需求、非功能需求及验收依据，作为需求评审、系统设计、开发排期、接口联调和项目验收的基础文档。

### 1.2 项目背景

校园社团招新目前存在以下问题：

- 社团信息分散，学生获取社团与招新信息不方便。
- 报名依赖纸质表单或群聊收集，效率低且容易遗漏。
- 报名资格、名额和重复报名难以自动校验。
- 审核进度与结果不透明，学生需要反复询问。
- 学校难以统一汇总报名数据和监控招新情况。

### 1.3 产品范围

#### 1.3.1 一期范围

- 用户统一登录与角色权限
- 社团资料展示与维护
- 招新活动发布、审核、上下架
- 学生在线报名、资格校验与名额控制
- 社团管理员审核、录取、拒绝、候补
- 站内通知与结果通知
- 报名数据查询、导出与统计
- 操作审计与基础安全能力

#### 1.3.2 不在一期范围

- 报名费、押金、退款与对账
- 面试排期、线上会议与面试官评分
- 活动签到、考勤与学分认定
- 跨校社团联合报名
- 家长/辅导员审批
- 复杂积分、评级和数据大屏

### 1.4 假设前提

- 系统用户主要包括：学生、社团管理员、校级管理员、系统管理员。
- 学生身份通过学校统一身份认证或等效实名认证体系获得。
- 学号是学生在系统中的核心业务标识。
- 一名学生在同一招新活动中只能存在一条有效报名记录。
- 一期默认免费报名，不涉及支付。
- 一期默认至少支持站内通知；短信、邮件、微信模板消息为可配置渠道。
- 项目最终形态暂未确定为 Web、小程序或 H5，因此本文接口设计与终端形态解耦。

### 1.5 术语与缩略语

| 术语 | 说明 |
|---|---|
| 社团 | 学校认可的学生组织 |
| 招新活动 | 社团在某个学期或周期内开放报名的活动 |
| 报名记录 | 学生针对某一招新活动提交的申请 |
| 候补 | 报名通过初审但因名额已满暂未录取的状态 |
| RBAC | 基于角色的访问控制 |
| SSO | 单点登录/统一身份认证 |
| P0/P1/P2 | 需求优先级：必需/重要/可选 |
| FR | 功能需求编号 |
| API | 应用程序编程接口 |
| NFR | 非功能需求编号 |

---

## 2. 总体描述

### 2.1 产品定位

本系统面向学校社团招新场景，提供从社团展示、招新发布、学生报名、资格校验、审核录取到数据统计的一体化在线管理能力。

### 2.2 用户角色

| 角色代码 | 角色 | 主要职责 |
|---|---|---|
| `STU` | 学生/申请人 | 浏览社团与招新活动、提交报名、查看结果、撤销报名 |
| `CLUB_ADMIN` | 社团管理员 | 维护社团资料、发布招新、审核本社团报名、导出名单 |
| `REVIEWER` | 社团审核员 | 协助查看与处理指定招新活动的报名 |
| `UNI_ADMIN` | 校级管理员 | 审核社团与活动、维护全局配置、查看全量统计 |
| `SYS_ADMIN` | 系统管理员 | 管理账号、角色、系统参数与日志 |
| `GUEST` | 访客 | 浏览公开社团信息，按需限制报名入口 |

### 2.3 运行环境约束

- 后端提供 RESTful API，供 Web/H5/小程序等前端调用。
- 客户端与服务端通过 HTTPS 通信。
- 时间统一使用 ISO 8601 格式，展示层按 `Asia/Shanghai` 时区处理。
- 数据库需支持事务、唯一约束和行级锁/乐观锁。
- 文件存储使用对象存储或独立文件服务，不直接存入业务数据库。

### 2.4 核心状态机

#### 2.4.1 报名状态

```mermaid
stateDiagram-v2
    [*] --> 草稿
    草稿 --> 待审核: 提交报名
    待审核 --> 候补中: 管理员设为候补
    待审核 --> 已通过: 管理员通过
    待审核 --> 已拒绝: 管理员拒绝
    待审核 --> 已撤销: 学生撤销
    候补中 --> 已通过: 名额释放并递补
    候补中 --> 已拒绝: 管理员拒绝/候补结束
    候补中 --> 已撤销: 学生撤销
    已通过 --> 已确认: 学生确认加入（如启用）
    已通过 --> 已撤销: 撤销/逾期释放（按规则）
    已确认 --> 已撤销: 退社/异常（按规则）
    已拒绝 --> 草稿: 允许再次报名（按配置）
    已撤销 --> 草稿: 允许再次报名（按配置）
    草稿 --> 已失效: 活动结束/学籍异常
    待审核 --> 已失效: 活动关闭/学籍异常
    候补中 --> 已失效: 活动关闭/学籍异常
```

#### 2.4.2 招新活动状态

`草稿 → 待审核 → 已发布 → 报名中 → 报名结束 → 审核中 → 已归档`

- [ ] 明确每个状态转换的操作人和触发条件。
- [ ] 明确是否允许状态回退及回退条件。
- [ ] 状态变化后，报名入口可见性必须同步更新。

### 2.5 设计原则

- 所有数据访问必须在服务端按角色和数据范围鉴权。
- 社团管理员默认只能操作本社团数据。
- 对提交报名、审核、名额变更等并发敏感操作采用幂等和并发控制。
- 关键业务操作必须记录审计日志。
- 接口变更需保持向后兼容，必要时通过版本号隔离。

---

## 3. 功能清单

### 3.1 认证与账号

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-AUTH-01 | 统一身份认证登录 | 全部 | P0 | 支持学校 SSO/账号登录，失败时给出明确提示 |
| FR-AUTH-02 | 退出登录与会话失效 | 全部 | P0 | 退出后令牌失效，无法继续访问受保护接口 |
| FR-AUTH-03 | 获取当前登录用户信息 | 全部 | P0 | 返回用户基础信息、角色、数据范围 |
| FR-AUTH-04 | 令牌刷新 | 全部 | P1 | 令牌过期前可无感刷新，刷新令牌仅可使用一次 |
| FR-AUTH-05 | 手机号验证码校验 | 学生 | P1 | 修改手机号或敏感操作前验证手机号 |
| FR-AUTH-06 | 本地账号密码修改 | 全部 | P1 | 仅在启用本地账号时开放，密码不明文存储 |

### 3.2 社团管理

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-CLUB-01 | 社团列表与搜索 | 全部 | P0 | 支持关键词、类别、学院、状态筛选和分页 |
| FR-CLUB-02 | 社团详情查看 | 全部 | P0 | 展示介绍、类别、学院、招新状态、联系方式 |
| FR-CLUB-03 | 新建社团资料 | 社团管理员/校级管理员 | P1 | 必填项完整，名称在同一学校范围内不可重复 |
| FR-CLUB-04 | 编辑社团资料 | 社团管理员/校级管理员 | P1 | 仅本社团管理员可编辑，变更留痕 |
| FR-CLUB-05 | 社团提交审核 | 社团管理员 | P1 | 提交后进入待审核状态，不可直接发布 |
| FR-CLUB-06 | 社团资料审核 | 校级管理员 | P1 | 支持通过/退回，并填写审核意见 |
| FR-CLUB-07 | 社团启用/停用 | 校级管理员 | P1 | 停用后不展示在学生端，已有报名可查看 |
| FR-CLUB-08 | 社团管理员维护 | 社团管理员/校级管理员 | P1 | 可新增、移除管理员，变更即时生效 |
| FR-CLUB-09 | 社团变更历史 | 校级管理员 | P2 | 查看关键字段修改记录和审核记录 |
| FR-CLUB-10 | 收藏社团 | 学生 | P2 | 可收藏/取消收藏并在个人中心查看 |

### 3.3 招新活动管理

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-REC-01 | 招新活动列表 | 全部 | P0 | 按社团、学期、状态、时间筛选，学生仅看已发布活动 |
| FR-REC-02 | 招新活动详情 | 全部 | P0 | 展示报名条件、时间、名额、海报、报名入口 |
| FR-REC-03 | 创建招新活动草稿 | 社团管理员 | P0 | 保存后可继续编辑，不对外展示 |
| FR-REC-04 | 编辑招新活动 | 社团管理员 | P0 | 已发布活动的关键字段修改需受控 |
| FR-REC-05 | 删除草稿活动 | 社团管理员 | P1 | 仅草稿状态可删除 |
| FR-REC-06 | 提交活动审核 | 社团管理员 | P0 | 提交后进入待审核，校级管理员可处理 |
| FR-REC-07 | 审核招新活动 | 校级管理员 | P0 | 支持通过/退回并填写意见 |
| FR-REC-08 | 发布活动 | 社团管理员/校级管理员 | P0 | 到达报名时间后自动进入报名中 |
| FR-REC-09 | 暂停/恢复活动 | 社团管理员/校级管理员 | P0 | 暂停后学生不可提交报名 |
| FR-REC-10 | 结束/归档活动 | 社团管理员/校级管理员 | P0 | 结束后不可新增报名 |
| FR-REC-11 | 报名表单配置 | 社团管理员 | P0 | 可配置字段是否显示、必填、提示语 |
| FR-REC-12 | 查看我的招新活动 | 社团管理员 | P0 | 展示本人/本社团负责的活动及状态 |
| FR-REC-13 | 报名截止提醒 | 系统 | P1 | 截止前提醒社团管理员处理剩余报名 |
| FR-REC-14 | 复制历史活动 | 社团管理员 | P2 | 从历史活动复制表单和说明，生成新草稿 |

### 3.4 学生报名

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-APP-01 | 报名表单渲染 | 学生 | P0 | 按活动表单配置动态渲染字段 |
| FR-APP-02 | 保存报名草稿 | 学生 | P1 | 草稿不占用名额，可继续编辑或删除 |
| FR-APP-03 | 提交报名 | 学生 | P0 | 校验身份、时间、重复报名、名额和必填项 |
| FR-APP-04 | 重复提交防护 | 学生 | P0 | 同一活动只能有一条有效报名记录 |
| FR-APP-05 | 幂等提交 | 学生 | P0 | 网络重试或重复点击不会产生多条记录 |
| FR-APP-06 | 提交前信息确认 | 学生 | P0 | 展示确认页并需学生确认提交 |
| FR-APP-07 | 查看我的报名 | 学生 | P0 | 列表展示状态、社团、提交时间、结果 |
| FR-APP-08 | 查看报名详情 | 学生 | P0 | 展示表单内容、状态、审核意见和时间线 |
| FR-APP-09 | 修改报名信息 | 学生 | P1 | 仅在活动配置允许且状态允许时开放 |
| FR-APP-10 | 撤销报名 | 学生 | P0 | 按配置允许撤销，并触发名额/候补处理 |
| FR-APP-11 | 确认录取结果 | 学生 | P1【待确认】 | 如启用，需在规定时间内确认 |
| FR-APP-12 | 被拒后再次报名 | 学生 | P1【待确认】 | 是否允许重新报名由规则决定 |
| FR-APP-13 | 附件上传 | 学生 | P1 | 支持作品集/证明，限制类型、大小、数量 |
| FR-APP-14 | 报名预校验 | 学生 | P1 | 提交前提示是否重复、是否满额、是否可报名 |

### 3.5 报名审核与录取

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-REV-01 | 报名列表 | 社团管理员/审核员 | P0 | 仅可查看本社团/授权活动报名 |
| FR-REV-02 | 报名筛选与搜索 | 社团管理员/审核员 | P0 | 支持状态、学院、年级、姓名、学号筛选 |
| FR-REV-03 | 报名详情查看 | 社团管理员/审核员 | P0 | 展示表单数据和附件，敏感字段按权限脱敏 |
| FR-REV-04 | 单人审核通过 | 社团管理员/审核员 | P0 | 不超过名额上限，状态变为已通过 |
| FR-REV-05 | 单人拒绝 | 社团管理员/审核员 | P0 | 需填写拒绝原因 |
| FR-REV-06 | 设为候补 | 社团管理员/审核员 | P1 | 记录候补顺序或排序依据 |
| FR-REV-07 | 批量审核 | 社团管理员 | P1 | 批量通过/拒绝前二次确认，记录每条结果 |
| FR-REV-08 | 候补递补 | 社团管理员/系统 | P1【待确认】 | 名额释放后按规则递补并通知 |
| FR-REV-09 | 并发审核控制 | 系统 | P0 | 同一报名被多人同时处理时只生效一次 |
| FR-REV-10 | 审核意见记录 | 社团管理员/审核员 | P0 | 保存审核人、时间、结果和意见 |
| FR-REV-11 | 审核日志查询 | 校级管理员 | P1 | 可按活动、审核人、时间查询 |
| FR-REV-12 | 报名名单导出 | 社团管理员/校级管理员 | P0 | 支持按状态导出，导出行为记录日志 |

### 3.6 通知与消息

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-NOT-01 | 站内消息列表 | 全部 | P0 | 按时间倒序展示消息标题、内容、状态 |
| FR-NOT-02 | 未读消息数量 | 全部 | P0 | 实时或准实时更新未读数 |
| FR-NOT-03 | 标记已读/全部已读 | 全部 | P0 | 状态变更后未读数同步减少 |
| FR-NOT-04 | 报名事件通知 | 系统 | P0 | 提交、通过、拒绝、候补、递补均触发通知 |
| FR-NOT-05 | 活动审核通知 | 系统 | P0 | 提交审核、通过、退回时通知相关人员 |
| FR-NOT-06 | 邮件通知 | 学生 | P1 | 作为可选渠道，发送失败可重试 |
| FR-NOT-07 | 短信通知 | 学生 | P1 | 作为可选渠道，需遵守频率和模板限制 |
| FR-NOT-08 | 微信模板消息 | 学生 | P1【待确认】 | 依赖小程序/公众号主体与模板配置 |
| FR-NOT-09 | 通知发送记录 | 管理员 | P1 | 可查询渠道、时间、状态和失败原因 |

### 3.7 个人中心

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-PRO-01 | 查看个人资料 | 学生 | P0 | 展示姓名、学号、学院、专业、年级、手机号 |
| FR-PRO-02 | 修改可编辑资料 | 学生 | P0 | 姓名、学号等身份字段默认不可自行修改 |
| FR-PRO-03 | 修改手机号 | 学生 | P1 | 需验证码验证新手机号 |
| FR-PRO-04 | 我的社团 | 学生 | P1 | 展示已加入或已确认的社团 |
| FR-PRO-05 | 我的收藏 | 学生 | P2 | 展示收藏的社团/活动 |
| FR-PRO-06 | 隐私授权记录 | 学生 | P0 | 可查看信息使用授权与同意时间 |

### 3.8 后台管理

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-ADM-01 | 用户管理 | 校级管理员/系统管理员 | P1 | 查询用户、启用/停用、分配角色 |
| FR-ADM-02 | 角色管理 | 系统管理员 | P1 | 维护角色与权限点 |
| FR-ADM-03 | 学期与招新周期配置 | 校级管理员 | P1 | 配置当前学期、报名开放窗口 |
| FR-ADM-04 | 字典管理 | 校级管理员 | P1 | 维护学院、专业、年级、社团类别 |
| FR-ADM-05 | 公告管理 | 校级管理员 | P1 | 支持新增、编辑、上下线公告 |
| FR-ADM-06 | 全局参数配置 | 系统管理员 | P1 | 配置报名数量上限、附件大小、通知渠道 |
| FR-ADM-07 | 黑名单/限制报名 | 校级管理员 | P2【待确认】 | 限制特定用户报名并记录审批依据 |
| FR-ADM-08 | 隐私政策配置 | 校级管理员/系统管理员 | P0 | 维护隐私政策版本与生效时间 |

### 3.9 统计与报表

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-STA-01 | 数据总览 | 校级管理员 | P1 | 展示社团数、活动数、报名数、通过数 |
| FR-STA-02 | 社团报名排行 | 校级管理员 | P1 | 按报名人数、通过人数排序 |
| FR-STA-03 | 单活动报名统计 | 社团管理员/校级管理员 | P1 | 展示报名、通过、拒绝、候补、撤销分布 |
| FR-STA-04 | 学院/年级分布 | 校级管理员 | P1 | 支持按学期和活动筛选 |
| FR-STA-05 | 报名趋势 | 校级管理员 | P1 | 按时间展示报名量变化 |
| FR-STA-06 | 报表导出 | 校级管理员 | P1 | 异步生成 Excel/CSV，完成后通知下载 |

### 3.10 文件、审计与系统能力

| 编号 | 功能 | 角色 | 优先级 | 验收要点 |
|---|---|---|---|---|
| FR-FIL-01 | 文件上传 | 学生/社团管理员 | P1 | 校验类型、大小、数量，返回文件标识 |
| FR-FIL-02 | 文件下载 | 授权用户 | P1 | 通过鉴权后获取临时下载链接 |
| FR-FIL-03 | 文件删除 | 上传者/管理员 | P1 | 仅逻辑删除或按策略清理 |
| FR-AUD-01 | 操作日志 | 校级管理员/系统管理员 | P0 | 记录关键操作人、对象、时间、IP、结果 |
| FR-AUD-02 | 登录日志 | 系统管理员 | P1 | 记录登录成功/失败、时间、终端、IP |
| FR-AUD-03 | 导出日志 | 校级管理员/系统管理员 | P0 | 每次导出均记录筛选条件和操作人 |
| FR-AUD-04 | 数据归档/清理 | 系统管理员 | P1【待确认】 | 按保留策略归档或匿名化历史数据 |
| FR-SYS-01 | 健康检查 | 运维/监控系统 | P0 | 返回服务、数据库、缓存、存储状态 |
| FR-SYS-02 | 限流与防刷 | 系统 | P1 | 对登录、短信、报名提交等接口限流 |

---

## 4. 核心业务需求详述

### 4.1 学生提交报名

**关联需求：** FR-APP-01～FR-APP-05、FR-REV-09

**前置条件：**

- 用户已登录且角色为学生。
- 用户身份已实名认证，学籍状态正常。
- 目标招新活动处于可报名状态。
- 当前时间在报名开始时间与截止时间之间。

**业务步骤：**

1. 学生进入招新活动详情页。
2. 系统渲染动态报名表单。
3. 学生填写字段并上传附件（如配置允许）。
4. 系统执行字段格式校验。
5. 系统执行业务校验：
   - 是否已实名认证。
   - 学籍状态是否正常。
   - 是否已存在有效报名。
   - 是否达到个人报名数量上限。
   - 是否已满额。
   - 活动是否暂停或结束。
6. 学生确认信息后提交。
7. 系统创建报名记录并生成报名编号。
8. 系统发送“报名提交成功”站内通知。

**后置条件：**

- 报名记录状态为 `待审核` 或按活动配置直接进入相应状态。
- 提交时间和提交人记录完整。
- 重复提交请求返回已存在记录，不产生新记录。

**异常场景：**

| 场景 | 系统响应 |
|---|---|
| 未登录 | 返回 401001，引导登录 |
| 非学生角色 | 返回 403001 |
| 活动未开放 | 返回 409003 |
| 重复报名 | 返回 409001 |
| 名额已满 | 返回 409002 |
| 必填项缺失 | 返回 400001，并标注意字段 |
| 身份未认证 | 返回 422001 |
| 学籍异常 | 返回 422002 |
| 网络重试 | 通过 `Idempotency-Key` 返回首次提交结果 |

### 4.2 社团审核报名

**关联需求：** FR-REV-01～FR-REV-10

**前置条件：**

- 审核人具备 `CLUB_ADMIN` 或 `REVIEWER` 角色。
- 审核人与目标报名所属社团存在授权关系。
- 报名状态为 `待审核` 或 `候补中`。

**业务步骤：**

1. 审核人查看报名列表和详情。
2. 选择通过、拒绝或设为候补。
3. 填写审核意见；拒绝时原因必填。
4. 系统校验名额和当前状态。
5. 系统更新报名状态并写入审核记录。
6. 系统向学生发送结果通知。
7. 若名额释放且启用候补，则触发递补流程。

**并发控制要求：**

- 审核接口必须携带 `version` 字段进行乐观锁控制。
- 同一报名记录被重复审核时，后到请求返回 409005。
- 通过人数不得超过活动 `quota`。
- 审核操作必须写入审计日志。

### 4.3 候补递补

**关联需求：** FR-REV-06、FR-REV-08

- [ ] 确认是否启用候补机制。
- [ ] 确认候补排序依据：提交时间、审核时间、综合评分或其他规则。
- [ ] 确认递补方式：自动递补或管理员手动递补。
- [ ] 确认学生确认录取是否启用。
- [ ] 递补成功后发送通知并更新报名状态。
- [ ] 递补失败（如学生学籍异常）时跳过并处理下一名候补。

### 4.4 报名数据导出

**关联需求：** FR-REV-12、FR-STA-06、FR-AUD-03

- [ ] 导出前必须校验角色和数据范围。
- [ ] 社团管理员仅可导出本社团活动数据。
- [ ] 校级管理员可导出全量数据。
- [ ] 导出字段由权限决定，敏感字段按规则脱敏或加密。
- [ ] 大量数据采用异步任务生成文件。
- [ ] 导出完成后生成临时下载链接，链接设置有效期。
- [ ] 每次导出记录操作人、时间、范围、字段和筛选条件。

---

## 5. 数据需求

### 5.1 核心实体关系

```mermaid
erDiagram
    STUDENT ||--o{ APPLICATION : submits
    CLUB ||--o{ RECRUITMENT : publishes
    RECRUITMENT ||--o{ APPLICATION : receives
    RECRUITMENT ||--o{ REVIEW_LOG : has
    APPLICATION ||--o{ REVIEW_LOG : reviewed_by
    STUDENT ||--o{ NOTIFICATION : receives
    USER ||--o{ USER_ROLE : has
    ROLE ||--o{ USER_ROLE : assigned_to
    CLUB ||--o{ CLUB_MEMBER : has
    USER ||--o{ CLUB_MEMBER : participates
    SEMESTER ||--o{ RECRUITMENT : contains
    DICTIONARY ||--o{ CLUB : categorizes
```

### 5.2 核心数据对象

#### 5.2.1 学生档案 `student`

| 字段 | 类型 | 说明 | 约束 |
|---|---|---|---|
| `id` | bigint | 主键 | 必填，唯一 |
| `user_id` | bigint | 关联系统账号 | 必填，唯一 |
| `student_no` | varchar(32) | 学号 | 必填，唯一 |
| `name` | varchar(64) | 姓名 | 必填 |
| `college_id` | bigint | 学院 | 必填 |
| `major_id` | bigint | 专业 | 按需 |
| `grade` | varchar(16) | 年级 | 按需 |
| `class_name` | varchar(64) | 班级 | 按需 |
| `phone` | varchar(20) | 手机号 | 必填，展示脱敏 |
| `email` | varchar(128) | 邮箱 | 选填 |
| `enrollment_status` | enum | 学籍状态 | `NORMAL`/`ABNORMAL`/`GRADUATED` |
| `identity_verified` | boolean | 是否实名认证 | 默认 false |
| `created_at` | datetime | 创建时间 | 系统生成 |
| `updated_at` | datetime | 更新时间 | 系统生成 |

#### 5.2.2 社团 `club`

| 字段 | 类型 | 说明 | 约束 |
|---|---|---|---|
| `id` | bigint | 主键 | 必填，唯一 |
| `name` | varchar(128) | 社团名称 | 必填，学校内唯一 |
| `category_id` | bigint | 社团类别 | 必填 |
| `college_id` | bigint | 所属学院 | 按需 |
| `intro` | text | 社团简介 | 必填 |
| `logo_url` | varchar(255) | Logo 地址 | 选填 |
| `contact_phone` | varchar(20) | 联系方式 | 选填，展示脱敏 |
| `status` | enum | 状态 | `DRAFT`/`PENDING`/`ACTIVE`/`DISABLED` |
| `created_by` | bigint | 创建人 | 必填 |
| `created_at` | datetime | 创建时间 | 系统生成 |

#### 5.2.3 招新活动 `recruitment`

| 字段 | 类型 | 说明 | 约束 |
|---|---|---|---|
| `id` | bigint | 主键 | 必填，唯一 |
| `club_id` | bigint | 所属社团 | 必填 |
| `semester_id` | bigint | 学期 | 必填 |
| `name` | varchar(128) | 活动名称 | 必填 |
| `description` | text | 招新说明 | 按需 |
| `start_at` | datetime | 报名开始时间 | 必填 |
| `end_at` | datetime | 报名截止时间 | 必填，晚于开始时间 |
| `quota` | int | 计划人数 | 必填，大于 0 |
| `status` | enum | 活动状态 | 见 2.4.2 |
| `form_schema` | json | 动态表单配置 | 必填 |
| `allow_withdraw` | boolean | 是否允许撤销 | 默认 true |
| `allow_modify` | boolean | 是否允许修改报名 | 默认 false |
| `waitlist_enabled` | boolean | 是否启用候补 | 默认 false【待确认】 |
| `need_review` | boolean | 是否需要审核 | 默认 true |
| `created_by` | bigint | 创建人 | 必填 |

#### 5.2.4 报名记录 `application`

| 字段 | 类型 | 说明 | 约束 |
|---|---|---|---|
| `id` | bigint | 主键 | 必填，唯一 |
| `application_no` | varchar(32) | 报名编号 | 必填，唯一 |
| `student_id` | bigint | 学生 ID | 必填 |
| `recruitment_id` | bigint | 活动 ID | 必填 |
| `status` | enum | 报名状态 | 见 2.4.1 |
| `form_data` | json | 报名表单数据 | 必填 |
| `submitted_at` | datetime | 提交时间 | 提交后必填 |
| `reviewed_at` | datetime | 审核时间 | 审核后必填 |
| `reviewed_by` | bigint | 审核人 | 审核后必填 |
| `reject_reason` | varchar(500) | 拒绝原因 | 拒绝时必填 |
| `waitlist_rank` | int | 候补序号 | 候补时生成 |
| `version` | int | 乐观锁版本 | 每次更新递增 |
| `created_at` | datetime | 创建时间 | 系统生成 |

**关键约束：**

- `(student_id, recruitment_id)` 在有效报名范围内唯一。
- 已通过人数不得超过 `recruitment.quota`。
- `version` 每次状态变更递增。
- `form_data` 必须符合对应活动的 `form_schema`。

#### 5.2.5 其他实体

- `review_log`：审核记录，含报名 ID、审核人、动作、意见、时间。
- `notification`：消息通知，含接收人、标题、内容、渠道、状态、发送时间。
- `audit_log`：操作日志，含操作人、模块、动作、对象 ID、IP、结果。
- `dictionary`：字典项，含类型、编码、名称、排序、状态。
- `semester`：学期，含名称、开始日期、结束日期、状态。
- `file_asset`：文件资产，含原始名称、存储路径、大小、类型、上传者。
- `user_role`：用户角色关联，含用户 ID、角色 ID、数据范围。

---

## 6. 接口约定

### 6.1 通用规则

| 项目 | 约定 |
|---|---|
| 基础路径 | `/api/v1` |
| 协议 | HTTPS |
| 请求格式 | `application/json; charset=utf-8` |
| 响应格式 | `application/json; charset=utf-8` |
| 认证方式 | `Authorization: Bearer <access_token>` |
| 分页参数 | `page` 从 1 开始，`pageSize` 默认 20，最大 100 |
| 排序参数 | `sortBy`、`order`，其中 `order` 取 `asc` 或 `desc` |
| 时间格式 | ISO 8601，例如 `2026-12-08T10:00:00+08:00` |
| 幂等键 | `Idempotency-Key`，用于提交报名、审核等关键写操作 |
| 语言 | 默认 `zh-CN`，可通过 `Accept-Language` 指定 |

### 6.2 响应结构

成功响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {},
  "requestId": "b3f1c6a0-9d13-4c3e-9c31-8a6f2d0e4b11"
}
```

分页响应：

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "list": [],
    "total": 0,
    "page": 1,
    "pageSize": 20
  },
  "requestId": "b3f1c6a0-9d13-4c3e-9c31-8a6f2d0e4b11"
}
```

失败响应：

```json
{
  "code": 409001,
  "message": "当前活动已存在有效报名记录",
  "data": null,
  "requestId": "b3f1c6a0-9d13-4c3e-9c31-8a6f2d0e4b11"
}
```

### 6.3 统一错误码

| 错误码 | HTTP 状态 | 含义 |
|---|---:|---|
| `0` | 200 | 成功 |
| `400001` | 400 | 参数校验失败 |
| `400002` | 400 | 文件格式或大小不符合要求 |
| `401001` | 401 | 未登录或令牌无效 |
| `401002` | 401 | 令牌已过期 |
| `403001` | 403 | 无权限访问 |
| `403002` | 403 | 超出数据访问范围 |
| `404001` | 404 | 资源不存在 |
| `409001` | 409 | 重复报名 |
| `409002` | 409 | 名额已满 |
| `409003` | 409 | 不在报名时间内 |
| `409004` | 409 | 状态不允许该操作 |
| `409005` | 409 | 并发冲突，请重试 |
| `409006` | 409 | 报名记录已锁定 |
| `422001` | 422 | 身份未实名认证 |
| `422002` | 422 | 学籍状态异常 |
| `422003` | 422 | 表单配置与提交数据不匹配 |
| `429001` | 429 | 请求过于频繁 |
| `500001` | 500 | 系统内部错误 |
| `503001` | 503 | 依赖服务不可用 |

### 6.4 权限标识

接口权限使用以下标识：

- `club:read` / `club:write` / `club:review`
- `recruitment:read` / `recruitment:write` / `recruitment:review`
- `application:read:self` / `application:write:self`
- `application:read:club` / `application:review:club` / `application:read:all`
- `notification:read`
- `user:read` / `user:write`
- `role:manage`
- `stats:read`
- `audit:read`
- `config:manage`
- `file:upload` / `file:read`

### 6.5 幂等与并发要求

- `POST /applications` 必须携带 `Idempotency-Key`。
- `POST /review/applications/{id}/decision` 必须携带 `Idempotency-Key` 和 `version`。
- 服务端保存幂等键与首次响应，重复请求返回首次结果。
- 名额扣减、候补递补、状态更新必须在事务中完成。
- 审核接口采用乐观锁；数据库更新条件包含 `version`。
- 导出、批量处理、通知推送采用异步任务时，返回任务 ID 并提供查询接口。

---

## 7. 接口清单

> 以下路径均省略基础路径 `/api/v1`。实际部署时可通过网关前缀映射。  
> “权限”列为最低权限要求，服务端仍需校验数据范围。

### 7.1 认证接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-AUTH-01 | POST | `/auth/login` | 账号密码或统一认证登录 | 匿名 | P0 |
| API-AUTH-02 | POST | `/auth/logout` | 退出登录并吊销令牌 | 已登录 | P0 |
| API-AUTH-03 | GET | `/auth/me` | 获取当前用户信息与角色 | 已登录 | P0 |
| API-AUTH-04 | POST | `/auth/refresh` | 刷新访问令牌 | 已登录 | P1 |
| API-AUTH-05 | POST | `/auth/sms-code` | 发送手机号验证码 | 匿名/已登录 | P1 |
| API-AUTH-06 | PUT | `/auth/password` | 修改本地账号密码 | 已登录 | P1 |

### 7.2 字典与学期接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-DICT-01 | GET | `/dictionaries` | 获取全部启用的字典类型 | 已登录 | P1 |
| API-DICT-02 | GET | `/dictionaries/{type}` | 获取指定类型字典项 | 已登录 | P1 |
| API-DICT-03 | PUT | `/dictionaries/{type}/items` | 批量维护字典项 | `config:manage` | P1 |
| API-DICT-04 | GET | `/semesters` | 获取学期列表 | 已登录 | P1 |
| API-DICT-05 | POST | `/semesters` | 新建学期 | `config:manage` | P1 |
| API-DICT-06 | PUT | `/semesters/{id}` | 修改学期 | `config:manage` | P1 |
| API-DICT-07 | GET | `/announcements` | 获取公告列表 | 匿名/已登录 | P1 |
| API-DICT-08 | POST | `/announcements` | 新建公告 | `config:manage` | P1 |
| API-DICT-09 | PUT | `/announcements/{id}` | 修改公告 | `config:manage` | P1 |
| API-DICT-10 | DELETE | `/announcements/{id}` | 删除公告 | `config:manage` | P1 |

### 7.3 社团接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-CLUB-01 | GET | `/clubs` | 查询社团列表 | `club:read` | P0 |
| API-CLUB-02 | GET | `/clubs/{id}` | 查询社团详情 | `club:read` | P0 |
| API-CLUB-03 | POST | `/clubs` | 新建社团 | `club:write` | P1 |
| API-CLUB-04 | PUT | `/clubs/{id}` | 修改社团资料 | `club:write` | P1 |
| API-CLUB-05 | POST | `/clubs/{id}/submit-review` | 社团提交审核 | `club:write` | P1 |
| API-CLUB-06 | POST | `/clubs/{id}/review` | 社团资料审核 | `club:review` | P1 |
| API-CLUB-07 | PUT | `/clubs/{id}/status` | 启用/停用社团 | `club:review` | P1 |
| API-CLUB-08 | GET | `/clubs/{id}/members` | 查询社团成员/管理员 | `club:read` | P1 |
| API-CLUB-09 | POST | `/clubs/{id}/members` | 新增社团管理员或成员 | `club:write` | P1 |
| API-CLUB-10 | DELETE | `/clubs/{id}/members/{userId}` | 移除成员或管理员 | `club:write` | P1 |
| API-CLUB-11 | GET | `/clubs/{id}/history` | 查询社团变更历史 | `club:review` | P2 |
| API-CLUB-12 | POST | `/clubs/{id}/favorite` | 收藏社团 | 学生 | P2 |
| API-CLUB-13 | DELETE | `/clubs/{id}/favorite` | 取消收藏社团 | 学生 | P2 |

### 7.4 招新活动接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-REC-01 | GET | `/recruitments` | 查询招新活动列表 | `recruitment:read` | P0 |
| API-REC-02 | GET | `/recruitments/{id}` | 查询活动详情 | `recruitment:read` | P0 |
| API-REC-03 | POST | `/recruitments` | 创建活动草稿 | `recruitment:write` | P0 |
| API-REC-04 | PUT | `/recruitments/{id}` | 修改活动 | `recruitment:write` | P0 |
| API-REC-05 | DELETE | `/recruitments/{id}` | 删除草稿活动 | `recruitment:write` | P1 |
| API-REC-06 | POST | `/recruitments/{id}/submit-review` | 提交活动审核 | `recruitment:write` | P0 |
| API-REC-07 | POST | `/recruitments/{id}/review` | 审核活动 | `recruitment:review` | P0 |
| API-REC-08 | POST | `/recruitments/{id}/publish` | 发布活动 | `recruitment:write` | P0 |
| API-REC-09 | POST | `/recruitments/{id}/pause` | 暂停活动 | `recruitment:write` | P0 |
| API-REC-10 | POST | `/recruitments/{id}/resume` | 恢复活动 | `recruitment:write` | P0 |
| API-REC-11 | POST | `/recruitments/{id}/end` | 结束活动 | `recruitment:write` | P0 |
| API-REC-12 | POST | `/recruitments/{id}/archive` | 归档活动 | `recruitment:write` | P0 |
| API-REC-13 | GET | `/recruitments/{id}/form-schema` | 获取报名表单配置 | `recruitment:read` | P0 |
| API-REC-14 | PUT | `/recruitments/{id}/form-schema` | 修改报名表单配置 | `recruitment:write` | P0 |
| API-REC-15 | GET | `/recruitments/mine` | 查询我的招新活动 | `recruitment:read` | P0 |
| API-REC-16 | POST | `/recruitments/{id}/copy` | 复制历史活动为草稿 | `recruitment:write` | P2 |

### 7.5 学生报名接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-APP-01 | GET | `/applications/mine` | 查询我的报名列表 | `application:read:self` | P0 |
| API-APP-02 | GET | `/applications/{id}` | 查询报名详情 | 本人或对应权限 | P0 |
| API-APP-03 | POST | `/applications/drafts` | 创建报名草稿 | `application:write:self` | P1 |
| API-APP-04 | PUT | `/applications/drafts/{id}` | 保存报名草稿 | `application:write:self` | P1 |
| API-APP-05 | DELETE | `/applications/drafts/{id}` | 删除报名草稿 | `application:write:self` | P1 |
| API-APP-06 | POST | `/applications/precheck` | 报名前业务预校验 | 学生 | P1 |
| API-APP-07 | POST | `/applications` | 提交报名 | `application:write:self` | P0 |
| API-APP-08 | PUT | `/applications/{id}` | 修改报名信息 | `application:write:self` | P1 |
| API-APP-09 | POST | `/applications/{id}/withdraw` | 撤销报名 | `application:write:self` | P0 |
| API-APP-10 | POST | `/applications/{id}/confirm` | 确认录取结果 | `application:write:self` | P1【待确认】 |
| API-APP-11 | GET | `/applications/{id}/timeline` | 查询报名状态时间线 | 本人或对应权限 | P1 |

### 7.6 审核与录取接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-REV-01 | GET | `/review/applications` | 查询待审核报名列表 | `application:read:club` | P0 |
| API-REV-02 | GET | `/review/applications/{id}` | 查询报名审核详情 | `application:read:club` | P0 |
| API-REV-03 | POST | `/review/applications/{id}/decision` | 单人通过/拒绝 | `application:review:club` | P0 |
| API-REV-04 | POST | `/review/applications/{id}/waitlist` | 设为候补 | `application:review:club` | P1 |
| API-REV-05 | POST | `/review/applications/batch-decision` | 批量审核 | `application:review:club` | P1 |
| API-REV-06 | POST | `/review/applications/{id}/promote` | 手动递补候补报名 | `application:review:club` | P1 |
| API-REV-07 | POST | `/review/recruitments/{id}/auto-promote` | 自动递补候补报名 | `application:review:club` | P1【待确认】 |
| API-REV-08 | GET | `/review/applications/{id}/logs` | 查询单条报名审核日志 | `application:read:club` | P1 |
| API-REV-09 | GET | `/review/applications/export` | 导出报名名单 | `application:read:club` | P0 |

### 7.7 通知接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-NOT-01 | GET | `/notifications` | 查询消息列表 | `notification:read` | P0 |
| API-NOT-02 | GET | `/notifications/unread-count` | 查询未读数量 | `notification:read` | P0 |
| API-NOT-03 | PUT | `/notifications/{id}/read` | 标记单条已读 | `notification:read` | P0 |
| API-NOT-04 | PUT | `/notifications/read-all` | 标记全部已读 | `notification:read` | P0 |
| API-NOT-05 | DELETE | `/notifications/{id}` | 删除消息 | `notification:read` | P1 |
| API-NOT-06 | POST | `/notifications/test` | 发送测试通知 | `config:manage` | P1 |

### 7.8 个人中心接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-PRO-01 | GET | `/users/me` | 查询个人资料 | 已登录 | P0 |
| API-PRO-02 | PUT | `/users/me` | 修改个人资料 | 已登录 | P0 |
| API-PRO-03 | PUT | `/users/me/phone` | 修改手机号 | 已登录 | P1 |
| API-PRO-04 | GET | `/users/me/clubs` | 查询我的社团 | 学生 | P1 |
| API-PRO-05 | GET | `/users/me/favorites` | 查询收藏列表 | 学生 | P2 |
| API-PRO-06 | GET | `/users/me/consents` | 查询隐私授权记录 | 已登录 | P0 |
| API-PRO-07 | POST | `/users/me/consents` | 提交隐私授权 | 已登录 | P0 |

### 7.9 文件接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-FIL-01 | POST | `/files/upload` | 上传文件 | `file:upload` | P1 |
| API-FIL-02 | GET | `/files/{id}/download-url` | 获取临时下载链接 | `file:read` | P1 |
| API-FIL-03 | DELETE | `/files/{id}` | 删除文件 | 上传者/管理员 | P1 |
| API-FIL-04 | GET | `/files/{id}/metadata` | 查询文件元数据 | `file:read` | P1 |

### 7.10 后台管理接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-ADM-01 | GET | `/admin/users` | 查询用户列表 | `user:read` | P1 |
| API-ADM-02 | PUT | `/admin/users/{id}/status` | 启用/停用用户 | `user:write` | P1 |
| API-ADM-03 | POST | `/admin/users/{id}/roles` | 分配用户角色 | `role:manage` | P1 |
| API-ADM-04 | GET | `/admin/roles` | 查询角色列表 | `role:manage` | P1 |
| API-ADM-05 | POST | `/admin/roles` | 新建角色 | `role:manage` | P1 |
| API-ADM-06 | PUT | `/admin/roles/{id}` | 修改角色权限 | `role:manage` | P1 |
| API-ADM-07 | GET | `/admin/reviews/clubs` | 查询待审核社团 | `club:review` | P1 |
| API-ADM-08 | GET | `/admin/reviews/recruitments` | 查询待审核活动 | `recruitment:review` | P0 |
| API-ADM-09 | GET | `/admin/blacklist` | 查询黑名单 | `config:manage` | P2【待确认】 |
| API-ADM-10 | POST | `/admin/blacklist` | 新增黑名单 | `config:manage` | P2【待确认】 |
| API-ADM-11 | DELETE | `/admin/blacklist/{id}` | 移除黑名单 | `config:manage` | P2【待确认】 |
| API-ADM-12 | GET | `/admin/configs` | 查询系统配置 | `config:manage` | P1 |
| API-ADM-13 | PUT | `/admin/configs/{key}` | 修改系统配置 | `config:manage` | P1 |
| API-ADM-14 | GET | `/admin/privacy-policies` | 查询隐私政策版本 | `config:manage` | P0 |
| API-ADM-15 | POST | `/admin/privacy-policies` | 新建隐私政策版本 | `config:manage` | P0 |

### 7.11 统计与报表接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-STA-01 | GET | `/stats/overview` | 查询数据总览 | `stats:read` | P1 |
| API-STA-02 | GET | `/stats/clubs/ranking` | 查询社团报名排行 | `stats:read` | P1 |
| API-STA-03 | GET | `/stats/recruitments/{id}/summary` | 查询单活动统计 | `stats:read` 或社团权限 | P1 |
| API-STA-04 | GET | `/stats/applications/distribution` | 查询学院/年级分布 | `stats:read` | P1 |
| API-STA-05 | GET | `/stats/applications/trend` | 查询报名趋势 | `stats:read` | P1 |
| API-STA-06 | POST | `/stats/reports/export` | 创建报表导出任务 | `stats:read` | P1 |
| API-STA-07 | GET | `/stats/reports/{jobId}` | 查询报表任务状态 | `stats:read` | P1 |
| API-STA-08 | GET | `/stats/reports/{jobId}/download-url` | 获取报表下载链接 | `stats:read` | P1 |

### 7.12 审计与系统接口

| API ID | 方法 | 路径 | 说明 | 权限 | 优先级 |
|---|---|---|---|---|---|
| API-AUD-01 | GET | `/audit/logs` | 查询操作日志 | `audit:read` | P0 |
| API-AUD-02 | GET | `/audit/logs/{id}` | 查询操作日志详情 | `audit:read` | P1 |
| API-AUD-03 | GET | `/audit/login-logs` | 查询登录日志 | `audit:read` | P1 |
| API-AUD-04 | GET | `/audit/export-logs` | 查询导出日志 | `audit:read` | P0 |
| API-SYS-01 | GET | `/health` | 服务健康检查 | 匿名/运维 | P0 |
| API-SYS-02 | GET | `/system/status` | 查询系统运行状态 | `config:manage` | P1 |

---

## 8. 关键接口详细定义

### 8.1 API-AUTH-01 登录

**请求：**

```http
POST /api/v1/auth/login
Content-Type: application/json
```

```json
{
  "username": "2026123456",
  "password": "********",
  "loginType": "LOCAL",
  "captchaToken": "optional"
}
```

**响应：**

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiJ9...",
    "expiresIn": 7200,
    "user": {
      "id": 10001,
      "displayName": "张三",
      "roles": ["STU"]
    }
  },
  "requestId": "..."
}
```

**主要错误：**

- `400001`：参数缺失或格式错误。
- `401001`：账号或密码错误。
- `429001`：登录尝试过于频繁。

### 8.2 API-CLUB-01 查询社团列表

**请求：**

```http
GET /api/v1/clubs?keyword=计算机&categoryId=1&collegeId=2&status=ACTIVE&page=1&pageSize=20
Authorization: Bearer <access_token>
```

**响应数据字段：**

| 字段 | 类型 | 说明 |
|---|---|---|
| `id` | bigint | 社团 ID |
| `name` | string | 社团名称 |
| `categoryName` | string | 类别名称 |
| `collegeName` | string | 学院名称 |
| `introSummary` | string | 简介摘要 |
| `logoUrl` | string | Logo 地址 |
| `status` | string | 社团状态 |
| `activeRecruitmentCount` | int | 进行中招新活动数量 |

### 8.3 API-REC-03 创建招新活动草稿

**请求：**

```http
POST /api/v1/recruitments
Authorization: Bearer <access_token>
Content-Type: application/json
```

```json
{
  "clubId": 2001,
  "semesterId": 5,
  "name": "2026 秋季招新",
  "description": "欢迎加入计算机协会",
  "startAt": "2026-09-01T09:00:00+08:00",
  "endAt": "2026-09-15T23:59:59+08:00",
  "quota": 80,
  "needReview": true,
  "allowWithdraw": true,
  "allowModify": false,
  "waitlistEnabled": false,
  "formSchema": {
    "fields": [
      {
        "key": "reason",
        "label": "报名理由",
        "type": "textarea",
        "required": true,
        "maxLength": 500
      }
    ]
  }
}
```

**响应：**

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "id": 3001,
    "status": "DRAFT"
  },
  "requestId": "..."
}
```

**业务校验：**

- 当前用户必须是目标社团的管理员或校级管理员。
- `endAt` 必须晚于 `startAt`。
- `quota` 必须大于 0。
- `formSchema.fields` 中的 `key` 不可重复。

### 8.4 API-APP-07 提交报名

**请求：**

```http
POST /api/v1/applications
Authorization: Bearer <access_token>
Idempotency-Key: 7f6b2d4a-3e11-4c1f-9f10-111111111111
Content-Type: application/json
```

```json
{
  "recruitmentId": 3001,
  "formData": {
    "reason": "我对社团活动很感兴趣，希望参与项目实践。",
    "experience": "曾参与高中信息技术社团。"
  },
  "attachmentIds": [5001],
  "consentVersion": "v1.0"
}
```

**响应：**

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "id": 4001,
    "applicationNo": "APP202609010001",
    "status": "PENDING_REVIEW",
    "submittedAt": "2026-09-01T10:12:30+08:00"
  },
  "requestId": "..."
}
```

**服务端处理顺序：**

1. 校验幂等键。
2. 校验登录状态和角色。
3. 校验活动状态和报名时间。
4. 校验身份与学籍状态。
5. 校验重复报名。
6. 校验表单数据与表单配置。
7. 校验附件归属和类型。
8. 校验名额。
9. 创建报名记录并发送通知。
10. 写入审计日志。

### 8.5 API-REV-03 单人审核

**请求：**

```http
POST /api/v1/review/applications/4001/decision
Authorization: Bearer <access_token>
Idempotency-Key: 9b3a1c7d-5e22-4f80-8f31-222222222222
Content-Type: application/json
```

```json
{
  "decision": "APPROVE",
  "comment": "符合招新要求",
  "version": 1
}
```

`decision` 可选值：

| 值 | 说明 |
|---|---|
| `APPROVE` | 通过 |
| `REJECT` | 拒绝，`comment` 必填 |
| `WAITLIST` | 设为候补 |

**响应：**

```json
{
  "code": 0,
  "message": "ok",
  "data": {
    "applicationId": 4001,
    "status": "APPROVED",
    "version": 2,
    "approvedCount": 35,
    "quota": 80
  },
  "requestId": "..."
}
```

**主要错误：**

- `403002`：超出数据范围。
- `409002`：名额已满。
- `409004`：当前状态不允许审核。
- `409005`：版本冲突，需刷新后重试。
- `422001`：表单数据校验失败。

### 8.6 API-REV-09 导出报名名单

**请求：**

```http
GET /api/v1/review/applications/export?recruitmentId=3001&status=APPROVED&fields=applicationNo,studentNo,name,collegeName,status,submittedAt
Authorization: Bearer <access_token>
```

**响应：**

- 小数据量：直接返回 `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` 文件流。
- 大数据量：返回 `202 Accepted` 和导出任务 ID。

```json
{
  "code": 0,
  "message": "accepted",
  "data": {
    "jobId": "EXP202609010001",
    "status": "PROCESSING"
  },
  "requestId": "..."
}
```

---

## 9. 外部接口清单

| 接口 ID | 外部系统 | 方向 | 协议/方式 | 用途 | 优先级 |
|---|---|---|---|---|---|
| EXT-AUTH-01 | 学校统一身份认证 | 系统 → 外部 | OAuth2/OIDC/SAML【待确认】 | 登录认证 | P0 |
| EXT-AUTH-02 | 学校统一身份认证 | 系统 → 外部 | Token 校验接口 | 令牌验签与用户身份获取 | P0 |
| EXT-STU-01 | 学籍系统 | 系统 → 外部 | REST API【待确认】 | 查询学生学籍、学院、专业、年级 | P0 |
| EXT-STU-02 | 学籍系统 | 外部 → 系统 | 批量文件/接口推送【待确认】 | 同步学籍状态变化 | P1 |
| EXT-SMS-01 | 短信网关 | 系统 → 外部 | REST API | 发送验证码和通知短信 | P1 |
| EXT-EMAIL-01 | 邮件服务 | 系统 → 外部 | SMTP/REST API | 发送通知邮件 | P1 |
| EXT-WECHAT-01 | 微信公众平台/小程序 | 系统 → 外部 | 模板消息 API【待确认】 | 发送微信通知 | P1 |
| EXT-OSS-01 | 对象存储 | 系统 → 外部 | SDK/REST API | 上传、下载、删除文件 | P1 |
| EXT-CAPTCHA-01 | 验证码服务 | 系统 → 外部 | SDK/REST API | 登录或高频操作风控 | P1 |
| EXT-MON-01 | 监控告警平台 | 系统 → 外部 | Webhook/Prometheus | 异常告警与指标上报 | P1 |

---

## 10. 非功能需求

### 10.1 性能

> 以下数值为建议目标，需结合学校实际用户量确认。

| 编号 | 指标 | 建议目标 |
|---|---|---|
| NFR-PERF-01 | 普通查询接口 P95 响应时间 | ≤ 500 ms |
| NFR-PERF-02 | 报名提交接口 P95 响应时间 | ≤ 1 s |
| NFR-PERF-03 | 审核接口 P95 响应时间 | ≤ 1 s |
| NFR-PERF-04 | 报表导出 | 异步处理，10 万行以内 60 秒内完成 |
| NFR-PERF-05 | 峰值并发 | 待确认，建议按 500～2000 并发设计压测场景 |
| NFR-PERF-06 | 系统可用性 | ≥ 99.5%【待确认】 |
| NFR-PERF-07 | 数据库备份 | 每日备份，定期恢复演练 |

### 10.2 安全

| 编号 | 要求 |
|---|---|
| NFR-SEC-01 | 全站使用 HTTPS，禁止明文传输敏感信息 |
| NFR-SEC-02 | 密码、令牌、密钥不得明文存储 |
| NFR-SEC-03 | 所有接口必须服务端鉴权，禁止仅前端控制权限 |
| NFR-SEC-04 | 社团管理员只能访问本社团数据 |
| NFR-SEC-05 | 防止 SQL 注入、XSS、CSRF、SSRF、文件上传漏洞 |
| NFR-SEC-06 | 对登录、短信、报名提交、导出接口限流 |
| NFR-SEC-07 | 敏感字段展示脱敏，导出按权限控制 |
| NFR-SEC-08 | 关键操作写入不可篡改的审计日志 |
| NFR-SEC-09 | 文件上传校验类型、大小、病毒扫描【按需】 |
| NFR-SEC-10 | 临时下载链接设置有效期和访问追踪 |

### 10.3 隐私与合规

- [ ] 明确个人信息收集范围和用途。
- [ ] 学生首次报名前需同意隐私政策和信息使用授权。
- [ ] 隐私政策版本变更需重新获取授权。
- [ ] 学号、手机号等字段在列表和非授权页面脱敏展示。
- [ ] 明确数据保留期限、归档方式和清理流程。
- [ ] 导出数据应设置权限、水印或追踪标识【按需】。

### 10.4 易用性

- [ ] 学生报名核心流程控制在 3～5 步内。
- [ ] 表单错误提示需定位到具体字段。
- [ ] “待审核、候补中、已通过”等状态需提供文字说明。
- [ ] 移动端适配，支持手机完成报名和审核。
- [ ] 关键操作提供二次确认。

### 10.5 可维护性与可观测性

- [ ] 接口统一返回 `requestId`，便于问题追踪。
- [ ] 记录结构化应用日志、访问日志、错误日志。
- [ ] 支持接口健康检查与依赖服务状态检查。
- [ ] 关键异常触发告警。
- [ ] 配置项与代码解耦，支持动态调整。

---

## 11. 权限与数据范围规则

| 角色 | 可见社团范围 | 可见活动范围 | 可见报名范围 | 可导出范围 |
|---|---|---|---|---|
| 学生 | 全部已启用社团 | 全部已发布活动 | 本人报名 | 无 |
| 社团管理员 | 本社团 | 本社团活动 | 本社团报名 | 本社团报名 |
| 审核员 | 授权社团 | 授权活动 | 授权活动报名 | 按配置 |
| 校级管理员 | 全部社团 | 全部活动 | 全部报名 | 全部报名 |
| 系统管理员 | 按需 | 按需 | 按需 | 按需，需审批【建议】 |
| 访客 | 公开社团 | 公开活动 | 无 | 无 |

- [ ] 权限校验必须在服务端执行。
- [ ] 数据范围作为独立参数参与查询条件，不能仅依赖角色码。
- [ ] 角色变更和社团管理员变更后，权限应立即生效。
- [ ] 越权访问返回 `403001` 或 `403002`，不得泄露资源是否存在。

---

## 12. 验收追溯矩阵

| 核心场景 | 关联 FR | 关联 API | 验收重点 |
|---|---|---|---|
| 学生登录并报名 | FR-AUTH-01、FR-APP-01～07 | API-AUTH-01、API-APP-07 | 身份校验、表单校验、幂等、名额校验 |
| 防止重复报名 | FR-APP-04、FR-APP-05 | API-APP-06、API-APP-07 | 唯一约束和幂等键生效 |
| 社团审核报名 | FR-REV-01～10 | API-REV-01～08 | 数据范围、状态机、并发控制、通知 |
| 候补递补 | FR-REV-06、FR-REV-08 | API-REV-04、API-REV-06、API-REV-07 | 排序、名额、通知 |
| 报名结果通知 | FR-NOT-01～05 | API-NOT-01～04 | 状态变化后通知生成 |
| 报名名单导出 | FR-REV-12、FR-AUD-03 | API-REV-09、API-AUD-04 | 权限、字段、日志 |
| 社团/活动审核 | FR-CLUB-05/06、FR-REC-06/07 | API-CLUB-05/06、API-REC-06/07 | 审核状态、通知、回退 |
| 数据统计 | FR-STA-01～06 | API-STA-01～08 | 统计口径一致、筛选正确 |
| 权限隔离 | FR-AUTH、FR-ADM、FR-AUD | 全部接口 | 越权访问被拒绝 |
| 系统运维 | FR-SYS-01/02 | API-SYS-01/02 | 健康检查、限流、日志 |

---

## 13. 待确认问题及对 SRS 的影响

| 编号 | 问题 | 影响的需求/接口 | 当前处理 |
|---|---|---|---|
| Q01 | 项目最终形态是 Web、小程序还是 H5？ | 登录、通知、文件上传、兼容性 | 接口与终端解耦，待评审确认 |
| Q02 | 是否对接学校统一身份认证和学籍系统？ | FR-AUTH-01、FR-APP-03、EXT-AUTH、EXT-STU | 默认对接，失败时可按手工导入降级 |
| Q03 | 一名学生最多可报名几个社团？ | FR-APP-04、API-APP-06/07 | 配置项待确认 |
| Q04 | 是否需要面试或线上筛选？ | FR-REV 模块 | 暂列二期 |
| Q05 | 是否收取报名费或押金？ | 支付模块 | 暂列二期 |
| Q06 | 候补是否自动递补，排序规则是什么？ | FR-REV-06/08、API-REV-06/07 | 标记【待确认】 |
| Q07 | 社团管理员由谁任命，如何变更？ | FR-CLUB-08、API-CLUB-09/10 | 默认校级管理员可维护 |
| Q08 | 已通过报名是否仍需学生确认？ | FR-APP-11、API-APP-10 | 标记【待确认】 |
| Q09 | 通知渠道有哪些？ | FR-NOT-04～09、EXT-SMS/EMAIL/WECHAT | 一期站内消息，其他渠道待确认 |
| Q10 | 数据保留多久，是否归档导出？ | FR-AUD-04、数据清理策略 | 标记【待确认】 |
| Q11 | 附件类型和大小限制？ | FR-FIL-01、API-FIL-01 | 建议图片/PDF，单文件 10 MB，待确认 |
| Q12 | 峰值并发和总用户规模？ | NFR-PERF | 需压测目标，待确认 |

---

## 14. 变更记录

| 版本 | 日期 | 变更人 | 说明 |
|---|---|---|---|
| v0.1 | 2026-12-08 | AI 助手 | 基于业务梳理清单生成初版 SRS，含功能清单、接口清单、数据模型与非功能需求 |
