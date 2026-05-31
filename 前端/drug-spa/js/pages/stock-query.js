/**
 * stock-query.js — 库存查询 + 调整
 */
(function () {
  'use strict';

  async function renderStockQuery(container) {
    let currentPage = 1, pageSize = 20, filters = {};

    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-gray-500">查看和管理药品库存</p>
      </div>
      <div class="card mb-4">
        <div class="card-body">
          <div class="filter-bar">
            <div class="filter-item">
              <label class="form-label">关键词</label>
              <input class="form-input" id="stock-filter-keyword" placeholder="药品名称" style="width:180px" />
            </div>
            <div class="filter-item">
              <label class="form-label">库存状态</label>
              <div class="flex gap-0">
                <button class="px-3 py-1.5 text-sm border rounded-l-lg bg-[#1a365d] text-white" data-warn="">全部</button>
                <button class="px-3 py-1.5 text-sm border border-l-0 bg-white text-gray-600" data-warn="1">低库存</button>
                <button class="px-3 py-1.5 text-sm border border-l-0 rounded-r-lg bg-white text-gray-600" data-warn="2">缺货</button>
              </div>
            </div>
            <div class="filter-item" style="align-self:flex-end">
              <button id="stock-search-btn" class="btn btn-primary btn-sm"><span class="material-symbols-outlined text-sm">search</span> 查询</button>
            </div>
          </div>
        </div>
      </div>
      <div class="card"><div class="card-body p-0"><div id="stock-table-container"></div></div></div>
      <div id="stock-pagination-container"></div>
    `;

    const tableContainer = document.getElementById('stock-table-container');
    const paginationContainer = document.getElementById('stock-pagination-container');

    // 库存状态筛选按钮
    container.querySelectorAll('[data-warn]').forEach((btn, idx, all) => {
      btn.addEventListener('click', function () {
        all.forEach((b, i) => {
          b.className = 'px-3 py-1.5 text-sm border bg-white text-gray-600 cursor-pointer';
          if (i === 0) b.classList.add('rounded-l-lg');
          if (i === all.length - 1) b.classList.add('rounded-r-lg');
          if (i > 0 && i < all.length - 1) b.classList.add('border-l-0');
        });
        this.className = 'px-3 py-1.5 text-sm border bg-[#1a365d] text-white cursor-pointer';
        const pos = Array.from(all).indexOf(this);
        if (pos === 0) this.classList.add('rounded-l-lg');
        if (pos === all.length - 1) this.classList.add('rounded-r-lg');
        const val = this.getAttribute('data-warn');
        filters.warnLevel = val ? parseInt(val) : undefined;
        currentPage = 1;
        loadData();
      });
    });

    document.getElementById('stock-search-btn').addEventListener('click', () => {
      filters.keyword = document.getElementById('stock-filter-keyword')?.value.trim() || undefined;
      if (!filters.keyword) delete filters.keyword;
      currentPage = 1;
      loadData();
    });

    async function loadData() {
      try {
        tableContainer.innerHTML = '<div class="flex justify-center py-10"><span class="spinner large"></span></div>';
        const params = { page: currentPage, size: pageSize, ...filters };
        Object.keys(params).forEach(k => { if (params[k] === undefined) delete params[k]; });
        const result = await api.getStockPage(params);
        const records = result.records || [];

        Table.render(tableContainer, {
          columns: [
            { key: 'drugCode', label: '药品编码', width: '130px',
              render: (v) => `<span class="font-mono text-xs text-gray-500">${v || '-'}</span>` },
            { key: 'drugName', label: '药品名称', width: '180px',
              render: (v, row) => `<span class="font-semibold text-[#002045]">${v || ''}</span>${row.genericName ? `<br/><span class="text-xs text-gray-400">${row.genericName}</span>` : ''}` },
            { key: 'specification', label: '规格/单位', width: '120px',
              render: (v, row) => `${v || '-'} / ${row.unit || '-'}` },
            { key: 'currentStock', label: '总库存', width: '80px', align: 'right',
              render: (v) => `<span class="font-mono font-semibold">${v != null ? v : '-'}</span>` },
            { key: 'lockStock', label: '锁定', width: '70px', align: 'right',
              render: (v) => `<span class="font-mono text-gray-500">${v != null ? v : 0}</span>` },
            { key: 'available', label: '可用库存', width: '90px', align: 'right',
              render: (v, row) => {
                const avail = (row.currentStock || 0) - (row.lockStock || 0);
                const color = avail <= 0 ? 'text-red-600' : (avail <= (row.warningStock || 10) ? 'text-orange-600' : 'text-green-600');
                return `<span class="font-mono font-semibold ${color}">${avail}</span>`;
              }},
            { key: 'warningStock', label: '预警阈值', width: '80px', align: 'right',
              render: (v) => `<span class="font-mono text-gray-500">${v != null ? v : '-'}</span>` },
            { key: 'status', label: '状态', width: '80px', align: 'center',
              render: (v, row) => {
                const avail = (row.currentStock || 0) - (row.lockStock || 0);
                if (avail <= 0) return StatusBadge.badge('OUT');
                if (avail <= (row.warningStock || 0)) return StatusBadge.badge('LOW');
                return StatusBadge.badge('NORMAL');
              }},
            { key: 'id', label: '操作', width: '100px', align: 'center',
              render: (v, row) => `<button class="btn btn-ghost btn-sm text-[#1a365d] adjust-btn" data-id="${v}" data-name="${utils.escapeHtml(row.drugName||'')}" data-stock="${row.currentStock||0}">调整库存</button>` }
          ],
          data: records,
          loading: false,
          emptyText: '暂无库存数据',
          rowKey: 'id'
        });

        Pagination.render(paginationContainer, {
          total: result.total || 0, page: currentPage, size: pageSize,
          onChange: ({ page, size }) => { currentPage = page; pageSize = size; loadData(); }
        });

        // 绑定调整按钮
        tableContainer.querySelectorAll('.adjust-btn').forEach(btn => {
          btn.addEventListener('click', function () {
            const id = this.getAttribute('data-id');
            const name = this.getAttribute('data-name');
            const stock = parseInt(this.getAttribute('data-stock') || '0');
            showAdjustModal(id, name, stock);
          });
        });
      } catch (err) {
        tableContainer.innerHTML = `<div class="empty-state"><span class="material-symbols-outlined text-5xl mb-3 text-red-300">error</span><p class="text-sm text-red-500">${err.message}</p></div>`;
      }
    }

    function showAdjustModal(id, name, stock) {
      let adjustType = 'in';
      new Modal({
        title: '库存调整 - ' + name,
        size: 'small',
        confirmText: '确认调整',
        content: `
          <div class="space-y-4">
            <div class="p-3 bg-gray-50 rounded-lg flex items-center justify-between">
              <span class="text-sm text-gray-500">当前库存</span>
              <span class="text-xl font-bold font-mono">${stock}</span>
            </div>
            <div>
              <label class="form-label">调整类型</label>
              <div class="flex gap-3">
                <label class="flex-1 p-3 border-2 border-[#1a365d] rounded-lg text-center cursor-pointer bg-blue-50" id="adj-type-in">
                  <span class="material-symbols-outlined text-green-600">add_circle</span>
                  <p class="text-sm font-semibold mt-1">入库</p>
                </label>
                <label class="flex-1 p-3 border-2 border-gray-200 rounded-lg text-center cursor-pointer" id="adj-type-out">
                  <span class="material-symbols-outlined text-red-500">remove_circle</span>
                  <p class="text-sm font-semibold mt-1">出库</p>
                </label>
              </div>
            </div>
            <div>
              <label class="form-label required">调整数量</label>
              <input class="form-input" id="adj-qty" type="number" min="1" value="1" />
              <p class="form-error" data-error="qty"></p>
            </div>
            <div id="adj-preview" class="p-3 bg-blue-50 rounded-lg">
              <span class="text-sm text-gray-500">调整后库存：</span>
              <span class="font-mono font-bold text-lg" id="adj-preview-value">${stock + 1}</span>
            </div>
            <div>
              <label class="form-label required">备注</label>
              <textarea class="form-textarea" id="adj-remark" rows="2" placeholder="请输入调整原因"></textarea>
              <p class="form-error" data-error="remark"></p>
            </div>
          </div>
        `,
        onConfirm: async function () {
          const qty = parseInt(document.getElementById('adj-qty')?.value || '0');
          const remark = document.getElementById('adj-remark')?.value?.trim();
          if (!qty || qty <= 0) { showToast('请输入有效的调整数量', 'error'); return false; }
          if (adjustType === 'out' && qty > stock) { showToast('出库数量不能超过当前库存', 'error'); return false; }
          if (!remark) { showToast('请填写调整原因', 'error'); return false; }

          const actualQty = adjustType === 'out' ? -qty : qty;
          try {
            await api.adjustStock(id, { qty: actualQty, remark: remark });
            showToast('库存调整成功', 'success');
            loadData();
          } catch (err) {
            showToast(err.message, 'error');
            return false;
          }
        }
      });

      // 绑定类型切换
      setTimeout(() => {
        const inLabel = document.getElementById('adj-type-in');
        const outLabel = document.getElementById('adj-type-out');
        const previewEl = document.getElementById('adj-preview-value');
        const qtyEl = document.getElementById('adj-qty');

        function updatePreview() {
          const qty = parseInt(qtyEl?.value || '0');
          const newStock = adjustType === 'in' ? stock + qty : stock - qty;
          if (previewEl) {
            previewEl.textContent = newStock;
            previewEl.className = 'font-mono font-bold text-lg ' + (newStock < 0 ? 'text-red-600' : '');
          }
        }

        inLabel?.addEventListener('click', () => {
          adjustType = 'in';
          inLabel.className = 'flex-1 p-3 border-2 border-[#1a365d] rounded-lg text-center cursor-pointer bg-blue-50';
          outLabel.className = 'flex-1 p-3 border-2 border-gray-200 rounded-lg text-center cursor-pointer';
          updatePreview();
        });
        outLabel?.addEventListener('click', () => {
          adjustType = 'out';
          outLabel.className = 'flex-1 p-3 border-2 border-[#1a365d] rounded-lg text-center cursor-pointer bg-blue-50';
          inLabel.className = 'flex-1 p-3 border-2 border-gray-200 rounded-lg text-center cursor-pointer';
          updatePreview();
        });
        qtyEl?.addEventListener('input', updatePreview);
      }, 100);
    }

    await loadData();
  }

  window.renderStockQuery = renderStockQuery;
})();
