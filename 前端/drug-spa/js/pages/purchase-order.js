/**
 * purchase-order.js — 采购订单列表
 */
(function () {
  'use strict';

  async function renderPurchaseOrder(container) {
    let currentPage = 1, pageSize = 20, filters = {};

    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-gray-500">管理采购订单，新建和审核</p>
        <button id="create-po-btn" class="btn btn-primary">
          <span class="material-symbols-outlined text-sm">add</span> 新建采购单
        </button>
      </div>
      <div class="card mb-4">
        <div class="card-body">
          <div class="filter-bar">
            <div class="filter-item">
              <label class="form-label">采购单号</label>
              <input class="form-input" id="po-filter-orderNo" placeholder="订单号" style="width:180px" />
            </div>
            <div class="filter-item">
              <label class="form-label">状态</label>
              <select class="form-select" id="po-filter-status" style="width:130px">
                <option value="">全部</option>
                <option value="PENDING">待审核</option>
                <option value="APPROVED">已审核</option>
                <option value="REJECTED">已驳回</option>
              </select>
            </div>
            <div class="filter-item" style="align-self:flex-end">
              <button id="po-search-btn" class="btn btn-primary btn-sm"><span class="material-symbols-outlined text-sm">search</span> 查询</button>
            </div>
          </div>
        </div>
      </div>
      <div class="card"><div class="card-body p-0"><div id="po-table-container"></div></div></div>
      <div id="po-pagination-container"></div>
    `;

    const tableContainer = document.getElementById('po-table-container');
    const paginationContainer = document.getElementById('po-pagination-container');

    document.getElementById('create-po-btn').addEventListener('click', () => showOrderForm());
    document.getElementById('po-search-btn').addEventListener('click', () => {
      filters.orderNo = document.getElementById('po-filter-orderNo')?.value?.trim() || undefined;
      filters.status = document.getElementById('po-filter-status')?.value || undefined;
      currentPage = 1;
      loadData();
    });

    async function loadData() {
      try {
        tableContainer.innerHTML = '<div class="flex justify-center py-10"><span class="spinner large"></span></div>';
        const params = { page: currentPage, size: pageSize, ...filters };
        Object.keys(params).forEach(k => { if (params[k] === undefined) delete params[k]; });
        const result = await api.getPurchaseOrderPage(params);
        const records = result.records || [];

        Table.render(tableContainer, {
          columns: [
            { key: 'orderNo', label: '采购单号', width: '160px',
              render: (v) => `<span class="font-mono text-xs font-semibold text-[#002045]">${v || '-'}</span>` },
            { key: 'supplier', label: '供应商', width: '160px' },
            { key: 'totalAmount', label: '总金额', width: '100px', align: 'right',
              render: (v) => `<span class="font-mono">${utils.formatMoney(v)}</span>` },
            { key: 'itemCount', label: '品种数', width: '70px', align: 'right',
              render: (v) => v || '-' },
            { key: 'status', label: '状态', width: '90px', align: 'center',
              render: (v) => StatusBadge.badge(v) },
            { key: 'createTime', label: '创建时间', width: '140px',
              render: (v) => `<span class="text-xs text-gray-500">${utils.formatDate(v)}</span>` },
            { key: 'id', label: '操作', width: '200px', align: 'center',
              render: (v, row) => `
                <div class="actions-col justify-center">
                  <button class="btn btn-ghost btn-sm text-blue-600 view-po-btn" data-id="${v}">详情</button>
                  ${row.status === 'PENDING' ? `
                  <button class="btn btn-ghost btn-sm text-green-600 approve-po-btn" data-id="${v}" data-no="${row.orderNo}">通过</button>
                  <button class="btn btn-ghost btn-sm text-red-500 reject-po-btn" data-id="${v}" data-no="${row.orderNo}">驳回</button>
                  ` : ''}
                </div>` }
          ],
          data: records, loading: false, emptyText: '暂无采购订单', rowKey: 'id'
        });

        Pagination.render(paginationContainer, {
          total: result.total || 0, page: currentPage, size: pageSize,
          onChange: ({ page, size }) => { currentPage = page; pageSize = size; loadData(); }
        });

        bindRowButtons();
      } catch (err) {
        tableContainer.innerHTML = `<div class="empty-state"><span class="material-symbols-outlined text-5xl mb-3 text-red-300">error</span><p class="text-sm text-red-500">${err.message}</p></div>`;
      }
    }

    function bindRowButtons() {
      tableContainer.querySelectorAll('.view-po-btn').forEach(b => b.addEventListener('click', function () { window.navigate('#/purchase/order/' + this.getAttribute('data-id')); }));
      tableContainer.querySelectorAll('.approve-po-btn').forEach(b => b.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        Modal.confirm('审核通过', `确定通过采购单「${this.getAttribute('data-no')}」吗？`, async () => {
          try {
            await api.approvePurchaseOrder(id);
            showToast('采购单已审核通过', 'success');
            loadData();
          } catch (err) { showToast(err.message, 'error'); }
        });
      }));
      tableContainer.querySelectorAll('.reject-po-btn').forEach(b => b.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        Modal.confirm('驳回采购单', `确定驳回采购单「${this.getAttribute('data-no')}」吗？`, async () => {
          try {
            await api.rejectPurchaseOrder(id);
            showToast('采购单已驳回', 'success');
            loadData();
          } catch (err) { showToast(err.message, 'error'); }
        });
      }));
    }

    function showOrderForm() {
      new Modal({
        title: '新建采购单', size: 'wide', confirmText: '提交采购单',
        content: `
          <div class="space-y-4">
            <div>
              <label class="form-label required">供应商名称</label>
              <input class="form-input" id="po-form-supplier" placeholder="供应商全称" />
            </div>
            <div>
              <label class="form-label">备注</label>
              <textarea class="form-textarea" id="po-form-remark" rows="2" placeholder="可选备注"></textarea>
            </div>
            <div>
              <label class="form-label required">采购明细</label>
              <div id="po-items-container" class="space-y-2">
                <div class="po-item-row flex gap-2 items-end">
                  <div class="flex-1"><input class="form-input" placeholder="药品ID" data-field="drugId" type="number" /></div>
                  <div style="width:100px"><input class="form-input" placeholder="数量" data-field="quantity" type="number" min="1" /></div>
                  <div style="width:120px"><input class="form-input" placeholder="单价" data-field="unitPrice" type="number" step="0.01" /></div>
                  <button class="btn btn-ghost btn-sm text-red-500 remove-item-btn hidden">×</button>
                </div>
              </div>
              <button class="btn btn-ghost btn-sm mt-2" id="add-po-item-btn">
                <span class="material-symbols-outlined text-sm">add</span> 添加药品
              </button>
            </div>
          </div>
        `,
        onConfirm: async function () {
          const supplier = document.getElementById('po-form-supplier')?.value?.trim();
          const remark = document.getElementById('po-form-remark')?.value?.trim();
          if (!supplier) { showToast('供应商名称不能为空', 'error'); return false; }
          const items = [];
          document.querySelectorAll('.po-item-row').forEach(row => {
            const drugId = parseInt(row.querySelector('[data-field="drugId"]')?.value);
            const quantity = parseInt(row.querySelector('[data-field="quantity"]')?.value);
            const unitPrice = parseFloat(row.querySelector('[data-field="unitPrice"]')?.value);
            if (drugId && quantity > 0 && unitPrice > 0) items.push({ drugId, quantity, unitPrice });
          });
          if (items.length === 0) { showToast('请至少添加一条采购明细', 'error'); return false; }
          try {
            await api.createPurchaseOrder({ supplier, remark, items });
            showToast('采购单创建成功', 'success');
            loadData();
          } catch (err) { showToast(err.message, 'error'); return false; }
        }
      });

      setTimeout(() => {
        document.getElementById('add-po-item-btn')?.addEventListener('click', () => {
          const container = document.getElementById('po-items-container');
          const row = document.createElement('div');
          row.className = 'po-item-row flex gap-2 items-end mt-2';
          row.innerHTML = `
            <div class="flex-1"><input class="form-input" placeholder="药品ID" data-field="drugId" type="number" /></div>
            <div style="width:100px"><input class="form-input" placeholder="数量" data-field="quantity" type="number" min="1" /></div>
            <div style="width:120px"><input class="form-input" placeholder="单价" data-field="unitPrice" type="number" step="0.01" /></div>
            <button class="btn btn-ghost btn-sm text-red-500 remove-item-btn">×</button>
          `;
          container.appendChild(row);
          row.querySelector('.remove-item-btn').addEventListener('click', () => row.remove());
        });
        document.querySelectorAll('.remove-item-btn').forEach(b => {
          b.addEventListener('click', function () { this.closest('.po-item-row')?.remove(); });
        });
      }, 100);
    }

    await loadData();
  }

  // Stub pages
  async function renderPurchaseOrderCreate(container) {
    window.navigate('#/purchase/order');
  }
  async function renderPurchaseOrderDetail(container, params) {
    const id = params.id;
    container.innerHTML = `<div class="flex justify-center py-10"><span class="spinner large"></span></div>`;
    try {
      const order = await api.getPurchaseOrderById(id);
      const items = order.items || [];
      container.innerHTML = `
        <div class="flex items-center gap-4 mb-4">
          <button class="btn btn-ghost btn-sm" onclick="window.navigate('#/purchase/order')"><span class="material-symbols-outlined text-sm">arrow_back</span> 返回</button>
          <h2 class="text-lg font-bold text-[#002045]">采购单详情 - ${order.orderNo || id}</h2>
          <span>${StatusBadge.badge(order.status)}</span>
        </div>
        <div class="grid grid-cols-2 gap-6 mb-6">
          <div class="card"><div class="card-header">基本信息</div>
            <div class="card-body grid grid-cols-2 gap-3 text-sm">
              <div><span class="text-gray-400">采购单号</span><p class="font-mono font-semibold">${order.orderNo||'-'}</p></div>
              <div><span class="text-gray-400">供应商</span><p>${order.supplier||'-'}</p></div>
              <div><span class="text-gray-400">总金额</span><p class="font-mono font-bold text-lg">${utils.formatMoney(order.totalAmount)}</p></div>
              <div><span class="text-gray-400">创建时间</span><p>${utils.formatDate(order.createTime)}</p></div>
            </div>
          </div>
        </div>
        <div class="card"><div class="card-header">采购明细</div><div class="card-body p-0"><div id="po-detail-table"></div></div></div>
      `;
      Table.render(document.getElementById('po-detail-table'), {
        columns: [
          { key: 'drugName', label: '药品名称', width: '160px' },
          { key: 'specification', label: '规格', width: '120px' },
          { key: 'quantity', label: '数量', width: '80px', align: 'right' },
          { key: 'unitPrice', label: '单价', width: '100px', align: 'right', render: (v) => utils.formatMoney(v) },
          { key: 'totalPrice', label: '小计', width: '100px', align: 'right', render: (v) => `<span class="font-mono font-semibold">${utils.formatMoney(v)}</span>` }
        ],
        data: items, loading: false
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state"><p class="text-red-500">${err.message}</p></div>`;
    }
  }

  window.renderPurchaseOrder = renderPurchaseOrder;
  window.renderPurchaseOrderCreate = renderPurchaseOrderCreate;
  window.renderPurchaseOrderDetail = renderPurchaseOrderDetail;
})();
