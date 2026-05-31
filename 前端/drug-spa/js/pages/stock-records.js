/**
 * stock-records.js — 库存流水
 */
(function () {
  'use strict';

  async function renderStockRecords(container) {
    let currentPage = 1, pageSize = 20, filters = {};

    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-gray-500">查看所有库存变动记录</p>
      </div>
      <div class="card mb-4">
        <div class="card-body">
          <div class="filter-bar">
            <div class="filter-item">
              <label class="form-label">药品ID</label>
              <input class="form-input" id="rec-filter-drugId" type="number" placeholder="药品ID" style="width:120px" />
            </div>
            <div class="filter-item">
              <label class="form-label">操作类型</label>
              <select class="form-select" id="rec-filter-type" style="width:140px">
                <option value="">全部</option>
                <option value="MANUAL_IN">手动入库</option>
                <option value="MANUAL_OUT">手动出库</option>
                <option value="PURCHASE_IN">采购入库</option>
                <option value="SALE_OUT">销售出库</option>
                <option value="ADJUST">库存调整</option>
              </select>
            </div>
            <div class="filter-item" style="align-self:flex-end">
              <button id="rec-search-btn" class="btn btn-primary btn-sm"><span class="material-symbols-outlined text-sm">search</span> 查询</button>
            </div>
          </div>
        </div>
      </div>
      <div class="card"><div class="card-body p-0"><div id="rec-table-container"></div></div></div>
      <div id="rec-pagination-container"></div>
    `;

    const tableContainer = document.getElementById('rec-table-container');
    const paginationContainer = document.getElementById('rec-pagination-container');

    const typeLabels = {
      'MANUAL_IN': '手动入库', 'MANUAL_OUT': '手动出库',
      'PURCHASE_IN': '采购入库', 'SALE_OUT': '销售出库', 'ADJUST': '库存调整'
    };

    document.getElementById('rec-search-btn').addEventListener('click', () => {
      const drugId = document.getElementById('rec-filter-drugId')?.value;
      filters.drugId = drugId ? parseInt(drugId) : undefined;
      const type = document.getElementById('rec-filter-type')?.value;
      filters.changeType = type || undefined;
      Object.keys(filters).forEach(k => { if (filters[k] === undefined) delete filters[k]; });
      currentPage = 1;
      loadData();
    });

    async function loadData() {
      try {
        tableContainer.innerHTML = '<div class="flex justify-center py-10"><span class="spinner large"></span></div>';
        const params = { page: currentPage, size: pageSize, ...filters };
        const result = await api.getStockRecordPage(params);
        const records = result.records || [];

        Table.render(tableContainer, {
          columns: [
            { key: 'id', label: '流水ID', width: '80px' },
            { key: 'drugName', label: '药品名称', width: '140px',
              render: (v) => `<span class="font-semibold text-[#002045]">${v || '-'}</span>` },
            { key: 'changeType', label: '操作类型', width: '100px',
              render: (v) => {
                const color = (v||'').includes('IN') ? 'badge-success' : ((v||'').includes('OUT') ? 'badge-danger' : 'badge-info');
                return `<span class="badge ${color}">${typeLabels[v] || v || '-'}</span>`;
              }},
            { key: 'beforeStock', label: '变动前', width: '80px', align: 'right',
              render: (v) => `<span class="font-mono">${v != null ? v : '-'}</span>` },
            { key: 'changeQty', label: '变动数量', width: '90px', align: 'right',
              render: (v) => {
                const sign = (v||0) > 0 ? '+' : '';
                const color = (v||0) > 0 ? 'text-green-600' : ((v||0) < 0 ? 'text-red-600' : '');
                return `<span class="font-mono font-semibold ${color}">${sign}${v||0}</span>`;
              }},
            { key: 'afterStock', label: '变动后', width: '80px', align: 'right',
              render: (v) => `<span class="font-mono">${v != null ? v : '-'}</span>` },
            { key: 'remark', label: '备注', width: '150px',
              render: (v) => v ? `<span class="text-xs text-gray-500 truncate block max-w-[140px]">${v}</span>` : '-' },
            { key: 'operatorName', label: '操作人', width: '100px',
              render: (v) => v || '-' },
            { key: 'createTime', label: '操作时间', width: '140px',
              render: (v) => `<span class="text-xs text-gray-500">${utils.formatDate(v)}</span>` }
          ],
          data: records,
          loading: false,
          emptyText: '暂无库存流水记录',
          rowKey: 'id'
        });

        Pagination.render(paginationContainer, {
          total: result.total || 0, page: currentPage, size: pageSize,
          onChange: ({ page, size }) => { currentPage = page; pageSize = size; loadData(); }
        });
      } catch (err) {
        tableContainer.innerHTML = `<div class="empty-state"><span class="material-symbols-outlined text-5xl mb-3 text-red-300">error</span><p class="text-sm text-red-500">${err.message}</p></div>`;
      }
    }

    await loadData();
  }

  window.renderStockRecords = renderStockRecords;
})();
