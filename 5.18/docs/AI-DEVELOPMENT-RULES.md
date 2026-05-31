# 药品管理系统 — AI 协同开发规范文档

> **适用 AI 工具**：ChatGPT、Claude、Cursor、Dify、Coze、Cherry Studio  
> **适用范围**：本项目的全部开发阶段  
> **当前版本**：V1.0  
> **更新日期**：2026-05-26

---

## 一、AI 协同开发目标

AI 工具在本项目中的角色是**开发助手**，而非**自主决策者**。所有 AI 辅助开发活动必须遵守以下核心原则：

| 原则 | 说明 |
|------|------|
| **分阶段开发** | 不允许一次性生成整个项目，必须按 Phase 逐阶段推进 |
| **不修改已完成模块** | 所有已通过编译验证的模块视为冻结，禁止重构 |
| **不变更数据库结构** | 已完成表结构的字段不可增删改，只能追加新表 |
| **统一代码规范** | 所有 AI 工具必须遵守本文档定义的分层和命名规范 |
| **编译先行** | 每完成一步必须 `mvn compile` 通过后才能继续 |
| **存量兼容** | 新增代码必须与已有代码 100% 兼容 |

---

## 二、多 AI 工具协作机制

### 2.1 会话独立性

```
不同 AI 工具的每次对话是独立的：
  - 新会话必须首先阅读 WORK_STATUS.md 了解当前状态
  - 新会话必须首先阅读本文档了解开发规范
  - 不依赖"上一轮对话的上下文记忆"
```

### 2.2 状态同步

```
WORK_STATUS.md 是唯一的跨会话状态同步文件：
  - 每个任务完成后 UPDATE
  - 新会话开始时 READ
  - 任何 AI 工具不得绕过 WORK_STATUS.md 直接读取代码来推断状态
```

### 2.3 冲突避免

```
多人/多 AI 同时开发的避免策略：
  - 每次只允许一个 Phase 的一个子任务在执行
  - 任务完成标志 = WORK_STATUS.md 已更新 + 编译通过
  - 如果发现 WORK_STATUS.md 显示当前 Phase 已有进展，
    必须询问用户是否切换任务
```

---

## 三、WORK_STATUS.md 工作机制

### 3.1 文件角色

`WORK_STATUS.md` 是项目开发的**唯一真实状态源**（Single Source of Truth）。

### 3.2 必须包含的内容

| 区域 | 内容 |
|------|------|
| 当前阶段 | 正在进行的 Phase 编号和名称 |
| 已完成任务 | 带序号的完成项列表 |
| 当前文件结构 | 完整的目录树 |
| 验证结果 | 最新一次编译/启动/测试结果 |
| 下一步计划 | 明确的下一任务描述 |
| 版本记录 | V0.1 → Vx.y 的完整变更日志 |

### 3.3 更新时机

```
每个子任务完成后必须更新 WORK_STATUS.md：
  ✅ SQL 落地完成 → 更新
  ✅ Entity + Mapper 完成 → 更新
  ✅ DTO + VO 完成 → 更新
  ✅ Service 完成 → 更新
  ✅ Controller 完成 → 更新
  ✅ Bug 修复完成 → 更新
```

---

## 四、分阶段开发规则

### 4.1 阶段划分

```
Phase 1: 项目基础 + 登录认证 + RBAC
Phase 2: 药品分类 + 药品信息管理
Phase 3: 库存管理 + 库存流水
Phase 4: 采购管理 + 入库出库（待开发）
Phase 5: 销售管理 + 处方审核（待开发）
Phase 6: Vue3 前端（待开发）
```

### 4.2 每阶段内部执行顺序

```
每个 Phase 必须严格按以下顺序执行：

Step 1: 表设计评审 → SQL 落地
Step 2: Entity + Mapper
Step 3: DTO + VO
Step 4: Service + ServiceImpl
Step 5: Controller
Step 6: 全量测试

每步之间：
  - mvn compile 必须通过
  - 不允许跳步
  - 不允许回退修改已完成 Step
```

### 4.3 禁止跨阶段开发

```
❌ 禁止在 Phase 2 中创建 Phase 4 的数据库表
❌ 禁止在 Phase 3 中修改 Phase 1 的认证逻辑
❌ 禁止在未完成 SQL 设计时开始写 Java 代码
❌ 禁止在 Controller 未完成时开始下一个模块
```

---

## 五、分层规范

### 5.1 Controller 层

