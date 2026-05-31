# 药品管理系统 — 开发状态

## 当前阶段：Phase 1 — 登录认证模块

### 已完成

| 序号 | 任务 | 状态 | 说明 |
|------|------|------|------|
| 1.1 | 项目骨架搭建 | ✅ | Maven 多模块，编译通过 |
| 1.2 | RBAC 权限表设计 | ✅ | 5 表 SQL + 初始数据已入库 |
| 1.3 | 基础设施就绪 | ✅ | BCrypt + JWT + MySQL 连接 |
| 1.4 | 登录认证接口 | ✅ | /auth/login + /auth/info + /auth/logout |
| 2.1 | 药品分类管理模块 | ✅ | drug_category 表 + CRUD 接口 |

### Phase 1 全部接口

| 方法 | URL | 认证 | 说明 |
|------|-----|------|------|
| POST | /auth/login | 无 | 账号密码登录，返回 JWT Token |
| GET | /auth/info | Bearer Token | 当前用户信息 + 菜单权限列表 |
| POST | /auth/logout | Bearer Token | 退出登录 |

### 项目目录结构

```
drug-management/
├── pom.xml
├── sql/
│   └── init.sql
├── drug-common/                              # 公共模块（不依赖其他模块）
│   ├── pom.xml
│   └── src/main/java/com/drug/common/
│       ├── result/R.java                     # 统一响应
│       ├── exception/
│       │   ├── BusinessException.java        # 业务异常
│       │   └── GlobalExceptionHandler.java   # 全局异常处理
│       └── util/
│           ├── PasswordUtil.java             # BCrypt 加解密
│           └── JwtUtil.java                  # JWT 生成/校验/解析
├── drug-system/                              # 业务模块（依赖 common）
│   ├── pom.xml
│   └── src/main/java/com/drug/system/
│       ├── entity/
│       │   ├── SysUser.java                  # 用户实体
│       │   └── SysMenu.java                  # 菜单实体
│       ├── mapper/
│       │   ├── SysUserMapper.java            # 用户查询
│       │   └── SysMenuMapper.java            # 菜单查询（RBAC JOIN）
│       ├── dto/
│       │   ├── LoginDTO.java                 # 登录请求体
│       │   ├── LoginResultVO.java            # 登录响应
│       │   └── UserInfoVO.java               # 用户信息 + 菜单
│       ├── service/
│       │   ├── AuthService.java              # 认证接口
│       │   └── impl/AuthServiceImpl.java     # 认证实现
│       └── controller/
│           └── AuthController.java           # REST 控制器
└── drug-app/                                  # 启动模块（依赖 common + system）
    ├── pom.xml
    ├── src/main/java/com/drug/app/
    │   ├── DrugApplication.java              # 启动类 + @MapperScan
    │   ├── context/UserContext.java           # ThreadLocal 存储 userId
    │   └── filter/JwtAuthFilter.java          # JWT 过滤器
    └── src/main/resources/
        └── application.yml                   # 主配置
```

### API 测试结果（全部通过）

```bash
# POST /auth/login (成功)
curl -X POST http://localhost:9090/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin@123"}'
→ {"code":200,"data":{"token":"eyJ...","username":"admin","realName":"超级管理员"}}

# POST /auth/login (密码错误)
curl -d '{"username":"admin","password":"wrong"}'
→ {"code":400,"msg":"用户名或密码错误"}

# GET /auth/info (带Token)
curl http://localhost:9090/auth/info -H "Authorization: Bearer <token>"
→ {"code":200,"data":{"userId":1,"username":"admin","menus":[...62条菜单]}}

# POST /auth/logout
curl -X POST http://localhost:9090/auth/logout -H "Authorization: Bearer <token>"
→ {"code":200,"msg":"success","data":"退出成功"}
```

### 环境信息

| 组件 | 状态 |
|------|------|
| Java 17 | ✅ |
| MySQL 8.4.9 | ✅ root@localhost:3306 |
| Spring Boot 3.2 | ✅ 端口 10086 |
| Maven | ✅ BUILD SUCCESS |

---

## Phase 2：药品分类管理模块

### 新增文件（7 个）

| 文件 | 作用 |
|------|------|
| `entity/DrugCategory.java` | 实体，@TableLogic 逻辑删除 |
| `mapper/DrugCategoryMapper.java` | MyBatis Plus BaseMapper |
| `dto/CategorySaveDTO.java` | 新增/编辑请求体，@Valid 校验 |
| `dto/CategoryVO.java` | 响应体，含 `List<CategoryVO> children` |
| `service/DrugCategoryService.java` | 接口 |
| `service/impl/DrugCategoryServiceImpl.java` | 树构建、增删改逻辑 |
| `controller/DrugCategoryController.java` | REST 控制器 |

### 修改文件（2 个）

| 文件 | 修改 |
|------|------|
| `sql/init.sql` | 追加 drug_category 建表 + 9 条初始数据 + deleted 字段 |
| `drug-system/pom.xml` | 新增 spring-boot-starter-validation 依赖 |

### 数据库：drug_category

| 字段 | 类型 | 用途 |
|------|------|------|
| id | BIGINT PK | 自增主键 |
| name | VARCHAR(50) | 分类名称 |
| parent_id | BIGINT | 父分类ID，0=顶级（自引用树） |
| level | TINYINT | 层级，插入时自动计算 |
| sort_order | INT | 同级排序 |
| status | TINYINT | 1启用 0停用 |
| deleted | TINYINT | 逻辑删除（@TableLogic） |
| create_time | DATETIME | 创建时间 |

### Phase 2 API

