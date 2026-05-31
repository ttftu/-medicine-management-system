/**
 * app.js — SPA 启动入口
 * 检查登录状态 → 渲染 shell → 启动路由
 */
(function () {
  'use strict';

  /**
   * 初始化 App Shell 的 DOM 结构
   */
  function initShell() {
    const shellEl = document.getElementById('app-shell');
    if (!shellEl) return;

    shellEl.innerHTML = `
      <!-- ===== 侧边栏 ===== -->
      <aside id="sidebar" class="fixed left-0 top-0 h-full w-[260px] bg-[#002045] flex flex-col z-50 shadow-lg">
        <!-- Logo -->
        <div class="px-5 py-5 border-b border-white/10">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 bg-white/15 rounded-lg flex items-center justify-center">
              <span class="material-symbols-outlined text-white text-2xl" style="font-variation-settings:'FILL'1;">medical_services</span>
            </div>
            <div>
              <h1 class="text-white font-bold text-lg leading-tight">药品管理系统</h1>
              <p class="text-white/50 text-xs">智慧医药平台</p>
            </div>
          </div>
        </div>

        <!-- 导航菜单 -->
        <nav id="sidebar-nav" class="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          <!-- 动态渲染 -->
        </nav>

        <!-- 底部用户区 -->
        <div class="px-3 py-4 border-t border-white/10">
          <div class="flex items-center gap-3 px-3 mb-3">
            <div id="sidebar-avatar" class="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center text-white font-semibold text-sm">
              A
            </div>
            <div class="flex-1 min-w-0">
              <p id="sidebar-username" class="text-white text-sm font-medium truncate">管理员</p>
              <p id="sidebar-role" class="text-white/50 text-xs">系统管理员</p>
            </div>
          </div>
          <button id="logout-btn" class="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-white/70 hover:bg-white/10 hover:text-white transition-all text-sm">
            <span class="material-symbols-outlined text-lg">logout</span>
            <span>退出登录</span>
          </button>
        </div>
      </aside>

      <!-- ===== 主内容区 ===== -->
      <div class="ml-[260px] flex flex-col min-h-screen">
        <!-- 顶栏 -->
        <header id="topbar" class="sticky top-0 z-40 h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shadow-sm">
          <div class="flex items-center gap-4 flex-1 min-w-0">
            <!-- 移动端汉堡菜单 -->
            <button id="sidebar-toggle" class="hidden max-lg:block p-1 rounded hover:bg-gray-100">
              <span class="material-symbols-outlined">menu</span>
            </button>
            <!-- 面包屑 + 页面标题 -->
            <div class="flex items-center gap-3 min-w-0">
              <h2 id="page-title" class="text-lg font-bold text-[#002045] whitespace-nowrap">工作台</h2>
              <nav id="breadcrumb" class="hidden sm:flex items-center gap-1.5 text-sm text-gray-500">
                <!-- 动态渲染 -->
              </nav>
            </div>
          </div>
          <div class="flex items-center gap-3">
            <button class="p-2 rounded-lg hover:bg-gray-100 text-gray-500 relative" id="notify-btn" title="通知">
              <span class="material-symbols-outlined">notifications</span>
              <span id="notify-dot" class="hidden absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full"></span>
            </button>
            <div class="flex items-center gap-2 pl-3 border-l border-gray-200 cursor-pointer hover:opacity-80" id="topbar-user">
              <div class="w-8 h-8 rounded-full bg-[#1a365d] flex items-center justify-center text-white font-semibold text-xs" id="topbar-avatar-initials">A</div>
              <div class="hidden sm:block">
                <p id="topbar-username" class="text-sm font-medium text-gray-800">管理员</p>
              </div>
            </div>
          </div>
        </header>

        <!-- 页面内容区 -->
        <main id="app-content" class="flex-1 p-6 bg-[#f8f9ff]">
          <!-- 各页面渲染到这里 -->
        </main>
      </div>
    `;

    // 绑定退出按钮
    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async function () {
        try {
          await api.logout();
        } catch (e) { /* ignore */ }
        window.store.clear();
        window.navigate('#/login');
      });
    }
  }

  /**
   * 更新侧边栏导航菜单
   */
  function renderSidebarMenus() {
    const navEl = document.getElementById('sidebar-nav');
    if (!navEl) return;

    const menus = window.store.getMenus();
    if (!menus || menus.length === 0) {
      // Fallback: 使用默认菜单结构
      navEl.innerHTML = buildDefaultSidebar();
      return;
    }

    // 从菜单树构建导航
    navEl.innerHTML = buildMenuTree(menus);
    // 点击事件已通过内联 onclick 绑定
  }

  /**
   * 将菜单树转为 HTML
   */
  function buildMenuTree(menus, level) {
    level = level || 0;
    // 只显示 type=0（目录）和 type=1（菜单），type=2（按钮）不显示
    const visible = menus.filter(m => m.type === 0 || m.type === 1);
    if (visible.length === 0) return '';

    const topLevel = visible.filter(m => m.parentId === 0 || !m.parentId);
    if (topLevel.length === 0) return '';

    let html = '';
    for (const menu of topLevel) {
      const children = visible.filter(m => m.parentId === menu.id);

      if (menu.type === 0) {
        // 目录 — 作为分组标题
        html += `<div class="sidebar-group-header mt-3 first:mt-0">
          ${menu.icon ? `<span class="material-symbols-outlined text-sm">${menu.icon}</span>` : ''}
          <span>${menu.name}</span>
        </div>`;
        if (children.length > 0) {
          html += '<div class="ml-1 space-y-0.5">';
          for (const child of children) {
            const parentPath = menu.path ? menu.path.replace(/^\/|\/$/g, '') : '';
            const childPath = child.path ? child.path.replace(/^\//, '') : '';
            const fullPath = parentPath ? (parentPath + '/' + childPath) : childPath;
            const hash = fullPath ? ('#/' + fullPath) : '#';
            const icon = child.icon || 'label';
            html += `
              <a class="sidebar-link" data-path="${hash}" data-id="${child.id}" href="javascript:void(0)" onclick="window.navigate('${hash}');return false;">
                <span class="material-symbols-outlined text-lg">${icon}</span>
                <span>${child.name}</span>
              </a>`;
          }
          html += '</div>';
        }
      } else {
        // 菜单 — 独立链接
        const hash = menu.path ? ('#/' + menu.path.replace(/^\//, '')) : '#';
        const icon = menu.icon || 'dashboard';
        html += `
          <a class="sidebar-link" data-path="${hash}" data-id="${menu.id}" href="javascript:void(0)" onclick="window.navigate('${hash}');return false;">
            <span class="material-symbols-outlined text-lg">${icon}</span>
            <span>${menu.name}</span>
          </a>`;
        if (children.length > 0) {
          html += '<div class="ml-4 space-y-0.5">';
          for (const child of children) {
            const mParentPath = menu.path ? menu.path.replace(/^\/|\/$/g, '') : '';
            const mChildPath = child.path ? child.path.replace(/^\//, '') : '';
            const mFullPath = mParentPath ? (mParentPath + '/' + mChildPath) : mChildPath;
            const ch = mFullPath ? ('#/' + mFullPath) : '#';
            html += `
              <a class="sidebar-link text-xs" data-path="${ch}" data-id="${child.id}" href="javascript:void(0)" onclick="window.navigate('${ch}');return false;">
                <span class="material-symbols-outlined text-sm">${child.icon || 'label'}</span>
                <span>${child.name}</span>
              </a>`;
          }
          html += '</div>';
        }
      }
    }
    return html;
  }

  /**
   * 默认侧边栏（后端菜单为空时使用）
   */
  function buildDefaultSidebar() {
    return `
      <a class="sidebar-link active" data-path="#/dashboard" href="javascript:void(0)" onclick="window.navigate('#/dashboard');return false;">
        <span class="material-symbols-outlined">dashboard</span><span>工作台</span>
      </a>
      <div class="sidebar-group-header mt-3">
        <span class="material-symbols-outlined text-sm">medication</span><span>药品管理</span>
      </div>
      <div class="ml-1 space-y-0.5">
        <a class="sidebar-link" data-path="#/drug/category" href="javascript:void(0)" onclick="window.navigate('#/drug/category');return false;">
          <span class="material-symbols-outlined text-lg">category</span><span>药品分类</span>
        </a>
        <a class="sidebar-link" data-path="#/drug/info" href="javascript:void(0)" onclick="window.navigate('#/drug/info');return false;">
          <span class="material-symbols-outlined text-lg">medication</span><span>药品信息</span>
        </a>
      </div>
      <div class="sidebar-group-header mt-3">
        <span class="material-symbols-outlined text-sm">inventory_2</span><span>库存管理</span>
      </div>
      <div class="ml-1 space-y-0.5">
        <a class="sidebar-link" data-path="#/stock/query" href="javascript:void(0)" onclick="window.navigate('#/stock/query');return false;">
          <span class="material-symbols-outlined text-lg">search</span><span>库存查询</span>
        </a>
        <a class="sidebar-link" data-path="#/stock/records" href="javascript:void(0)" onclick="window.navigate('#/stock/records');return false;">
          <span class="material-symbols-outlined text-lg">receipt_long</span><span>库存流水</span>
        </a>
      </div>
      <div class="sidebar-group-header mt-3">
        <span class="material-symbols-outlined text-sm">shopping_cart</span><span>采购管理</span>
      </div>
      <div class="ml-1 space-y-0.5">
        <a class="sidebar-link" data-path="#/purchase/order" href="javascript:void(0)" onclick="window.navigate('#/purchase/order');return false;">
          <span class="material-symbols-outlined text-lg">list_alt</span><span>采购订单</span>
        </a>
      </div>
      <div class="sidebar-group-header mt-3">
        <span class="material-symbols-outlined text-sm">sell</span><span>销售管理</span>
      </div>
      <div class="ml-1 space-y-0.5">
        <a class="sidebar-link" data-path="#/sale/order" href="javascript:void(0)" onclick="window.navigate('#/sale/order');return false;">
          <span class="material-symbols-outlined text-lg">receipt</span><span>销售订单</span>
        </a>
        <a class="sidebar-link" data-path="#/prescription" href="javascript:void(0)" onclick="window.navigate('#/prescription');return false;">
          <span class="material-symbols-outlined text-lg">clinical_notes</span><span>处方审核</span>
        </a>
      </div>
      <div class="sidebar-group-header mt-3">
        <span class="material-symbols-outlined text-sm">settings</span><span>系统管理</span>
      </div>
      <div class="ml-1 space-y-0.5">
        <a class="sidebar-link" data-path="#/system/user" href="javascript:void(0)" onclick="window.navigate('#/system/user');return false;">
          <span class="material-symbols-outlined text-lg">people</span><span>用户管理</span>
        </a>
        <a class="sidebar-link" data-path="#/system/role" href="javascript:void(0)" onclick="window.navigate('#/system/role');return false;">
          <span class="material-symbols-outlined text-lg">admin_panel_settings</span><span>角色管理</span>
        </a>
        <a class="sidebar-link" data-path="#/system/menu" href="javascript:void(0)" onclick="window.navigate('#/system/menu');return false;">
          <span class="material-symbols-outlined text-lg">menu</span><span>菜单管理</span>
        </a>
      </div>
    `;
  }

  /**
   * 更新侧边栏激活状态
   */
  function updateSidebarActive(currentHash) {
    const links = document.querySelectorAll('#sidebar-nav .sidebar-link');
    links.forEach(link => {
      const path = link.getAttribute('data-path');
      if (path && currentHash.startsWith(path)) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });
  }

  /**
   * 更新面包屑和标题
   */
  function updateBreadcrumb(route) {
    const titleEl = document.getElementById('page-title');
    const breadcrumbEl = document.getElementById('breadcrumb');
    if (titleEl) titleEl.textContent = route.title || '';
    if (breadcrumbEl) {
      const parts = [{ label: '首页', hash: '#/dashboard' }];
      if (route.title && route.title !== '工作台') {
        parts.push({ label: route.title, hash: null });
      }
      breadcrumbEl.innerHTML = parts.map((p, i) => {
        if (i === parts.length - 1) {
          return `<span class="text-[#002045] font-medium">${p.label}</span>`;
        }
        return `<a href="javascript:void(0)" class="hover:text-[#002045] cursor-pointer" onclick="window.navigate('${p.hash}');return false;">${p.label}</a>
          <span class="material-symbols-outlined text-xs">chevron_right</span>`;
      }).join('');
    }
  }

  /**
   * 更新侧边栏用户信息
   */
  function updateUserInfo() {
    const user = window.store.getUserInfo();
    if (!user) return;

    const initial = (user.realName || user.username || 'A').charAt(0).toUpperCase();
    const elements = [
      'sidebar-avatar', 'topbar-avatar-initials'
    ];
    elements.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = initial;
    });

    const nameEls = ['sidebar-username', 'topbar-username'];
    nameEls.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = user.realName || user.username || '';
    });
  }

  // ===== 启动 =====
  function bootstrap() {
    initShell();
    renderSidebarMenus();
    updateUserInfo();

    // 触发路由（router.js 在 DOMContentLoaded 时也会触发）
    // 这里确保先渲染完 shell 再处理路由
  }

  // DOM Ready 时初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }

  // ===== 暴露到全局 =====
  window.updateSidebarActive = updateSidebarActive;
  window.updateBreadcrumb = updateBreadcrumb;
  window.renderSidebarMenus = renderSidebarMenus;
  window.updateUserInfo = updateUserInfo;
})();
