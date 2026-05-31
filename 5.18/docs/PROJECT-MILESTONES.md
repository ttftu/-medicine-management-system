# 药品管理系统 — 开发里程碑手册

> **适用场景**：计算机/软件工程专业课程设计、毕业设计  
> **开发模式**：分阶段迭代开发，每阶段独立验证  
> **当前版本**：V1.7  
> **更新日期**：2026-05-26

---

## 一、项目简介

药品管理系统是一套面向医药零售企业（单体药店/小型连锁药店）的信息化管理平台，覆盖药品基础信息管理、库存管理、处方审核、销售管理等核心业务场景。系统严格遵循 GSP（药品经营质量管理规范）对计算机系统的要求，支持批号追踪、效期预警、处方审核追溯等合规功能。

### 1.1 核心业务流程

```
药品采购 → 入库验收 → 库存管理 → 药品分类/信息维护
                              ↓
会员注册 → 浏览药品 → 下单购买（Rx需处方审核）→ 库存扣减 → 物流发货
                              ↓
                         库存流水记录（审计）
```

### 1.2 项目定位

| 维度 | 说明 |
|------|------|
| 目标用户 | 药店管理员、采购员、仓库管理员、执业药师、财务人员、会员 |
| 业务规模 | 支持 10 万+ SKU，100+ 并发用户 |
| 合规要求 | GSP 审计追溯、处方审核留痕、逻辑删除 |
| 终端覆盖 | PC 管理后台（Vue3）+ 微信小程序用户端 |

---

## 二、技术栈

| 层次 | 技术 | 版本 | 选型理由 |
|------|------|------|----------|
| **后端框架** | Spring Boot | 3.2.0 | 企业级 Java 框架，生态成熟 |
| **ORM** | MyBatis Plus | 3.5.5 | 简化 CRUD，逻辑删除，分页插件 |
| **数据库** | MySQL | 8.4.9 | 关系型数据库，InnoDB 事务支持 |
| **认证** | JWT (jjwt) | 0.12.3 | 无状态 Token，适合 RESTful API |
| **密码加密** | BCrypt | Spring Security Crypto | 单向哈希，不可逆 |
| **工具库** | Hutool | 5.8.24 | 拼音工具、字符串处理 |
| **API 文档** | Knife4j | 4.5.0 | Swagger 增强，自动生成接口文档 |
| **前端框架** | Vue 3 + Element Plus | — | 组件化开发（待开发） |
| **构建工具** | Maven | 3.x | 多模块依赖管理 |
| **JDK** | Java 17 | LTS | 长期支持版本 |

---

## 三、系统架构

### 3.1 多模块 Maven 工程

```
drug-management/
├── pom.xml                    # 父 POM（版本仲裁 + 子模块声明）
├── drug-common/               # 公共模块（不依赖任何模块）
│   ├── result/R.java          # 统一响应 {code, msg, data}
│   ├── exception/             # 全局异常处理
│   └── util/                  # JwtUtil / PasswordUtil
├── drug-system/               # 业务模块（依赖 common）
│   ├── entity/                # 6 个实体类
│   ├── mapper/                # 6 个 Mapper 接口
│   ├── dto/                   # 10 个 DTO/VO
│   ├── service/               # 5 个 Service + 5 个 Impl
│   └── controller/            # 5 个 Controller（19 个 API）
├── drug-app/                  # 启动模块（依赖 common + system）
│   ├── config/                # MyBatis Plus 配置 + 自动填充
│   ├── filter/                # JWT 认证过滤器
│   ├── context/               # ThreadLocal 用户上下文
│   └── resources/             # application.yml
└── sql/
    └── init.sql               # 全部建表语句 + 初始数据
```

### 3.2 分层架构

```
┌─────────────────────────────────────┐
│  Controller 层（REST API）           │  ← 参数校验，路由转发
├─────────────────────────────────────┤
│  Service 层（业务逻辑）              │  ← 事务管理，DTO 转换
├─────────────────────────────────────┤
│  Mapper 层（数据访问）               │  ← MyBatis Plus BaseMapper
├─────────────────────────────────────┤
│  Entity 层（数据实体）               │  ← @TableLogic，时间填充
├─────────────────────────────────────┤
│  MySQL 8.4                          │
└─────────────────────────────────────┘
```

---

## 四、模块划分

