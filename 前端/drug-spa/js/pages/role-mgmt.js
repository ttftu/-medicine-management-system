/**
 * role-mgmt.js — 角色管理（CRUD + 菜单权限分配）
 */
(function () {
  'use strict';

  async function renderRoleMgmt(container) {
    container.innerHTML = `
      <div class="flex items-center justify-between mb-4">
        <p class="text-sm text-gray-500">管理角色和菜单权限</p>
        <button id="add-role-btn" class="btn btn-primary">
          <span class="material-symbols-outlined text-sm">add</span> 新增角色
        </button>
      </div>
      <div class="card"><div class="card-body p-0"><div id="role-table-container"></div></div></div>
    `;

    const tableContainer = document.getElementById('role-table-container');
    document.getElementById('add-role-btn').addEventListener('click', () => showRoleForm(null));

    async function loadData() {
      try {
        tableContainer.innerHTML = '<div class="flex justify-center py-10"><span class="spinner large"></span></div>';
        const roles = await api.getRoleList();

        Table.render(tableContainer, {
          columns: [
            { key: 'id', label: 'ID', width: '60px' },
            { key: 'roleName', label: '角色名称', width: '140px',
              render: (v) => `<span class="font-semibold text-[#002045]">${v || '-'}</span>` },
            { key: 'roleCode', label: '角色编码', width: '140px',
              render: (v) => `<span class="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">${v || '-'}</span>` },
            { key: 'description', label: '描述', width: '200px',
              render: (v) => v ? `<span class="text-sm text-gray-500">${v}</span>` : '-' },
            { key: 'menuIds', label: '菜单权限', width: '100px', align: 'center',
              render: (v) => `<span class="badge ${v && v.length ? 'badge-info' : 'badge-default'}">${v ? v.length : 0} 项</span>` },
            { key: 'createTime', label: '创建时间', width: '130px',
              render: (v) => `<span class="text-xs text-gray-500">${utils.formatDate(v, 'YYYY-MM-DD')}</span>` },
            { key: 'id', label: '操作', width: '180px', align: 'center',
              render: (v, row) => `
                <div class="actions-col justify-center">
                  <button class="btn btn-ghost btn-sm text-blue-600 edit-role-btn" data-id="${v}">编辑</button>
                  <button class="btn btn-ghost btn-sm text-purple-600 menu-btn" data-id="${v}" data-name="${utils.escapeHtml(row.roleName)}">权限</button>
                  <button class="btn btn-ghost btn-sm text-red-500 del-role-btn" data-id="${v}" data-name="${utils.escapeHtml(row.roleName)}">删除</button>
                </div>` }
          ],
          data: roles, loading: false, emptyText: '暂无角色', rowKey: 'id'
        });

        bindButtons();
      } catch (err) {
        tableContainer.innerHTML = `<div class="empty-state"><span class="material-symbols-outlined text-5xl mb-3 text-red-300">error</span><p class="text-sm text-red-500">${err.message}</p></div>`;
      }
    }

    function bindButtons() {
      tableContainer.querySelectorAll('.edit-role-btn').forEach(b => b.addEventListener('click', function () { showRoleForm(this.getAttribute('data-id')); }));
      tableContainer.querySelectorAll('.menu-btn').forEach(b => b.addEventListener('click', function () { showMenuPermission(this.getAttribute('data-id'), this.getAttribute('data-name')); }));
      tableContainer.querySelectorAll('.del-role-btn').forEach(b => b.addEventListener('click', function () {
        const id = this.getAttribute('data-id');
        Modal.confirm('删除角色', `确定删除角色「${this.getAttribute('data-name')}」吗？`, async () => {
          await api.deleteRole(id); showToast('角色已删除', 'success'); loadData();
        });
      }));
    }

    // ===== 新增/编辑角色 =====
    async function showRoleForm(id) {
      const isEdit = !!id;
      let role = {};
      if (isEdit) { try { role = await api.getRoleById(id); } catch (err) { showToast(err.message, 'error'); return; } }

      new Modal({
        title: isEdit ? '编辑角色' : '新增角色', size: 'small', confirmText: isEdit ? '保存' : '创建',
        content: `
          <div class="space-y-4">
            <div><label class="form-label required">角色名称</label><input class="form-input" id="rf-roleName" value="${utils.escapeHtml(role.roleName||'')}" placeholder="如：系统管理员" /></div>
            <div><label class="form-label required">角色编码</label><input class="form-input" id="rf-roleCode" value="${utils.escapeHtml(role.roleCode||'')}" placeholder="如：ADMIN" /></div>
            <div><label class="form-label">描述</label><textarea class="form-textarea" id="rf-desc" rows="2" placeholder="角色描述">${utils.escapeHtml(role.description||'')}</textarea></div>
          </div>`,
        onConfirm: async function () {
          const data = {
            roleName: document.getElementById('rf-roleName')?.value?.trim(),
            roleCode: document.getElementById('rf-roleCode')?.value?.trim(),
            description: document.getElementById('rf-desc')?.value?.trim()
          };
          if (!data.roleName) { showToast('角色名称不能为空', 'error'); return false; }
          if (!data.roleCode) { showToast('角色编码不能为空', 'error'); return false; }
          try {
            if (isEdit) { await api.updateRole(id, data); showToast('角色已更新', 'success'); }
            else { await api.createRole(data); showToast('角色创建成功', 'success'); }
            loadData();
          } catch (err) { showToast(err.message, 'error'); return false; }
        }
      });
    }

    // ===== 菜单权限分配 =====
    async function showMenuPermission(roleId, roleName) {
      let menuTree = [], currentMenuIds = [];
      try {
        menuTree = await api.getMenuTree();
        currentMenuIds = await api.getRoleMenus(roleId);
      } catch (err) { showToast(err.message, 'error'); return; }

      const flatMenus = flattenMenu(menuTree);
      const checkboxesHTML = flatMenus.map(m => {
        const indent = '　'.repeat(m.level - 1);
        const isChecked = currentMenuIds.includes(m.id);
        return `<label class="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer">
          <input type="checkbox" class="menu-checkbox" value="${m.id}" ${isChecked ? 'checked' : ''} />
          <span class="text-sm">${indent}${m.type === 0 ? '📁' : m.type === 2 ? '🔘' : '📄'} ${m.name}</span>
          ${m.perms ? `<span class="text-xs text-gray-400 ml-auto">${m.perms}</span>` : ''}
        </label>`;
      }).join('');

      new Modal({
        title: `分配权限 — ${roleName}`, size: 'wide', confirmText: '保存权限',
        content: `<div class="space-y-0.5 max-h-[500px] overflow-y-auto">
          <div class="flex gap-2 mb-3">
            <button class="text-xs text-blue-600 hover:underline" id="select-all-menus">全选</button>
            <button class="text-xs text-gray-400 hover:underline" id="deselect-all-menus">取消全选</button>
          </div>
          ${checkboxesHTML}
        </div>`,
        onConfirm: async function () {
          const selected = Array.from(document.querySelectorAll('.menu-checkbox:checked')).map(cb => parseInt(cb.value));
          try { await api.assignRoleMenus(roleId, selected); showToast('权限已保存', 'success'); loadData(); }
          catch (err) { showToast(err.message, 'error'); return false; }
        }
      });

      document.getElementById('select-all-menus')?.addEventListener('click', () => document.querySelectorAll('.menu-checkbox').forEach(c => c.checked = true));
      document.getElementById('deselect-all-menus')?.addEventListener('click', () => document.querySelectorAll('.menu-checkbox').forEach(c => c.checked = false));
    }

    function flattenMenu(nodes, level) {
      level = level || 1;
      let result = [];
      for (const n of nodes) {
        result.push({ id: n.id, name: n.name, type: n.type, perms: n.perms, level });
        if (n.children) result = result.concat(flattenMenu(n.children, level + 1));
      }
      return result;
    }

    await loadData();
  }

  window.renderRoleMgmt = renderRoleMgmt;
})();
