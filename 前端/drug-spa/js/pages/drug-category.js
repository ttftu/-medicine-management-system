/**
 * drug-category.js — 药品分类管理（树 + 编辑表单）
 */
(function () {
  'use strict';

  async function renderDrugCategory(container) {
    let currentCategory = null;  // 当前选中的分类
    let treeData = [];

    container.innerHTML = `
      <div class="flex gap-6 h-full">
        <!-- 左侧：分类树 30% -->
        <div class="w-[30%] min-w-[280px] flex flex-col">
          <div class="card flex-1 flex flex-col">
            <div class="card-header">
              <span class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[#1a365d]">account_tree</span>
                分类导航
              </span>
              <button id="refresh-tree-btn" class="btn btn-ghost btn-sm" title="刷新">
                <span class="material-symbols-outlined">refresh</span>
              </button>
            </div>
            <div class="card-body flex-1 overflow-y-auto" id="category-tree-container">
              <div class="flex items-center justify-center py-10"><span class="spinner large"></span></div>
            </div>
            <div class="card-footer">
              <button id="add-root-category-btn" class="btn btn-primary btn-sm w-full">
                <span class="material-symbols-outlined text-sm">add</span> 新增顶级分类
              </button>
            </div>
          </div>
        </div>

        <!-- 右侧：编辑表单 70% -->
        <div class="flex-1">
          <div class="card">
            <div class="card-header">
              <span class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[#1a365d]">edit_note</span>
                <span id="form-title">分类属性编辑</span>
              </span>
              <span id="form-node-id" class="text-xs text-gray-400"></span>
            </div>
            <div class="card-body">
              <div id="category-form-container" class="empty-state">
                <span class="material-symbols-outlined text-5xl mb-3" style="color:#c4c6cf;">touch_app</span>
                <p class="text-sm text-gray-500">请从左侧选择分类或点击"新增"按钮</p>
              </div>
            </div>
            <div id="category-form-footer" class="card-footer hidden">
              <button id="delete-category-btn" class="btn btn-danger btn-sm mr-auto">
                <span class="material-symbols-outlined text-sm">delete</span> 删除分类
              </button>
              <button id="add-sibling-btn" class="btn btn-secondary btn-sm">
                <span class="material-symbols-outlined text-sm">add</span> 新增同级
              </button>
              <button id="add-child-btn" class="btn btn-secondary btn-sm">
                <span class="material-symbols-outlined text-sm">add</span> 新增子级
              </button>
              <button id="save-category-btn" class="btn btn-primary btn-sm">
                <span class="material-symbols-outlined text-sm">save</span> 保存更改
              </button>
            </div>
          </div>
        </div>
      </div>

      <!-- 右键菜单 -->
      <div id="context-menu" class="hidden fixed bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-[200] min-w-[160px]" style="top:0;left:0;">
        <button class="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2" data-action="add-child">
          <span class="material-symbols-outlined text-sm">subdirectory_arrow_right</span> 新增子分类
        </button>
        <button class="w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center gap-2" data-action="edit">
          <span class="material-symbols-outlined text-sm">edit</span> 编辑
        </button>
        <hr class="my-1" />
        <button class="w-full text-left px-4 py-2 text-sm hover:bg-red-50 text-red-600 flex items-center gap-2" data-action="delete">
          <span class="material-symbols-outlined text-sm">delete</span> 删除分类
        </button>
      </div>
    `;

    const treeContainer = document.getElementById('category-tree-container');
    const formContainer = document.getElementById('category-form-container');
    const formFooter = document.getElementById('category-form-footer');
    const formTitle = document.getElementById('form-title');
    const formNodeId = document.getElementById('form-node-id');
    const contextMenu = document.getElementById('context-menu');
    let contextMenuTarget = null;

    // ===== 加载分类树 =====
    async function loadTree(selectId) {
      try {
        treeContainer.innerHTML = '<div class="flex items-center justify-center py-10"><span class="spinner large"></span></div>';
        treeData = await api.getCategoryTree();
        Tree.render(treeContainer, treeData, {
          onSelect: (node) => loadCategoryForm(node.id),
          onContextMenu: (node, e) => showContextMenu(node, e),
          activeId: selectId,
          expandAll: true
        });
      } catch (err) {
        treeContainer.innerHTML = `<div class="empty-state"><span class="material-symbols-outlined text-5xl mb-3 text-red-300">error</span><p class="text-sm text-red-500">${err.message}</p></div>`;
      }
    }

    // ===== 加载编辑表单 =====
    async function loadCategoryForm(id) {
      const node = findNode(treeData, id);
      if (!node) return;

      currentCategory = node;
      formTitle.textContent = '编辑分类';
      formNodeId.textContent = '节点 ID: ' + id;
      formFooter.classList.remove('hidden');

      formContainer.innerHTML = `
        <div class="space-y-4 max-w-lg">
          <div>
            <label class="form-label required">分类名称</label>
            <input class="form-input" id="edit-category-name" name="name" value="${utils.escapeHtml(node.name || '')}" placeholder="请输入分类名称" />
            <p class="form-error" data-error="name"></p>
          </div>
          <div>
            <label class="form-label">父分类</label>
            <input class="form-input bg-gray-50" value="${getParentName(node.parentId)}" readonly disabled />
          </div>
          <div>
            <label class="form-label">排序号</label>
            <input class="form-input" id="edit-sort-order" name="sortOrder" type="number" value="${node.sortOrder || 0}" placeholder="数字越小排列越靠前" />
          </div>
          <div>
            <label class="form-label">状态</label>
            <div class="flex gap-4 mt-1">
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="status" value="1" ${node.status !== 0 ? 'checked' : ''} />
                <span class="text-sm">启用</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="status" value="0" ${node.status === 0 ? 'checked' : ''} />
                <span class="text-sm">停用</span>
              </label>
            </div>
          </div>
        </div>
      `;
    }

    // ===== 显示新增表单 =====
    function showAddForm(parentNode) {
      currentCategory = null;
      const parentName = parentNode ? parentNode.name : '顶级分类';
      const parentId = parentNode ? parentNode.id : 0;
      formTitle.textContent = parentNode ? `新增子分类 - ${parentName}` : '新增顶级分类';
      formNodeId.textContent = parentNode ? '父节点 ID: ' + parentId : '';
      formFooter.classList.remove('hidden');

      formContainer.innerHTML = `
        <div class="space-y-4 max-w-lg">
          <div>
            <label class="form-label required">分类名称</label>
            <input class="form-input" id="edit-category-name" name="name" value="" placeholder="请输入分类名称" />
            <p class="form-error" data-error="name"></p>
          </div>
          <div>
            <label class="form-label">父分类</label>
            <input class="form-input bg-gray-50" value="${parentName}" readonly disabled />
            <input type="hidden" id="edit-parent-id" value="${parentId}" />
          </div>
          <div>
            <label class="form-label">排序号</label>
            <input class="form-input" id="edit-sort-order" name="sortOrder" type="number" value="0" placeholder="数字越小排列越靠前" />
          </div>
          <div>
            <label class="form-label">状态</label>
            <div class="flex gap-4 mt-1">
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="status" value="1" checked />
                <span class="text-sm">启用</span>
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input type="radio" name="status" value="0" />
                <span class="text-sm">停用</span>
              </label>
            </div>
          </div>
        </div>
      `;

      // 标记为新增模式
      formContainer.setAttribute('data-mode', 'add');
      formContainer.setAttribute('data-parent-id', String(parentId));
    }

    // ===== 保存 =====
    document.getElementById('save-category-btn').addEventListener('click', async function () {
      Form.clearErrors(formContainer);
      const nameEl = document.getElementById('edit-category-name');
      const name = nameEl ? nameEl.value.trim() : '';
      if (!name) {
        Form.setFieldError(formContainer, 'name', '分类名称不能为空');
        nameEl?.classList.add('error');
        return;
      }

      const sortOrder = parseInt(document.getElementById('edit-sort-order')?.value || '0');
      const statusRadio = formContainer.querySelector('input[name="status"]:checked');
      const status = statusRadio ? parseInt(statusRadio.value) : 1;

      const mode = formContainer.getAttribute('data-mode');
      this.disabled = true;
      this.innerHTML = '<span class="spinner"></span> 保存中...';

      try {
        if (mode === 'add') {
          const parentId = parseInt(formContainer.getAttribute('data-parent-id') || '0');
          await api.createCategory({ name, parentId, sortOrder });
          showToast('分类创建成功', 'success');
        } else if (currentCategory) {
          await api.updateCategory(currentCategory.id, { name, parentId: currentCategory.parentId || 0, sortOrder });
          showToast('分类更新成功', 'success');
        }
        await loadTree(mode === 'add' ? null : currentCategory?.id);
        formContainer.removeAttribute('data-mode');
        formContainer.removeAttribute('data-parent-id');
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        this.disabled = false;
        this.innerHTML = '<span class="material-symbols-outlined text-sm">save</span> 保存更改';
      }
    });

    // ===== 删除 =====
    document.getElementById('delete-category-btn').addEventListener('click', async function () {
      if (!currentCategory) return;
      const confirm = await new Promise(resolve => {
        const m = new Modal({
          title: '确认删除',
          content: `<p class="text-gray-600">确定要删除分类「<b>${utils.escapeHtml(currentCategory.name)}</b>」吗？</p><p class="text-red-500 text-sm mt-2">如果存在子分类，将无法删除。</p>`,
          size: 'small',
          confirmText: '确认删除',
          confirmClass: 'btn-danger',
          onConfirm: () => resolve(true),
          onCancel: () => resolve(false),
          onClose: () => resolve(false)
        });
      });
      if (!confirm) return;

      try {
        await api.deleteCategory(currentCategory.id);
        showToast('分类已删除', 'success');
        currentCategory = null;
        formContainer.innerHTML = '<div class="empty-state"><p class="text-sm text-gray-500">请从左侧选择分类</p></div>';
        formFooter.classList.add('hidden');
        await loadTree();
      } catch (err) {
        showToast(err.message, 'error');
      }
    });

    // ===== 新增子级 =====
    document.getElementById('add-child-btn').addEventListener('click', () => {
      if (currentCategory) showAddForm(currentCategory);
    });

    // ===== 新增同级 =====
    document.getElementById('add-sibling-btn').addEventListener('click', () => {
      const parentId = currentCategory ? currentCategory.parentId : 0;
      const parentNode = parentId ? findNode(treeData, parentId) : null;
      showAddForm(parentNode);
    });

    // ===== 新增顶级 =====
    document.getElementById('add-root-category-btn').addEventListener('click', () => {
      showAddForm(null);
    });

    // ===== 刷新 =====
    document.getElementById('refresh-tree-btn').addEventListener('click', () => loadTree());

    // ===== 右键菜单 =====
    function showContextMenu(node, e) {
      contextMenuTarget = node;
      contextMenu.classList.remove('hidden');
      contextMenu.style.top = e.clientY + 'px';
      contextMenu.style.left = e.clientX + 'px';
    }

    document.addEventListener('click', (e) => {
      if (!contextMenu.contains(e.target)) {
        contextMenu.classList.add('hidden');
      }
    });

    contextMenu.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', function () {
        const action = this.getAttribute('data-action');
        contextMenu.classList.add('hidden');
        if (!contextMenuTarget) return;

        const node = contextMenuTarget;
        switch (action) {
          case 'add-child':
            showAddForm(node);
            break;
          case 'edit':
            loadCategoryForm(node.id);
            break;
          case 'delete':
            // 需要先选中再删除
            loadCategoryForm(node.id).then(() => {
              document.getElementById('delete-category-btn')?.click();
            });
            break;
        }
      });
    });

    // ===== 辅助函数 =====
    function findNode(nodes, id) {
      for (const node of nodes) {
        if (String(node.id) === String(id)) return node;
        if (node.children) {
          const found = findNode(node.children, id);
          if (found) return found;
        }
      }
      return null;
    }

    function getParentName(parentId) {
      if (!parentId || parentId === 0) return '顶级分类';
      const p = findNode(treeData, parentId);
      return p ? p.name : '未知分类';
    }

    // ===== 初始加载 =====
    await loadTree();
  }

  window.renderDrugCategory = renderDrugCategory;
})();
