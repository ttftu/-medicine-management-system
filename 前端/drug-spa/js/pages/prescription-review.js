/**
 * prescription-review.js — 处方审核管理
 */
(function () {
  'use strict';

  async function renderPrescriptionReview(container) {
    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-gray-500">审核处方药销售订单关联的处方</p>
      </div>
      <div class="card mb-4">
        <div class="card-body">
          <p class="text-sm text-gray-400 text-center py-8">
            提示：处方审核通过销售订单关联。请前往 <a class="text-[#1a365d] font-semibold cursor-pointer hover:underline" onclick="window.navigate('#/sale/order')">销售订单</a> 页面查看含处方药的订单详情，并在详情页提交处方和审核。
          </p>
        </div>
      </div>
    `;
  }

  window.renderPrescriptionReview = renderPrescriptionReview;
})();