| 方法 | URL | 说明 | 权限（预留） |
|------|-----|------|-------------|
| GET | /category/tree | 返回嵌套树 | Token认证 |
| POST | /category | 新增分类 | base:category:add |
| PUT | /category/{id} | 修改分类 | base:category:edit |
| DELETE | /category/{id} | 逻辑删除 | base:category:delete |

### 测试结果

```
✅ GET  /category/tree       → 9 条，嵌套树结构正确
✅ POST /category            → code=200, level 自动计算
✅ PUT  /category/{id}       → code=200, 更新成功
✅ DELETE /category/10       → code=200, 叶子节点删除成功
✅ DELETE /category/1        → code=400, "存在子分类，请先删除子分类"
```

---

## 下一步

**Phase 1 Task 1.5（可选）** — 完善认证模块：
- 创建其他角色用户（采购员/药师等）并验证菜单权限不同
- 或直接进入 **Phase 2：药品信息管理**

---

## 版本记录

| 日期 | 版本 | 变更 |
|------|------|------|
| 2026-05-19 | V0.3 | Phase 1.1~1.3 基础设施 |
| 2026-05-25 | V0.4 | Phase 1.4 登录认证接口完成 |
| 2026-05-25 | V0.5 | Phase 2.1 药品分类管理 |
| 2026-05-25 | V0.6 | Phase 2.2 drug_info 表落地 + 测试数据 |

## Phase 2.2：drug_info 药品信息表（SQL 阶段）

### 表结构

```
drug_info (18 字段 + 8 索引)
├── id             BIGINT PK AUTO_INCREMENT
├── drug_code      VARCHAR(20) UNIQUE NOT NULL   ← 编码: D + 日期 + 流水号
├── drug_name      VARCHAR(100) NOT NULL         ← 商品名
├── generic_name   VARCHAR(100) NULL             ← 通用名
├── pinyin_code    VARCHAR(50) NULL              ← 拼音首字母
├── category_id    BIGINT NULL → drug_category   ← 分类关联
├── rx_flag        TINYINT NOT NULL DEFAULT 0    ← 0=OTC 1=Rx
├── specification  VARCHAR(100) NOT NULL         ← 规格
├── manufacturer   VARCHAR(100) NOT NULL         ← 生产企业
├── approval_num   VARCHAR(50) NOT NULL          ← 批准文号
├── unit           VARCHAR(20) NOT NULL DEFAULT '盒'
├── price          DECIMAL(10,2) NOT NULL        ← 零售价
├── stock_warning  INT DEFAULT 0                 ← 库存预警下限(Phase 5)
├── status         TINYINT NOT NULL DEFAULT 1    ← 1启用 0停用
├── remark         VARCHAR(500) NULL
├── create_time    DATETIME DEFAULT NOW()
├── update_time    DATETIME DEFAULT NOW() ON UPDATE
└── deleted        TINYINT NOT NULL DEFAULT 0    ← 逻辑删除
```

### 索引

| 索引 | 字段 | 类型 |
|------|------|------|
| PRIMARY | id | 聚簇 |
| uk_drug_code | drug_code | UNIQUE |
| idx_drug_name | drug_name | 普通 |
| idx_pinyin | pinyin_code | 普通 |
| idx_category | category_id | 普通 |
| idx_rx_flag | rx_flag | 普通 |
| idx_approval_num | approval_num | 普通 |
| idx_status | status | 普通 |

### 测试数据（5 条）

| id | drug_name | type | category | price | unit |
|----|-----------|------|----------|-------|------|
| 1 | 阿莫西林胶囊 | Rx | 抗生素类 | 12.50 | 盒 |
| 2 | 硝苯地平控释片 | Rx | 心脑血管类 | 28.00 | 盒 |
| 3 | 布洛芬缓释胶囊 | OTC | 解热镇痛类 | 18.90 | 盒 |
| 4 | 维生素C片 | OTC | 维生素矿物质类 | 9.80 | 瓶 |
| 5 | 感冒清热颗粒 | OTC | 感冒用药 | 22.00 | 盒 |

### Entity + Mapper 验证

```
✅ DrugInfo.java       → @TableName + @TableLogic + @TableField(fill)
✅ DrugInfoMapper.java → extends BaseMapper<DrugInfo>
✅ mvn compile         → BUILD SUCCESS (0 errors)
✅ Spring Boot 启动    → Started in 6.3s, 0 ERROR lines
✅ MyBatis Plus 扫描   → 无警告（mapper 正确映射）
✅ 已有 API 不受影响   → /auth/login + /category/tree 均正常
```

---

## 版本记录