| 模块 | 表 | 核心功能 | 状态 |
|------|-----|----------|------|
| **系统管理** | sys_user, sys_role, sys_menu, sys_user_role, sys_role_menu | JWT 登录认证、RBAC 权限控制 | ✅ 完成 |
| **药品分类** | drug_category | 分类树查询、CRUD、逻辑删除 | ✅ 完成 |
| **药品信息** | drug_info | 分页查询、编码生成、拼音搜索 | ✅ 完成 |
| **库存管理** | stock | 库存查询、手动调整、预警 | ✅ 完成 |
| **库存流水** | stock_record | 流水分页查询、GSP 审计追溯 | ✅ 完成 |
| **采购管理** | — | 采购计划、采购订单 | 🔲 待开发 |
| **入库管理** | — | 采购入库、退货入库 | 🔲 待开发 |
| **出库管理** | — | 销售出库、报损出库 | 🔲 待开发 |
| **销售管理** | — | 订单、处方审核、支付 | 🔲 待开发 |
| **Vue3 前端** | — | 管理后台 + 小程序 | 🔲 待开发 |

---

## 五、数据库规范

### 5.1 表设计规范

| 规则 | 说明 |
|------|------|
| 主键 | `id BIGINT AUTO_INCREMENT`，与 MyBatis Plus 一致 |
| 时间字段 | `create_time DATETIME DEFAULT CURRENT_TIMESTAMP` |
| 更新时间 | `update_time DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE` |
| 逻辑删除 | `deleted TINYINT DEFAULT 0`，配合 `@TableLogic` |
| 字符集 | `utf8mb4`，支持中文和 Emoji |
| 引擎 | InnoDB，支持事务和外键 |
| 索引命名 | `uk_` 唯一索引，`idx_` 普通索引 |

### 5.2 当前数据库表（9 张）

```
RBAC: sys_user, sys_role, sys_menu, sys_user_role, sys_role_menu
业务: drug_category, drug_info, stock, stock_record
```

### 5.3 库存审计公式

```
stock.currentStock = Σ stock_record.changeQty (GROUP BY stock_id)
→ 随时可验证库存数据一致性
```

---

## 六、JWT 认证规范

### 6.1 认证流程

```
1. POST /auth/login  {username, password}
   → BCrypt 校验 → JWT 签发（含 userId + username）→ 返回 Token

2. 后续请求 Header: Authorization: Bearer <token>
   → JwtAuthFilter 拦截 → 验证签名/有效期 → UserContext.set(userId)

3. POST /auth/logout
   → 客户端删除 Token，服务端返回 200
```

### 6.2 JWT 参数

| 参数 | 值 |
|------|-----|
| 算法 | HS384 |
| 有效期 | 2 小时 |
| Payload | sub=userId, username |
| 密钥 | 硬编码常量（生产环境应配置化） |

### 6.3 放行路径

```
/auth/login    — 登录接口
/doc.html      — Knife4j 文档
/swagger/**    — Swagger 资源
/v3/api-docs   — OpenAPI 规范
/webjars/**    — 静态资源
```

---

## 七、RBAC 权限设计

### 7.1 模型

```
用户 (sys_user) ──N:M── 角色 (sys_role) ──N:M── 菜单 (sys_menu)
```

### 7.2 菜单三级结构

| type | 含义 | 示例 name | 示例 perms |
|------|------|-----------|------------|
| 0 | 一级目录 | 系统管理 | — |
| 1 | 二级菜单 | 用户管理 | — |
| 2 | 按钮权限 | 新增用户 | `sys:user:add` |

### 7.3 预置角色

| 角色 | 编码 | 权限范围 |
|------|------|----------|
| 系统管理员 | ADMIN | 全部权限 |
| 采购员 | PURCHASER | 采购管理 |
| 仓库管理员 | STOREKEEPER | 库存管理 |
| 执业药师 | PHARMACIST | 处方审核 |
| 财务 | FINANCE | 收付款/对账 |
| 店长 | MANAGER | 报表查看 |

### 7.4 权限标识示例

```
sys:user:add       — 新增用户
base:drug:list     — 药品列表
stock:in           — 入库操作
sales:rx:review    — 处方审核
report:gsp:export  — GSP 报表导出
```

---

## 八、RESTful 接口规范

### 8.1 统一响应格式

```json
{
  "code": 200,
  "msg": "success",
  "data": {}
}
```

| code | 含义 |
|------|------|
| 200 | 成功 |
| 400 | 业务异常 |
| 401 | 未登录/Token 过期 |
| 500 | 服务器内部错误 |

