/**
 * table.js — 通用数据表格渲染器
 */
(function () {
  'use strict';

  /**
   * 渲染数据表格
   * @param {HTMLElement} container - 表格容器元素
   * @param {Object} options
   * @param {Array} options.columns - [{ key, label, width, align, sortable, render }]
   * @param {Array} options.data - 数据行数组
   * @param {boolean} [options.loading=false] - 是否显示加载状态
   * @param {boolean} [options.selectable=false] - 是否显示复选框
   * @param {string} [options.emptyText='暂无数据'] - 空状态文本
   * @param {string} [options.rowKey='id'] - 行唯一标识
   * @param {Function} [options.onRowClick] - 行点击回调
   * @param {Function} [options.onSort] - 排序回调
   */
  function renderTable(container, options) {
    options = Object.assign({
      columns: [],
      data: [],
      loading: false,
      selectable: false,
      emptyText: '暂无数据',
      rowKey: 'id',
      onRowClick: null,
      onSort: null
    }, options);

    let html = '<div class="table-container"><table class="data-table"><thead><tr>';

    // 选择列
    if (options.selectable) {
      html += '<th style="width:40px"><input type="checkbox" class="select-all" /></th>';
    }

    // 表头列
    for (const col of options.columns) {
      const width = col.width ? ` style="width:${col.width}"` : '';
      const alignClass = col.align === 'right' ? ' text-right'
        : col.align === 'center' ? ' text-center' : '';
      const sortClass = col.sortable ? ' sortable' : '';
      html += `<th class="${alignClass}${sortClass}"${width} data-key="${col.key}">${col.label || ''}</th>`;
    }

    html += '</tr></thead><tbody>';

    // 加载骨架屏
    if (options.loading) {
      const colCount = options.columns.length + (options.selectable ? 1 : 0);
      for (let i = 0; i < 5; i++) {
        html += '<tr>';
        for (let j = 0; j < colCount; j++) {
          html += `<td><div class="skeleton h-5 w-full"></div></td>`;
        }
        html += '</tr>';
      }
    }
    // 空状态
    else if (!options.data || options.data.length === 0) {
      const colCount = options.columns.length + (options.selectable ? 1 : 0);
      html += `<tr><td colspan="${colCount}">
        <div class="empty-state">
          <span class="material-symbols-outlined text-5xl mb-3" style="color:#c4c6cf;">inbox</span>
          <p class="text-sm">${options.emptyText}</p>
        </div>
      </td></tr>`;
    }
    // 数据行
    else {
      for (const row of options.data) {
        const rowId = row[options.rowKey];
        html += `<tr data-row-id="${rowId}" class="${options.onRowClick ? 'cursor-pointer' : ''}">`;

        if (options.selectable) {
          html += `<td><input type="checkbox" class="row-checkbox" data-id="${rowId}" /></td>`;
        }

        for (const col of options.columns) {
          const alignClass = col.align === 'right' ? ' text-right'
            : col.align === 'center' ? ' text-center' : '';
          const rawValue = row[col.key];
          const displayValue = col.render ? col.render(rawValue, row) : (rawValue != null ? rawValue : '-');
          html += `<td class="${alignClass}">${displayValue}</td>`;
        }

        html += '</tr>';
      }
    }

    html += '</tbody></table></div>';
    container.innerHTML = html;

    // 绑定排序
    if (options.onSort) {
      const headers = container.querySelectorAll('th.sortable');
      headers.forEach(th => {
        th.addEventListener('click', () => {
          options.onSort(th.getAttribute('data-key'));
        });
      });
    }

    // 绑定行点击
    if (options.onRowClick) {
      const rows = container.querySelectorAll('tbody tr[data-row-id]');
      rows.forEach(row => {
        row.addEventListener('click', () => {
          const id = row.getAttribute('data-row-id');
          options.onRowClick(id);
        });
      });
    }

    // 绑定全选
    if (options.selectable) {
      const selectAll = container.querySelector('.select-all');
      if (selectAll) {
        selectAll.addEventListener('change', function () {
          const checkboxes = container.querySelectorAll('.row-checkbox');
          checkboxes.forEach(cb => { cb.checked = this.checked; });
        });
      }
    }
  }

  /**
   * 获取选中的行 ID
   */
  function getSelectedIds(container) {
    const checkboxes = container.querySelectorAll('.row-checkbox:checked');
    return Array.from(checkboxes).map(cb => cb.getAttribute('data-id'));
  }

  window.Table = { render: renderTable, getSelectedIds: getSelectedIds };
})();