| 日期 | 版本 | 变更 |
|------|------|------|
| 2026-05-19 | V0.3 | Phase 1.1~1.3 基础设施 |
| 2026-05-25 | V0.4 | Phase 1.4 登录认证接口 |
| 2026-05-25 | V0.5 | Phase 2.1 药品分类管理 |
| 2026-05-25 | V0.6 | Phase 2.2 drug_info SQL 落地 |
| 2026-05-25 | V0.7 | Phase 2.2 drug_info Entity + Mapper |
| 2026-05-25 | V0.8 | Phase 2.2 drug_info DTO/VO/Service |
| 2026-05-25 | V0.9 | Phase 2.2 drug_info Controller + 分页修复 |
| 2026-05-25 | V1.0 | Phase 3.0 stock 表落地 + 测试数据 |
| 2026-05-25 | V1.1 | Phase 3.1 stock Entity + Mapper |
| 2026-05-25 | V1.2 | Phase 3.2 stock DTO/VO/Service |
| 2026-05-25 | V1.3 | Phase 3.3 stock Controller 完成 |
| 2026-05-25 | V1.4 | Phase 3.2 stock_record 表落地 |
| 2026-05-25 | V1.5 | Phase 3.2 stock_record Entity + Mapper |
| 2026-05-26 | V1.6 | Phase 3.2 stock_record DTO/VO/Service |
| 2026-05-26 | V1.7 | Phase 3.2 stock_record Controller 完成 |
| 2026-05-26 | V1.8 | Phase 4.0 purchase SQL + Entity + Mapper |
| 2026-05-26 | V1.9 | Phase 4.1 purchase DTO/VO |
| 2026-05-26 | V2.0 | Phase 4.2 purchase Service 层 |
| 2026-05-26 | V2.1 | Phase 4.3 purchase Controller — **Phase 4 全部完成** |
| 2026-05-26 | V2.2 | Phase 4 里程碑验证 — **9/9 检查点全部通过** |
| 2026-05-26 | V2.3 | Phase 5.0 SQL + Entity + Mapper |
| 2026-05-26 | V2.4 | Phase 5.1 DTO/VO |
| 2026-05-26 | V2.5 | Phase 5.2 Service |
| 2026-05-26 | V2.6 | Phase 5.3 Controller — **Phase 5 全部完成** |
| 2026-05-26 | V2.7 | Phase 5 里程碑验证 — **10/10 检查点全部通过** ✅ |

---

## Phase 5 里程碑达标验证

| # | 检查点 | 预期 | 实际结果 | 状态 |
|---|--------|------|----------|------|
| 1 | 新建OTC订单 | 200, SO开头, PENDING, rxFlag=0 | SO202605260001, PENDING | ✅ |
| 2 | 新建Rx订单 | 200, rxFlag=1 | SO202605260002, rxFlag=1 | ✅ |
| 3 | Rx未审核付款拦截 | 400 "处方药需先审核" | "药品「阿莫西林胶囊」为处方药，请先完成处方审核" | ✅ |
| 4 | 提交处方 | 200, PENDING | id=1, orderItemId=2, PENDING | ✅ |
| 5 | 处方审核通过 | 200, APPROVED, reviewerName有值 | APPROVED（@RequestParam已修复） | ✅ |
| 6 | 处方审核后付款 | 200, PAID, 库存减少, SALE_OUT | PAID, 库存100→99 | ✅ |
| 7 | SALE_OUT流水验证 | changeQty为负数 | drugName+changeQty正确 | ✅ |
| 8 | OTC订单直接付款 | 200, 无需处方 | SO...001 → PAID | ✅ |
| 9 | 已付款取消拦截 | 400 "已支付不可取消" | "只有待支付状态的订单才能取消" | ✅ |
| 10 | 参数校验 | 400, 参数错误提示 | "items: 订单明细不能为空; customerName: 顾客姓名不能为空" | ✅ |

### Phase 5 累计修复

| 修复 | 文件 | 说明 |
|------|------|------|
| @RequestParam 参数名 | PrescriptionController.java | 显式指定 `name="remark"`，避免编译参数丢失 |

---

## 系统最终全景

```
药品管理系统 — 后端全部完成

Phase 1  ████████████ 100%  登录认证 + RBAC          (5表 + 3 API)
Phase 2  ████████████ 100%  药品分类 + 药品信息        (2表 + 9 API)
Phase 3  ████████████ 100%  库存管理 + 库存流水        (2表 + 7 API)
Phase 4  ████████████ 100%  采购管理                   (2表 + 5 API)
Phase 5  ████████████ 100%  销售管理 + 处方审核        (3表 + 8 API)
Phase 6  ░░░░░░░░░░░░   0%  Vue3 前端                  (待开发)
─────────────────────────────────────────────────────
        14 张表 | 32 个 API | 70+ Java 文件 | 0 ERROR
```

### Phase 5.3 SaleOrder + Prescription Controller

**新增文件（2 个）**

| 文件 | 接口数 |
|------|--------|
| `controller/SaleOrderController.java` | 5 API：create/page/detail/pay/cancel |
| `controller/PrescriptionController.java` | 3 API：submit/approve/reject |

### 接口测试结果（8/8 通过）

```
✅ POST   /sale/order              → code=200, SO202605260003, PENDING
✅ GET    /sale/order/page         → total=3
✅ GET    /sale/order/1            → items(2) + prescription(王女士,PENDING)
✅ PUT    /sale/order/1/pay        → code=400 "药品「阿莫西林胶囊」为处方药，请先完成处方审核"
✅ POST   /prescription            → code=200, id=2, PENDING
✅ PUT    /prescription/1/approve  → code=200, APPROVED
✅ PUT    /sale/order/1/pay        → code=200, PAID, 库存350→348, SALE_OUT流水
✅ PUT    /sale/order/1/cancel     → code=400 "只有待支付状态的订单才能取消"
```

### Phase 5 关键业务流程

```
创建订单 → 不扣库存（status=PENDING）
处方药(Rx) → 提交处方 → 药师审核(APPROVED/REJECTED)
支付      → 校验Rx=处方APPROVED → 扣库存 → SALE_OUT流水 → PAID
取消      → PENDING → CANCELLED（不恢复库存）
驳回      → PENDING → REJECTED（不改库存）
```

### 系统全貌（Phase 1-5 全部完成）

