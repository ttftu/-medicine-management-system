/**
 * login.js — 登录页面
 */
(function () {
  'use strict';

  async function renderLoginPage(container) {
    if (!container) return;

    container.innerHTML = `
      <div class="login-bg flex items-center justify-center min-h-screen p-4">
        <!-- 背景动画光晕 -->
        <div class="absolute inset-0 overflow-hidden pointer-events-none">
          <div class="absolute w-[600px] h-[600px] rounded-full bg-blue-400/10 blur-3xl -top-40 -right-40 animate-pulse"></div>
          <div class="absolute w-[400px] h-[400px] rounded-full bg-blue-300/10 blur-3xl -bottom-20 -left-20 animate-pulse" style="animation-delay:2s;"></div>
        </div>

        <div class="relative z-10 login-card w-full max-w-[420px]">
          <!-- Header -->
          <div class="px-8 pt-8 pb-6 text-center">
            <div class="w-16 h-16 mx-auto bg-[#1a365d] rounded-xl flex items-center justify-center mb-5 shadow-lg shadow-[#1a365d]/30">
              <span class="material-symbols-outlined text-white text-3xl" style="font-variation-settings:'FILL'1;">medical_services</span>
            </div>
            <h1 class="text-2xl font-bold text-[#002045] mb-1">药品管理系统</h1>
            <p class="text-gray-400 text-sm tracking-wider">Drug Management System</p>
          </div>

          <!-- Form -->
          <div class="px-8 pb-8">
            <form id="login-form" class="space-y-4">
              <!-- 用户名 -->
              <div>
                <label class="form-label required" for="login-username">用户名</label>
                <div class="relative">
                  <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <span class="material-symbols-outlined">person</span>
                  </span>
                  <input class="form-input pl-10" id="login-username" name="username"
                         type="text" placeholder="请输入用户名" autocomplete="username" />
                </div>
                <p class="form-error" id="login-username-error">请输入用户名</p>
              </div>

              <!-- 密码 -->
              <div>
                <label class="form-label required" for="login-password">密码</label>
                <div class="relative">
                  <span class="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">
                    <span class="material-symbols-outlined">lock</span>
                  </span>
                  <input class="form-input pl-10 pr-10" id="login-password" name="password"
                         type="password" placeholder="请输入密码" autocomplete="current-password" />
                  <button type="button" id="toggle-password"
                          class="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    <span class="material-symbols-outlined" id="eye-icon">visibility_off</span>
                  </button>
                </div>
                <p class="form-error" id="login-password-error">密码至少6位</p>
              </div>

              <!-- 全局错误 -->
              <div id="login-global-error" class="hidden px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700 flex items-center gap-2">
                <span class="material-symbols-outlined text-lg">error</span>
                <span id="login-error-msg"></span>
              </div>

              <!-- 提交按钮 -->
              <button type="submit" id="login-submit-btn"
                      class="w-full h-11 bg-[#1a365d] hover:bg-[#002045] text-white font-semibold rounded-lg transition-all active:scale-[0.98] flex items-center justify-center shadow-md shadow-[#1a365d]/20">
                <span id="login-btn-text">登 录</span>
                <div id="login-spinner" class="hidden spinner border-white/30 border-t-white"></div>
              </button>
            </form>

            <!-- 底部提示 -->
            <p class="text-center text-xs text-gray-400 mt-6">
              忘记密码？请联系系统管理员
            </p>
          </div>
        </div>
      </div>
    `;

    // ===== 事件绑定 =====
    const form = document.getElementById('login-form');
    const togglePwdBtn = document.getElementById('toggle-password');
    const pwdInput = document.getElementById('login-password');
    const usernameInput = document.getElementById('login-username');

    // 密码可见性切换
    togglePwdBtn.addEventListener('click', () => {
      const isPassword = pwdInput.type === 'password';
      pwdInput.type = isPassword ? 'text' : 'password';
      document.getElementById('eye-icon').textContent = isPassword ? 'visibility' : 'visibility_off';
    });

    // 表单提交
    form.addEventListener('submit', async (e) => {
      e.preventDefault();

      // 清理错误
      clearErrors();

      const username = usernameInput.value.trim();
      const password = pwdInput.value;

      // 验证
      let hasError = false;
      if (!username) {
        showFieldError('login-username-error', '请输入用户名');
        usernameInput.classList.add('error');
        hasError = true;
      }
      if (!password || password.length < 6) {
        showFieldError('login-password-error', '密码至少6位');
        pwdInput.classList.add('error');
        hasError = true;
      }
      if (hasError) {
        shakeCard();
        return;
      }

      // 设置 loading
      setLoading(true);

      try {
        // 调用后端登录接口
        const result = await api.login(username, password);

        // 存储 token
        window.store.setToken(result.token);

        // 获取用户信息 + 菜单
        try {
          const userInfo = await api.getUserInfo();
          window.store.setUserInfo(userInfo);
        } catch (infoErr) {
          // 获取用户信息失败，但 token 有效，用默认菜单
          console.warn('获取用户信息失败，使用默认菜单', infoErr);
          window.store.setUserInfo({
            userId: 0,
            username: result.username || username,
            realName: result.realName || username,
            menus: []
          });
        }

        // 登录成功动画
        const btn = document.getElementById('login-submit-btn');
        btn.classList.add('bg-green-600');
        document.getElementById('login-btn-text').textContent = '登录成功 ✓';

        // 跳转到工作台
        setTimeout(() => {
          window.navigate('#/dashboard');
        }, 500);

      } catch (err) {
        showGlobalError(err.message || '登录失败，请检查用户名和密码');
        shakeCard();
        setLoading(false);
      }
    });

    // 输入框清除错误
    [usernameInput, pwdInput].forEach(input => {
      input.addEventListener('input', () => {
        input.classList.remove('error');
        const errEl = document.getElementById(input.id + '-error');
        if (errEl) errEl.classList.remove('visible');
        document.getElementById('login-global-error').classList.add('hidden');
      });
    });

    // 回车键聚焦密码框
    usernameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && usernameInput.value.trim()) {
        e.preventDefault();
        pwdInput.focus();
      }
    });
  }

  // ===== 辅助函数 =====
  function clearErrors() {
    ['login-username-error', 'login-password-error'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.remove('visible');
    });
    ['login-username', 'login-password'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.classList.remove('error');
    });
    document.getElementById('login-global-error').classList.add('hidden');
  }

  function showFieldError(id, msg) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = msg;
      el.classList.add('visible');
    }
  }

  function showGlobalError(msg) {
    const container = document.getElementById('login-global-error');
    const msgEl = document.getElementById('login-error-msg');
    if (container && msgEl) {
      msgEl.textContent = msg;
      container.classList.remove('hidden');
    }
  }

  function setLoading(loading) {
    const btn = document.getElementById('login-submit-btn');
    const text = document.getElementById('login-btn-text');
    const spinner = document.getElementById('login-spinner');
    if (!btn || !text || !spinner) return;
    btn.disabled = loading;
    btn.classList.remove('bg-green-600');
    if (loading) {
      text.classList.add('hidden');
      spinner.classList.remove('hidden');
      btn.classList.add('opacity-80', 'cursor-not-allowed');
    } else {
      text.classList.remove('hidden');
      spinner.classList.add('hidden');
      btn.classList.remove('opacity-80', 'cursor-not-allowed');
    }
  }

  function shakeCard() {
    const card = document.querySelector('.login-card');
    if (card) {
      card.classList.add('error-shake');
      setTimeout(() => card.classList.remove('error-shake'), 400);
    }
  }

  // 暴露到全局
  window.renderLoginPage = renderLoginPage;
})();
