/**
 * api.js — HTTP 客户端
 * 封装 fetch，自动注入 JWT、解包统一响应、拦截 401
 */
(function () {
  'use strict';

  const API_BASE = 'http://127.0.0.1:9094';

  /**
   * 核心请求方法
   */
  async function request(method, path, body, options) {
    options = options || {};
    const headers = {
      'Content-Type': 'application/json'
    };

    // 注入 JWT Token
    const token = window.store ? window.store.getToken() : null;
    if (token) {
      headers['Authorization'] = 'Bearer ' + token;
    }

    // 合并自定义 headers
    if (options.headers) {
      Object.assign(headers, options.headers);
    }

    const fetchOptions = {
      method: method,
      headers: headers
    };

    // GET 请求参数拼接到 URL
    let url = API_BASE + path;
    if (method === 'GET' && body) {
      const qs = window.utils ? window.utils.buildQuery(body) : '';
      if (qs) url += '?' + qs;
    } else if (body) {
      fetchOptions.body = JSON.stringify(body);
    }

    try {
      const res = await fetch(url, fetchOptions);

      // 处理非 JSON 响应
      const contentType = res.headers.get('content-type') || '';
      let json;
      if (contentType.includes('application/json')) {
        json = await res.json();
      } else {
        const text = await res.text();
        throw new Error('服务器返回了非 JSON 格式的数据: ' + text.slice(0, 200));
      }

      // ═══ 解析统一响应 R<T> ═══
      // 格式: { code: 200, msg: "success", data: ... }
      if (json.code === 200) {
        return json.data;
      }

      // 401 未登录 → 跳转登录页
      if (json.code === 401) {
        if (window.store) window.store.clear();
        if (typeof navigate === 'function') navigate('#/login');
        throw new Error(json.msg || '登录已过期，请重新登录');
      }

      // 其他业务错误
      throw new Error(json.msg || '请求失败');

    } catch (err) {
      // 网络错误
      if (err.name === 'TypeError' && err.message.includes('fetch')) {
        throw new Error('网络连接失败，请确认后端服务已启动（端口 ' + API_BASE.split(':').pop() + '）');
      }
      throw err;
    }
  }

  // ===== 便捷方法 =====
  const api = {
    get: function (path, params) { return request('GET', path, params); },
    post: function (path, data) { return request('POST', path, data); },
    put: function (path, data) { return request('PUT', path, data); },
    delete: function (path) { return request('DELETE', path); },

    // ===== 认证 =====
    login: function (username, password) {
      return request('POST', '/auth/login', { username, password });
    },
    getUserInfo: function () {
      return request('GET', '/auth/info');
    },
    logout: function () {
      return request('POST', '/auth/logout');
    },

    // ===== 药品分类 =====
    getCategoryTree: function () {
      return request('GET', '/category/tree');
    },
    createCategory: function (data) {
      return request('POST', '/category', data);
    },
    updateCategory: function (id, data) {
      return request('PUT', '/category/' + id, data);
    },
    deleteCategory: function (id) {
      return request('DELETE', '/category/' + id);
    },

    // ===== 药品信息 =====
    getDrugPage: function (params) {
      return request('GET', '/drug/page', params);
    },
    getDrugById: function (id) {
      return request('GET', '/drug/' + id);
    },
    createDrug: function (data) {
      return request('POST', '/drug', data);
    },
    updateDrug: function (id, data) {
      return request('PUT', '/drug/' + id, data);
    },
    deleteDrug: function (id) {
      return request('DELETE', '/drug/' + id);
    },

    // ===== 库存管理 =====
    getStockPage: function (params) {
      return request('GET', '/stock/page', params);
    },
    getStockById: function (id) {
      return request('GET', '/stock/' + id);
    },
    adjustStock: function (id, data) {
      return request('PUT', '/stock/' + id + '/adjust', data);
    },
    getStockWarning: function (params) {
      return request('GET', '/stock/warning', params);
    },

    // ===== 库存流水 =====
    getStockRecordPage: function (params) {
      return request('GET', '/stock-record/page', params);
    },
    getStockRecordByDrug: function (drugId) {
      return request('GET', '/stock-record/drug/' + drugId);
    },

    // ===== 采购订单 =====
    getPurchaseOrderPage: function (params) {
      return request('GET', '/purchase/order/page', params);
    },
    getPurchaseOrderById: function (id) {
      return request('GET', '/purchase/order/' + id);
    },
    createPurchaseOrder: function (data) {
      return request('POST', '/purchase/order', data);
    },
    approvePurchaseOrder: function (id) {
      return request('PUT', '/purchase/order/' + id + '/approve');
    },
    rejectPurchaseOrder: function (id) {
      return request('PUT', '/purchase/order/' + id + '/reject');
    },

    // ===== 销售订单 =====
    getSaleOrderPage: function (params) {
      return request('GET', '/sale/order/page', params);
    },
    getSaleOrderById: function (id) {
      return request('GET', '/sale/order/' + id);
    },
    createSaleOrder: function (data) {
      return request('POST', '/sale/order', data);
    },
    paySaleOrder: function (id) {
      return request('PUT', '/sale/order/' + id + '/pay');
    },
    cancelSaleOrder: function (id) {
      return request('PUT', '/sale/order/' + id + '/cancel');
    },

    // ===== 处方审核 =====
    submitPrescription: function (data) {
      return request('POST', '/prescription', data);
    },
    approvePrescription: function (id, remark) {
      const params = remark ? { remark: remark } : {};
      const qs = window.utils ? window.utils.buildQuery(params) : '';
      return request('PUT', '/prescription/' + id + '/approve' + (qs ? '?' + qs : ''));
    },
    rejectPrescription: function (id, remark) {
      return request('PUT', '/prescription/' + id + '/reject?remark=' + encodeURIComponent(remark || ''));
    },

    // ===== 系统管理 — 用户 =====
    getUserPage: function (params) {
      return request('GET', '/system/user/page', params);
    },
    getUserById: function (id) {
      return request('GET', '/system/user/' + id);
    },
    createUser: function (data) {
      return request('POST', '/system/user', data);
    },
    updateUser: function (id, data) {
      return request('PUT', '/system/user/' + id, data);
    },
    deleteUser: function (id) {
      return request('DELETE', '/system/user/' + id);
    },
    resetUserPwd: function (id, newPassword) {
      return request('PUT', '/system/user/' + id + '/reset-pwd', { newPassword });
    },
    toggleUserStatus: function (id) {
      return request('PUT', '/system/user/' + id + '/toggle-status');
    },
    assignUserRoles: function (id, roleIds) {
      return request('PUT', '/system/user/' + id + '/roles', { roleIds });
    },

    // ===== 系统管理 — 角色 =====
    getRoleList: function () {
      return request('GET', '/system/role/list');
    },
    getRoleById: function (id) {
      return request('GET', '/system/role/' + id);
    },
    createRole: function (data) {
      return request('POST', '/system/role', data);
    },
    updateRole: function (id, data) {
      return request('PUT', '/system/role/' + id, data);
    },
    deleteRole: function (id) {
      return request('DELETE', '/system/role/' + id);
    },
    getRoleMenus: function (id) {
      return request('GET', '/system/role/' + id + '/menus');
    },
    assignRoleMenus: function (id, menuIds) {
      return request('PUT', '/system/role/' + id + '/menus', { menuIds });
    },

    // ===== 系统管理 — 菜单 =====
    getMenuTree: function () {
      return request('GET', '/system/menu/tree');
    },
    getMenuById: function (id) {
      return request('GET', '/system/menu/' + id);
    },
    createMenu: function (data) {
      return request('POST', '/system/menu', data);
    },
    updateMenu: function (id, data) {
      return request('PUT', '/system/menu/' + id, data);
    },
    deleteMenu: function (id) {
      return request('DELETE', '/system/menu/' + id);
    },

    // ===== 原始 request（供特殊场景使用） =====
    rawRequest: request
  };

  window.api = api;
})();
