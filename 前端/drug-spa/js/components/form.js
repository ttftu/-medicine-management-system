/**
 * form.js — 表单辅助工具
 */
(function () {
  'use strict';

  /**
   * 序列化表单数据为对象
   */
  function serialize(formEl) {
    const data = {};
    const inputs = formEl.querySelectorAll('input, select, textarea');
    inputs.forEach(el => {
      if (el.name && !el.disabled && el.type !== 'checkbox' && el.type !== 'radio') {
        data[el.name] = el.value;
      } else if (el.name && (el.type === 'checkbox' || el.type === 'radio') && el.checked) {
        data[el.name] = el.value;
      }
    });
    return data;
  }

  /**
   * 填充表单数据
   */
  function populate(formEl, data) {
    for (const [key, value] of Object.entries(data)) {
      const el = formEl.querySelector(`[name="${key}"]`);
      if (!el) continue;
      if (el.type === 'checkbox' || el.type === 'radio') {
        el.checked = (el.value == value);
      } else {
        el.value = value != null ? value : '';
      }
    }
  }

  /**
   * 清除表单所有错误状态
   */
  function clearErrors(formEl) {
    formEl.querySelectorAll('.form-error.visible').forEach(el => el.classList.remove('visible'));
    formEl.querySelectorAll('.form-input.error, .form-select.error, .form-textarea.error')
      .forEach(el => el.classList.remove('error'));
  }

  /**
   * 显示字段错误
   */
  function setFieldError(formEl, fieldName, message) {
    const input = formEl.querySelector(`[name="${fieldName}"]`);
    const errorEl = formEl.querySelector(`[data-error="${fieldName}"]`);
    if (input) input.classList.add('error');
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.classList.add('visible');
    }
  }

  /**
   * 生成表单字段 HTML
   */
  function fieldHTML(config) {
    const { name, label, type, required, placeholder, options, value, readonly, disabled } = config;
    const requiredClass = required ? ' required' : '';
    const readonlyAttr = readonly ? ' readonly' : '';
    const disabledAttr = disabled ? ' disabled' : '';

    let inputHTML = '';
    switch (type) {
      case 'select':
        inputHTML = `<select class="form-select" name="${name}"${disabledAttr}>
          ${(options || []).map(o => {
            const sel = (value != null && o.value == value) ? ' selected' : '';
            return `<option value="${o.value}"${sel}>${o.label}</option>`;
          }).join('')}
        </select>`;
        break;
      case 'textarea':
        inputHTML = `<textarea class="form-textarea" name="${name}" placeholder="${placeholder || ''}" rows="${config.rows || 3}"${readonlyAttr}${disabledAttr}>${value || ''}</textarea>`;
        break;
      default:
        inputHTML = `<input class="form-input" type="${type || 'text'}" name="${name}" placeholder="${placeholder || ''}" value="${value || ''}"${readonlyAttr}${disabledAttr} />`;
    }

    return `
      <div class="filter-item">
        <label class="form-label${requiredClass}">${label || ''}</label>
        ${inputHTML}
        <p class="form-error" data-error="${name}"></p>
      </div>`;
  }

  window.Form = { serialize, populate, clearErrors, setFieldError, fieldHTML };
})();