```
Phase 1  ████████ 100%  登录 + RBAC（5表 + 3 API）
Phase 2  ████████ 100%  药品（2表 + 9 API）
Phase 3  ████████ 100%  库存 + 流水（2表 + 7 API）
Phase 4  ████████ 100%  采购（2表 + 5 API）
Phase 5  ████████ 100%  销售 + 处方（3表 + 8 API）
Phase 6  ░░░░░░░░   0%  Vue3 前端

14 张表 | 32 个 API | 70+ Java 文件 | BUILD SUCCESS
```

### Phase 5.2 SaleOrder + Prescription Service

**新增文件（4 个）**

| 文件 | 说明 |
|------|------|
| `service/SaleOrderService.java` | 接口：page/getById/create/pay/cancel |
| `service/impl/SaleOrderServiceImpl.java` | 编码生成 + Rx校验 + 库存扣减 + SALE_OUT流水 |
| `service/PrescriptionService.java` | 接口：submit/approve/reject |
| `service/impl/PrescriptionServiceImpl.java` | 处方提交 + 防重复 + 药师审核 |

**核心业务逻辑**

```
create:
  不扣库存，order_no=SO+日期+流水，rx_flag从drug_info冗余快照

pay → 触发库存扣减：
  1. 校验含Rx的明细处方是否APPROVED
  2. 遍历扣库存（不足抛异常）
  3. 写SALE_OUT流水
  4. status→PAID

cancel:
  只改status→CANCELLED，不恢复库存

submit处方:
  校验order+item存在、item.rxFlag=1、防重复

approve/reject:
  药师审核，写reviewer+reviewTime
```

**验证结果**

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR
```

### Phase 5.1 DTO/VO

**新增文件（7 个）**

| 文件 | 关键校验/字段 |
|------|--------------|
| `dto/SaleOrderSaveDTO.java` | customerName(@NotBlank) + items(@NotEmpty,@Valid) |
| `dto/SaleOrderItemDTO.java` | drugId(@NotNull) + quantity(@Min 1) + unitPrice(@DecimalMin 0.01) |
| `dto/SaleOrderPageDTO.java` | orderNo/customerName/status/startTime/endTime |
| `dto/PrescriptionSaveDTO.java` | orderId+orderItemId(@NotNull) + patientName/doctorName/hospitalName(@NotBlank) |
| `vo/SaleOrderVO.java` | items(List\<ItemVO\>) + prescription(PrescriptionVO) 嵌套 |
| `vo/SaleOrderItemVO.java` | rxFlag(0=OTC 1=Rx) |
| `vo/PrescriptionVO.java` | status/reviewRemark/reviewer/时间字段 |

**验证结果**

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR
```

### Phase 5 销售管理 — Step 1+2：SQL + Entity + Mapper

**新增文件（6 个）**

| 文件 | 关键注解 |
|------|----------|
| `entity/SaleOrder.java` | @TableLogic + createTime/updateTime fill |
| `entity/SaleOrderItem.java` | @TableLogic + createTime + rxFlag |
| `entity/Prescription.java` | @TableLogic + createTime/updateTime + reviewTime |
| `mapper/SaleOrderMapper.java` | extends BaseMapper |
| `mapper/SaleOrderItemMapper.java` | extends BaseMapper |
| `mapper/PrescriptionMapper.java` | extends BaseMapper |

**数据库表**

| 表 | 字段数 | 索引 | 测试数据 |
|----|--------|------|----------|
| sale_order | 11 | 3（uk_order_no + idx_status + idx_create_time） | 2 条 |
| sale_order_item | 10 | 2（idx_order_id + idx_drug_id） | 4 条 |
| prescription | 14 | 3（idx_order_id + idx_status + idx_reviewer） | 1 条 |

**验证结果**

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR, 7.0s
✅ MyBatis Plus       → 无警告（11 个 Mapper 全部加载）
```

---

## Phase 4 里程碑达标验证

| # | 检查点 | 预期 | 实际 | 结果 |
|---|--------|------|------|------|
| 1 | 新建采购单 | code=200, orderNo=PO开头, PENDING | PO202605260002, PENDING, totalAmount=1250 | ✅ |
| 2 | 分页查询列表 | total>=2, 不含items | total=2, 列表无嵌套items | ✅ |
| 3 | 状态筛选 PENDING | 仅返回PENDING | total=1, id=2 PENDING | ✅ |
| 4 | 查询详情含明细 | items不为空 | 2 items: 阿莫西林×50 + 硝苯地平×30 | ✅ |
| 5 | 审核通过入库 | stock增加, 流水写入 | 阿莫西林 300→350, 硝苯地平 50→80 | ✅ |
| 6 | 流水验证 PURCHASE_IN | 可查到流水 | total=4, 含changeQty+afterStock | ✅ |
| 7 | 重复审核拦截 | code=400 | "只有待审核状态的采购单才能审核通过" | ✅ |
| 8 | 驳回操作 | status=REJECTED, stock不变 | REJECTED, stock=200不变 | ✅ |
| 9 | 参数校验 | code=400 | "supplier: 供应商名称不能为空; items: 采购明细不能为空" | ✅ |

### Phase 4 累计修复

| 修复 | 文件 | 说明 |
|------|------|------|
| 校验异常处理器 | `GlobalExceptionHandler.java` | 新增 `MethodArgumentNotValidException` → 400 响应 |

### 系统全景

```
Phase 1  ████████████ 100%  登录认证 + RBAC（5表 + 3 API）
Phase 2  ████████████ 100%  药品分类 + 药品信息（2表 + 9 API）
Phase 3  ████████████ 100%  库存管理 + 库存流水（2表 + 7 API）
Phase 4  ████████████ 100%  采购管理（2表 + 5 API）
Phase 5  ░░░░░░░░░░░░   0%  销售管理 + 处方审核
Phase 6  ░░░░░░░░░░░░   0%  Vue3 前端
─────────────────────────────────
11 张表 | 24 个 API | 50+ Java 文件 | BUILD SUCCESS | 0 ERROR
```

### Phase 4.3 PurchaseOrder Controller

**新增文件（1 个）**

| 文件 | 接口 |
|------|------|
| `controller/PurchaseOrderController.java` | 5 个 REST 接口 |

### 全部接口测试结果

```
✅ POST   /purchase/order              → code=200, orderNo=PO202605260001, totalAmount=5300.00
✅ GET    /purchase/order/page         → total=1, status=PENDING
✅ GET    /purchase/order/1            → 2 items, drugName/quantity/totalPrice
✅ PUT    /purchase/order/1/approve    → code=200, status=APPROVED
✅ PUT    /purchase/order/1/approve    → code=400 "只有待审核状态的采购单才能审核通过"
✅ PUT    /purchase/order/reject       → code=400 状态校验正常
```

### 库存联动验证

```
阿莫西林: 100 → 300 (+200) ✅
布洛芬:    80 → 380 (+300) ✅

