-- ============================================================
-- 药品管理系统 — 数据库初始化脚本
-- 版本: V1.0
-- 数据库: drug_management (MySQL 8.0)
-- 说明:
--   1. 先创建数据库: CREATE DATABASE drug_management DEFAULT CHARSET utf8mb4;
--   2. 再执行本脚本
--   3. 初始密码 Admin@123 的 BCrypt 哈希需用 Spring Boot 生成:
--      new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder().encode("Admin@123")
--      替换下方 <<BCRYPT_HASH_OF_Admin@123>> 占位符
-- ============================================================

-- ----------------------------
-- 1. 系统用户表
-- ----------------------------
DROP TABLE IF EXISTS sys_user_role;
DROP TABLE IF EXISTS sys_role_menu;
DROP TABLE IF EXISTS sys_user;
DROP TABLE IF EXISTS sys_role;
DROP TABLE IF EXISTS sys_menu;

CREATE TABLE sys_user (
    id           BIGINT       NOT NULL AUTO_INCREMENT COMMENT '用户ID',
    username     VARCHAR(50)  NOT NULL COMMENT '用户名',
    password     VARCHAR(200) NOT NULL COMMENT '密码(BCrypt加密)',
    real_name    VARCHAR(50)  NOT NULL COMMENT '真实姓名',
    phone        VARCHAR(20)  DEFAULT NULL COMMENT '手机号',
    email        VARCHAR(100) DEFAULT NULL COMMENT '邮箱',
    avatar       VARCHAR(200) DEFAULT NULL COMMENT '头像URL',
    status       TINYINT      DEFAULT 1 COMMENT '状态: 1启用 0禁用',
    create_time  DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time  DATETIME     DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    deleted      TINYINT      DEFAULT 0 COMMENT '逻辑删除: 0未删除 1已删除',
    PRIMARY KEY (id),
    UNIQUE KEY uk_username (username),
    KEY idx_phone (phone),
    KEY idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='系统用户表';

-- ----------------------------
-- 2. 角色表
-- ----------------------------
CREATE TABLE sys_role (
    id           BIGINT       NOT NULL AUTO_INCREMENT COMMENT '角色ID',
    role_name    VARCHAR(50)  NOT NULL COMMENT '角色名称',
    role_code    VARCHAR(50)  NOT NULL COMMENT '角色编码',
    description  VARCHAR(200) DEFAULT NULL COMMENT '描述',
    create_time  DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (id),
    UNIQUE KEY uk_role_code (role_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色表';

-- ----------------------------
-- 3. 菜单权限表
-- ----------------------------
CREATE TABLE sys_menu (
    id           BIGINT       NOT NULL AUTO_INCREMENT COMMENT '菜单ID',
    parent_id    BIGINT       DEFAULT 0 COMMENT '父级ID, 0=顶级',
    name         VARCHAR(50)  NOT NULL COMMENT '菜单名称',
    type         TINYINT      NOT NULL COMMENT '类型: 0目录 1菜单 2按钮',
    path         VARCHAR(200) DEFAULT NULL COMMENT '路由路径',
    component    VARCHAR(200) DEFAULT NULL COMMENT '前端组件路径',
    icon         VARCHAR(50)  DEFAULT NULL COMMENT '图标',
    perms        VARCHAR(200) DEFAULT NULL COMMENT '权限标识',
    sort_order   INT          DEFAULT 0 COMMENT '排序号',
    visible      TINYINT      DEFAULT 1 COMMENT '是否可见: 1可见 0隐藏',
    create_time  DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (id),
    KEY idx_parent_id (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='菜单权限表';

-- ----------------------------
-- 4. 用户角色关联表
-- ----------------------------
CREATE TABLE sys_user_role (
    id      BIGINT NOT NULL AUTO_INCREMENT COMMENT '关联ID',
    user_id BIGINT NOT NULL COMMENT '用户ID',
    role_id BIGINT NOT NULL COMMENT '角色ID',
    PRIMARY KEY (id),
    UNIQUE KEY uk_user_role (user_id, role_id),
    KEY idx_role_id (role_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户角色关联表';

-- ----------------------------
-- 5. 角色菜单关联表
-- ----------------------------
CREATE TABLE sys_role_menu (
    id      BIGINT NOT NULL AUTO_INCREMENT COMMENT '关联ID',
    role_id BIGINT NOT NULL COMMENT '角色ID',
    menu_id BIGINT NOT NULL COMMENT '菜单ID',
    PRIMARY KEY (id),
    UNIQUE KEY uk_role_menu (role_id, menu_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='角色菜单关联表';

-- ============================================================
-- 初始数据
-- ============================================================

-- ----------------------------
-- 角色初始化
-- ----------------------------
INSERT INTO sys_role (id, role_name, role_code, description) VALUES
(1, '系统管理员', 'ADMIN',        '拥有全部权限，管理系统配置和用户'),
(2, '采购员',     'PURCHASER',    '药品采购计划、采购订单管理'),
(3, '仓库管理员', 'STOREKEEPER',  '入库验收、出库拣货、库存盘点、效期管理'),
(4, '执业药师',   'PHARMACIST',   '处方审核、用药指导'),
(5, '财务',       'FINANCE',      '收付款管理、对账、发票'),
(6, '店长',       'MANAGER',      '报表查看、经营分析、促销设置');

-- ----------------------------
-- 菜单树初始化
-- root(id=0) → 7个一级目录 → 子菜单+按钮
-- ----------------------------

-- === 一级目录 ===
INSERT INTO sys_menu (id, parent_id, name, type, path, icon, sort_order) VALUES
(100, 0, '系统管理', 0, '/system',   'Setting',     1),
(200, 0, '基础数据', 0, '/base',     'Document',    2),
(300, 0, '库存管理', 0, '/stock',    'Box',         3),
(400, 0, '采购管理', 0, '/purchase', 'ShoppingCart',4),
(500, 0, '销售管理', 0, '/sales',    'Sell',        5),
(600, 0, '财务管理', 0, '/finance',  'Money',       6),
(700, 0, '报表统计', 0, '/report',   'DataLine',    7);

-- === 系统管理 (100) ===
INSERT INTO sys_menu (id, parent_id, name, type, path, component, perms, sort_order) VALUES
(101, 100, '用户管理', 1, 'user',   'system/user/index',   'sys:user:list',   1),
(102, 100, '角色管理', 1, 'role',   'system/role/index',   'sys:role:list',   2),
(103, 100, '菜单管理', 1, 'menu',   'system/menu/index',   'sys:menu:list',   3),
(104, 100, '操作日志', 1, 'log',    'system/log/index',    'sys:log:list',    4);

INSERT INTO sys_menu (id, parent_id, name, type, perms, sort_order) VALUES
-- 用户管理按钮
(111, 101, '新增用户', 2, 'sys:user:add',    1),
(112, 101, '编辑用户', 2, 'sys:user:edit',   2),
(113, 101, '删除用户', 2, 'sys:user:delete', 3),
(114, 101, '重置密码', 2, 'sys:user:resetPwd',4),
-- 角色管理按钮
(121, 102, '新增角色', 2, 'sys:role:add',    1),
(122, 102, '编辑角色', 2, 'sys:role:edit',   2),
(123, 102, '删除角色', 2, 'sys:role:delete', 3),
(124, 102, '分配权限', 2, 'sys:role:assignMenu', 4);

-- === 基础数据 (200) ===
INSERT INTO sys_menu (id, parent_id, name, type, path, component, perms, sort_order) VALUES
(201, 200, '药品分类',   1, 'category',  'base/category/index',  'base:category:list',  1),
(202, 200, '药品信息',   1, 'drug',      'base/drug/index',      'base:drug:list',      2),
(203, 200, '供应商管理', 1, 'supplier',  'base/supplier/index',  'base:supplier:list',  3),
(204, 200, '会员管理',   1, 'customer',  'base/customer/index',  'base:customer:list',  4);

INSERT INTO sys_menu (id, parent_id, name, type, perms, sort_order) VALUES
-- 药品信息按钮
(211, 202, '新增药品', 2, 'base:drug:add',    1),
(212, 202, '编辑药品', 2, 'base:drug:edit',   2),
(213, 202, '删除药品', 2, 'base:drug:delete', 3),
(214, 202, '导出药品', 2, 'base:drug:export', 4),
-- 供应商按钮
(221, 203, '新增供应商', 2, 'base:supplier:add',    1),
(222, 203, '编辑供应商', 2, 'base:supplier:edit',   2),
-- 会员按钮
(231, 204, '查看会员', 2, 'base:customer:view', 1);

-- === 库存管理 (300) ===
INSERT INTO sys_menu (id, parent_id, name, type, path, component, perms, sort_order) VALUES
(301, 300, '库存查询', 1, 'query',   'stock/query/index',   'stock:list',   1),
(302, 300, '入库管理', 1, 'in',      'stock/in/index',      'stock:in',     2),
(303, 300, '出库管理', 1, 'out',     'stock/out/index',     'stock:out',    3),
(304, 300, '库存盘点', 1, 'check',   'stock/check/index',   'stock:check',  4),
(305, 300, '效期预警', 1, 'warning', 'stock/warning/index', 'stock:warning',5);

INSERT INTO sys_menu (id, parent_id, name, type, perms, sort_order) VALUES
(311, 301, '查看库存流水', 2, 'stock:flow:view',  1),
(312, 302, '新增入库',     2, 'stock:in:add',     1),
(313, 303, '新增出库',     2, 'stock:out:add',    1),
(314, 304, '创建盘点',     2, 'stock:check:add',  1),
(315, 304, '审核盘点',     2, 'stock:check:audit',2),
(316, 305, '处理预警',     2, 'stock:warning:handle', 1);

-- === 采购管理 (400) ===
INSERT INTO sys_menu (id, parent_id, name, type, path, component, perms, sort_order) VALUES
(401, 400, '采购计划', 1, 'plan',  'purchase/plan/index',  'purchase:plan:list',  1),
(402, 400, '采购订单', 1, 'order', 'purchase/order/index', 'purchase:order:list', 2);

INSERT INTO sys_menu (id, parent_id, name, type, perms, sort_order) VALUES
(411, 401, '创建计划', 2, 'purchase:plan:add',    1),
(412, 401, '审批计划', 2, 'purchase:plan:audit',  2),
(421, 402, '创建订单', 2, 'purchase:order:add',   1),
(422, 402, '审批订单', 2, 'purchase:order:audit', 2);

-- === 销售管理 (500) ===
INSERT INTO sys_menu (id, parent_id, name, type, path, component, perms, sort_order) VALUES
(501, 500, '订单管理', 1, 'order',       'sales/order/index',   'sales:order:list',    1),
(502, 500, '处方审核', 1, 'rx-review',   'sales/rx-review/index','sales:rx:review',     2);

INSERT INTO sys_menu (id, parent_id, name, type, perms, sort_order) VALUES
(511, 501, '查看订单',   2, 'sales:order:view',   1),
(512, 501, '发货',       2, 'sales:order:ship',   2),
(513, 501, '退款处理',   2, 'sales:order:refund', 3),
(521, 502, '审核处方',   2, 'sales:rx:approve',   1),
(522, 502, '驳回处方',   2, 'sales:rx:reject',    2);

-- === 财务管理 (600) ===
INSERT INTO sys_menu (id, parent_id, name, type, path, component, perms, sort_order) VALUES
(601, 600, '收付款管理', 1, 'payment',  'finance/payment/index', 'finance:payment:list', 1),
(602, 600, '对账管理',   1, 'reconcile','finance/reconcile/index','finance:reconcile:list', 2);

INSERT INTO sys_menu (id, parent_id, name, type, perms, sort_order) VALUES
(611, 601, '确认收款', 2, 'finance:payment:confirm', 1),
(621, 602, '导出对账单', 2, 'finance:reconcile:export', 1);

-- === 报表统计 (700) ===
INSERT INTO sys_menu (id, parent_id, name, type, path, component, perms, sort_order) VALUES
(701, 700, '销售报表', 1, 'sales',  'report/sales/index', 'report:sales:view',  1),
(702, 700, '库存报表', 1, 'stock',  'report/stock/index', 'report:stock:view',  2),
(703, 700, '效期报表', 1, 'expiry', 'report/expiry/index','report:expiry:view', 3),
(704, 700, 'GSP报表',  1, 'gsp',    'report/gsp/index',   'report:gsp:export',  4);

-- ----------------------------
-- 超管用户初始化
-- 密码: Admin@123 (BCrypt 哈希已生成)
-- ----------------------------
INSERT INTO sys_user (id, username, password, real_name, phone, status) VALUES
(1, 'admin', '$2a$10$BLObnkyFbr9TWL5QCUNfr.Is16dI8IU6ru/madsLaKxa1dPo6Miwe', '超级管理员', '10000000000', 1);

-- ----------------------------
-- 分配超管角色
-- ----------------------------
INSERT INTO sys_user_role (user_id, role_id) VALUES (1, 1);

-- ----------------------------
-- 为系统管理员角色分配全部菜单权限
-- ----------------------------
INSERT INTO sys_role_menu (role_id, menu_id)
SELECT 1, id FROM sys_menu;

-- ============================================================
-- Phase 2：药品分类表
-- ============================================================

CREATE TABLE drug_category (
    id           BIGINT       NOT NULL AUTO_INCREMENT COMMENT '分类ID',
    name         VARCHAR(50)  NOT NULL COMMENT '分类名称',
    parent_id    BIGINT       DEFAULT 0 COMMENT '父分类ID, 0=顶级',
    level        TINYINT      DEFAULT 1 COMMENT '层级: 1/2/3',
    sort_order   INT          DEFAULT 0 COMMENT '排序号',
    status       TINYINT      DEFAULT 1 COMMENT '1启用 0停用',
    deleted      TINYINT      DEFAULT 0 COMMENT '逻辑删除: 0未删除 1已删除',
    create_time  DATETIME     DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    PRIMARY KEY (id),
    KEY idx_parent_id (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='药品分类表';

INSERT INTO drug_category (id, name, parent_id, level, sort_order) VALUES
(1, '处方药(Rx)',       0, 1, 1),
(2, '非处方药(OTC)',    0, 1, 2),
(3, '抗生素类',         1, 2, 1),
(4, '心脑血管类',       1, 2, 2),
(5, '消化系统类',       1, 2, 3),
(6, '呼吸系统类',       1, 2, 4),
(7, '解热镇痛类',       2, 2, 1),
(8, '维生素矿物质类',   2, 2, 2),
(9, '感冒用药',         2, 2, 3);

-- ============================================================
-- Phase 2.2：药品信息表
-- ============================================================

CREATE TABLE drug_info (
    id             BIGINT        NOT NULL AUTO_INCREMENT  COMMENT '药品ID',
    drug_code      VARCHAR(20)   NOT NULL                 COMMENT '药品编码(自动生成)',
    drug_name      VARCHAR(100)  NOT NULL                 COMMENT '药品商品名',
    generic_name   VARCHAR(100)  DEFAULT NULL             COMMENT '通用名',
    pinyin_code    VARCHAR(50)   DEFAULT NULL             COMMENT '拼音首字母码',
    category_id    BIGINT        DEFAULT NULL             COMMENT '分类ID(FK→drug_category.id)',
    rx_flag        TINYINT       NOT NULL DEFAULT 0       COMMENT '1=Rx处方药 0=OTC非处方药',
    specification  VARCHAR(100)  NOT NULL                 COMMENT '规格',
    manufacturer   VARCHAR(100)  NOT NULL                 COMMENT '生产企业',
    approval_num   VARCHAR(50)   NOT NULL                 COMMENT '批准文号',
    unit           VARCHAR(20)   NOT NULL DEFAULT '盒'    COMMENT '单位',
    price          DECIMAL(10,2) NOT NULL                 COMMENT '零售价(元)',
    stock_warning  INT           DEFAULT 0                COMMENT '库存预警下限',
    status         TINYINT       NOT NULL DEFAULT 1       COMMENT '1启用 0停用',
    remark         VARCHAR(500)  DEFAULT NULL             COMMENT '备注',
    create_time    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    deleted        TINYINT       NOT NULL DEFAULT 0       COMMENT '逻辑删除: 0正常 1删除',

    PRIMARY KEY (id),
    UNIQUE KEY  uk_drug_code    (drug_code),
    KEY idx_drug_name           (drug_name),
    KEY idx_pinyin              (pinyin_code),
    KEY idx_category            (category_id),
    KEY idx_rx_flag             (rx_flag),
    KEY idx_approval_num        (approval_num),
    KEY idx_status              (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='药品信息表';

-- 测试数据（5条，覆盖 Rx/OTC、不同分类）
INSERT INTO drug_info (drug_code, drug_name, generic_name, pinyin_code, category_id, rx_flag,
    specification, manufacturer, approval_num, unit, price, stock_warning, remark) VALUES
('D202605250001', '阿莫西林胶囊',   '阿莫西林',     'AMXLJN',  3, 1,
 '0.25g×24粒', '华北制药股份有限公司', '国药准字H20210501', '盒', 12.50, 20, '抗生素类代表药'),
('D202605250002', '硝苯地平控释片', '硝苯地平',     'XBDPKSP', 4, 1,
 '30mg×7片',   '拜耳医药保健有限公司', '国药准字H20200315', '盒', 28.00, 10, '心脑血管类降压药'),
('D202605250003', '布洛芬缓释胶囊', '布洛芬',       'BLFHSJN', 7, 0,
 '0.3g×20粒',  '中美天津史克制药有限公司', '国药准字H20191201', '盒', 18.90, 15, '解热镇痛类'),
('D202605250004', '维生素C片',      '维生素C',      'WSSCP',   8, 0,
 '100mg×100片','石药集团欧意药业有限公司', '国药准字H20220801', '瓶', 9.80, 30, '维生素类'),
('D202605250005', '感冒清热颗粒',   '感冒清热颗粒', 'GMQRKL',  9, 0,
 '12g×10袋',   '北京同仁堂科技发展股份有限公司', '国药准字Z20230101', '盒', 22.00, 10, '中成药感冒用药');

-- ============================================================
-- Phase 3：库存表
-- ============================================================

CREATE TABLE stock (
    id              BIGINT    NOT NULL AUTO_INCREMENT  COMMENT '库存ID',
    drug_id         BIGINT    NOT NULL                 COMMENT '药品ID(FK→drug_info.id)',
    current_stock   INT       NOT NULL DEFAULT 0       COMMENT '当前库存数量',
    lock_stock      INT       NOT NULL DEFAULT 0       COMMENT '锁定库存(待发货占用)',
    warning_stock   INT       NOT NULL DEFAULT 0       COMMENT '库存预警下限',
    create_time     DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '创建时间',
    update_time     DATETIME  NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '更新时间',
    deleted         TINYINT   NOT NULL DEFAULT 0       COMMENT '逻辑删除: 0正常 1删除',

    PRIMARY KEY (id),
    UNIQUE KEY uk_drug_id (drug_id),
    KEY idx_warning (warning_stock)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='库存表';

-- 测试数据：为已有 5 种药品创建初始库存
-- warning_stock=0 的药品继承 drug_info.stock_warning 作为预警阈值
INSERT INTO stock (drug_id, current_stock, lock_stock, warning_stock) VALUES
(1, 100,  0, 20),   -- 阿莫西林胶囊：库存100盒，预警20盒
(2,  50,  0, 10),   -- 硝苯地平控释片：库存50盒，预警10盒
(3,  80,  0, 15),   -- 布洛芬缓释胶囊：库存80盒，预警15盒
(4, 200,  0, 30),   -- 维生素C片：库存200瓶，预警30瓶
(5,  60,  0, 10);   -- 感冒清热颗粒：库存60盒，预警10盒

-- ============================================================
-- Phase 3.2：库存流水表
-- ============================================================

CREATE TABLE stock_record (
    id              BIGINT       NOT NULL AUTO_INCREMENT  COMMENT '流水ID',
    stock_id        BIGINT       NOT NULL                 COMMENT '库存记录ID(FK→stock.id)',
    drug_id         BIGINT       NOT NULL                 COMMENT '药品ID(FK→drug_info.id, 冗余加速查询)',
    change_type     VARCHAR(20)  NOT NULL                 COMMENT '操作类型: MANUAL_IN/MANUAL_OUT/PURCHASE_IN/SALE_OUT/ADJUST',
    before_stock    INT          NOT NULL                 COMMENT '变动前库存',
    change_qty      INT          NOT NULL                 COMMENT '变动数量(+入库/-出库)',
    after_stock     INT          NOT NULL                 COMMENT '变动后库存',
    remark          VARCHAR(200) DEFAULT NULL             COMMENT '备注',
    operator_id     BIGINT       DEFAULT NULL             COMMENT '操作人ID(FK→sys_user.id)',
    operator_name   VARCHAR(50)  DEFAULT NULL             COMMENT '操作人姓名(冗余, 防用户删除)',
    create_time     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '操作时间',
    deleted         TINYINT      NOT NULL DEFAULT 0       COMMENT '逻辑删除: 0正常 1删除',

    PRIMARY KEY (id),
    KEY idx_stock_id    (stock_id),
    KEY idx_drug_id     (drug_id),
    KEY idx_change_type (change_type),
    KEY idx_create_time (create_time)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='库存流水表';

-- 初始库存流水（记录每种药品的初始入库）
INSERT INTO stock_record (stock_id, drug_id, change_type, before_stock, change_qty, after_stock, remark, operator_id, operator_name) VALUES
(1, 1, 'MANUAL_IN',   0, 100, 100, '初始库存录入', 1, '超级管理员'),
(2, 2, 'MANUAL_IN',   0,  50,  50, '初始库存录入', 1, '超级管理员'),
(3, 3, 'MANUAL_IN',   0,  80,  80, '初始库存录入', 1, '超级管理员'),
(4, 4, 'MANUAL_IN',   0, 200, 200, '初始库存录入', 1, '超级管理员'),
(5, 5, 'MANUAL_IN',   0,  60,  60, '初始库存录入', 1, '超级管理员');