```
职责：
  ✅ 接收请求参数
  ✅ @Valid / @Validated 参数校验
  ✅ 调用 Service
  ✅ 返回 R<T> 包装结果

禁止：
  ❌ 写任何业务逻辑
  ❌ 直接调用 Mapper
  ❌ 处理异常（交给 GlobalExceptionHandler）
  ❌ 直接返回 Entity（必须转 VO）
```

### 5.2 Service 层

```
职责：
  ✅ 全部业务逻辑
  ✅ @Transactional 事务管理
  ✅ DTO ↔ Entity 转换
  ✅ 调用 Mapper
  ✅ 抛出 BusinessException

禁止：
  ❌ 处理 HTTP 请求/响应
  ❌ 直接返回 Entity（必须转 VO）
```

### 5.3 Mapper 层

```
职责：
  ✅ extends BaseMapper<Entity>
  ✅ 自定义 SQL（@Select 注解或 XML）
  ✅ 数据库操作

禁止：
  ❌ 写业务逻辑
  ❌ 调用其他 Mapper
  ❌ 调用 Service
```

---

## 六、DTO / VO 规范

### 6.1 命名规则

```
请求体：  XxxSaveDTO（新增/编辑）、XxxPageDTO（分页查询）
响应体：  XxxVO（View Object）
登录：    LoginDTO（请求）、LoginResultVO（响应）
```

### 6.2 禁止事项

```
❌ DTO / VO 不允许直接 extends Entity
❌ DTO 不允许包含数据库操作
❌ VO 不允许包含业务逻辑
❌ Entity 不允许暴露到 Controller 层
```

### 6.3 字段校验

```java
// DTO 使用 Jakarta Validation
@NotBlank(message = "药品名称不能为空")
@NotNull(message = "分类不能为空")
```

---

## 七、数据库规范

### 7.1 建表规范

```sql
所有表必须包含：
  id            BIGINT AUTO_INCREMENT PRIMARY KEY
  create_time   DATETIME DEFAULT CURRENT_TIMESTAMP
  deleted       TINYINT DEFAULT 0（逻辑删除）

业务表额外包含：
  update_time   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE
```

### 7.2 命名规范

```
表名：      小写 + 下划线（drug_info, stock_record）
主键：      id
外键：      关联表_id（drug_id, category_id）
索引：      uk_前缀 = 唯一索引，idx_前缀 = 普通索引
```

### 7.3 逻辑删除

```
所有 DELETE 操作 → @TableLogic
  - MyBatis Plus 自动生成 UPDATE ... SET deleted = 1
  - 查询自动追加 WHERE deleted = 0
  - 禁止使用 SQL 的 DELETE FROM
```

---

## 八、JWT 规范

### 8.1 认证流程

```
1. POST /auth/login  → BCrypt 校验 → 返回 JWT Token
2. 后续请求 → Header: Authorization: Bearer <token>
3. JwtAuthFilter 拦截 → 验证签名/有效期 → UserContext.set(userId)
4. 放行路径: /auth/login, /doc.html, /swagger/**, /v3/api-docs, /webjars/**
```

### 8.2 禁止事项

```
❌ 不引入完整 Spring Security（当前使用轻量 Filter）
❌ Token 不在 Redis 中存储（当前无状态方案）
❌ 不在 JWT Payload 中存放敏感信息
❌ 不允许前端绕过 JWT 认证直接访问业务 API
```

---

## 九、R\<T\> 统一返回规范

### 9.1 格式

```json
{
  "code": 200,
  "msg": "success",
  "data": {}
}
```

### 9.2 状态码

| code | 含义 | 触发 |
|------|------|------|
| 200 | 成功 | 正常返回 |
| 400 | 业务异常 | BusinessException |
| 401 | 未认证 | Token 无效/过期/缺失 |
| 500 | 系统异常 | 未捕获的 Exception |

### 9.3 使用示例

```java
// 成功
return R.ok(data);
return R.ok("删除成功");

// 失败（Service 层抛出）
throw new BusinessException("用户名或密码错误");
// → GlobalExceptionHandler 自动转为 R.error(400, msg)
```

---

## 十、GlobalExceptionHandler 规范

### 10.1 处理顺序

```
1. BusinessException → code=400, msg=异常消息
2. Exception         → code=500, msg="系统繁忙，请稍后重试"
```

### 10.2 新增异常规则

```
新增业务异常：
  throw new BusinessException("中文错误提示");

异常消息要求：
  ✅ 中文提示，前端可直接展示
  ✅ 包含具体数值（如"库存不足，当前 115，调整 -9999"）
  ❌ 不暴露堆栈信息给前端
```

---

## 十一、编译验证流程

### 11.1 强制规则

