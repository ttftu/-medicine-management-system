/**
 * user-mgmt.js — 用户管理（CRUD + 角色分配 + 密码重置 + 状态切换）
 */
(function () {
  'use strict';

  async function renderUserMgmt(container) {
    let currentPage = 1, pageSize = 20, filters = {};

    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-gray-500">管理系统用户，分配角色权限</p>
        <button id="add-user-btn" class="btn btn-primary">
          <span class="material-symbols-outlined text-sm">person_add</span> 新增用户
        </button>
      </div>
      <div class="card mb-4">
        <div class="card-body">
          <div class="filter-bar">
            <div class="filter-item">
              <label class="form-label">关键词</label>
              <input class="form-input" id="user-filter-keyword" placeholder="用户名/姓名/手机号" style="width:200px" />
            </div>
            <div class="filter-item">
              <label class="form-label">状态</label>
              <select class="form-select" id="user-filter-status" style="width:120px">
                <option value="">全部</option><option value="1">启用</option><option value="0">禁用</option>
              </select>
            </div>
            <div class="filter-item" style="align-self:flex-end">
              <button id="user-search-btn" class="btn btn-primary btn-sm"><span class="material-symbols-outlined text-sm">search</span> 查询</button>
            </div>
          </div>
        </div>
      </div>
      <div class="card"><div class="card-body p-0"><div id="user-table-container"></div></div></div>
      <div id="user-pagination-container"></div>
    `;

    const tableContainer = document.getElementById('user-table-container');
    const paginationContainer = document.getElementById('user-pagination-container');

    document.getElementById('add-user-btn').addEventListener('click', () => showUserForm(null));
    document.getElementById('user-search-btn').addEventListener('click', () => {
      filters.keyword = document.getElementById('user-filter-keyword')?.value?.trim() || undefined;
      const s = document.getElementById('user-filter-status')?.value;
      filters.status = s !== '' ? parseInt(s) : undefined;
      currentPage = 1; loadData();
    });

    async function loadData() {
      try {
        tableContainer.innerHTML = '<div class="flex justify-center py-10"><span class="spinner large"></span></div>';
        const params = { page: currentPage, size: pageSize, ...filters };
        Object.keys(params).forEach(k => { if (params[k] === undefined) delete params[k]; });
        const result = await api.getUserPage(params);
        const records = result.records || [];

        Table.render(tableContainer, {
          columns: [
            { key: 'id', label: 'ID', width: '60px' },
            { key: 'username', label: '用户名', width: '120px',
              render: (v) => `<span class="font-semibold text-[#002045]">${v || '-'}</span>` },
            { key: 'realName', label: '真实姓名', width: '100px' },
            { key: 'roleNames', label: '角色', width: '180px',
              render: (v) => v && v.length ? v.map(r => `<span class="badge badge-info mr-1">${r}</span>`).join('') : '<span class="text-gray-400">未分配</span>' },
            { key: 'phone', label: '手机号', width: '120px', render: (v) => v || '-' },
            { key: 'status', label: '状态', width: '70px', align: 'center',
              render: (v) => StatusBadge.badge(v, {'1':{label:'启用',class:'badge-success'},'0':{label:'禁用',class:'badge-danger'}}) },
            { key: 'createTime', label: '创建时间', width: '130px',
              render: (v) => `<span class="text-xs text-gray-500">${utils.formatDate(v, 'YYYY-MM-DD')}</span>` },
            { key: 'id', label: '操作', width: '240px', align: 'center',
              render: (v, row) => `
                <div class="actions-col justify-center">
                  <button class="btn btn-ghost btn-sm text-blue-600 edit-user-btn" data-id="${v}">编辑</button>
                  <button class="btn btn-ghost btn-sm text-purple-600 roles-btn" data-id="${v}" data-name="${utils.escapeHtml(row.username)}">角色</button>
                  <button class="btn btn-ghost btn-sm text-orange-500 reset-pwd-btn" data-id="${v}" data-name="${utils.escapeHtml(row.username)}">重置密码</button>
                  <button class="btn btn-ghost btn-sm ${row.status === 1 ? 'text-red-500' : 'text-green-600'} toggle-btn" data-id="${v}" data-status="${row.status}">
                    ${row.status === 1 ? '禁用' : '启用'}
                  </button>
                </div>` }
          ],
          data: records, loading: false, emptyText: '暂无用户', rowKey: 'id'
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
      tableContainer.querySelectorAll('.edit-user-btn').forEach(b => b.addEventListener('click', function () { showUserForm(this.getAttribute('data-id')); }));
      tableContainer.querySelectorAll('.roles-btn').forEach(b => b.addEventListener('click', function () { showRoleModal(this.getAttribute('data-id'), this.getAttribute('data-name')); }));
      tableContainer.querySelectorAll('.reset-pwd-btn').forEach(b => b.addEventListener('click', function () { showResetPwd(this.getAttribute('data-id'), this.getAttribute('data-name')); }));
      tableContainer.querySelectorAll('.toggle-btn').forEach(b => b.addEventListener('click', async function () {
        const id = this.getAttribute('data-id');
        try { await api.toggleUserStatus(id); showToast('状态已切换', 'success'); loadData(); }
        catch (err) { showToast(err.message, 'error'); }
      }));
    }

    // ===== 新增/编辑用户弹窗 =====
    async function showUserForm(id) {
      const isEdit = !!id;
      let user = {};
      if (isEdit) {
        try { user = await api.getUserById(id); } catch (err) { showToast(err.message, 'error'); return; }
      }

      new Modal({
        title: isEdit ? '编辑用户' : '新增用户', size: 'wide', confirmText: isEdit ? '保存' : '创建',
        content: `
          <div class="grid grid-cols-2 gap-4">
            <div><label class="form-label required">用户名</label><input class="form-input" id="uf-username" value="${utils.escapeHtml(user.username||'')}" placeholder="登录用户名" /></div>
            <div><label class="form-label ${isEdit ? '' : 'required'}">${isEdit ? '密码（留空不修改）' : '密码'}</label><input class="form-input" id="uf-password" type="password" placeholder="${isEdit ? '留空则不修改' : '至少6位'}" /></div>
            <div><label class="form-label required">真实姓名</label><input class="form-input" id="uf-realName" value="${utils.escapeHtml(user.realName||'')}" placeholder="真实姓名" /></div>
            <div><label class="form-label">手机号</label><input class="form-input" id="uf-phone" value="${utils.escapeHtml(user.phone||'')}" placeholder="手机号" /></div>
            <div class="col-span-2"><label class="form-label">邮箱</label><input class="form-input" id="uf-email" value="${utils.escapeHtml(user.email||'')}" placeholder="邮箱地址" /></div>
            <div><label class="form-label">状态</label>
              <select class="form-select" id="uf-status">
                <option value="1" ${user.status !== 0 ? 'selected' : ''}>启用</option>
                <option value="0" ${user.status === 0 ? 'selected' : ''}>禁用</option>
              </select>
            </div>
          </div>`,
        onConfirm: async function () {
          const data = {
            username: document.getElementById('uf-username')?.value?.trim(),
            password: document.getElementById('uf-password')?.value,
            realName: document.getElementById('uf-realName')?.value?.trim(),
            phone: document.getElementById('uf-phone')?.value?.trim(),
            email: document.getElementById('uf-email')?.value?.trim(),
            status: parseInt(document.getElementById('uf-status')?.value || '1')
          };
          if (!data.username) { showToast('用户名不能为空', 'error'); return false; }
          if (!data.realName) { showToast('真实姓名不能为空', 'error'); return false; }
          if (!isEdit && (!data.password || data.password.length < 6)) { showToast('密码至少6位', 'error'); return false; }
          if (isEdit && !data.password) delete data.password; // 编辑时不传密码
          try {
            if (isEdit) { await api.updateUser(id, data); showToast('用户已更新', 'success'); }
            else { await api.createUser(data); showToast('用户创建成功', 'success'); }
            loadData();
          } catch (err) { showToast(err.message, 'error'); return false; }
        }
      });
    }

    // ===== 角色分配弹窗 =====
    async function showRoleModal(userId, username) {
      let roles = [], userData = {};
      try {
        roles = await api.getRoleList();
        userData = await api.getUserById(userId);
      } catch (err) { showToast(err.message, 'error'); return; }

      const currentRoleIds = userData.roleIds || [];
      const checkboxesHTML = roles.map(r => `
        <label class="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer">
          <input type="checkbox" class="role-checkbox" value="${r.id}" ${currentRoleIds.some(id => String(id) === String(r.id)) ? 'checked' : ''} />
          <div><p class="text-sm font-medium">${r.roleName}</p><p class="text-xs text-gray-400">${r.roleCode} ${r.description || ''}</p></div>
        </label>`).join('');

      new Modal({
        title: `分配角色 — ${username}`, size: 'small', confirmText: '保存',
        content: `<div class="space-y-1 max-h-80 overflow-y-auto">${checkboxesHTML}</div>`,
        onConfirm: async function () {
          const selected = Array.from(document.querySelectorAll('.role-checkbox:checked')).map(cb => parseInt(cb.value));
          try { await api.assignUserRoles(userId, selected); showToast('角色分配成功', 'success'); loadData(); }
          catch (err) { showToast(err.message, 'error'); return false; }
        }
      });
    }

    // ===== 重置密码弹窗 =====
    function showResetPwd(userId, username) {
      new Modal({
        title: `重置密码 — ${username}`, size: 'small', confirmText: '确认重置',
        content: `<div>
          <label class="form-label required">新密码</label>
          <input class="form-input" id="reset-pwd-input" type="password" placeholder="至少6位" />
          <p class="text-xs text-gray-400 mt-2">重置后用户需要使用新密码登录</p>
        </div>`,
        onConfirm: async function () {
          const pwd = document.getElementById('reset-pwd-input')?.value;
          if (!pwd || pwd.length < 6) { showToast('密码至少6位', 'error'); return false; }
          try { await api.resetUserPwd(userId, pwd); showToast('密码已重置', 'success'); }
          catch (err) { showToast(err.message, 'error'); return false; }
        }
      });
    }

    await loadData();
  }

  window.renderUserMgmt = renderUserMgmt;
})();
