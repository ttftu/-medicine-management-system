/**
 * statusBadge.js — 状态徽章
 */
(function () {
  'use strict';

  /**
   * 渲染状态徽章 HTML 字符串
   * @param {string} status - 状态值
   * @param {Object} [map] - 自定义映射 { status: { label, class } }
   */
  function badge(status, map) {
    const defaultMap = {
      // 通用
      '1': { label: '启用', class: 'badge-success' },
      '0': { label: '停用', class: 'badge-default' },
      // 订单状态
      'PENDING':    { label: '待处理', class: 'badge-warning' },
      'APPROVED':   { label: '已审核', class: 'badge-success' },
      'REJECTED':   { label: '已驳回', class: 'badge-danger' },
      'PAID':       { label: '已支付', class: 'badge-success' },
      'CANCELLED':  { label: '已取消', class: 'badge-default' },
      // 处方
      'PENDING_REVIEW': { label: '待审核', class: 'badge-warning' },
      // 库存
      'NORMAL':     { label: '正常', class: 'badge-success' },
      'LOW':        { label: '低库存', class: 'badge-warning' },
      'OUT':        { label: '缺货', class: 'badge-danger' },
    };

    const m = Object.assign({}, defaultMap, map || {});
    const item = m[status];
    if (!item) return `<span class="badge badge-default">${status || '-'}</span>`;
    return `<span class="badge ${item.class}">${item.label}</span>`;
  }

  /**
   * Rx/OTC 徽章
   */
  function rxBadge(rxFlag) {
    if (rxFlag === 1 || rxFlag === '1') {
      return '<span class="badge badge-info">Rx 处方药</span>';
    }
    return '<span class="badge badge-success">OTC 非处方药</span>';
  }

  window.StatusBadge = { badge: badge, rxBadge: rxBadge };
})();
