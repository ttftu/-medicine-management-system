# 药品管理系统 — API 接口文档

> **Base URL**：`http://localhost:8080`  
> **端口**：`8080`  
> **认证方式**：Bearer Token（JWT，HS384 签名，有效期 2 小时）  
> **请求头**：`Authorization: Bearer <token>`  
> **请求格式**：`Content-Type: application/json`（GET 请求使用 Query String）  
> **统一响应格式**：`{"code": 200, "msg": "success", "data": {}}`  
> **Swagger 文档**：`http://localhost:8080/doc.html`（Knife4j）  
> **OpenAPI 规范**：`http://localhost:8080/v3/api-docs`（SpringDoc OpenAPI 3）  
> **文档版本**：V2.0 | **生成依据**：实际代码（8 个 Controller，17 个 DTO，8 个 VO） | **更新日期**：2026-05-29

---

## 目录

- [1. 通用说明](#1-通用说明)
- [2. 认证模块 — `/auth`（3 个接口）](#2-认证模块--auth)
- [3. 药品分类模块 — `/category`（4 个接口）](#3-药品分类模块--category)
- [4. 药品信息模块 — `/drug`（5 个接口）](#4-药品信息模块--drug)
- [5. 库存模块 — `/stock`（4 个接口）](#5-库存模块--stock)
- [6. 库存流水记录模块 — `/stock-record`（3 个接口）](#6-库存流水记录模块--stock-record)
- [7. 采购订单模块 — `/purchase/order`（5 个接口）](#7-采购订单模块--purchaseorder)
- [8. 销售订单模块 — `/sale/order`（5 个接口）](#8-销售订单模块--saleorder)
- [9. 处方模块 — `/prescription`（3 个接口）](#9-处方模块--prescription)
- [10. 错误码汇总](#10-错误码汇总)

---

## 1. 通用说明

### 1.1 统一响应格式 `R<T>`

所有接口返回统一的 JSON 结构（位于 `com.drug.common.result.R`）：

```json
{
  "code": 200,
  "msg": "success",
  "data": {}
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `code` | `int` | 状态码。`200` = 成功，`400` = 参数校验失败 / 业务异常，`401` = 未登录 / Token 无效，`500` = 系统异常 |
| `msg` | `string` | 提示信息 |
| `data` | `T`（泛型） | 业务数据，类型因接口而异 |

### 1.2 分页响应格式

分页接口的 `data` 字段为 MyBatis Plus `IPage<T>` 结构：

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "records": [],
    "total": 100,
    "size": 20,
    "current": 1,
    "pages": 5
  }
}
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `records` | `array` | 当前页数据列表 |
| `total` | `long` | 总记录数 |
| `size` | `long` | 每页条数 |
| `current` | `long` | 当前页码 |
| `pages` | `long` | 总页数 |

### 1.3 认证说明

- 除 `/auth/login` 和 Swagger 资源外，所有接口需携带 JWT Token
- Token 有效期 **2 小时**（HS384 算法）
- Token 过期需重新调用登录接口获取
- **JWT 过滤器放行路径**（`JwtAuthFilter.java:18`）：`/auth/login`、`/doc.html`、`/swagger`、`/v3/api-docs`、`/webjars`

### 1.4 通用约定

- **日期格式**：所有时间字段使用 ISO 8601 格式（`yyyy-MM-ddTHH:mm:ss`）
- **金额字段**：所有金额使用 `BigDecimal` 类型，JSON 中表现为数字（如 `12.50`）
- **逻辑删除**：药品等核心数据使用 MyBatis Plus 逻辑删除（`deleted=1`），物理数据不会从数据库移除
- **Swagger UI**：开发环境可通过 `http://localhost:8080/doc.html` 访问 Knife4j 可视化 API 文档

---

## 2. 认证模块 — `/auth`

### 2.1 登录

```
POST /auth/login
```

> **无需认证**（JWT 过滤器放行）

**请求体（`LoginDTO`）:**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `username` | `string` | 是 | 用户名 |
| `password` | `string` | 是 | 密码（明文传输，服务端 BCrypt 校验） |

**请求示例:**

```json
{
  "username": "admin",
  "password": "123456"
}
```

**返回 `data` 结构（`LoginResultVO`）:**

| 字段 | 类型 | 说明 |
|------|------|------|
| `token` | `string` | JWT Token，后续请求放入 `Authorization` 头 |
| `username` | `string` | 用户名 |
| `realName` | `string` | 真实姓名 |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "token": "eyJhbGciOiJIUzM4NCJ9...",
    "username": "admin",
    "realName": "系统管理员"
  }
}
```

---

### 2.2 获取当前用户信息

```
GET /auth/info
```

**请求头：** `Authorization: Bearer <token>`

**返回 `data` 结构（`UserInfoVO`）:**

| 字段 | 类型 | 说明 |
|------|------|------|
| `userId` | `long` | 用户 ID |
| `username` | `string` | 用户名 |
| `realName` | `string` | 真实姓名 |
| `phone` | `string` | 手机号 |
| `avatar` | `string` | 头像地址 |
| `menus` | `array<SysMenu>` | 用户菜单/权限列表（type: 0=目录 / 1=菜单 / 2=按钮） |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "userId": 1,
    "username": "admin",
    "realName": "系统管理员",
    "phone": "13800138000",
    "avatar": null,
    "menus": [
      {
        "id": 100,
        "parentId": 0,
        "name": "系统管理",
        "type": 0,
        "path": "/system",
        "icon": "Setting",
        "sortOrder": 1
      }
    ]
  }
}
```

---

### 2.3 退出登录

```
POST /auth/logout
```

**请求头：** `Authorization: Bearer <token>`

**请求体：** 无

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": "退出成功"
}
```

> **注意：** 当前后端退出为无状态操作（JWT 无法主动失效），前端需自行清除本地 Token。

---

## 3. 药品分类模块 — `/category`

### 3.1 获取分类树

```
GET /category/tree
```

**请求参数：** 无

**返回 `data` 结构（`List<CategoryVO>`）:**

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 分类 ID |
| `name` | `string` | 分类名称 |
| `parentId` | `long` | 父分类 ID（0 表示根分类） |
| `level` | `int` | 层级（1=一级，2=二级，...） |
| `sortOrder` | `int` | 排序序号 |
| `status` | `int` | 状态（1=启用，0=停用） |
| `createTime` | `string` | 创建时间 |
| `children` | `array<CategoryVO>` | 子分类列表（递归嵌套） |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": [
    {
      "id": 1,
      "name": "西药",
      "parentId": 0,
      "level": 1,
      "sortOrder": 1,
      "status": 1,
      "createTime": "2025-01-01T00:00:00",
      "children": [
        {
          "id": 3,
          "name": "抗生素类",
          "parentId": 1,
          "level": 2,
          "sortOrder": 1,
          "status": 1,
          "createTime": "2025-01-01T00:00:00",
          "children": []
        }
      ]
    }
  ]
}
```

> **备注：** 返回嵌套树结构，前端可直接渲染 `<el-tree>`。`level` 由后端根据 `parentId` 自动计算。

---

### 3.2 新增分类

```
POST /category
```

**请求体（`CategorySaveDTO`）:**

| 字段 | 类型 | 必填 | 校验规则 | 说明 |
|------|------|------|------|------|
| `name` | `string` | 是 | `@NotBlank` — 分类名称不能为空 | 分类名称 |
| `parentId` | `long` | 是 | `@NotNull` — 父分类ID不能为空 | 父分类 ID（0 表示顶级分类） |
| `sortOrder` | `int` | 否 | — | 排序序号 |

**请求示例:**

```json
{
  "name": "抗生素类",
  "parentId": 1,
  "sortOrder": 1
}
```

**返回 `data` 结构：** `CategoryVO`（新建的分类对象，字段同 [3.1](#31-获取分类树)，不含 `children`）

---

### 3.3 修改分类

```
PUT /category/{id}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 分类 ID |

**请求体：** 同 `CategorySaveDTO`，参见 [3.2](#32-新增分类)

**返回 `data` 结构：** `CategoryVO`

> **备注：** 修改 `parentId` 时会检测循环引用，防止把分类挂到自己或子分类下。

---

### 3.4 删除分类

```
DELETE /category/{id}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 分类 ID |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": "删除成功"
}
```

> **备注：** 逻辑删除（`deleted=1`）。有子分类或有药品引用的分类不可删除。

---

## 4. 药品信息模块 — `/drug`

### 4.1 药品分页查询

```
GET /drug/page
```

**Query 参数（`DrugPageDTO`）:**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|------|------|
| `page` | `int` | 否 | `1` | 页码 |
| `size` | `int` | 否 | `20` | 每页条数 |
| `keyword` | `string` | 否 | — | 搜索关键词（模糊匹配药品名称/拼音码） |
| `categoryId` | `long` | 否 | — | 分类 ID 筛选 |
| `rxFlag` | `int` | 否 | — | 药品类型（`0`=OTC，`1`=Rx 处方药） |
| `status` | `int` | 否 | — | 状态（`1`=启用，`0`=停用） |

**请求示例:**

```
GET /drug/page?page=1&size=10&keyword=阿莫西林&rxFlag=1
```

**返回 `data` 结构：** 分页 `IPage<DrugVO>`

`records` 中每条 `DrugVO` 字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 药品 ID |
| `drugCode` | `string` | 药品编码（系统自动生成：D + yyyyMMdd + 4位流水号） |
| `drugName` | `string` | 药品商品名 |
| `genericName` | `string` | 通用名 |
| `pinyinCode` | `string` | 拼音助记码（自动生成，大写） |
| `categoryId` | `long` | 分类 ID |
| `categoryName` | `string` | 分类名称 |
| `rxFlag` | `int` | 药品类型（`0`=OTC，`1`=Rx 处方药） |
| `specification` | `string` | 规格（如 "0.25g×24粒"） |
| `manufacturer` | `string` | 生产企业 |
| `approvalNum` | `string` | 批准文号（如 "国药准字H20001234"） |
| `unit` | `string` | 单位（如 "盒"、"瓶"） |
| `price` | `decimal` | 零售价 |
| `stockWarning` | `int` | 库存预警阈值 |
| `status` | `int` | 状态（`1`=启用，`0`=停用） |
| `remark` | `string` | 备注 |
| `createTime` | `string` | 创建时间 |
| `updateTime` | `string` | 更新时间 |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "records": [
      {
        "id": 1,
        "drugCode": "D202605250001",
        "drugName": "阿莫西林胶囊",
        "genericName": "阿莫西林",
        "pinyinCode": "AMXLJN",
        "categoryId": 3,
        "categoryName": "抗生素类",
        "rxFlag": 1,
        "specification": "0.25g×24粒",
        "manufacturer": "华北制药股份有限公司",
        "approvalNum": "国药准字H20210501",
        "unit": "盒",
        "price": 12.50,
        "stockWarning": 20,
        "status": 1,
        "remark": null,
        "createTime": "2026-05-25T09:43:26",
        "updateTime": "2026-05-25T09:43:26"
      }
    ],
    "total": 6,
    "size": 20,
    "current": 1,
    "pages": 1
  }
}
```

> **备注：** `keyword` 同时搜索 `drug_name` 和 `pinyin_code`（自动转大写），支持拼音首字母搜索。

---

### 4.2 药品详情

```
GET /drug/{id}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 药品 ID |

**返回 `data` 结构：** `DrugVO`（字段同 [4.1](#41-药品分页查询)）

---

### 4.3 新增药品

```
POST /drug
```

**请求体（`DrugSaveDTO`）:**

| 字段 | 类型 | 必填 | 校验规则 | 说明 |
|------|------|------|------|------|
| `drugName` | `string` | 是 | `@NotBlank` — 药品名称不能为空 | 药品商品名 |
| `genericName` | `string` | 否 | — | 通用名 |
| `categoryId` | `long` | 是 | `@NotNull` — 分类不能为空 | 分类 ID |
| `rxFlag` | `int` | 是 | `@NotNull` — 请选择药品类型 | `0`=OTC，`1`=Rx 处方药 |
| `specification` | `string` | 是 | `@NotBlank` — 规格不能为空 | 规格 |
| `manufacturer` | `string` | 是 | `@NotBlank` — 生产企业不能为空 | 生产企业 |
| `approvalNum` | `string` | 是 | `@NotBlank` — 批准文号不能为空 | 批准文号 |
| `unit` | `string` | 是 | `@NotBlank` — 单位不能为空 | 单位 |
| `price` | `decimal` | 是 | `@NotNull` — 零售价不能为空 | 零售价 |
| `stockWarning` | `int` | 否 | — | 库存预警阈值 |
| `status` | `int` | 否 | — | 状态（`1`=启用，`0`=停用） |
| `remark` | `string` | 否 | — | 备注 |

**请求示例:**

```json
{
  "drugName": "阿莫西林胶囊",
  "genericName": "阿莫西林",
  "categoryId": 3,
  "rxFlag": 1,
  "specification": "0.25g×24粒",
  "manufacturer": "华北制药股份有限公司",
  "approvalNum": "国药准字H20210501",
  "unit": "盒",
  "price": 12.50,
  "stockWarning": 20,
  "status": 1
}
```

**返回 `data` 结构：** `DrugVO`（字段同 [4.1](#41-药品分页查询)）

> **备注：** `drugCode` 自动生成，`pinyinCode` 由 Hutool `PinyinUtil` 自动生成。

---

### 4.4 修改药品

```
PUT /drug/{id}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 药品 ID |

**请求体：** 同 `DrugSaveDTO`，参见 [4.3](#43-新增药品)

**返回 `data` 结构：** `DrugVO`

> **备注：** 药品名变更时自动重新生成 `pinyinCode`。

---

### 4.5 删除药品

```
DELETE /drug/{id}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 药品 ID |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": "删除成功"
}
```

> **备注：** 逻辑删除（`deleted=1`）。MyBatis Plus 自动处理，查询时自动过滤。

---

## 5. 库存模块 — `/stock`

### 5.1 库存分页查询

```
GET /stock/page
```

**Query 参数（`StockPageDTO`）:**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|------|------|
| `page` | `int` | 否 | `1` | 页码 |
| `size` | `int` | 否 | `20` | 每页条数 |
| `keyword` | `string` | 否 | — | 搜索关键词（药品名称/编码） |
| `categoryId` | `long` | 否 | — | 分类 ID 筛选 |
| `warnLevel` | `int` | 否 | — | 预警筛选（`null`=全部，`1`=低库存，`2`=缺货） |

**请求示例:**

```
GET /stock/page?page=1&size=20&warnLevel=1
```

**返回 `data` 结构：** 分页 `IPage<StockVO>`

`records` 中每条 `StockVO` 字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 库存记录 ID |
| `drugId` | `long` | 药品 ID |
| `drugName` | `string` | 药品名称 |
| `drugCode` | `string` | 药品编码 |
| `categoryId` | `long` | 分类 ID |
| `categoryName` | `string` | 分类名称 |
| `unit` | `string` | 单位 |
| `currentStock` | `int` | 当前库存数量 |
| `lockStock` | `int` | 锁定库存（已下单未出库） |
| `available` | `int` | 可用库存（= `currentStock` − `lockStock`，动态计算） |
| `warningStock` | `int` | 预警阈值 |
| `rxFlag` | `int` | 药品类型（`0`=OTC，`1`=Rx） |
| `createTime` | `string` | 创建时间 |
| `updateTime` | `string` | 更新时间 |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "records": [
      {
        "id": 1,
        "drugId": 2,
        "drugName": "硝苯地平控释片",
        "drugCode": "D202605250002",
        "categoryId": 4,
        "categoryName": "心脑血管类",
        "unit": "盒",
        "currentStock": 50,
        "lockStock": 0,
        "available": 50,
        "warningStock": 10,
        "rxFlag": 1,
        "createTime": "2026-05-25T00:00:00",
        "updateTime": "2026-05-25T00:00:00"
      }
    ],
    "total": 5,
    "size": 20,
    "current": 1,
    "pages": 1
  }
}
```

> **备注：** `available = currentStock - lockStock`（动态计算），默认按 `currentStock ASC` 排序（库存少的在前）。

---

### 5.2 库存详情

```
GET /stock/{id}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 库存记录 ID |

**返回 `data` 结构：** `StockVO`（字段同 [5.1](#51-库存分页查询)）

---

### 5.3 库存调整

```
PUT /stock/{id}/adjust
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 库存记录 ID |

**请求体（`StockAdjustDTO`）:**

| 字段 | 类型 | 必填 | 校验规则 | 说明 |
|------|------|------|------|------|
| `qty` | `int` | 是 | `@NotNull` — 调整数量不能为空 | 调整数量（正数=入库增加，负数=出库减少） |
| `remark` | `string` | 是 | `@NotBlank` — 调整原因不能为空 | 调整原因 |

**请求示例:**

```json
{
  "qty": 50,
  "remark": "采购入库"
}
```

**返回 `data` 结构：** `StockVO`（调整后的库存信息）

> **备注：** 调整后 `currentStock < 0` 时抛异常。库存调整会自动产生一条 `StockRecord`（库存流水记录）。

---

### 5.4 库存预警分页

```
GET /stock/warning
```

**Query 参数：** 同 `StockPageDTO`，参见 [5.1](#51-库存分页查询)

**返回 `data` 结构：** 分页 `IPage<StockVO>`（字段同 [5.1](#51-库存分页查询)）

> **备注：** 返回 `currentStock <= warningStock` 的库存记录。

---

## 6. 库存流水记录模块 — `/stock-record`

### 6.1 库存流水分页查询

```
GET /stock-record/page
```

**Query 参数（`StockRecordPageDTO`）:**

| 参数 | 类型 | 必填 | 默认值 | 说明 |
|------|------|------|------|------|
| `page` | `int` | 否 | `1` | 页码 |
| `size` | `int` | 否 | `20` | 每页条数 |
| `drugId` | `long` | 否 | — | 药品 ID 筛选 |
| `stockId` | `long` | 否 | — | 库存记录 ID 筛选 |
| `changeType` | `string` | 否 | — | 变更类型筛选 |
| `startTime` | `string` | 否 | — | 开始时间（ISO 8601） |
| `endTime` | `string` | 否 | — | 结束时间（ISO 8601） |

**请求示例:**

```
GET /stock-record/page?page=1&size=20&drugId=5&changeType=IN
```

**返回 `data` 结构：** 分页 `IPage<StockRecordVO>`

`records` 中每条 `StockRecordVO` 字段：

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 流水 ID |
| `stockId` | `long` | 库存记录 ID |
| `drugId` | `long` | 药品 ID |
| `drugName` | `string` | 药品名称 |
| `changeType` | `string` | 变更类型（`MANUAL_IN`/`MANUAL_OUT`/`PURCHASE_IN`/`SALE_OUT`/`ADJUST`） |
| `beforeStock` | `int` | 变更前库存 |
| `changeQty` | `int` | 变更数量（正数=入库，负数=出库） |
| `afterStock` | `int` | 变更后库存 |
| `remark` | `string` | 备注/原因 |
| `operatorId` | `long` | 操作人 ID |
| `operatorName` | `string` | 操作人姓名 |
| `createTime` | `string` | 操作时间 |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "records": [
      {
        "id": 1,
        "stockId": 1,
        "drugId": 1,
        "drugName": "阿莫西林胶囊",
        "changeType": "MANUAL_IN",
        "beforeStock": 0,
        "changeQty": 100,
        "afterStock": 100,
        "remark": "初始库存录入",
        "operatorId": 1,
        "operatorName": "系统管理员",
        "createTime": "2026-05-25T13:17:49"
      }
    ],
    "total": 5,
    "size": 20,
    "current": 1,
    "pages": 1
  }
}
```

> **备注：** 只读接口，不提供新增/修改/删除。默认按 `create_time DESC` 排序。

---

### 6.2 按药品查询库存流水

```
GET /stock-record/drug/{drugId}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `drugId` | `long` | 药品 ID |

**返回 `data` 结构：** 分页 `IPage<StockRecordVO>`（字段同 [6.1](#61-库存流水分页查询)）

> **备注：** 内部复用 `StockRecordPageDTO`，仅设置 `drugId`，其他筛选条件使用默认值（`page=1, size=20`）。

---

### 6.3 按库存记录查询库存流水

```
GET /stock-record/stock/{stockId}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `stockId` | `long` | 库存记录 ID |

**返回 `data` 结构：** 分页 `IPage<StockRecordVO>`（字段同 [6.1](#61-库存流水分页查询)）

---

### 6.4 changeType 枚举

| 枚举值 | changeQty 符号 | 说明 |
|--------|---------------|------|
| `MANUAL_IN` | +N | 手动入库 |
| `MANUAL_OUT` | −N | 手动出库 |
| `PURCHASE_IN` | +N | 采购入库（采购单审核通过触发） |
| `SALE_OUT` | −N | 销售出库（销售单支付触发） |
| `ADJUST` | ±N | 盘点调整 |

---

## 7. 采购订单模块 — `/purchase/order`

### 7.1 创建采购单

```
POST /purchase/order
```

**请求体（`PurchaseOrderSaveDTO`）:**

| 字段 | 类型 | 必填 | 校验规则 | 说明 |
|------|------|------|------|------|
| `supplier` | `string` | 是 | `@NotBlank` — 供应商名称不能为空 | 供应商名称 |
| `remark` | `string` | 否 | — | 备注 |
| `items` | `array<PurchaseOrderItemDTO>` | 是 | `@NotEmpty` — 采购明细不能为空 | 采购明细列表 |

**`PurchaseOrderItemDTO` 子字段:**

| 字段 | 类型 | 必填 | 校验规则 | 说明 |
|------|------|------|------|------|
| `drugId` | `long` | 是 | `@NotNull` — 药品ID不能为空 | 药品 ID |
| `quantity` | `int` | 是 | `@Min(1)` — 采购数量至少为1 | 采购数量 |
| `unitPrice` | `decimal` | 是 | `@NotNull` `@DecimalMin("0.01")` — 采购单价必须大于0 | 采购单价 |

**请求示例:**

```json
{
  "supplier": "九州通医药有限公司",
  "remark": "月度常规补货",
  "items": [
    {
      "drugId": 1,
      "quantity": 200,
      "unitPrice": 8.50
    },
    {
      "drugId": 3,
      "quantity": 300,
      "unitPrice": 12.00
    }
  ]
}
```

**返回 `data` 结构（`PurchaseOrderVO`）:**

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 采购单 ID |
| `orderNo` | `string` | 采购单号（系统自动生成：PO + 日期 + 流水号） |
| `supplier` | `string` | 供应商名称 |
| `status` | `string` | 状态（`PENDING`=待审核，`APPROVED`=已通过，`REJECTED`=已驳回） |
| `totalAmount` | `decimal` | 总金额（∑ quantity × unitPrice） |
| `remark` | `string` | 备注 |
| `operatorId` | `long` | 操作人 ID |
| `operatorName` | `string` | 操作人姓名 |
| `createTime` | `string` | 创建时间 |
| `updateTime` | `string` | 更新时间 |
| `items` | `array<PurchaseOrderItemVO>` | 明细列表 |

**`PurchaseOrderItemVO` 子字段:**

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 明细 ID |
| `orderId` | `long` | 采购单 ID |
| `drugId` | `long` | 药品 ID |
| `drugName` | `string` | 药品名称 |
| `quantity` | `int` | 采购数量 |
| `unitPrice` | `decimal` | 采购单价 |
| `totalPrice` | `decimal` | 小计（= `quantity × unitPrice`） |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "id": 2,
    "orderNo": "PO202605260002",
    "supplier": "九州通医药有限公司",
    "status": "PENDING",
    "totalAmount": 5300.00,
    "remark": "月度常规补货",
    "operatorId": 1,
    "operatorName": "admin",
    "createTime": "2026-05-26T10:14:01",
    "updateTime": "2026-05-26T10:14:01",
    "items": [
      {
        "id": 3,
        "orderId": 2,
        "drugId": 1,
        "drugName": "阿莫西林胶囊",
        "quantity": 200,
        "unitPrice": 8.50,
        "totalPrice": 1700.00
      },
      {
        "id": 4,
        "orderId": 2,
        "drugId": 3,
        "drugName": "布洛芬缓释胶囊",
        "quantity": 300,
        "unitPrice": 12.00,
        "totalPrice": 3600.00
      }
    ]
  }
}
```

> **备注：** 创建时 status 初始为 `PENDING`。此时不触发入库。操作人从 JWT Token 自动提取。

---

### 7.2 采购单分页查询

```
GET /purchase/order/page
```

**Query 参数（`PurchaseOrderPageDTO`）:**

| 参数 | 类型 | 必填 | 默认值 | 校验 | 说明 |
|------|------|------|------|------|------|
| `page` | `int` | 否 | `1` | `@Min(1)` | 页码 |
| `size` | `int` | 否 | `20` | `@Min(1)` `@Max(100)` | 每页条数（最多 100） |
| `orderNo` | `string` | 否 | — | — | 采购单号模糊搜索 |
| `supplier` | `string` | 否 | — | — | 供应商名称模糊搜索 |
| `status` | `string` | 否 | — | — | 状态筛选（`PENDING`/`APPROVED`/`REJECTED`） |
| `startTime` | `string` | 否 | — | — | 创建时间范围-起始 |
| `endTime` | `string` | 否 | — | — | 创建时间范围-结束 |

**请求示例:**

```
GET /purchase/order/page?page=1&size=20&status=PENDING&supplier=九州通
```

**返回 `data` 结构：** 分页 `IPage<PurchaseOrderVO>`

> **备注：** 列表不填充 `items`（性能考虑），默认 `create_time DESC`。

---

### 7.3 采购单详情

```
GET /purchase/order/{id}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 采购单 ID |

**返回 `data` 结构：** `PurchaseOrderVO`（含完整 `items` 明细列表，字段同 [7.1](#71-创建采购单)）

---

### 7.4 审核通过（触发入库）

```
PUT /purchase/order/{id}/approve
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 采购单 ID |

**请求体：** 无

**前置条件：** status 必须为 `PENDING`

**返回 `data` 结构：** `PurchaseOrderVO`（状态变更为 `APPROVED`）

> **备注：** 审核通过后自动执行以下操作（同一事务）：
> 1. 遍历明细 → `stock.currentStock += item.quantity`
> 2. 写入 `stock_record`（`changeType = PURCHASE_IN`）
> 3. 更新 `purchase_order.status = APPROVED`

---

### 7.5 驳回采购单

```
PUT /purchase/order/{id}/reject
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 采购单 ID |

**请求体：** 无

**前置条件：** status 必须为 `PENDING`

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": "驳回成功"
}
```

> **备注：** 驳回不改库存、不写流水，仅更新 `status = REJECTED`。

---

### 7.6 采购单状态流转

```
PENDING ──→ APPROVED（审核通过，触发入库 + PURCHASE_IN 流水）
   │
   └──────→ REJECTED（驳回，不改库存）
```

---

## 8. 销售订单模块 — `/sale/order`

### 8.1 创建销售单

```
POST /sale/order
```

**请求体（`SaleOrderSaveDTO`）:**

| 字段 | 类型 | 必填 | 校验规则 | 说明 |
|------|------|------|------|------|
| `customerName` | `string` | 是 | `@NotBlank` — 顾客姓名不能为空 | 顾客姓名 |
| `remark` | `string` | 否 | — | 备注 |
| `items` | `array<SaleOrderItemDTO>` | 是 | `@NotEmpty` — 订单明细不能为空 | 订单明细列表 |

**`SaleOrderItemDTO` 子字段:**

| 字段 | 类型 | 必填 | 校验规则 | 说明 |
|------|------|------|------|------|
| `drugId` | `long` | 是 | `@NotNull` — 药品ID不能为空 | 药品 ID |
| `quantity` | `int` | 是 | `@Min(1)` — 数量至少为1 | 销售数量 |
| `unitPrice` | `decimal` | 是 | `@NotNull` `@DecimalMin("0.01")` — 单价必须大于0 | 销售单价 |

**请求示例:**

```json
{
  "customerName": "王女士",
  "remark": "门店零售",
  "items": [
    {
      "drugId": 1,
      "quantity": 2,
      "unitPrice": 12.50
    },
    {
      "drugId": 4,
      "quantity": 3,
      "unitPrice": 9.80
    }
  ]
}
```

**返回 `data` 结构（`SaleOrderVO`）:**

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 销售单 ID |
| `orderNo` | `string` | 销售单号（系统自动生成：SO + 日期 + 流水号） |
| `customerName` | `string` | 顾客姓名 |
| `status` | `string` | 状态（`PENDING`=待付款，`PAID`=已付款，`CANCELLED`=已取消） |
| `totalAmount` | `decimal` | 总金额 |
| `remark` | `string` | 备注 |
| `operatorId` | `long` | 操作人 ID |
| `operatorName` | `string` | 操作人姓名 |
| `createTime` | `string` | 创建时间 |
| `updateTime` | `string` | 更新时间 |
| `items` | `array<SaleOrderItemVO>` | 明细列表 |
| `prescription` | `PrescriptionVO` / `null` | 关联处方（详情时若有则填充） |

**`SaleOrderItemVO` 子字段:**

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 明细 ID |
| `orderId` | `long` | 销售单 ID |
| `drugId` | `long` | 药品 ID |
| `drugName` | `string` | 药品名称 |
| `quantity` | `int` | 销售数量 |
| `unitPrice` | `decimal` | 销售单价 |
| `totalPrice` | `decimal` | 小计（= `quantity × unitPrice`） |
| `rxFlag` | `int` | 药品类型（`0`=OTC，`1`=Rx），从 `drug_info` 冗余快照 |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "id": 3,
    "orderNo": "SO202605260003",
    "customerName": "王女士",
    "status": "PENDING",
    "totalAmount": 54.40,
    "remark": "门店零售",
    "operatorId": 1,
    "operatorName": "admin",
    "createTime": "2026-05-26T10:14:01",
    "updateTime": "2026-05-26T10:14:01",
    "items": [
      {
        "id": 5,
        "orderId": 3,
        "drugId": 1,
        "drugName": "阿莫西林胶囊",
        "quantity": 2,
        "unitPrice": 12.50,
        "totalPrice": 25.00,
        "rxFlag": 1
      },
      {
        "id": 6,
        "orderId": 3,
        "drugId": 4,
        "drugName": "维生素C片",
        "quantity": 3,
        "unitPrice": 9.80,
        "totalPrice": 29.40,
        "rxFlag": 0
      }
    ],
    "prescription": null
  }
}
```

> **备注：** `orderNo` 自动生成，`rxFlag` 从 `drug_info` 冗余快照。**创建时仅生成订单，不扣库存。**

---

### 8.2 销售单分页查询

```
GET /sale/order/page
```

**Query 参数（`SaleOrderPageDTO`）:**

| 参数 | 类型 | 必填 | 默认值 | 校验 | 说明 |
|------|------|------|------|------|------|
| `page` | `int` | 否 | `1` | `@Min(1)` | 页码 |
| `size` | `int` | 否 | `20` | `@Min(1)` `@Max(100)` | 每页条数（最多 100） |
| `orderNo` | `string` | 否 | — | — | 订单号模糊搜索 |
| `customerName` | `string` | 否 | — | — | 顾客姓名模糊搜索 |
| `status` | `string` | 否 | — | — | 状态筛选（`PENDING`/`PAID`/`CANCELLED`） |
| `startTime` | `string` | 否 | — | — | 创建时间范围-起始 |
| `endTime` | `string` | 否 | — | — | 创建时间范围-结束 |

**请求示例:**

```
GET /sale/order/page?page=1&size=20&status=PAID&startTime=2025-06-01T00:00:00
```

**返回 `data` 结构：** 分页 `IPage<SaleOrderVO>`

> **备注：** 列表不填充 `items` 和 `prescription`（性能考虑），默认 `create_time DESC`。

---

### 8.3 销售单详情

```
GET /sale/order/{id}
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 销售单 ID |

**返回 `data` 结构：** `SaleOrderVO`（含完整 `items` 明细列表 + 关联 `prescription` 信息，字段同 [8.1](#81-创建销售单)）

---

### 8.4 收款（触发扣库存）

```
PUT /sale/order/{id}/pay
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 销售单 ID |

**请求体：** 无

**前置条件：**
- status 必须为 `PENDING`
- 含 Rx 药品的明细必须有 `APPROVED` 状态的处方

**返回 `data` 结构：** `SaleOrderVO`（状态变更为 `PAID`）

> **备注：** 收款成功后自动执行以下操作（同一事务）：
> 1. 遍历明细 → `stock.currentStock -= item.quantity`
> 2. 写入 `stock_record`（`changeType = SALE_OUT`，`changeQty` = 负数）
> 3. 更新 `sale_order.status = PAID`

---

### 8.5 取消订单

```
PUT /sale/order/{id}/cancel
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 销售单 ID |

**请求体：** 无

**前置条件：** status 必须为 `PENDING`

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": "取消成功"
}
```

> **备注：** 取消不改库存、不写流水，仅更新 `status = CANCELLED`。

---

### 8.6 销售单状态流转

```
PENDING ──→ PAID（收款，扣库存 + SALE_OUT 流水）
   │
   └──────→ CANCELLED（取消，不改库存）
```

---

## 9. 处方模块 — `/prescription`

### 9.1 提交处方

```
POST /prescription
```

**请求体（`PrescriptionSaveDTO`）:**

| 字段 | 类型 | 必填 | 校验规则 | 说明 |
|------|------|------|------|------|
| `orderId` | `long` | 是 | `@NotNull` — 订单ID不能为空 | 关联销售单 ID |
| `orderItemId` | `long` | 是 | `@NotNull` — 明细ID不能为空 | 关联销售单明细 ID（Rx 药品所在行） |
| `patientName` | `string` | 是 | `@NotBlank` — 患者姓名不能为空 | 患者姓名 |
| `doctorName` | `string` | 是 | `@NotBlank` — 开方医生不能为空 | 开方医生姓名 |
| `hospitalName` | `string` | 是 | `@NotBlank` — 医院名称不能为空 | 医院/诊所名称 |

**请求示例:**

```json
{
  "orderId": 42,
  "orderItemId": 128,
  "patientName": "张三",
  "doctorName": "李医生",
  "hospitalName": "北京市第一人民医院"
}
```

**返回 `data` 结构（`PrescriptionVO`）:**

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 处方 ID |
| `orderId` | `long` | 关联销售单 ID |
| `orderItemId` | `long` | 关联明细 ID |
| `patientName` | `string` | 患者姓名 |
| `doctorName` | `string` | 开方医生 |
| `hospitalName` | `string` | 医院名称 |
| `status` | `string` | 状态（`PENDING`=待审核，`APPROVED`=已通过，`REJECTED`=已驳回） |
| `reviewRemark` | `string` | 审核备注/意见 |
| `reviewerId` | `long` | 审核人 ID |
| `reviewerName` | `string` | 审核人姓名 |
| `reviewTime` | `string` | 审核时间 |
| `createTime` | `string` | 提交时间 |

**成功响应示例:**

```json
{
  "code": 200,
  "msg": "success",
  "data": {
    "id": 1,
    "orderId": 42,
    "orderItemId": 128,
    "patientName": "张三",
    "doctorName": "李医生",
    "hospitalName": "北京市第一人民医院",
    "status": "PENDING",
    "reviewRemark": null,
    "reviewerId": null,
    "reviewerName": null,
    "reviewTime": null,
    "createTime": "2026-05-26T23:36:08"
  }
}
```

> **备注：** 校验项：订单存在、明细存在且 `rxFlag=1`、明细属于该订单、防重复提交。`status` 初始为 `PENDING`。

---

### 9.2 处方审核通过

```
PUT /prescription/{id}/approve
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 处方 ID |

**Query 参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `remark` | `string` | 否 | 审核备注 |

**前置条件：** status 必须为 `PENDING`

**请求示例:**

```
PUT /prescription/1/approve?remark=处方合规，予以通过
```

**返回 `data` 结构：** `PrescriptionVO`（状态变更为 `APPROVED`，含审核人和审核时间）

---

### 9.3 处方审核驳回

```
PUT /prescription/{id}/reject
```

**路径参数：**

| 参数 | 类型 | 说明 |
|------|------|------|
| `id` | `long` | 处方 ID |

**Query 参数：**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `remark` | `string` | 是 | 驳回原因（`@RequestParam`，必填） |

**前置条件：** status 必须为 `PENDING`

**请求示例:**

```
PUT /prescription/1/reject?remark=处方药品与诊断不符，请核实
```

**返回 `data` 结构：** `PrescriptionVO`（状态变更为 `REJECTED`，含审核人和审核时间）

---

### 9.4 处方状态流转

```
PENDING ──→ APPROVED（药师审核通过，允许对应 Rx 药品支付）
   │
   └──────→ REJECTED（驳回，需重新提交处方）
```

---

## 10. 错误码汇总

| code | 说明 | 触发场景 |
|------|------|------|
| `200` | 成功 | 正常返回 |
| `400` | 业务异常 / 参数校验失败 | `BusinessException` 或 `@Valid`/`@Validated` 校验不通过 |
| `401` | 未登录 / Token 无效或已过期 | 缺少 `Authorization` 头或 JWT 校验失败（`JwtAuthFilter`） |
| `500` | 系统繁忙，请稍后重试 | 未捕获的服务器内部错误（`GlobalExceptionHandler`） |

### 常见业务错误消息

| 错误消息 | 触发场景 |
|----------|----------|
| 用户名或密码错误 | 登录账号不存在 / 密码不匹配 |
| 分类名称不能为空 | category.name 未填 |
| 分类不存在 | categoryId 无效 |
| 存在子分类，请先删除子分类 | 删除有子节点的分类 |
| 不能将分类移动到自身或子分类下 | 修改 parentId 时检测到循环引用 |
| 药品不存在 | drugId 无效 |
| 药品名称不能为空 | drug.drugName 未填 |
| 参数校验失败（含具体字段和原因） | `@Valid` 校验不通过 |
| 库存不足，当前库存 X，调整量 Y | adjust 导致负库存 |
| 库存记录不存在 | stockId 无效 |
| 只有待审核状态的采购单才能审核通过 | 重复审核或审核非 PENDING 单 |
| 只有待审核状态的采购单才能驳回 | 驳回非 PENDING 单 |
| 药品「XX」无库存记录，请先初始化库存 | 审核采购单时目标药品无库存 |
| 订单不存在 | orderId 无效 |
| 只有待支付状态的订单才能支付 | 重复支付或支付非 PENDING 单 |
| 只有待支付状态的订单才能取消 | 取消非 PENDING 单 |
| 药品「XX」为处方药，请先完成处方审核 | 含 Rx 药品但处方未 APPROVED |
| 药品「XX」库存不足，当前 X，需要 Y | 支付时库存不够 |
| 处方不存在 | 处方 ID 无效 |
| 该药品为非处方药，无需提交处方 | 对 OTC 药品提交处方 |
| 该药品已提交处方，请勿重复提交 | 重复提交同一明细的处方 |
| 该明细不属于此订单 | orderItemId 与 orderId 不匹配 |
| 只有待审核状态的处方才能审核 | 重复审核或审核非 PENDING 处方 |
| 系统繁忙，请稍后重试 | 未知服务器内部错误 |

---

> **接口总计：** 32 个  
> **Controller 文件：** 8 个（`AuthController`, `DrugCategoryController`, `DrugInfoController`, `StockController`, `StockRecordController`, `PurchaseOrderController`, `SaleOrderController`, `PrescriptionController`）  
> **DTO 文件：** 17 个 | **VO 文件：** 8 个 | **Entity 文件：** 11 个  
> **文档版本：** V2.0 | **生成依据：** 实际代码 | **更新日期：** 2026-05-29