```
每完成一个 Step 后必须执行：

  1. mvn compile          → 必须 BUILD SUCCESS
  2. Spring Boot 启动      → 必须 0 ERROR
  3. 已有 API 不受影响     → 至少测试 1 个已有接口

编译失败 → 不得进入下一步 → 必须先修复
```

### 11.2 验证检查清单

```
□ mvn compile → BUILD SUCCESS
□ grep -c "ERROR" 启动日志 → 0
□ 已有登录接口正常响应
□ 新增接口按预期返回
```

---

## 十二、SQL 执行规范

### 12.1 执行顺序

```
1. 先更新 sql/init.sql（追加建表 + 测试数据）
2. 再在数据库中手动执行（或通过 mysql 命令行）
3. 验证 DESC + SHOW INDEX + SELECT
4. 确认无误后进入 Java 代码阶段
```

### 12.2 字符集要求

```
MySQL 命令行导入必须加参数：
  mysql --default-character-set=utf8mb4 < sql/init.sql

JDBC URL 使用 UTF-8（非 utf8mb4）：
  jdbc:mysql://localhost:3306/drug_management?characterEncoding=UTF-8
```

---

## 十三、测试流程

### 13.1 每阶段测试

```
每个 Phase 完成后必须测试：
  □ 正常路径（Happy Path）
  □ 异常路径（错误输入 → 400）
  □ 边界值（空值、超长、负数）
  □ 权限验证（无 Token → 401）
  □ 已有接口不受影响
```

### 13.2 测试工具

```
API 测试：curl + grep 验证
编译验证：mvn compile
启动验证：Spring Boot 日志 ERROR 计数
数据库验证：mysql 命令行 DESC + SELECT
```

---

## 十四、文档更新机制

### 14.1 文档体系

```
docs/
├── 00_总览·交付物清单.md
├── 01_可行性研究报告.md
├── 02_项目开发计划书.md
├── 03_需求规格说明书_SRS.md
├── 04_概要设计说明书.md
├── 05_详细设计说明书.md
├── 06_数据库设计说明书.md
├── 07_测试计划书.md
├── 08_用户操作手册.md
├── AI-DEVELOPMENT-RULES.md        ← 本文档
├── AGENT-SYSTEM-PROMPT.md         ← Agent 提示词
└── PROJECT-MILESTONES.md          ← 里程碑手册

../WORK_STATUS.md                  ← 实时开发状态（项目根目录）
```

### 14.2 更新规则

```
日常开发 → 只更新 WORK_STATUS.md
里程碑完成 → 更新 PROJECT-MILESTONES.md
设计变更 → 更新对应 0X_ 文档 + 同步 SQL
```

---

## 十五、禁止事项总览

| 类别 | 禁止行为 |
|------|----------|
| **开发** | 一次性生成整个项目 |
| **开发** | 跨阶段开发 |
| **开发** | 修改已完成模块 |
| **数据库** | 修改已有表结构 |
| **数据库** | 物理删除（DELETE FROM） |
| **代码** | Controller 写业务逻辑 |
| **代码** | Mapper 写业务逻辑 |
| **代码** | Entity 暴露到 Controller |
| **代码** | 不经验证直接提交 |
| **安全** | 密码明文存储 |
| **安全** | JWT 无过期时间 |
| **安全** | 接口无认证直接放行 |
| **文档** | 绕过 WORK_STATUS.md 开发 |

---

## 十六、AI 输出规则

### 16.1 每次输出必须包含

```
1. 当前任务描述（一句话）
2. 新增/修改文件清单（表格）
3. 每个文件的作用说明
4. 代码（如适用）
5. 编译验证结果
6. 下一步计划
```

### 16.2 输出风格

```
✅ 每完成一个 Step 先展示结果再继续
✅ 遇到错误先分析再修复
✅ 关键决策说明"为什么这样设计"
❌ 不输出与当前任务无关的内容
❌ 不输出大量无意义的日志
❌ 不自行决定跳过某个 Step
```

---

## 附录：当前技术参数速查

| 参数 | 值 |
|------|-----|
| 数据库 | drug_management @ localhost:3306 |
| 用户 | root（无密码） |
| JDBC | `characterEncoding=UTF-8` |
| JDK | 17 |
| Spring Boot | 3.2.0 |
| MyBatis Plus | 3.5.5 |
| JWT 算法 | HS384 |
| JWT 有效期 | 2 小时 |
| 分页默认 | page=1, size=20 |
| 默认账户 | admin / Admin@123 |
| MySQL 命令行 | `"d:/program file/mysql-8.4/bin/mysql.exe" -u root drug_management --default-character-set=utf8mb4` |