### 8.2 URL 设计规范

```
GET    /drug/page          — 分页查询
GET    /drug/{id}          — 详情
POST   /drug               — 新增
PUT    /drug/{id}          — 修改
DELETE /drug/{id}          — 逻辑删除

GET    /category/tree      — 树形查询
PUT    /stock/{id}/adjust  — 子资源操作
```

### 8.3 分页规范

```
请求: ?page=1&size=20&keyword=&categoryId=&rxFlag=
响应: { "records": [...], "total": 100, "pages": 5, "current": 1, "size": 20 }
```

---

## 九、GlobalExceptionHandler 异常规范

### 9.1 异常体系

```java
BusinessException     → code=400, 业务异常，message 返回给前端
Exception             → code=500, 未知异常，日志记录完整堆栈
```

### 9.2 错误码定义（部分）

| 异常消息 | 触发场景 |
|----------|----------|
| 用户名或密码错误 | 登录账号不存在 / 密码不匹配 |
| 账号已被禁用 | status=0 |
| 分类不存在 | categoryId 无效 |
| 药品不存在 | drugId 无效 |
| 库存不足 | adjust 导致 currentStock < 0 |
| 存在子分类，请先删除子分类 | 删除父分类前检查 |

### 9.3 使用示例

```java
// Service 层
throw new BusinessException("库存不足，当前库存 " + before + "，调整量 " + qty);

// 前端收到
{ "code": 400, "msg": "库存不足，当前库存 115，调整量 -9999" }
```

---

## 十、Git 提交规范

### 10.1 分支策略

```
main          — 稳定版本
develop       — 开发主分支
feature/*     — 功能分支（如 feature/phase3-stock）
hotfix/*      — 紧急修复
```

### 10.2 Commit Message 格式

```
<type>: <subject>

type:
  feat     — 新功能
  fix      — Bug 修复
  refactor — 重构
  docs     — 文档
  test     — 测试
  chore    — 构建/配置

示例:
  feat: Phase 2.2 药品信息 CRUD 完成
  fix: stock 分页 total=0 修复
  docs: 更新 PROJECT-MILESTONES.md
```

---

## 十一、WORK_STATUS 工作机制

### 11.1 状态文件

`WORK_STATUS.md` 是项目的实时开发日志，每次任务完成后必须更新。

### 11.2 记录内容

- 当前阶段和已完成任务
- 新增/修改文件清单
- 里程碑验证结果
- 下一步计划
- 版本记录（V0.1 → V1.x）

### 11.3 版本号规则

```
格式：V{major}.{minor}
  major: 大阶段变更（如 Phase 1 → Phase 2）
  minor: 每完成一个子任务递增
```

---

## 十二、里程碑阶段

---

### Phase 1：项目基础 + 登录认证 + RBAC ✅ 已完成

**工作目标**：搭建 Spring Boot 多模块骨架，实现 JWT 认证和 RBAC 权限体系。

**完成内容**：

| 交付物 | 说明 |
|--------|------|
| 项目骨架 | 父 POM + 3 个子模块（common/system/app） |
| 数据库表 | sys_user, sys_role, sys_menu, sys_user_role, sys_role_menu |
| 初始数据 | 1 超管账户 + 6 角色 + 62 菜单权限 |
| 认证接口 | POST /auth/login, GET /auth/info, POST /auth/logout |
| 统一响应 | R\<T\> + GlobalExceptionHandler |
| 工具类 | JwtUtil + PasswordUtil + BusinessException |

**测试检查点**：

```
□ mvn compile → BUILD SUCCESS
□ Spring Boot 启动 → 0 ERROR
□ POST /auth/login  admin/Admin@123 → code=200, 返回 Token
□ POST /auth/login  错误密码 → code=400 "用户名或密码错误"
□ GET  /auth/info   Bearer Token → 返回用户信息 + 菜单树
□ POST /auth/logout → code=200
□ GET  /auth/info   无 Token → 401
```

**里程碑通过标准**：全部 7 个检查点通过 → 进入 Phase 2

---

### Phase 2：药品分类 + 药品信息管理 ✅ 已完成

**工作目标**：实现药品分类树管理和药品信息 CRUD，支持拼音搜索和分类关联。

**完成内容**：

