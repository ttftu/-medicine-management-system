/**
 * store.js — 全局状态管理
 * 存储 token、用户信息、菜单树，提供登录/退出方法
 */
(function () {
  'use strict';

  const STORAGE_KEY_TOKEN = 'drug_token';
  const STORAGE_KEY_USER = 'drug_user';
  const STORAGE_KEY_MENUS = 'drug_menus';

  const store = {
    // ===== 状态数据 =====
    token: null,
    user: null,       // { userId, username, realName, phone, avatar }
    menus: [],        // 菜单树（SysMenu[]）

    // ===== Token 管理 =====
    setToken(token) {
      this.token = token;
      if (token) {
        localStorage.setItem(STORAGE_KEY_TOKEN, token);
      } else {
        localStorage.removeItem(STORAGE_KEY_TOKEN);
      }
    },

    getToken() {
      if (!this.token) {
        this.token = localStorage.getItem(STORAGE_KEY_TOKEN) || null;
      }
      return this.token;
    },

    // ===== 用户信息 =====
    setUserInfo(info) {
      this.user = {
        userId: info.userId,
        username: info.username,
        realName: info.realName || info.username,
        phone: info.phone || '',
        avatar: info.avatar || ''
      };
      this.menus = info.menus || [];
      // 持久化到 localStorage（避免刷新后重新请求 /auth/info）
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(this.user));
      localStorage.setItem(STORAGE_KEY_MENUS, JSON.stringify(this.menus));
    },

    getUserInfo() {
      if (!this.user) {
        try {
          const raw = localStorage.getItem(STORAGE_KEY_USER);
          if (raw) this.user = JSON.parse(raw);
        } catch (e) { /* ignore */ }
      }
      return this.user;
    },

    getMenus() {
      if (!this.menus || this.menus.length === 0) {
        try {
          const raw = localStorage.getItem(STORAGE_KEY_MENUS);
          if (raw) this.menus = JSON.parse(raw);
        } catch (e) { /* ignore */ }
      }
      return this.menus;
    },

    // ===== 登录状态 =====
    isLoggedIn() {
      return !!this.getToken();
    },

    // ===== 清除（退出登录） =====
    clear() {
      this.token = null;
      this.user = null;
      this.menus = [];
      localStorage.removeItem(STORAGE_KEY_TOKEN);
      localStorage.removeItem(STORAGE_KEY_USER);
      localStorage.removeItem(STORAGE_KEY_MENUS);
    }
  };

  // 挂载到全局
  window.store = store;

  // 启动时从 localStorage 恢复
  store.getToken();
  store.getUserInfo();
  store.getMenus();
})();