stock_record PURCHASE_IN:
  阿莫西林: before=100, qty=200, after=300
  布洛芬:   before=80,  qty=300, after=380
```

### Phase 4 完整交付物

| Step | 文件 | 说明 |
|------|------|------|
| SQL | sql/init.sql | purchase_order + purchase_order_item 建表 |
| Entity | PurchaseOrder.java, PurchaseOrderItem.java | @TableLogic + 时间填充 |
| Mapper | 2 个 Mapper | extends BaseMapper |
| DTO | SaveDTO, ItemDTO, PageDTO | @Valid 校验 |
| VO | PurchaseOrderVO, PurchaseOrderItemVO | 嵌套明细 |
| Service | PurchaseOrderService + Impl | 编码生成 + 库存联动 + 流水写入 |
| Controller | PurchaseOrderController | 5 个 REST 接口 |

### Phase 4.2 PurchaseOrder Service

**新增文件（2 个）**

| 文件 | 说明 |
|------|------|
| `service/PurchaseOrderService.java` | 接口：page/getById/create/approve/reject |
| `service/impl/PurchaseOrderServiceImpl.java` | 实现：编码生成 + 库存联动 + 流水写入 |

**核心业务逻辑**

```
create:
  1. 校验 drugId 全部有效
  2. orderNo = PO + yyyyMMdd + 4位流水
  3. 保存 purchase_order (status=PENDING)
  4. 逐条明细: drug_name 快照, totalPrice = qty × unitPrice
  5. 更新 totalAmount = Σ totalPrice

approve → 入库 + 流水:
  1. 校验 status = PENDING
  2. @Transactional 原子操作
  3. 遍历明细:
     a. 查 stock (按 drug_id)
     b. before = currentStock, after = before + qty
     c. UPDATE stock.currentStock = after
     d. INSERT stock_record (changeType=PURCHASE_IN)
  4. UPDATE purchase_order.status = APPROVED

reject:
  1. 校验 status = PENDING
  2. UPDATE status = REJECTED（不修改库存）
```

**设计决策**

| 决策 | 理由 |
|------|------|
| operatorId/operatorName 由 Controller 传入 | drug-system 不能 import drug-app 的 UserContext（模块依赖方向） |
| 明细的 drug_name 快照 | 药品改名后采购记录不受影响 |
| PURCHASE_IN 流水 | 复用 stock_record 表，审计链统一 |
| 驳回不修改库存 | 驳回 ≠ 退货，库存不变 |

**验证结果**

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR, 4.1s
```

### Phase 4.1 PurchaseOrder DTO/VO

**新增文件（5 个）**

| 文件 | 说明 |
|------|------|
| `dto/PurchaseOrderSaveDTO.java` | 新建采购单：supplier(@NotBlank) + items(@NotEmpty,@Valid) |
| `dto/PurchaseOrderItemDTO.java` | 明细：drugId(@NotNull) + quantity(@Min 1) + unitPrice(@DecimalMin 0.01) |
| `dto/PurchaseOrderPageDTO.java` | 分页参数：orderNo/supplier/status/startTime/endTime |
| `vo/PurchaseOrderVO.java` | 响应体：含 List\<PurchaseOrderItemVO\> items |
| `vo/PurchaseOrderItemVO.java` | 明细响应：drugName + quantity + unitPrice + totalPrice |

**验证结果**

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR
✅ 已有 API 不受影响  → /drug/page total=6 正常
```

### Phase 4 采购管理 — Entity + Mapper

**新增文件（4 个）**

| 文件 | 说明 |
|------|------|
| `entity/PurchaseOrder.java` | @TableLogic + createTime/updateTime fill |
| `entity/PurchaseOrderItem.java` | @TableLogic + createTime fill（无 updateTime） |
| `mapper/PurchaseOrderMapper.java` | extends BaseMapper |
| `mapper/PurchaseOrderItemMapper.java` | extends BaseMapper |

**验证结果**

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR, 7.0s
✅ MyBatis Plus 扫描   → 无警告（8 个 Mapper 全部加载）
✅ 已有 API 不受影响  → /stock/page total=5 正常
```

### Phase 3.2 StockRecord Controller

**新增文件（1 个）**

| 文件 | 接口 |
|------|------|
| `controller/StockRecordController.java` | 3 个只读查询接口 |

**修改文件（2 个）**

| 文件 | 修改 |
|------|------|
| `StockRecordPageDTO.java` | 新增 stockId 字段 |
| `StockRecordServiceImpl.java` | 新增 stockId 筛选条件 |

