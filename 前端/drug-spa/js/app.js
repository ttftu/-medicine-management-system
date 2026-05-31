/**
 * app.js — SPA 最终启动入口
 * 在 index.html 中最后加载，完成初始化和全局错误处理
 */
(function () {
  'use strict';

  // 全局未捕获错误处理
  window.addEventListener('unhandledrejection', function (event) {
    console.error('未处理的 Promise 错误:', event.reason);
    // 如果是网络错误，友好提示
    if (event.reason && event.reason.message) {
      const msg = event.reason.message;
      if (msg.includes('fetch') || msg.includes('网络') || msg.includes('连接')) {
        showToast(msg, 'error', 5000);
      }
    }
  });

  // 注册以下额外的路由处理函数（如果未注册的话）
  // 报表类路由
  window.renderDrugDetail = function (container, params) {
    // 药品详情页 — 重定向到药品信息列表
    window.navigate('#/drug/info');
  };
  window.renderStockWarning = function (container) {
    window.navigate('#/stock/query');
    setTimeout(() => {
      // 触发低库存筛选
      const btn = document.querySelector('[data-warn="1"]');
      if (btn) btn.click();
    }, 300);
  };
  window.renderOperationLog = function (container) {
    container.innerHTML = `
      <div class="card"><div class="card-body empty-state">
        <span class="material-symbols-outlined text-6xl mb-4" style="color:#c4c6cf;">history</span>
        <p class="text-lg font-semibold text-gray-600">操作日志 — 即将上线</p>
        <p class="text-sm text-gray-400 mt-2">后端操作日志 API 尚未实现。</p>
      </div></div>`;
  };
  window.renderSalesReport = function (container) {
    container.innerHTML = `
      <div class="card"><div class="card-body empty-state">
        <span class="material-symbols-outlined text-6xl mb-4" style="color:#c4c6cf;">bar_chart</span>
        <p class="text-lg font-semibold text-gray-600">销售报表 — 即将上线</p>
        <p class="text-sm text-gray-400 mt-2">后端报表聚合 API 尚未实现。</p>
      </div></div>`;
  };
  window.renderGspDashboard = function (container) {
    container.innerHTML = `
      <div class="card"><div class="card-body empty-state">
        <span class="material-symbols-outlined text-6xl mb-4" style="color:#c4c6cf;">verified</span>
        <p class="text-lg font-semibold text-gray-600">GSP 仪表板 — 即将上线</p>
        <p class="text-sm text-gray-400 mt-2">后端 GSP 统计 API 尚未实现。</p>
      </div></div>`;
  };

  console.log('药品管理系统 SPA 启动完成');
  console.log('API 地址: http://localhost:8080');
  console.log('当前状态:', window.store.isLoggedIn() ? '已登录' : '未登录');
})();
