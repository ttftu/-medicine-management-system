/**
 * sale-order.js — 销售订单列表 + 创建 + 详情
 */
(function () {
  'use strict';

  async function renderSaleOrder(container) {
    let currentPage = 1, pageSize = 20, filters = {};

    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-gray-500">管理销售订单，支持支付和取消</p>
        <button id="create-so-btn" class="btn btn-primary">
          <span class="material-symbols-outlined text-sm">add</span> 新建销售单
        </button>
      </div>
      <div class="card mb-4">
        <div class="card-body">
          <div class="filter-bar">
            <div class="filter-item">
              <label class="form-label">订单号</label><input class="form-input" id="so-filter-orderNo" placeholder="订单号" style="width:180px" />
            </div>
            <div class="filter-item">
              <label class="form-label">客户</label><input class="form-input" id="so-filter-customer" placeholder="客户姓名" style="width:140px" />
            </div>
            <div class="filter-item">
              <label class="form-label">状态</label>
              <select class="form-select" id="so-filter-status" style="width:120px">
                <option value="">全部</option><option value="PENDING">待支付</option><option value="PAID">已支付</option><option value="CANCELLED">已取消</option>
              </select>
            </div>
            <div class="filter-item" style="align-self:flex-end">
              <button id="so-search-btn" class="btn btn-primary btn-sm"><span class="material-symbols-outlined text-sm">search</span> 查询</button>
            </div>
          </div>
        </div>
      </div>
      <div class="card"><div class="card-body p-0"><div id="so-table-container"></div></div></div>
      <div id="so-pagination-container"></div>
    `;

    const tableContainer = document.getElementById('so-table-container');
    const paginationContainer = document.getElementById('so-pagination-container');

    document.getElementById('create-so-btn').addEventListener('click', () => showOrderForm());
    document.getElementById('so-search-btn').addEventListener('click', () => {
      filters.orderNo = document.getElementById('so-filter-orderNo')?.value?.trim() || undefined;
      filters.customerName = document.getElementById('so-filter-customer')?.value?.trim() || undefined;
      filters.status = document.getElementById('so-filter-status')?.value || undefined;
      currentPage = 1; loadData();
    });

    async function loadData() {
      try {
        tableContainer.innerHTML = '<div class="flex justify-center py-10"><span class="spinner large"></span></div>';
        const params = { page: currentPage, size: pageSize, ...filters };
        Object.keys(params).forEach(k => { if (params[k] === undefined) delete params[k]; });
        const result = await api.getSaleOrderPage(params);
        const records = result.records || [];

        Table.render(tableContainer, {
          columns: [
            { key: 'orderNo', label: '销售单号', width: '160px',
              render: (v) => `<span class="font-mono text-xs font-semibold text-[#002045] cursor-pointer hover:underline" data-id="${v}">${v || '-'}</span>` },
            { key: 'customerName', label: '客户', width: '100px' },
            { key: 'totalAmount', label: '总金额', width: '100px', align: 'right',
              render: (v) => `<span class="font-mono">${utils.formatMoney(v)}</span>` },
            { key: 'status', label: '状态', width: '90px', align: 'center',
              render: (v) => StatusBadge.badge(v) },
            { key: 'rxFlag', label: '处方类型', width: '90px', align: 'center',
              render: (v) => v === 1 ? '<span class="badge badge-purple">含处方药</span>' : '<span class="badge badge-default">OTC</span>' },
            { key: 'createTime', label: '创建时间', width: '140px',
              render: (v) => `<span class="text-xs text-gray-500">${utils.formatDate(v)}</span>` },
            { key: 'id', label: '操作', width: '200px', align: 'center',
              render: (v, row) => `
                <div class="actions-col justify-center">
                  <button class="btn btn-ghost btn-sm text-blue-600 view-so-btn" data-id="${v}">详情</button>
                  ${row.status === 'PENDING' ? `
                  <button class="btn btn-ghost btn-sm text-green-600 pay-so-btn" data-id="${v}" data-no="${row.orderNo}">支付</button>
                  <button class="btn btn-ghost btn-sm text-red-500 cancel-so-btn" data-id="${v}" data-no="${row.orderNo}">取消</button>
                  ` : ''}
                </div>` }
          ],
          data: records, loading: false, emptyText: '暂无销售订单', rowKey: 'id'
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
      tableContainer.querySelectorAll('.view-so-btn').forEach(b => b.addEventListener('click', function () { window.navigate('#/sale/order/' + this.getAttribute('data-id')); }));
      tableContainer.querySelectorAll('.pay-so-btn').forEach(b => b.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        const no = this.getAttribute('data-no');
        Modal.confirm('确认支付', `确定对订单「${no}」进行支付吗？支付后将扣减库存。`, async () => {
          try {
            await api.paySaleOrder(id);
            showToast('支付成功，库存已扣减', 'success');
            loadData();
          } catch (err) { showToast(err.message, 'error'); }
        });
      }));
      tableContainer.querySelectorAll('.cancel-so-btn').forEach(b => b.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        const no = this.getAttribute('data-no');
        Modal.confirm('取消订单', `确定取消订单「${no}」吗？`, async () => {
          try {
            await api.cancelSaleOrder(id);
            showToast('订单已取消', 'success');
            loadData();
          } catch (err) { showToast(err.message, 'error'); }
        });
      }));
    }

    function showOrderForm() {
      new Modal({
        title: '新建销售单', size: 'wide', confirmText: '创建订单',
        content: `
          <div class="space-y-4">
            <div><label class="form-label required">顾客姓名</label><input class="form-input" id="so-form-customer" placeholder="顾客姓名" /></div>
            <div><label class="form-label">备注</label><textarea class="form-textarea" id="so-form-remark" rows="2" placeholder="可选备注"></textarea></div>
            <div>
              <label class="form-label required">订单明细</label>
              <div id="so-items-container" class="space-y-2">
                <div class="so-item-row flex gap-2 items-end">
                  <div class="flex-1"><input class="form-input" placeholder="药品ID" data-field="drugId" type="number" /></div>
                  <div style="width:100px"><input class="form-input" placeholder="数量" data-field="quantity" type="number" min="1" /></div>
                  <div style="width:120px"><input class="form-input" placeholder="单价" data-field="unitPrice" type="number" step="0.01" /></div>
                  <button class="btn btn-ghost btn-sm text-red-500 remove-item-btn hidden">×</button>
                </div>
              </div>
              <button class="btn btn-ghost btn-sm mt-2" id="add-so-item-btn"><span class="material-symbols-outlined text-sm">add</span> 添加药品</button>
            </div>
          </div>
        `,
        onConfirm: async function () {
          const customerName = document.getElementById('so-form-customer')?.value?.trim();
          const remark = document.getElementById('so-form-remark')?.value?.trim();
          if (!customerName) { showToast('顾客姓名不能为空', 'error'); return false; }
          const items = [];
          document.querySelectorAll('.so-item-row').forEach(row => {
            const drugId = parseInt(row.querySelector('[data-field="drugId"]')?.value);
            const quantity = parseInt(row.querySelector('[data-field="quantity"]')?.value);
            const unitPrice = parseFloat(row.querySelector('[data-field="unitPrice"]')?.value);
            if (drugId && quantity > 0 && unitPrice > 0) items.push({ drugId, quantity, unitPrice });
          });
          if (items.length === 0) { showToast('请至少添加一条明细', 'error'); return false; }
          try {
            await api.createSaleOrder({ customerName, remark, items });
            showToast('销售订单创建成功', 'success');
            loadData();
          } catch (err) { showToast(err.message, 'error'); return false; }
        }
      });
      setTimeout(() => {
        document.getElementById('add-so-item-btn')?.addEventListener('click', () => {
          const containerEl = document.getElementById('so-items-container');
          const row = document.createElement('div');
          row.className = 'so-item-row flex gap-2 items-end mt-2';
          row.innerHTML = `
            <div class="flex-1"><input class="form-input" placeholder="药品ID" data-field="drugId" type="number" /></div>
            <div style="width:100px"><input class="form-input" placeholder="数量" data-field="quantity" type="number" min="1" /></div>
            <div style="width:120px"><input class="form-input" placeholder="单价" data-field="unitPrice" type="number" step="0.01" /></div>
            <button class="btn btn-ghost btn-sm text-red-500 remove-item-btn">×</button>
          `;
          containerEl.appendChild(row);
          row.querySelector('.remove-item-btn').addEventListener('click', () => row.remove());
        });
      }, 100);
    }

    await loadData();
  }

  async function renderSaleOrderDetail(container, params) {
    const id = params.id;
    container.innerHTML = `<div class="flex justify-center py-10"><span class="spinner large"></span></div>`;
    try {
      const order = await api.getSaleOrderById(id);
      const items = order.items || [];
      container.innerHTML = `
        <div class="flex items-center gap-4 mb-4">
          <button class="btn btn-ghost btn-sm" onclick="window.navigate('#/sale/order')"><span class="material-symbols-outlined text-sm">arrow_back</span> 返回</button>
          <h2 class="text-lg font-bold text-[#002045]">销售单详情 - ${order.orderNo || id}</h2>
          <span>${StatusBadge.badge(order.status)}</span>
        </div>
        <div class="grid grid-cols-2 gap-6 mb-6">
          <div class="card"><div class="card-header">基本信息</div>
            <div class="card-body grid grid-cols-2 gap-3 text-sm">
              <div><span class="text-gray-400">订单号</span><p class="font-mono font-semibold">${order.orderNo||'-'}</p></div>
              <div><span class="text-gray-400">客户</span><p>${order.customerName||'-'}</p></div>
              <div><span class="text-gray-400">总金额</span><p class="font-mono font-bold text-lg">${utils.formatMoney(order.totalAmount)}</p></div>
              <div><span class="text-gray-400">创建时间</span><p>${utils.formatDate(order.createTime)}</p></div>
            </div>
          </div>
          ${order.status === 'PENDING' ? `
          <div class="card"><div class="card-header">操作</div>
            <div class="card-body space-y-2">
              <button class="btn btn-success w-full" id="detail-pay-btn" data-id="${order.id}">确认支付</button>
              <button class="btn btn-danger w-full" id="detail-cancel-btn" data-id="${order.id}">取消订单</button>
            </div>
          </div>` : ''}
        </div>
        <div class="card"><div class="card-header">订单明细</div><div class="card-body p-0"><div id="so-detail-table"></div></div></div>
      `;
      Table.render(document.getElementById('so-detail-table'), {
        columns: [
          { key: 'drugName', label: '药品名称', width: '160px' },
          { key: 'specification', label: '规格', width: '120px' },
          { key: 'quantity', label: '数量', width: '80px', align: 'right' },
          { key: 'unitPrice', label: '单价', width: '100px', align: 'right', render: (v) => utils.formatMoney(v) },
          { key: 'totalPrice', label: '小计', width: '100px', align: 'right', render: (v) => `<span class="font-mono font-semibold">${utils.formatMoney(v)}</span>` }
        ],
        data: items, loading: false
      });

      document.getElementById('detail-pay-btn')?.addEventListener('click', async function () {
        try { await api.paySaleOrder(this.getAttribute('data-id')); showToast('支付成功', 'success'); location.reload(); }
        catch (err) { showToast(err.message, 'error'); }
      });
      document.getElementById('detail-cancel-btn')?.addEventListener('click', async function () {
        Modal.confirm('取消订单', '确定取消此订单吗？', async () => {
          await api.cancelSaleOrder(this.getAttribute('data-id'));
          showToast('订单已取消', 'success');
          location.reload();
        });
      });
    } catch (err) {
      container.innerHTML = `<div class="empty-state"><p class="text-red-500">${err.message}</p></div>`;
    }
  }

  window.renderSaleOrder = renderSaleOrder;
  window.renderSaleOrderCreate = function (c) {
    // "新建" 在主列表页的 modal 中实现，此路由导航到列表页
    window.navigate('#/sale/order');
  };
  window.renderSaleOrderDetail = renderSaleOrderDetail;
})();