### 接口测试结果（全部通过）

```
✅ GET /stock-record/page                        → total=5, drugName+changeType
✅ GET /stock-record/page?changeType=MANUAL_IN    → total=5
✅ GET /stock-record/drug/1                       → 阿莫西林, 0→100, changeQty=100
✅ GET /stock-record/stock/1                      → total=1, 阿莫西林
✅ GET /stock-record/page?startTime=...&endTime=... → total=5
```

### JSON 返回示例

```json
GET /stock-record/drug/1
{
  "code": 200,
  "data": {
    "records": [{
      "drugName": "阿莫西林胶囊",
      "changeType": "MANUAL_IN",
      "beforeStock": 0,
      "changeQty": 100,
      "afterStock": 100,
      "operatorName": "超级管理员",
      "remark": "初始库存录入",
      "createTime": "2026-05-25T13:17:49"
    }],
    "total": 1
  }
}
```

### 全部模块状态

| 模块 | 表 | Entity | Mapper | DTO/VO | Service | Controller |
|------|-----|--------|--------|--------|---------|------------|
| 登录认证 | sys_* (5表) | ✅ | ✅ | ✅ | ✅ | ✅ |
| 药品分类 | drug_category | ✅ | ✅ | ✅ | ✅ | ✅ |
| 药品信息 | drug_info | ✅ | ✅ | ✅ | ✅ | ✅ |
| 库存 | stock | ✅ | ✅ | ✅ | ✅ | ✅ |
| 库存流水 | stock_record | ✅ | ✅ | ✅ | ✅ | ✅ |

### Phase 3.2 DTO/VO/Service

**新增文件（4 个）**

| 文件 | 说明 |
|------|------|
| `dto/StockRecordPageDTO.java` | 分页参数：drugId/changeType/startTime/endTime |
| `vo/StockRecordVO.java` | 响应体：drugName + before/after/change + operatorName |
| `service/StockRecordService.java` | 接口：page 查询（只读） |
| `service/impl/StockRecordServiceImpl.java` | JOIN drug_info 查药品名，默认 create_time DESC |

**核心审计流程**

```
流水查询 → 按药品/操作类型/时间范围筛选 → 分页返回

GSP 审计场景：
  GET /stock-record/page?drugId=1&startTime=2026-05-01&endTime=2026-05-31
  → 阿莫西林胶囊 5 月的全部进销存流水
  → before → change → after 完整审计链
```

**流水追溯方案**

```
stock_record 只追加不修改：
  - 无 update 方法 → 历史流水不可篡改
  - 无 delete 方法 → 审计链不可中断
  - @TableLogic 仅极端情况使用
  - operatorName 冗余快照 → 用户删除后仍可追溯

每个字段在审计链中的作用：
  beforeStock → 变动前库存（审计还原起点）
  changeQty   → 变动量（+/-）
  afterStock  → 变动后库存（=before+change，可交叉验证）
  createTime  → 操作时间戳（不可篡改）
```

**验证结果**

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR, 7.1s
```

**当前模块状态**

| 模块 | 表 | Entity | Mapper | DTO/VO | Service | Controller |
|------|-----|--------|--------|--------|---------|------------|
| 药品分类 | drug_category | ✅ | ✅ | ✅ | ✅ | ✅ |
| 药品信息 | drug_info | ✅ | ✅ | ✅ | ✅ | ✅ |
| 库存 | stock | ✅ | ✅ | ✅ | ✅ | ✅ |
| 库存流水 | stock_record | ✅ | ✅ | ✅ | ✅ | — |

### Phase 3.2 Entity + Mapper

**新增文件（2 个）**

| 文件 | 说明 |
|------|------|
| `entity/StockRecord.java` | @TableLogic + createTime auto-fill，无 updateTime |
| `mapper/StockRecordMapper.java` | extends BaseMapper\<StockRecord\> |

**关键字段说明**

```
StockRecord.java:
  stockId       ← FK→stock.id（定位库存记录）
  drugId        ← FK→drug_info.id（冗余，加速 GSP 审计）
  changeType    ← MANUAL_IN/MANUAL_OUT/PURCHASE_IN/SALE_OUT/ADJUST
  beforeStock   ← 变动前库存（审计基准）
  changeQty     ← +入库/-出库
  afterStock    ← 变动后库存（= before + changeQty）
  operatorId    ← 操作人ID（可为 NULL）
  operatorName  ← 操作人姓名快照（用户删除后仍可追溯）
  (无 updateTime) ← 流水只追加不修改
```

**审计追溯方案**

```
stock_record 的设计保证完整审计链：
  1. 每次库存变动 → 追加一条 stock_record
  2. before/after 同时存储 → 不需要反推计算
  3. operatorName 冗余快照 → 用户删除后仍可追溯
  4. changeType 区分操作类型 → 可按类型筛选统计
  5. stock.currentStock = Σ record.change_qty → 可随时审计验证

GSP 审计查询：
  WHERE drug_id=? AND create_time BETWEEN ? AND ?
  ORDER BY create_time ASC
```

**验证结果**

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR
✅ 已有 API 不受影响  → stock/page/ drug/page 正常
```

---

## Phase 3.2：stock_record（库存流水表）

### 表结构

