/**
 * tree.js — 递归树组件
 */
(function () {
  'use strict';

  /**
   * @param {HTMLElement} container
   * @param {Array} nodes - 树节点数组 [{ id, name, parentId, children: [...] }]
   * @param {Object} options
   * @param {Function} [options.onSelect] - 选中回调 (node)
   * @param {Function} [options.onContextMenu] - 右键菜单回调 (node, event)
   * @param {string} [options.activeId] - 当前选中的节点 ID
   * @param {boolean} [options.expandAll=false] - 是否全部展开
   */
  function renderTree(container, nodes, options) {
    options = Object.assign({
      onSelect: null,
      onContextMenu: null,
      activeId: null,
      expandAll: false
    }, options);

    if (!nodes || nodes.length === 0) {
      container.innerHTML = '<div class="empty-state"><p class="text-sm">暂无分类数据</p></div>';
      return;
    }

    // 构建树 HTML
    const topLevel = nodes.filter(n => !n.parentId || n.parentId === 0);
    let html = '<div class="tree-root">';
    for (const node of topLevel) {
      html += buildNodeHTML(node, 0, options);
    }
    html += '</div>';

    container.innerHTML = html;

    // 绑定事件
    bindEvents(container, options);
  }

  function buildNodeHTML(node, level, options) {
    const hasChildren = node.children && node.children.length > 0;
    const isActive = options.activeId != null && String(node.id) === String(options.activeId);
    const expanded = options.expandAll || (hasChildren && level === 0);
    const indent = level * 20;

    let html = `<div class="tree-node" data-id="${node.id}" data-level="${level}">
      <div class="tree-node-content ${isActive ? 'active' : ''}" style="padding-left:${indent + 8}px">
        <span class="tree-arrow ${expanded && hasChildren ? 'expanded' : ''}" data-action="toggle">
          ${hasChildren ? '<span class="material-symbols-outlined text-sm">chevron_right</span>' : '<span class="w-5"></span>'}
        </span>
        <span class="material-symbols-outlined text-base ${hasChildren ? 'text-yellow-600' : 'text-gray-400'}">
          ${hasChildren ? 'folder' : 'description'}
        </span>
        <span class="flex-1 truncate">${window.utils ? window.utils.escapeHtml(node.name) : node.name}</span>
      </div>`;

    if (hasChildren) {
      html += `<div class="tree-children ${expanded ? '' : 'hidden'}">`;
      for (const child of node.children) {
        html += buildNodeHTML(child, level + 1, options);
      }
      html += '</div>';
    }

    html += '</div>';
    return html;
  }

  function bindEvents(container, options) {
    // 点击事件
    container.querySelectorAll('.tree-node-content').forEach(el => {
      el.addEventListener('click', function (e) {
        const nodeEl = this.parentElement;
        const id = nodeEl.getAttribute('data-id');
        const name = this.querySelector('.flex-1')?.textContent || '';

        // 展开/折叠
        const arrow = this.querySelector('[data-action="toggle"]');
        if (arrow && e.target.closest('[data-action="toggle"]')) {
          arrow.classList.toggle('expanded');
          const children = nodeEl.querySelector(':scope > .tree-children');
          if (children) children.classList.toggle('hidden');
          return;
        }

        // 选中
        container.querySelectorAll('.tree-node-content.active').forEach(a => a.classList.remove('active'));
        this.classList.add('active');

        if (options.onSelect) {
          options.onSelect({ id: id, name: name });
        }
      });

      // 右键菜单
      el.addEventListener('contextmenu', function (e) {
        e.preventDefault();
        if (options.onContextMenu) {
          const id = this.parentElement.getAttribute('data-id');
          const name = this.querySelector('.flex-1')?.textContent || '';
          options.onContextMenu({ id: id, name: name }, e);
        }
      });
    });
  }

  window.Tree = { render: renderTree };
})();
