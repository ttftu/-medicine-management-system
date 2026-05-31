/**
 * statsCard.js — Dashboard 统计卡片
 */
(function () {
  'use strict';

  /**
   * @param {HTMLElement} container
   * @param {Array} cards - [{ icon, label, value, color, bgColor }]
   */
  function renderStatsCards(container, cards) {
    const colorMap = {
      blue:   { bg: 'bg-blue-50', text: 'text-blue-600', icon: 'bg-blue-100' },
      green:  { bg: 'bg-green-50', text: 'text-green-600', icon: 'bg-green-100' },
      orange: { bg: 'bg-orange-50', text: 'text-orange-600', icon: 'bg-orange-100' },
      red:    { bg: 'bg-red-50', text: 'text-red-600', icon: 'bg-red-100' },
      purple: { bg: 'bg-purple-50', text: 'text-purple-600', icon: 'bg-purple-100' },
      indigo: { bg: 'bg-indigo-50', text: 'text-indigo-600', icon: 'bg-indigo-100' }
    };

    container.innerHTML = cards.map(card => {
      const c = colorMap[card.color] || colorMap.blue;
      return `
        <div class="stats-card">
          <div class="stats-icon ${c.icon} ${c.text}">
            <span class="material-symbols-outlined">${card.icon || 'dashboard'}</span>
          </div>
          <div class="flex-1">
            <div class="stats-value">${card.value != null ? card.value : '-'}</div>
            <div class="stats-label">${card.label || ''}</div>
          </div>
        </div>`;
    }).join('');
  }

  window.StatsCard = { render: renderStatsCards };
})();