```
stock_record (12 字段 + 5 索引)
├── id              BIGINT PK AUTO_INCREMENT
├── stock_id        BIGINT NOT NULL       ← FK→stock.id
├── drug_id         BIGINT NOT NULL       ← FK→drug_info.id (冗余)
├── change_type     VARCHAR(20) NOT NULL  ← MANUAL_IN/MANUAL_OUT/PURCHASE_IN/SALE_OUT/ADJUST
├── before_stock    INT NOT NULL          ← 变动前库存
├── change_qty      INT NOT NULL          ← +入库/-出库
├── after_stock     INT NOT NULL          ← 变动后库存
├── remark          VARCHAR(200) NULL     ← 备注
├── operator_id     BIGINT NULL           ← FK→sys_user.id
├── operator_name   VARCHAR(50) NULL      ← 操作人姓名(冗余快照)
├── create_time     DATETIME DEFAULT NOW()
└── deleted         TINYINT DEFAULT 0     ← 逻辑删除
```

### 索引

| 索引 | 字段 | 用途 |
|------|------|------|
| PRIMARY | id | 流水定位 |
| idx_stock_id | stock_id | 按库存查流水 |
| idx_drug_id | drug_id | GSP 按药品审计 |
| idx_change_type | change_type | 按操作类型统计 |
| idx_create_time | create_time | 按时间范围查询 |

### 测试数据（5 条）

| drug_name | change_type | change | operator |
|-----------|-------------|--------|----------|
| 阿莫西林胶囊 | MANUAL_IN | 0→100 | 超级管理员 |
| 硝苯地平控释片 | MANUAL_IN | 0→50 | 超级管理员 |
| 布洛芬缓释胶囊 | MANUAL_IN | 0→80 | 超级管理员 |
| 维生素C片 | MANUAL_IN | 0→200 | 超级管理员 |
| 感冒清热颗粒 | MANUAL_IN | 0→60 | 超级管理员 |

### 审计公式

```
stock.currentStock = Σ stock_record.change_qty (for that stock_id)
100 = 100 ✅ | 50 = 50 ✅ | 80 = 80 ✅ | 200 = 200 ✅ | 60 = 60 ✅
```

### Phase 3.3 Stock Controller

**新增文件（1 个）**

| 文件 | 说明 |
|------|------|
| `controller/StockController.java` | 4 个 REST 接口，纯路由 |

### 接口测试结果（全部通过）

```
✅ GET  /stock/page               → total=5, 按 currentStock ASC 排序
✅ GET  /stock/page?warnLevel=1   → 预警筛选正确
✅ GET  /stock/1                  → drugName/unit/available/warningStock
✅ PUT  /stock/1/adjust +20       → currentStock: 100→120
✅ PUT  /stock/1/adjust -5        → currentStock: 115→115
✅ PUT  /stock/1/adjust -9999     → code=400 "库存不足，当前库存 115，调整量 -9999"
```

### JSON 返回示例

```
GET /stock/page
{
  "code": 200,
  "data": {
    "records": [{
      "drugId": 2,
      "drugName": "硝苯地平控释片",
      "currentStock": 50,
      "lockStock": 0,
      "available": 50,           ← 动态计算
      "warningStock": 10,        ← 继承机制
      "unit": "盒",
      "categoryName": "心脑血管类"
    }],
    "total": 5,
    "size": 20,
    "current": 1
  }
}
```

### Phase 3.2 Stock DTO/VO/Service

**新增文件（5 个）**

| 文件 | 说明 |
|------|------|
| `dto/StockAdjustDTO.java` | 调整请求：qty + remark，@Valid |
| `dto/StockPageDTO.java` | 分页参数：keyword/categoryId/warnLevel |
| `vo/StockVO.java` | 响应体：含 available + drug 关联字段 |
| `service/StockService.java` | 接口：page / getById / adjust / warning |
| `service/impl/StockServiceImpl.java` | 全部业务逻辑 |

### 核心业务设计

**available 计算方案**
```
available = Math.max(0, currentStock - lockStock)
- VO 层动态计算，不存库
- max(0, ...) 防止数据异常时出现负数展示
```

**warning_stock 继承方案**
```
stock.warningStock > 0  → 使用 stock.warningStock
stock.warningStock = 0  → 继承 drugInfo.stockWarning
```

**库存调整逻辑**
```
adjust(id, {qty, remark}):
  1. 查 stock 记录
  2. after = currentStock + qty
  3. if after < 0 → BusinessException("库存不足")
  4. stock.currentStock = after → updateById
  5. TODO: 写 stock_record 流水
```

**预警判断逻辑**
```
warnLevel=1 (低库存):
  current_stock > 0 AND current_stock <= effective_warning

warnLevel=2 (缺货):
  current_stock = 0
```

**分页查询流程**
```
1. 按 drug_name/pinyin_code/categoryId 筛 drug_info
2. 收集 drugId 集合
3. 按 drugId IN + warnLevel 查 stock（主分页）
4. 组装 StockVO（drug + category 映射）
```

### 验证结果

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR
```

**新增文件（2 个）**

| 文件 | 说明 |
|------|------|
| `entity/Stock.java` | @TableName("stock"), @TableLogic, @TableField(fill) |
| `mapper/StockMapper.java` | extends BaseMapper\<Stock\> |

**关键字段说明**

```
Stock.java:
  currentStock   ← DB: current_stock, 物理库存
  lockStock      ← DB: lock_stock, 锁定库存
  warningStock   ← DB: warning_stock, 预警阈值
  (available)    ← 非 DB 字段, VO 动态计算

可用库存: available = currentStock - lockStock
  不存库 → 杜绝数据不一致
  查询时 VO 赋值: vo.setAvailable(e.getCurrentStock() - e.getLockStock())
