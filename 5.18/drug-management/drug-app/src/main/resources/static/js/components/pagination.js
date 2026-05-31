/**
 * pagination.js — 分页组件
 */
(function () {
  'use strict';

  /**
   * @param {HTMLElement} container
   * @param {Object} options
   * @param {number} options.total    - 总条数
   * @param {number} options.page     - 当前页（从 1 开始）
   * @param {number} options.size     - 每页条数
   * @param {Function} options.onChange - 回调 ({ page, size })
   * @param {Array} [options.pageSizes=[10,20,50]]
   */
  function renderPagination(container, options) {
    const { total = 0, page = 1, size = 20, onChange, pageSizes = [10, 20, 50] } = options;

    if (!onChange) return;

    const totalPages = Math.ceil(total / size) || 1;
    const start = (page - 1) * size + 1;
    const end = Math.min(page * size, total);

    const pages = getVisiblePages(page, totalPages);

    container.innerHTML = `
      <div class="pagination">
        <div class="flex items-center gap-2">
          <span>共 <b class="text-[#002045]">${total}</b> 条</span>
          <span class="text-gray-300">|</span>
          <span>${total > 0 ? `${start}-${end}` : 0} / ${total}</span>
        </div>
        <div class="flex items-center gap-3">
          <div class="page-btns">
            <button class="page-btn" data-page="1" ${page <= 1 ? 'disabled' : ''} title="首页">
              <span class="material-symbols-outlined text-sm">first_page</span>
            </button>
            <button class="page-btn" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''} title="上一页">
              <span class="material-symbols-outlined text-sm">chevron_left</span>
            </button>
            ${pages.map(p => {
              if (p === '...') return '<span class="px-1 text-gray-400">...</span>';
              return `<button class="page-btn ${p === page ? 'active' : ''}" data-page="${p}">${p}</button>`;
            }).join('')}
            <button class="page-btn" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''} title="下一页">
              <span class="material-symbols-outlined text-sm">chevron_right</span>
            </button>
            <button class="page-btn" data-page="${totalPages}" ${page >= totalPages ? 'disabled' : ''} title="末页">
              <span class="material-symbols-outlined text-sm">last_page</span>
            </button>
          </div>
          <select class="page-size-select">
            ${pageSizes.map(s => `<option value="${s}" ${s === size ? 'selected' : ''}>${s} 条/页</option>`).join('')}
          </select>
        </div>
      </div>
    `;

    // 事件绑定
    container.querySelectorAll('.page-btn').forEach(btn => {
      btn.addEventListener('click', function () {
        if (this.disabled) return;
        const p = parseInt(this.getAttribute('data-page'));
        if (!isNaN(p) && p >= 1 && p <= totalPages) {
          onChange({ page: p, size: size });
        }
      });
    });

    const sizeSelect = container.querySelector('.page-size-select');
    if (sizeSelect) {
      sizeSelect.addEventListener('change', function () {
        const newSize = parseInt(this.value);
        onChange({ page: 1, size: newSize });  // 改每页条数时重置到第1页
      });
    }
  }

  function getVisiblePages(current, total) {
    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }
    const pages = [];
    pages.push(1);
    if (current > 3) pages.push('...');
    for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i++) {
      pages.push(i);
    }
    if (current < total - 2) pages.push('...');
    pages.push(total);
    return pages;
  }

  window.Pagination = { render: renderPagination };
})();