| 交付物 | 说明 |
|--------|------|
| 数据库表 | drug_category（9 条初始数据）, drug_info（5 条测试数据） |
| 分类接口 | 分类树查询、新增、编辑、逻辑删除（4 个 API） |
| 药品接口 | 分页查询、详情、新增、编辑、逻辑删除（5 个 API） |
| 编码生成 | D + yyyyMMdd + 4位流水号，全局唯一 |
| 拼音生成 | Hutool PinyinUtil，药品名 → 首字母 |
| 分页筛选 | 支持 keyword/categoryId/rxFlag/status 组合查询 |

**测试检查点**：

```
□ GET  /category/tree          → 9 条嵌套树
□ POST /category               → 新增成功，level 自动计算
□ DELETE /category/1           → 400 "存在子分类"
□ GET  /drug/page              → total=6，分页正确
□ GET  /drug/page?keyword=amxl → 拼音搜索返回阿莫西林
□ POST /drug                   → drugCode 自动生成，时间自动填充
□ PUT  /drug/{id}              → 拼音随名称更新
□ DELETE /drug/{id}            → 逻辑删除，分页不再出现
□ DELETE /drug/999             → 400 "药品不存在"
```

**里程碑通过标准**：全部 9 个检查点通过 → 进入 Phase 3

---

### Phase 3：库存管理 + 库存流水 ✅ 已完成

**工作目标**：实现库存查询、手动调整、预警功能，以及库存流水审计追溯。

**完成内容**：

| 交付物 | 说明 |
|--------|------|
| 数据库表 | stock（5 条）, stock_record（5 条） |
| 库存接口 | 分页查询、详情、手动调整、预警（4 个 API） |
| 流水接口 | 流水分页、按药品/库存查询（3 个 API） |
| 可用库存 | available = currentStock - lockStock，VO 动态计算 |
| 预警继承 | stock.warningStock=0 → 继承 drug_info.stockWarning |
| 负库存防护 | adjust 时 after < 0 → BusinessException |
| 批量查询 | 药品名/分类名映射，O(1) 查找 |
| 流水审计 | beforeStock + changeQty = afterStock，完整不可篡改 |

**测试检查点**：

```
□ GET  /stock/page              → total=5, available 动态计算
□ GET  /stock/page?warnLevel=1  → 预警筛选
□ PUT  /stock/{id}/adjust  +20  → currentStock 100→120
□ PUT  /stock/{id}/adjust  -5   → currentStock 115→115
□ PUT  /stock/{id}/adjust -9999 → 400 "库存不足"
□ GET  /stock-record/page       → total=5
□ GET  /stock-record/drug/1     → 审计链 0→100
□ GET  /stock-record/stock/1    → total=1
□ GET  /stock-record/page?changeType=MANUAL_IN → total=5
```

**里程碑通过标准**：全部 9 个检查点通过 → 进入 Phase 4

---

### Phase 4：采购管理 + 入库出库 🔲 待开发

**工作目标**：实现采购计划→采购订单→入库验收的完整采购流程。

**预计交付物**：

| 交付物 | 说明 |
|--------|------|
| 数据库表 | purchase_order, purchase_detail, stock_in, stock_in_detail |
| 采购接口 | 采购计划、采购订单 CRUD + 审批（约 6 个 API） |
| 入库接口 | 采购入库、退货入库（约 3 个 API） |
| 流水集成 | 入库自动写 stock_record |
| 库存联动 | 入库 → stock.currentStock 自动增加 |

---

### Phase 5：销售管理 + 处方审核 🔲 待开发

**工作目标**：实现药品浏览→下单→处方审核→支付的完整销售流程。

**预计交付物**：

| 交付物 | 说明 |
|--------|------|
| 数据库表 | order_main, order_detail, prescription, payment |
| 订单接口 | 下单、支付回调、发货、退款（约 7 个 API） |
| 处方接口 | 上传、审核、追溯（约 4 个 API） |
| 库存联动 | 下单 lockStock，支付后 currentStock 扣减 |
| 流水集成 | 销售出库自动写 stock_record |

---

### Phase 6：Vue3 前端 🔲 待开发

**工作目标**：实现完整的 Vue3 管理后台，对接全部后端接口。

**预计交付物**：

| 交付物 | 说明 |
|--------|------|
| 前端项目 | Vue 3 + Element Plus + Vite + Pinia + Vue Router |
| 页面清单 | 登录、工作台、药品管理、库存管理、采购管理、报表（10+ 页面） |
| 认证 | Axios 拦截器 + Token 自动携带 + 401 跳转登录 |
| 权限 | 动态路由根据菜单树注册 + 按钮级权限指令 |
| 响应式 | 1280px ~ 1920px 范围布局正常 |

