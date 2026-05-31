/**
 * utils.js — 通用工具函数
 */
(function () {
  'use strict';

  const utils = {
    /**
     * 格式化日期时间
     * @param {string|number|Date} val - 日期值
     * @param {string} fmt - 格式，默认 'YYYY-MM-DD HH:mm:ss'
     */
    formatDate(val, fmt) {
      if (!val) return '-';
      fmt = fmt || 'YYYY-MM-DD HH:mm:ss';
      const d = new Date(val);
      if (isNaN(d.getTime())) return String(val);
      const pad = (n) => String(n).padStart(2, '0');
      return fmt
        .replace('YYYY', d.getFullYear())
        .replace('MM', pad(d.getMonth() + 1))
        .replace('DD', pad(d.getDate()))
        .replace('HH', pad(d.getHours()))
        .replace('mm', pad(d.getMinutes()))
        .replace('ss', pad(d.getSeconds()));
    },

    /**
     * 格式化金额
     * @param {number} val
     * @param {number} decimals - 小数位数，默认 2
     */
    formatMoney(val, decimals) {
      if (val == null) return '-';
      decimals = decimals != null ? decimals : 2;
      return '¥' + Number(val).toFixed(decimals);
    },

    /**
     * 防抖
     * @param {Function} fn
     * @param {number} delay - ms
     */
    debounce(fn, delay) {
      delay = delay || 300;
      let timer;
      return function (...args) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), delay);
      };
    },

    /**
     * 从对象构建 query string
     * @param {Object} params
     * @returns {string} e.g. "page=1&size=20&keyword=xxx"
     */
    buildQuery(params) {
      const parts = [];
      for (const [k, v] of Object.entries(params)) {
        if (v != null && v !== '' && v !== undefined) {
          parts.push(encodeURIComponent(k) + '=' + encodeURIComponent(v));
        }
      }
      return parts.join('&');
    },

    /**
     * 解析 JWT payload（不验证签名）
     */
    parseJwt(token) {
      try {
        const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
        return JSON.parse(atob(base64));
      } catch (e) {
        return null;
      }
    },

    /**
     * 转义 HTML（防 XSS）
     */
    escapeHtml(str) {
      if (!str) return '';
      const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
      return String(str).replace(/[&<>"']/g, (c) => map[c]);
    },

    /**
     * 获取当前日期字符串 YYYY-MM-DD
     */
    today() {
      return new Date().toISOString().slice(0, 10);
    },

    /**
     * 显示 Toast 通知
     * @param {string} message
     * @param {string} type - 'success' | 'error' | 'info' | 'warning'
     * @param {number} duration - ms，默认 3000
     */
    showToast(message, type, duration) {
      type = type || 'info';
      duration = duration || 3000;
      const container = document.getElementById('toast-container');
      if (!container) return;

      const icons = {
        success: 'check_circle',
        error: 'error',
        info: 'info',
        warning: 'warning'
      };
      const colors = {
        success: 'border-l-green-500 bg-green-50 text-green-800',
        error: 'border-l-red-500 bg-red-50 text-red-800',
        info: 'border-l-blue-500 bg-blue-50 text-blue-800',
        warning: 'border-l-yellow-500 bg-yellow-50 text-yellow-800'
      };

      const el = document.createElement('div');
      el.className = 'toast flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg border-l-4 bg-white mb-2 animate-slide-in ' + (colors[type] || colors.info);
      el.innerHTML = `
        <span class="material-symbols-outlined text-xl">${icons[type] || 'info'}</span>
        <span class="text-sm flex-1">${utils.escapeHtml(message)}</span>
        <button class="text-gray-400 hover:text-gray-600" onclick="this.parentElement.remove()">
          <span class="material-symbols-outlined text-base">close</span>
        </button>
      `;
      container.appendChild(el);
      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transition = 'opacity 0.3s';
        setTimeout(() => el.remove(), 300);
      }, duration);
    }
  };

  window.utils = utils;
  window.showToast = utils.showToast;  // 便捷别名
})();
