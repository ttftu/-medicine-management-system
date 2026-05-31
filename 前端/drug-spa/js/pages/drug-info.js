/**
 * drug-info.js — 药品信息管理（列表 + 筛选 + CRUD）
 */
(function () {
  'use strict';

  async function renderDrugInfo(container) {
    let currentPage = 1;
    let pageSize = 20;
    let filters = {};

    container.innerHTML = `
      <!-- 页面头部 -->
      <div class="flex items-center justify-between mb-4">
        <div>
          <p class="text-sm text-gray-500 mt-0.5">管理药品基础信息，支持增删改查</p>
        </div>
        <button id="add-drug-btn" class="btn btn-primary">
          <span class="material-symbols-outlined text-sm">add</span> 新增药品
        </button>
      </div>

      <!-- 筛选栏 -->
      <div class="card mb-4">
        <div class="card-body">
          <div class="filter-bar">
            <div class="filter-item">
              <label class="form-label">药品名称</label>
              <input class="form-input" id="filter-keyword" name="keyword" placeholder="输入名称或通用名" style="width:180px" />
            </div>
            <div class="filter-item">
              <label class="form-label">药品分类</label>
              <select class="form-select" id="filter-categoryId" name="categoryId" style="width:160px">
                <option value="">全部</option>
              </select>
            </div>
            <div class="filter-item">
              <label class="form-label">药品类型</label>
              <select class="form-select" id="filter-rxFlag" name="rxFlag" style="width:130px">
                <option value="">全部</option>
                <option value="1">Rx 处方药</option>
                <option value="0">OTC 非处方药</option>
              </select>
            </div>
            <div class="filter-item">
              <label class="form-label">状态</label>
              <select class="form-select" id="filter-status" name="status" style="width:120px">
                <option value="">全部</option>
                <option value="1">启用</option>
                <option value="0">停用</option>
              </select>
            </div>
            <div class="filter-item" style="align-self:flex-end">
              <button id="search-btn" class="btn btn-primary btn-sm">
                <span class="material-symbols-outlined text-sm">search</span> 搜索
              </button>
              <button id="reset-btn" class="btn btn-secondary btn-sm ml-2">
                <span class="material-symbols-outlined text-sm">refresh</span> 重置
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 表格 -->
      <div class="card">
        <div class="card-body p-0">
          <div id="drug-table-container"></div>
        </div>
      </div>

      <!-- 分页 -->
      <div id="drug-pagination-container"></div>
    `;

    const tableContainer = document.getElementById('drug-table-container');
    const paginationContainer = document.getElementById('drug-pagination-container');

    // ===== 加载分类下拉框 =====
    async function loadCategoryOptions(selectedId) {
      try {
        const tree = await api.getCategoryTree();
        const flat = flattenTree(tree);
        const select = document.getElementById('filter-categoryId');
        if (!select) return;
        // 保留"全部"选项
        select.innerHTML = '<option value="">全部</option>' +
          flat.map(c => `<option value="${c.id}" ${String(c.id) === String(selectedId) ? 'selected' : ''}>${'　'.repeat(c.level - 1)}${c.name}</option>`).join('');
      } catch (e) { /* ignore */ }
    }

    function flattenTree(nodes, level) {
      level = level || 1;
      let result = [];
      for (const n of nodes) {
        result.push({ id: n.id, name: n.name, level: level });
        if (n.children) result = result.concat(flattenTree(n.children, level + 1));
      }
      return result;
    }

    // ===== 加载药品列表 =====
    async function loadData() {
      try {
        Table.render(tableContainer, {
          columns: getColumns(),
          data: [],
          loading: true,
          emptyText: '加载中...'
        });

        const params = {
          page: currentPage,
          size: pageSize,
          ...filters
        };
        const result = await api.getDrugPage(params);

        // MyBatis Plus IPage 格式: { records, total, pages, current, size }
        const records = result.records || [];
        const total = result.total || 0;

        Table.render(tableContainer, {
          columns: getColumns(),
          data: records,
          loading: false,
          emptyText: '暂无药品数据',
          rowKey: 'id'
        });

        Pagination.render(paginationContainer, {
          total: total,
          page: currentPage,
          size: pageSize,
          onChange: ({ page, size }) => {
            currentPage = page;
            pageSize = size;
            loadData();
          }
        });
      } catch (err) {
        tableContainer.innerHTML = `<div class="empty-state"><span class="material-symbols-outlined text-5xl mb-3 text-red-300">error</span><p class="text-sm text-red-500">${err.message}</p></div>`;
      }
    }

    function getColumns() {
      return [
        { key: 'drugCode', label: '药品编码', width: '140px',
          render: (v) => `<span class="font-mono text-xs text-gray-500">${v || '-'}</span>` },
        { key: 'drugName', label: '药品名称', width: '160px',
          render: (v, row) => `<span class="font-semibold text-[#002045]">${v || ''}</span>${row.genericName ? `<br/><span class="text-xs text-gray-400">${row.genericName}</span>` : ''}` },
        { key: 'specification', label: '规格', width: '110px' },
        { key: 'categoryName', label: '分类', width: '100px',
          render: (v) => v ? `<span class="badge badge-default">${v}</span>` : '-' },
        { key: 'rxFlag', label: '类型', width: '90px',
          render: (v) => StatusBadge.rxBadge(v) },
        { key: 'manufacturer', label: '生产企业', width: '160px',
          render: (v) => v ? `<span class="truncate block max-w-[150px]">${v}</span>` : '-' },
        { key: 'price', label: '零售价', width: '90px', align: 'right',
          render: (v) => `<span class="font-mono">${utils.formatMoney(v)}</span>` },
        { key: 'status', label: '状态', width: '70px', align: 'center',
          render: (v) => StatusBadge.badge(v, {'1':{label:'启用',class:'badge-success'},'0':{label:'停用',class:'badge-default'}}) },
        { key: 'createTime', label: '创建时间', width: '130px',
          render: (v) => `<span class="text-xs text-gray-500">${utils.formatDate(v, 'YYYY-MM-DD')}</span>` },
        { key: 'id', label: '操作', width: '120px', align: 'center',
          render: (v, row) => `
            <div class="actions-col justify-center">
              <button class="btn btn-ghost btn-sm text-blue-600 edit-btn" data-id="${v}">
                <span class="material-symbols-outlined text-sm">edit</span>
              </button>
              <button class="btn btn-ghost btn-sm text-red-500 delete-btn" data-id="${v}" data-name="${utils.escapeHtml(row.drugName || '')}">
                <span class="material-symbols-outlined text-sm">delete</span>
              </button>
            </div>` }
      ];
    }

    // ===== 事件绑定 =====
    document.getElementById('search-btn').addEventListener('click', function () {
      filters.keyword = document.getElementById('filter-keyword')?.value.trim() || undefined;
      const catId = document.getElementById('filter-categoryId')?.value;
      filters.categoryId = catId ? parseInt(catId) : undefined;
      const rx = document.getElementById('filter-rxFlag')?.value;
      filters.rxFlag = rx !== '' ? parseInt(rx) : undefined;
      const st = document.getElementById('filter-status')?.value;
      filters.status = st !== '' ? parseInt(st) : undefined;
      // 清理undefined
      Object.keys(filters).forEach(k => { if (filters[k] === undefined) delete filters[k]; });
      currentPage = 1;
      loadData();
    });

    document.getElementById('reset-btn').addEventListener('click', function () {
      document.getElementById('filter-keyword').value = '';
      document.getElementById('filter-categoryId').value = '';
      document.getElementById('filter-rxFlag').value = '';
      document.getElementById('filter-status').value = '';
      filters = {};
      currentPage = 1;
      loadData();
    });

    document.getElementById('add-drug-btn').addEventListener('click', () => showDrugForm(null));

    // 表格内的编辑/删除按钮（事件委托）
    tableContainer.addEventListener('click', function (e) {
      const editBtn = e.target.closest('.edit-btn');
      const deleteBtn = e.target.closest('.delete-btn');
      if (editBtn) {
        const id = editBtn.getAttribute('data-id');
        showDrugForm(id);
      }
      if (deleteBtn) {
        const id = deleteBtn.getAttribute('data-id');
        const name = deleteBtn.getAttribute('data-name');
        deleteDrug(id, name);
      }
    });

    // ===== 新增/编辑弹窗 =====
    async function showDrugForm(id) {
      let formData = {};
      const isEdit = !!id;

      if (isEdit) {
        try {
          formData = await api.getDrugById(id);
        } catch (err) {
          showToast('加载药品信息失败: ' + err.message, 'error');
          return;
        }
      }

      // 预加载分类选项
      let categoryOptions = '';
      try {
        const tree = await api.getCategoryTree();
        const flat = flattenTree(tree);
        categoryOptions = flat.map(c =>
          `<option value="${c.id}" ${String(c.id) === String(formData.categoryId || '') ? 'selected' : ''}>${'　'.repeat(c.level - 1)}${c.name}</option>`
        ).join('');
      } catch (e) {
        categoryOptions = '<option value="">加载失败</option>';
      }

      const m = new Modal({
        title: isEdit ? '编辑药品' : '新增药品',
        size: 'wide',
        confirmText: isEdit ? '保存更改' : '确认新增',
        content: `
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="form-label required">药品名称</label>
              <input class="form-input" id="drug-form-drugName" name="drugName" value="${utils.escapeHtml(formData.drugName || '')}" placeholder="商品名" />
              <p class="form-error" data-error="drugName"></p>
            </div>
            <div>
              <label class="form-label">通用名</label>
              <input class="form-input" id="drug-form-genericName" name="genericName" value="${utils.escapeHtml(formData.genericName || '')}" placeholder="通用名" />
            </div>
            <div>
              <label class="form-label required">药品分类</label>
              <select class="form-select" id="drug-form-categoryId" name="categoryId">
                <option value="">请选择</option>
                ${categoryOptions}
              </select>
              <p class="form-error" data-error="categoryId"></p>
            </div>
            <div>
              <label class="form-label required">药品类型</label>
              <select class="form-select" id="drug-form-rxFlag" name="rxFlag">
                <option value="0" ${formData.rxFlag === 0 ? 'selected' : ''}>OTC 非处方药</option>
                <option value="1" ${formData.rxFlag === 1 ? 'selected' : ''}>Rx 处方药</option>
              </select>
            </div>
            <div>
              <label class="form-label required">规格</label>
              <input class="form-input" id="drug-form-specification" name="specification" value="${utils.escapeHtml(formData.specification || '')}" placeholder="如：0.25g×24粒" />
              <p class="form-error" data-error="specification"></p>
            </div>
            <div>
              <label class="form-label required">单位</label>
              <input class="form-input" id="drug-form-unit" name="unit" value="${utils.escapeHtml(formData.unit || '盒')}" placeholder="盒/瓶/支" />
            </div>
            <div>
              <label class="form-label required">生产企业</label>
              <input class="form-input" id="drug-form-manufacturer" name="manufacturer" value="${utils.escapeHtml(formData.manufacturer || '')}" placeholder="生产企业全称" />
              <p class="form-error" data-error="manufacturer"></p>
            </div>
            <div>
              <label class="form-label required">批准文号</label>
              <input class="form-input" id="drug-form-approvalNum" name="approvalNum" value="${utils.escapeHtml(formData.approvalNum || '')}" placeholder="国药准字..." />
              <p class="form-error" data-error="approvalNum"></p>
            </div>
            <div>
              <label class="form-label required">零售价 (元)</label>
              <input class="form-input" id="drug-form-price" name="price" type="number" step="0.01" value="${formData.price || ''}" placeholder="0.00" />
              <p class="form-error" data-error="price"></p>
            </div>
            <div>
              <label class="form-label">库存预警下限</label>
              <input class="form-input" id="drug-form-stockWarning" name="stockWarning" type="number" value="${formData.stockWarning || 0}" />
            </div>
            <div class="col-span-2">
              <label class="form-label">备注</label>
              <textarea class="form-textarea" id="drug-form-remark" name="remark" rows="2" placeholder="可选备注信息">${utils.escapeHtml(formData.remark || '')}</textarea>
            </div>
          </div>
        `,
        onConfirm: async function () {
          const data = {
            drugName: document.getElementById('drug-form-drugName')?.value?.trim(),
            genericName: document.getElementById('drug-form-genericName')?.value?.trim(),
            categoryId: parseInt(document.getElementById('drug-form-categoryId')?.value || '0'),
            rxFlag: parseInt(document.getElementById('drug-form-rxFlag')?.value || '0'),
            specification: document.getElementById('drug-form-specification')?.value?.trim(),
            unit: document.getElementById('drug-form-unit')?.value?.trim(),
            manufacturer: document.getElementById('drug-form-manufacturer')?.value?.trim(),
            approvalNum: document.getElementById('drug-form-approvalNum')?.value?.trim(),
            price: parseFloat(document.getElementById('drug-form-price')?.value || '0'),
            stockWarning: parseInt(document.getElementById('drug-form-stockWarning')?.value || '0'),
            remark: document.getElementById('drug-form-remark')?.value?.trim(),
            status: 1
          };

          // 简单前端校验
          if (!data.drugName) { showToast('药品名称不能为空', 'error'); return false; }
          if (!data.categoryId) { showToast('请选择分类', 'error'); return false; }
          if (!data.specification) { showToast('规格不能为空', 'error'); return false; }
          if (!data.manufacturer) { showToast('生产企业不能为空', 'error'); return false; }
          if (!data.approvalNum) { showToast('批准文号不能为空', 'error'); return false; }
          if (!data.price || data.price <= 0) { showToast('请输入有效的零售价', 'error'); return false; }

          try {
            if (isEdit) {
              await api.updateDrug(id, data);
              showToast('药品信息已更新', 'success');
            } else {
              await api.createDrug(data);
              showToast('药品添加成功', 'success');
            }
            loadData();
          } catch (err) {
            showToast(err.message, 'error');
            return false;
          }
        }
      });
    }

    // ===== 删除药品 =====
    async function deleteDrug(id, name) {
      const confirmed = await new Promise(resolve => {
        const m = new Modal({
          title: '确认删除',
          content: `<p class="text-gray-600">确定要删除药品「<b>${name}</b>」吗？此操作不可恢复。</p>`,
          size: 'small',
          confirmText: '确认删除',
          confirmClass: 'btn-danger',
          onConfirm: () => resolve(true),
          onCancel: () => resolve(false),
          onClose: () => resolve(false)
        });
      });
      if (!confirmed) return;

      try {
        await api.deleteDrug(id);
        showToast('药品已删除', 'success');
        loadData();
      } catch (err) {
        showToast(err.message, 'error');
      }
    }

    // ===== 初始加载 =====
    await loadCategoryOptions();
    await loadData();
  }

  window.renderDrugInfo = renderDrugInfo;
})();