---

## 十三、当前开发状态

### 整体进度

```
Phase 1  ████████████ 100%  登录认证 + RBAC
Phase 2  ████████████ 100%  药品分类 + 药品信息
Phase 3  ████████████ 100%  库存管理 + 库存流水
Phase 4  ░░░░░░░░░░░░   0%  采购管理 + 入库出库
Phase 5  ░░░░░░░░░░░░   0%  销售管理 + 处方审核
Phase 6  ░░░░░░░░░░░░   0%  Vue3 前端
─────────────────────────────────
总体     ██████░░░░░░  50%
```

### 代码统计

| 指标 | 数量 |
|------|------|
| Java 文件 | 40 个 |
| 数据库表 | 9 张 |
| API 接口 | 19 个 |
| 初始测试数据 | 25+ 条 |
| 编译状态 | BUILD SUCCESS |
| 启动状态 | 0 ERROR |

### 已完成接口清单

```
POST   /auth/login              GET    /auth/info
POST   /auth/logout             GET    /category/tree
POST   /category                PUT    /category/{id}
DELETE /category/{id}           GET    /drug/page
GET    /drug/{id}               POST   /drug
PUT    /drug/{id}               DELETE /drug/{id}
GET    /stock/page              GET    /stock/{id}
PUT    /stock/{id}/adjust       GET    /stock/warning
GET    /stock-record/page       GET    /stock-record/drug/{drugId}
GET    /stock-record/stock/{stockId}
```

---

## 十四、后续开发路线

```
当前 V1.7
  │
  ├── Phase 4: 采购管理 + 入库出库（计划 2-3 天）
  │   ├── purchase_order 表设计
  │   ├── stock_in 表设计
  │   ├── 采购计划 CRUD
  │   ├── 采购订单 + 审批
  │   ├── 入库验收 + 库存联动
  │   └── stock_record 流水集成
  │
  ├── Phase 5: 销售管理 + 处方审核（计划 3-4 天）
  │   ├── order_main / order_detail 表设计
  │   ├── prescription 表设计
  │   ├── 下单 + 库存锁定
  │   ├── 处方上传 + 药师审核
  │   ├── 支付 + 发货 + 退款
  │   └── stock_record 流水集成
  │
  └── Phase 6: Vue3 前端（计划 4-5 天）
      ├── 项目初始化 + Axios 封装
      ├── 登录页 + 动态路由
      ├── 药品管理页面
      ├── 库存管理页面
      ├── 采购管理页面
      ├── 报表页面
      └── 权限控制 + 响应式适配
```

---

## 十五、开发约定速查

| 类别 | 约定 |
|------|------|
| 统一响应 | `R<T>` → `{code, msg, data}` |
| 分页请求 | `page`(默认1) + `size`(默认20) |
| 分页响应 | `{records, total, pages, current, size}` |
| 逻辑删除 | 全部表 `deleted TINYINT DEFAULT 0` |
| 时间填充 | `MyMetaObjectHandler` → insert/update 自动设值 |
| 异常处理 | `BusinessException` → 400，其他 → 500 |
| 模块分层 | Controller → Service → Mapper → Entity |
| Token | `Authorization: Bearer <jwt>` |
| API 文档 | Knife4j → `/doc.html` |
| 禁止物理删除 | 所有 DELETE 操作 → `@TableLogic` 软删除 |

---

## 附录 A：环境配置参考

```yaml
MySQL:    root@localhost:3306 / drug_management
JDK:      17
Maven:    3.x
端口:     18080+（开发期动态分配）
字符集:   utf8mb4
```

## 附录 B：相关文档

| 文档 | 路径 |
|------|------|
| 总览·交付物清单 | docs/00_总览·交付物清单.md |
| 可行性研究报告 | docs/01_可行性研究报告.md |
| 项目开发计划书 | docs/02_项目开发计划书.md |
| 需求规格说明书 | docs/03_需求规格说明书_SRS.md |
| 概要设计说明书 | docs/04_概要设计说明书.md |
| 详细设计说明书 | docs/05_详细设计说明书.md |
| 数据库设计说明书 | docs/06_数据库设计说明书.md |
| 测试计划书 | docs/07_测试计划书.md |
| 用户操作手册 | docs/08_用户操作手册.md |
| 开发状态 | WORK_STATUS.md |
