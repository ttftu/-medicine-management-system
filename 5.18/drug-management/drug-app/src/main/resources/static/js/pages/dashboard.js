/**
 * dashboard.js — 工作台首页
 */
(function () {
  'use strict';

  async function renderDashboard(container) {
    container.innerHTML = `
      <div>
        <!-- 欢迎区域 -->
        <div class="mb-6">
          <h3 class="text-lg font-semibold text-gray-700">欢迎回来，<span class="text-[#002045]" id="dash-username">管理员</span></h3>
          <p class="text-sm text-gray-400 mt-1">以下是系统概览</p>
        </div>

        <!-- 统计卡片 -->
        <div class="grid grid-cols-4 gap-4 mb-6" id="stats-cards-container">
          <!-- 动态渲染 -->
        </div>

        <!-- 快捷操作 -->
        <div class="card mb-6">
          <div class="card-header">快捷操作</div>
          <div class="card-body">
            <div class="grid grid-cols-4 gap-4">
              <button class="p-4 border border-gray-200 rounded-lg text-center hover:border-[#1a365d] hover:text-[#1a365d] transition-all cursor-pointer" data-nav="#/drug/info">
                <span class="material-symbols-outlined text-3xl mb-2 block">medication</span>
                <span class="text-sm font-medium">药品信息管理</span>
              </button>
              <button class="p-4 border border-gray-200 rounded-lg text-center hover:border-[#1a365d] hover:text-[#1a365d] transition-all cursor-pointer" data-nav="#/drug/category">
                <span class="material-symbols-outlined text-3xl mb-2 block">category</span>
                <span class="text-sm font-medium">药品分类管理</span>
              </button>
              <button class="p-4 border border-gray-200 rounded-lg text-center hover:border-[#1a365d] hover:text-[#1a365d] transition-all cursor-pointer" data-nav="#/stock/query">
                <span class="material-symbols-outlined text-3xl mb-2 block">inventory_2</span>
                <span class="text-sm font-medium">库存查询</span>
              </button>
              <button class="p-4 border border-gray-200 rounded-lg text-center hover:border-[#1a365d] hover:text-[#1a365d] transition-all cursor-pointer" data-nav="#/purchase/order">
                <span class="material-symbols-outlined text-3xl mb-2 block">shopping_cart</span>
                <span class="text-sm font-medium">采购管理</span>
              </button>
              <button class="p-4 border border-gray-200 rounded-lg text-center hover:border-[#1a365d] hover:text-[#1a365d] transition-all cursor-pointer" data-nav="#/sale/order">
                <span class="material-symbols-outlined text-3xl mb-2 block">sell</span>
                <span class="text-sm font-medium">销售订单</span>
              </button>
              <button class="p-4 border border-gray-200 rounded-lg text-center hover:border-[#1a365d] hover:text-[#1a365d] transition-all cursor-pointer" data-nav="#/prescription">
                <span class="material-symbols-outlined text-3xl mb-2 block">clinical_notes</span>
                <span class="text-sm font-medium">处方审核</span>
              </button>
              <button class="p-4 border border-gray-200 rounded-lg text-center hover:border-[#1a365d] hover:text-[#1a365d] transition-all cursor-pointer" data-nav="#/stock/records">
                <span class="material-symbols-outlined text-3xl mb-2 block">receipt_long</span>
                <span class="text-sm font-medium">库存流水</span>
              </button>
              <button class="p-4 border border-gray-200 rounded-lg text-center hover:border-[#1a365d] hover:text-[#1a365d] transition-all cursor-pointer" data-nav="#/system/user">
                <span class="material-symbols-outlined text-3xl mb-2 block">people</span>
                <span class="text-sm font-medium">用户管理</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    `;

    // 显示用户名
    const user = window.store.getUserInfo();
    if (user) {
      const el = document.getElementById('dash-username');
      if (el) el.textContent = user.realName || user.username || '管理员';
    }

    // 统计卡片
    const statsContainer = document.getElementById('stats-cards-container');
    if (statsContainer) {
      await loadStats(statsContainer);
    }

    // 快捷操作绑定
    container.querySelectorAll('[data-nav]').forEach(btn => {
      btn.addEventListener('click', function () {
        const nav = this.getAttribute('data-nav');
        if (nav) window.navigate(nav);
      });
    });
  }

  async function loadStats(container) {
    let drugTotal = '-', stockTotal = '-', purchasePending = '-', saleToday = '-';

    try {
      const drugResult = await api.getDrugPage({ page: 1, size: 1 });
      drugTotal = drugResult.total || 0;
    } catch (e) { /* ignore */ }
    try {
      const stockResult = await api.getStockPage({ page: 1, size: 1 });
      stockTotal = stockResult.total || 0;
    } catch (e) { /* ignore */ }
    try {
      const warningResult = await api.getStockWarning({ page: 1, size: 1 });
      purchasePending = warningResult.total || 0; // 低库存数量
    } catch (e) { /* ignore */ }
    try {
      const saleResult = await api.getSaleOrderPage({ page: 1, size: 1, status: 'PENDING' });
      saleToday = saleResult.total || 0;
    } catch (e) { /* ignore */ }

    StatsCard.render(container, [
      { icon: 'medication', label: '药品总数', value: drugTotal, color: 'blue' },
      { icon: 'inventory_2', label: '库存品种', value: stockTotal, color: 'indigo' },
      { icon: 'warning', label: '低库存预警', value: purchasePending, color: 'orange' },
      { icon: 'pending_actions', label: '待处理订单', value: saleToday, color: 'red' }
    ]);
  }

  window.renderDashboard = renderDashboard;
})();