```

**验证结果**

```
✅ mvn compile       → BUILD SUCCESS
✅ Spring Boot 启动   → 0 ERROR, no MyBatis warnings
✅ 已有 API 不受影响  → /drug/page total=6 正常
```

---

## Phase 3：库存管理模块（SQL 阶段）

### stock 表结构

```
stock (8 字段 + 3 索引)
├── id              BIGINT PK AUTO_INCREMENT
├── drug_id         BIGINT UNIQUE NOT NULL  ← FK→drug_info.id, 1:1
├── current_stock   INT DEFAULT 0           ← 物理库存
├── lock_stock      INT DEFAULT 0           ← 锁定库存
├── warning_stock   INT DEFAULT 0           ← 预警阈值
├── create_time     DATETIME DEFAULT NOW()
├── update_time     DATETIME DEFAULT NOW() ON UPDATE
└── deleted         TINYINT DEFAULT 0       ← 逻辑删除
```

### 核心公式

```
可用库存 = current_stock - lock_stock

库存变动规则:
  入库:     current_stock += N
  下单锁:   lock_stock    += N
  支付成功: current_stock -= N, lock_stock -= N
  取消订单: lock_stock    -= N
  退款退货: current_stock += N
```

### 索引

| 索引 | 字段 | 类型 |
|------|------|------|
| PRIMARY | id | 聚簇 |
| uk_drug_id | drug_id | UNIQUE |
| idx_warning | warning_stock | 普通 |

### 测试数据（5 条）

| drug_name | current | lock | available | warning | status |
|-----------|---------|------|-----------|---------|--------|
| 阿莫西林胶囊 | 100 | 0 | 100 | 20 | 正常 |
| 硝苯地平控释片 | 50 | 0 | 50 | 10 | 正常 |
| 布洛芬缓释胶囊 | 80 | 0 | 80 | 15 | 正常 |
| 维生素C片 | 200 | 0 | 200 | 30 | 正常 |
| 感冒清热颗粒 | 60 | 0 | 60 | 10 | 正常 |

### stock.warning_stock 与 drug_info.stock_warning 关系

```
drug_info.stock_warning  → 药品模板默认预警值
stock.warning_stock      → 库存实际预警阈值（独立覆盖）

规则: stock.warning_stock = 0 → 继承 drug_info.stock_warning
      stock.warning_stock > 0 → 以 stock 值为准
```

### Phase 2.2 Controller 层

**新增文件（3 个）**

| 文件 | 说明 |
|------|------|
| `controller/DrugInfoController.java` | 5 个 REST 接口 |
| `config/MybatisPlusConfig.java` | 分页拦截器（修复 total=0） |
| `config/MyMetaObjectHandler.java` | create_time/update_time 自动填充 |

**修改文件（2 个）**

| 文件 | 修改 |
|------|------|
| `DrugInfoMapper.java` | 新增 selectMaxDrugCode（原生 SQL，绕过 @TableLogic 查全量编码） |
| `DrugInfoServiceImpl.java` | 修复编码生成（查全量）、修复拼音更新 Bug、修复分页 total |

### API 测试结果

```
✅ GET  /drug/page                    → total=6, pages=1, 6 records
✅ GET  /drug/page?keyword=amxl       → total=1, 阿莫西林胶囊
✅ GET  /drug/page?rxFlag=1           → total=3, Rx only
✅ GET  /drug/page?categoryId=3       → total=2, 抗生素类
✅ GET  /drug/1                       → code=200, categoryName=抗生素类
✅ POST /drug                         → code=200, drugCode=D202605250006
✅ PUT  /drug/7                       → name changed, pinyin updated
✅ DELETE /drug/6                     → code=200, 删除成功
✅ DELETE /drug/999                   → code=400, 药品不存在
```

### 分页返回结构

```json
{
  "code": 200,
  "data": {
    "records": [
      {
        "id": 1,
        "drugCode": "D202605250001",
        "drugName": "阿莫西林胶囊",
        "categoryName": "抗生素类",  ← 关联查询，非 category_id
        "rxFlag": 1,
        "price": 12.50,
        "status": 1,
        "createTime": "2026-05-25T10:38:35"
      }
    ],
    "total": 6,
    "size": 20,
    "current": 1,
    "pages": 1
  }
}
```

### 已修复的 3 个 Bug

| Bug | 原因 | 修复 |
|-----|------|------|
| create_time NULL | 缺少 MetaObjectHandler | `MyMetaObjectHandler.insertFill()` |
| total 始终为 0 | 缺少 PaginationInnerInterceptor | `MybatisPlusConfig` |
| drug_code 重复 | @TableLogic 过滤导致 MAX 漏算已删除编码 | `selectMaxDrugCode` 原生 SQL |

| 文件 | 行数 | 说明 |
|------|------|------|
| `dto/DrugSaveDTO.java` | 42 | @Valid 校验，覆盖全部必填字段 |
| `dto/DrugPageDTO.java` | 13 | 分页参数: page/size/keyword/categoryId/rxFlag/status |
| `vo/DrugVO.java` | 26 | 响应体，含 categoryName（非 category_id） |
| `service/DrugInfoService.java` | 16 | 接口: page / getById / save / update / delete |
| `service/impl/DrugInfoServiceImpl.java` | 195 | 编码生成 + 拼音生成 + 分页 + 逻辑删除 |

### 核心业务逻辑

```
drug_code 生成:  D + yyyyMMdd + 4位流水号  →  D202605250006
pinyin_code:    阿莫西林胶囊 → Hutool → AMXLJN (异常时 null)
分页查询:       keyword 同时匹配 drug_name 和 pinyin_code (OR)
逻辑删除:       @TableLogic, 删除前留 stock 校验 TODO
分类名映射:     loadCategoryMap() 缓存全部分类, VO 返回 categoryName
```
