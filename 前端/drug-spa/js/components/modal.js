/**
 * modal.js — 模态框管理器
 * 用法:
 *   const m = Modal.open({ title: '标题', content: '<p>内容</p>', onConfirm: () => {...} });
 *   m.close();
 */
(function () {
  'use strict';

  class Modal {
    /**
     * @param {Object} options
     * @param {string} options.title     - 标题
     * @param {string} options.content   - 内部 HTML
     * @param {string} [options.size]    - 'default' | 'wide' | 'small'
     * @param {boolean} [options.showFooter=true] - 是否显示底部按钮
     * @param {string} [options.confirmText='确认']
     * @param {string} [options.cancelText='取消']
     * @param {string} [options.confirmClass='btn-primary']
     * @param {boolean} [options.showCancel=true]
     * @param {Function} [options.onConfirm] - 确认回调（返回 false 阻止关闭）
     * @param {Function} [options.onCancel]
     * @param {Function} [options.onClose]   - 关闭后回调
     */
    constructor(options) {
      this.options = Object.assign({
        title: '',
        content: '',
        size: 'default',
        showFooter: true,
        confirmText: '确认',
        cancelText: '取消',
        confirmClass: 'btn-primary',
        showCancel: true,
        onConfirm: null,
        onCancel: null,
        onClose: null
      }, options);

      this.overlay = null;
      this.panel = null;
      this._render();
      this._bindEvents();
    }

    _render() {
      const sizeClass = this.options.size === 'wide' ? 'modal-panel wide'
        : this.options.size === 'small' ? 'modal-panel small'
        : 'modal-panel';

      this.overlay = document.createElement('div');
      this.overlay.className = 'modal-overlay';
      this.overlay.innerHTML = `
        <div class="${sizeClass}">
          <div class="flex items-center justify-between px-5 py-4 border-b border-gray-100">
            <h3 class="text-base font-semibold text-gray-800">${this.options.title}</h3>
            <button class="modal-close-btn p-1 rounded hover:bg-gray-100 text-gray-400 hover:text-gray-600">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>
          <div class="modal-body px-5 py-4">${this.options.content}</div>
          ${this.options.showFooter ? `
          <div class="modal-footer flex items-center justify-end gap-3 px-5 py-3 border-t border-gray-100 bg-gray-50/50 rounded-b-xl">
            ${this.options.showCancel ? `<button class="modal-cancel-btn btn btn-secondary text-sm">${this.options.cancelText}</button>` : ''}
            <button class="modal-confirm-btn btn ${this.options.confirmClass} text-sm">${this.options.confirmText}</button>
          </div>` : ''}
        </div>
      `;

      document.body.appendChild(this.overlay);
      this.panel = this.overlay.querySelector('.modal-panel');

      // 防止背景滚动
      document.body.style.overflow = 'hidden';
    }

    _bindEvents() {
      // 点击遮罩关闭
      this.overlay.addEventListener('click', (e) => {
        if (e.target === this.overlay) this.close();
      });

      // 关闭按钮
      const closeBtn = this.overlay.querySelector('.modal-close-btn');
      if (closeBtn) {
        closeBtn.addEventListener('click', () => this.close());
      }

      // 取消按钮
      const cancelBtn = this.overlay.querySelector('.modal-cancel-btn');
      if (cancelBtn) {
        cancelBtn.addEventListener('click', () => {
          if (this.options.onCancel) this.options.onCancel();
          this.close();
        });
      }

      // 确认按钮
      const confirmBtn = this.overlay.querySelector('.modal-confirm-btn');
      if (confirmBtn) {
        confirmBtn.addEventListener('click', async () => {
          if (this.options.onConfirm) {
            // 设置 loading
            const origText = confirmBtn.innerHTML;
            confirmBtn.disabled = true;
            confirmBtn.innerHTML = '<span class="spinner"></span> 处理中...';
            try {
              const result = await this.options.onConfirm();
              if (result !== false) this.close();
            } catch (e) {
              console.error('Modal confirm error:', e);
            } finally {
              confirmBtn.disabled = false;
              confirmBtn.innerHTML = origText;
            }
          } else {
            this.close();
          }
        });
      }

      // Esc 关闭
      this._escHandler = (e) => {
        if (e.key === 'Escape') this.close();
      };
      document.addEventListener('keydown', this._escHandler);
    }

    /** 关闭模态框 */
    close() {
      if (this.overlay) {
        this.overlay.style.opacity = '0';
        this.overlay.style.transition = 'opacity 0.15s';
        setTimeout(() => {
          if (this.overlay && this.overlay.parentNode) {
            this.overlay.parentNode.removeChild(this.overlay);
          }
          document.body.style.overflow = '';
          document.removeEventListener('keydown', this._escHandler);
          if (this.options.onClose) this.options.onClose();
        }, 150);
      }
    }

    /** 获取模态框内部元素 */
    querySelector(selector) {
      return this.overlay ? this.overlay.querySelector(selector) : null;
    }

    /** 设置确认按钮 loading 状态 */
    setLoading(loading) {
      const btn = this.overlay ? this.overlay.querySelector('.modal-confirm-btn') : null;
      if (!btn) return;
      btn.disabled = loading;
      btn.innerHTML = loading
        ? '<span class="spinner"></span> 处理中...'
        : (this.options.confirmText || '确认');
    }

    // ===== 静态快捷方法 =====

    /** 确认对话框 */
    static confirm(title, message, onConfirm) {
      return new Modal({
        title: title || '确认操作',
        content: `<p class="text-gray-600">${message || '确定要执行此操作吗？'}</p>`,
        size: 'small',
        confirmText: '确认',
        confirmClass: 'btn-danger',
        onConfirm: onConfirm
      });
    }

    /** 提示对话框 */
    static alert(title, message) {
      return new Modal({
        title: title || '提示',
        content: `<p class="text-gray-600">${message || ''}</p>`,
        size: 'small',
        showCancel: false,
        confirmText: '知道了'
      });
    }

    /** 自定义内容对话框 */
    static open(options) {
      return new Modal(options);
    }
  }

  window.Modal = Modal;
})();
