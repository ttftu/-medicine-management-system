/**
 * router.js — Hash 路由
 * 路由表 + 鉴权守卫 + 参数解析
 */
(function () {
  'use strict';

  // ===== 路由表 =====
  // 每个路由: { pattern, handler, auth, title, breadcrumbs }
  // pattern 支持 :param 参数
  const routes = [
    // ── 无需鉴权 ──
    { pattern: '#/login',        handler: 'renderLoginPage',    auth: false, title: '登录' },

    // ── 需要鉴权 ──
    { pattern: '#/dashboard',        handler: 'renderDashboard',       auth: true, title: '工作台',       icon: 'dashboard' },
    // 药品管理
    { pattern: '#/drug/category',    handler: 'renderDrugCategory',    auth: true, title: '药品分类',     icon: 'category' },
    { pattern: '#/drug/info',        handler: 'renderDrugInfo',        auth: true, title: '药品信息',     icon: 'medication' },
    { pattern: '#/drug/info/:id',    handler: 'renderDrugDetail',      auth: true, title: '药品详情' },
    // 库存管理
    { pattern: '#/stock/query',      handler: 'renderStockQuery',      auth: true, title: '库存查询',     icon: 'inventory_2' },
    { pattern: '#/stock/records',    handler: 'renderStockRecords',    auth: true, title: '库存流水',     icon: 'receipt_long' },
    { pattern: '#/stock/warning',    handler: 'renderStockWarning',    auth: true, title: '效期预警' },
    // 采购管理
    { pattern: '#/purchase/order',        handler: 'renderPurchaseOrder',       auth: true, title: '采购订单',     icon: 'shopping_cart' },
    { pattern: '#/purchase/order/new',    handler: 'renderPurchaseOrderCreate', auth: true, title: '新建采购单' },
    { pattern: '#/purchase/order/:id',    handler: 'renderPurchaseOrderDetail', auth: true, title: '采购单详情' },
    // 销售管理
    { pattern: '#/sale/order',        handler: 'renderSaleOrder',        auth: true, title: '销售订单',     icon: 'sell' },
    { pattern: '#/sale/order/new',    handler: 'renderSaleOrderCreate',  auth: true, title: '新建销售单' },
    { pattern: '#/sale/order/:id',    handler: 'renderSaleOrderDetail',  auth: true, title: '销售单详情' },
    // 处方审核
    { pattern: '#/prescription',     handler: 'renderPrescriptionReview', auth: true, title: '处方审核',     icon: 'clinical_notes' },
    // 系统管理
    { pattern: '#/system/user',      handler: 'renderUserMgmt',         auth: true, title: '用户管理',     icon: 'people' },
    { pattern: '#/system/role',      handler: 'renderRoleMgmt',         auth: true, title: '角色管理',     icon: 'admin_panel_settings' },
    { pattern: '#/system/menu',      handler: 'renderMenuMgmt',         auth: true, title: '菜单管理',     icon: 'menu' },
    { pattern: '#/system/log',       handler: 'renderOperationLog',     auth: true, title: '操作日志',     icon: 'history' },
    // 报表
    { pattern: '#/report/sales',     handler: 'renderSalesReport',      auth: true, title: '销售报表',     icon: 'bar_chart' },
    { pattern: '#/report/gsp',       handler: 'renderGspDashboard',     auth: true, title: 'GSP报表' },
  ];

  // ===== 当前路由状态 =====
  let currentRoute = null;

  /**
   * 匹配路由（支持 :param 参数）
   */
  function matchRoute(hash) {
    // 去掉 hash 后的 query string
    const path = (hash || '').split('?')[0];
    // 规范化：去掉开头的 # 再加回来
    const normalized = (path.startsWith('#') ? path : '#' + path).replace(/\/$/, '') || '#/';

    for (const route of routes) {
      const regex = patternToRegex(route.pattern);
      const match = normalized.match(regex);
      if (match) {
        return {
          ...route,
          params: extractParams(route.pattern, match)
        };
      }
    }
    return null;
  }

  /**
   * 将路由 pattern 转为正则
   * e.g. "#/drug/info/:id" → /^#\/drug\/info\/([^/]+)$/
   */
  function patternToRegex(pattern) {
    const escaped = pattern
      .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')  // 转义特殊字符
      .replace(/:(\w+)/g, '([^/]+)');             // :param → 捕获组
    return new RegExp('^' + escaped + '$');
  }

  /**
   * 从匹配结果提取参数
   */
  function extractParams(pattern, match) {
    const params = {};
    const keys = (pattern.match(/:(\w+)/g) || []).map(k => k.slice(1));
    keys.forEach((key, i) => {
      params[key] = match[i + 1];
    });
    return params;
  }

  /**
   * 导航到指定 hash
   */
  function navigate(hash) {
    if (!hash) hash = '#/';
    location.hash = hash;
  }

  /**
   * 路由处理入口（hashchange + 页面加载时调用）
   */
  async function handleRoute() {
    const hash = location.hash || '#/';

    // 默认首页
    if (hash === '#/' || hash === '#') {
      if (window.store && window.store.isLoggedIn()) {
        location.hash = '#/dashboard';
        return;
      } else {
        location.hash = '#/login';
        return;
      }
    }

    const route = matchRoute(hash);

    // 未匹配 → 跳转默认页
    if (!route) {
      console.warn('未匹配路由:', hash);
      navigate(window.store && window.store.isLoggedIn() ? '#/dashboard' : '#/login');
      return;
    }

    // 鉴权检查
    if (route.auth && !(window.store && window.store.isLoggedIn())) {
      navigate('#/login');
      return;
    }

    // 如果已登录且访问登录页 → 跳到工作台
    if (!route.auth && window.store && window.store.isLoggedIn() && route.pattern === '#/login') {
      navigate('#/dashboard');
      return;
    }

    currentRoute = route;

    // 显示/隐藏 App Shell
    const shellEl = document.getElementById('app-shell');
    const loginEl = document.getElementById('app-login');
    if (route.auth) {
      if (shellEl) shellEl.classList.remove('hidden');
      if (loginEl) loginEl.classList.add('hidden');
      // 刷新侧边栏激活状态
      if (typeof updateSidebarActive === 'function') updateSidebarActive(hash);
      // 更新面包屑 + 标题
      if (typeof updateBreadcrumb === 'function') updateBreadcrumb(route);
    } else {
      if (shellEl) shellEl.classList.add('hidden');
      if (loginEl) loginEl.classList.remove('hidden');
    }

    // 调用页面渲染函数
    // 登录页渲染到 #app-login，其他页面渲染到 #app-content
    const contentEl = route.auth
      ? document.getElementById('app-content')
      : document.getElementById('app-login');
    const handlerFn = window[route.handler];
    if (handlerFn && typeof handlerFn === 'function') {
      try {
        // 清空内容
        if (contentEl) contentEl.innerHTML = '';
        // 渲染页面
        await handlerFn(contentEl, route.params || {});
      } catch (err) {
        console.error('页面渲染失败:', route.handler, err);
        if (contentEl) {
          contentEl.innerHTML = `
            <div class="flex items-center justify-center h-96">
              <div class="text-center">
                <span class="material-symbols-outlined text-6xl text-error mb-4">error</span>
                <p class="text-error font-title-md">页面加载失败</p>
                <p class="text-on-surface-variant text-body-sm mt-2">${err.message}</p>
                <button class="mt-4 px-4 py-2 bg-primary text-white rounded-lg" onclick="location.reload()">刷新页面</button>
              </div>
            </div>`;
        }
      }
    } else {
      console.warn('页面处理函数未定义:', route.handler);
      if (contentEl) {
        contentEl.innerHTML = `
          <div class="flex items-center justify-center h-96">
            <div class="text-center">
              <span class="material-symbols-outlined text-6xl text-on-surface-variant mb-4">construction</span>
              <p class="text-on-surface-variant font-title-md">页面建设中</p>
              <p class="text-on-surface-variant text-body-sm mt-2">${route.title} 页面即将上线</p>
            </div>
          </div>`;
      }
    }
  }

  // ===== 事件绑定 =====
  window.addEventListener('hashchange', handleRoute);
  window.addEventListener('DOMContentLoaded', handleRoute);

  // ===== 暴露到全局 =====
  window.navigate = navigate;
  window.matchRoute = matchRoute;
  window.getCurrentRoute = function () { return currentRoute; };
  window.routes = routes;
})();
