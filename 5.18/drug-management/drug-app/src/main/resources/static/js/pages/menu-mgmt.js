/**
 * menu-mgmt.js — 菜单管理（树形展示 + CRUD）
 */
(function () {
  'use strict';

  async function renderMenuMgmt(container) {
    container.innerHTML = `
      <div class="flex gap-6 h-full">
        <div class="w-[35%] min-w-[300px] flex flex-col">
          <div class="card flex-1 flex flex-col">
            <div class="card-header">
              <span class="flex items-center gap-2"><span class="material-symbols-outlined text-[#1a365d]">account_tree</span> 菜单树</span>
              <button id="refresh-menu-btn" class="btn btn-ghost btn-sm"><span class="material-symbols-outlined">refresh</span></button>
            </div>
            <div class="card-body flex-1 overflow-y-auto" id="menu-tree-container">
              <div class="flex justify-center py-10"><span class="spinner large"></span></div>
            </div>
            <div class="card-footer">
              <button id="add-root-menu-btn" class="btn btn-primary btn-sm w-full"><span class="material-symbols-outlined text-sm">add</span> 新增顶级菜单</button>
            </div>
          </div>
        </div>
        <div class="flex-1">
          <div class="card">
            <div class="card-header">
              <span class="flex items-center gap-2"><span class="material-symbols-outlined text-[#1a365d]">edit_note</span><span id="menu-form-title">菜单属性</span></span>
            </div>
            <div class="card-body"><div id="menu-form-container" class="empty-state"><p class="text-sm text-gray-500">从左侧选择菜单或点击新增</p></div></div>
            <div id="menu-form-footer" class="card-footer hidden">
              <button id="del-menu-btn" class="btn btn-danger btn-sm mr-auto"><span class="material-symbols-outlined text-sm">delete</span> 删除</button>
              <button id="add-child-menu-btn" class="btn btn-secondary btn-sm"><span class="material-symbols-outlined text-sm">subdirectory_arrow_right</span> 新增子级</button>
              <button id="save-menu-btn" class="btn btn-primary btn-sm"><span class="material-symbols-outlined text-sm">save</span> 保存</button>
            </div>
          </div>
        </div>
      </div>
    `;

    const treeContainer = document.getElementById('menu-tree-container');
    const formContainer = document.getElementById('menu-form-container');
    const formFooter = document.getElementById('menu-form-footer');
    const formTitle = document.getElementById('menu-form-title');
    let currentMenu = null, menuTreeData = [];
    let formMode = 'view'; // 'view' | 'edit' | 'add'

    async function loadTree(selectId) {
      try {
        treeContainer.innerHTML = '<div class="flex justify-center py-10"><span class="spinner large"></span></div>';
        menuTreeData = await api.getMenuTree();
        Tree.render(treeContainer, menuTreeData, {
          onSelect: (node) => { loadMenuForm(node.id); },
          onContextMenu: (node, e) => showContextMenu(node, e),
          activeId: selectId,
          expandAll: true
        });
      } catch (err) {
        treeContainer.innerHTML = `<div class="empty-state"><p class="text-sm text-red-500">${err.message}</p></div>`;
      }
    }

    async function loadMenuForm(id) {
      const node = findNode(menuTreeData, id);
      if (!node) return;
      currentMenu = node;
      formMode = 'edit';
      formTitle.textContent = '编辑菜单';
      formFooter.classList.remove('hidden');
      renderForm(node);
    }

    function showAddForm(parentNode) {
      currentMenu = parentNode;
      formMode = 'add';
      formTitle.textContent = parentNode ? `新增子菜单 — ${parentNode.name}` : '新增顶级菜单';
      formFooter.classList.remove('hidden');
      renderForm({
        name: '', type: 1, path: '', component: '', icon: '', perms: '',
        sortOrder: 0, visible: 1, parentId: parentNode ? parentNode.id : 0
      });
    }

    function renderForm(data) {
      formContainer.innerHTML = `
        <div class="grid grid-cols-2 gap-4 max-w-2xl">
          <div><label class="form-label required">菜单名称</label><input class="form-input" id="mf-name" value="${utils.escapeHtml(data.name||'')}" /></div>
          <div><label class="form-label required">类型</label>
            <select class="form-select" id="mf-type">
              <option value="0" ${data.type===0?'selected':''}>目录</option>
              <option value="1" ${data.type===1||data.type==null?'selected':''}>菜单</option>
              <option value="2" ${data.type===2?'selected':''}>按钮</option>
            </select></div>
          <div><label class="form-label">路由路径</label><input class="form-input" id="mf-path" value="${utils.escapeHtml(data.path||'')}" placeholder="如：/system/user" /></div>
          <div><label class="form-label">组件路径</label><input class="form-input" id="mf-component" value="${utils.escapeHtml(data.component||'')}" placeholder="如：system/user/index" /></div>
          <div><label class="form-label">图标</label><input class="form-input" id="mf-icon" value="${utils.escapeHtml(data.icon||'')}" placeholder="Material Symbol 名称" /></div>
          <div><label class="form-label">权限标识</label><input class="form-input" id="mf-perms" value="${utils.escapeHtml(data.perms||'')}" placeholder="如：sys:user:list" /></div>
          <div><label class="form-label">排序号</label><input class="form-input" id="mf-sortOrder" type="number" value="${data.sortOrder||0}" /></div>
          <div><label class="form-label">是否可见</label>
            <select class="form-select" id="mf-visible"><option value="1" ${data.visible!==0?'selected':''}>可见</option><option value="0" ${data.visible===0?'selected':''}>隐藏</option></select></div>
          <div><label class="form-label">父菜单</label><input class="form-input bg-gray-50" value="${data.parentId ? findNode(menuTreeData, data.parentId)?.name || 'ID:'+data.parentId : '顶级菜单'}" readonly disabled /></div>
          <input type="hidden" id="mf-parentId" value="${data.parentId||0}" />
        </div>`;
    }

    // 保存
    document.getElementById('save-menu-btn').addEventListener('click', async function () {
      const data = {
        name: document.getElementById('mf-name')?.value?.trim(),
        type: parseInt(document.getElementById('mf-type')?.value || '1'),
        path: document.getElementById('mf-path')?.value?.trim(),
        component: document.getElementById('mf-component')?.value?.trim(),
        icon: document.getElementById('mf-icon')?.value?.trim(),
        perms: document.getElementById('mf-perms')?.value?.trim(),
        sortOrder: parseInt(document.getElementById('mf-sortOrder')?.value || '0'),
        visible: parseInt(document.getElementById('mf-visible')?.value || '1'),
        parentId: parseInt(document.getElementById('mf-parentId')?.value || '0')
      };
      if (!data.name) { showToast('菜单名称不能为空', 'error'); return; }
      try {
        if (formMode === 'add') { await api.createMenu(data); showToast('菜单创建成功', 'success'); }
        else if (currentMenu) { await api.updateMenu(currentMenu.id, data); showToast('菜单已保存', 'success'); }
        await loadTree(formMode === 'add' ? null : currentMenu?.id);
        if (formMode === 'add') { formContainer.innerHTML = '<div class="empty-state"><p class="text-sm text-gray-500">添加成功！请从左侧选择</p></div>'; formFooter.classList.add('hidden'); }
      } catch (err) { showToast(err.message, 'error'); }
    });

    // 删除
    document.getElementById('del-menu-btn').addEventListener('click', async function () {
      if (!currentMenu) return;
      Modal.confirm('删除菜单', `确定删除「${currentMenu.name}」吗？子菜单需先删除。`, async () => {
        await api.deleteMenu(currentMenu.id);
        showToast('菜单已删除', 'success');
        currentMenu = null; formFooter.classList.add('hidden');
        formContainer.innerHTML = '<div class="empty-state"><p class="text-sm text-gray-500">请从左侧选择</p></div>';
        await loadTree();
      });
    });

    document.getElementById('add-child-menu-btn').addEventListener('click', () => {
      if (currentMenu) showAddForm(currentMenu);
    });
    document.getElementById('add-root-menu-btn').addEventListener('click', () => showAddForm(null));
    document.getElementById('refresh-menu-btn').addEventListener('click', () => loadTree());

    function findNode(nodes, id) {
      for (const n of nodes) {
        if (String(n.id) === String(id)) return n;
        if (n.children) { const f = findNode(n.children, id); if (f) return f; }
      }
      return null;
    }

    await loadTree();
  }

  window.renderMenuMgmt = renderMenuMgmt;
})();
