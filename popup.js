// Storage key
const STORAGE_KEY = 'themeFavorites';

let currentTheme = null;
let favorites = [];

// ── Init ──────────────────────────────────────────────────────────────────────

async function init() {
  favorites = await loadFavorites();
  currentTheme = await getCurrentTheme();
  renderCurrentTheme();
  renderFavorites();
}

// ── Storage ───────────────────────────────────────────────────────────────────

function loadFavorites() {
  return new Promise((resolve) => {
    chrome.storage.sync.get([STORAGE_KEY], (result) => {
      resolve(result[STORAGE_KEY] || []);
    });
  });
}

function saveFavorites() {
  return new Promise((resolve) => {
    chrome.storage.sync.set({ [STORAGE_KEY]: favorites }, resolve);
  });
}

// ── Theme Detection ───────────────────────────────────────────────────────────

function getCurrentTheme() {
  return new Promise((resolve) => {
    chrome.management.getAll((extensions) => {
      const theme = extensions.find(e => e.type === 'theme' && e.enabled);
      resolve(theme || null);
    });
  });
}

function getInstalledThemeIds() {
  return new Promise((resolve) => {
    chrome.management.getAll((extensions) => {
      const ids = extensions
        .filter(e => e.type === 'theme')
        .map(e => e.id);
      resolve(ids);
    });
  });
}

function isFavorited(id) {
  return favorites.some(f => f.id === id);
}

// ── Icon Helpers ──────────────────────────────────────────────────────────────

function getBestIcon(icons) {
  if (!icons || icons.length === 0) return null;
  const sorted = [...icons].sort((a, b) => b.size - a.size);
  return sorted[0].url;
}

function setIcon(imgEl, placeholderEl, iconUrl) {
  if (iconUrl) {
    imgEl.src = iconUrl;
    imgEl.onload = () => {
      imgEl.classList.add('loaded');
      placeholderEl.style.display = 'none';
    };
    imgEl.onerror = () => {
      imgEl.style.display = 'none';
      placeholderEl.style.display = '';
    };
  }
}

// ── Render Current Theme ──────────────────────────────────────────────────────

function renderCurrentTheme() {
  const nameEl = document.getElementById('current-name');
  const statusEl = document.getElementById('current-status');
  const iconEl = document.getElementById('current-icon');
  const placeholderEl = document.getElementById('current-icon-placeholder');
  const btn = document.getElementById('favorite-btn');

  if (!currentTheme) {
    nameEl.textContent = 'Chrome Default';
    statusEl.textContent = 'No theme extension active';
    btn.disabled = true;
    btn.title = 'Cannot save the default theme';
    return;
  }

  nameEl.textContent = currentTheme.name;

  const iconUrl = getBestIcon(currentTheme.icons);
  setIcon(iconEl, placeholderEl, iconUrl);

  const alreadySaved = isFavorited(currentTheme.id);
  if (alreadySaved) {
    statusEl.textContent = 'Already in your favorites';
    statusEl.className = 'current-status saved';
    btn.classList.add('is-saved');
    btn.title = 'Already saved';
  } else {
    statusEl.textContent = currentTheme.description || 'Active theme';
    statusEl.className = 'current-status';
    btn.classList.remove('is-saved');
    btn.title = 'Add to favorites';
  }

  btn.onclick = () => addCurrentToFavorites();
}

// ── Add to Favorites ──────────────────────────────────────────────────────────

async function addCurrentToFavorites() {
  if (!currentTheme || isFavorited(currentTheme.id)) return;

  const entry = {
    id: currentTheme.id,
    name: currentTheme.name,
    description: currentTheme.description || '',
    iconUrl: getBestIcon(currentTheme.icons) || null,
    addedAt: Date.now(),
  };

  favorites.unshift(entry);
  await saveFavorites();

  renderCurrentTheme();
  renderFavorites();
  showToast('★ Added to favorites', 'success');
}

// ── Remove from Favorites ─────────────────────────────────────────────────────

async function removeFavorite(id) {
  favorites = favorites.filter(f => f.id !== id);
  await saveFavorites();
  renderCurrentTheme();
  renderFavorites();
  showToast('Removed from favorites');
}

// ── Apply / Open Theme ────────────────────────────────────────────────────────

async function handleThemeAction(fav, isInstalled) {
  if (isInstalled) {
    // Apply it directly
    chrome.management.setEnabled(fav.id, true, () => {
      if (chrome.runtime.lastError) {
        showToast('Could not apply theme', 'error');
      } else {
        showToast('Theme applied!', 'success');
        // Refresh current theme display
        setTimeout(async () => {
          currentTheme = await getCurrentTheme();
          renderCurrentTheme();
          renderFavorites();
        }, 300);
      }
    });
  } else {
    // Open Web Store listing
    const url = `https://chromewebstore.google.com/detail/${fav.id}`;
    chrome.tabs.create({ url });
    showToast('Opening Chrome Web Store…');
  }
}

// ── Render Favorites List ─────────────────────────────────────────────────────

async function renderFavorites() {
  const listEl = document.getElementById('favorites-list');
  const emptyEl = document.getElementById('empty-state');

  if (favorites.length === 0) {
    listEl.innerHTML = '';
    listEl.appendChild(emptyEl);
    emptyEl.style.display = '';
    return;
  }

  emptyEl.style.display = 'none';

  const installedIds = await getInstalledThemeIds();
  const activeId = currentTheme ? currentTheme.id : null;

  // Keep empty state element but clear other items
  const existingItems = listEl.querySelectorAll('.fav-item');
  existingItems.forEach(el => el.remove());

  favorites.forEach(fav => {
    const isInstalled = installedIds.includes(fav.id);
    const isActive = fav.id === activeId;

    const item = document.createElement('div');
    item.className = 'fav-item' + (isActive ? ' is-active' : '');
    item.dataset.id = fav.id;

    // Badge
    let badgeHtml = '';
    if (isActive) {
      badgeHtml = `<span class="fav-badge active">ACTIVE</span>`;
    } else if (isInstalled) {
      badgeHtml = `<span class="fav-badge installed">INSTALLED</span>`;
    } else {
      badgeHtml = `<span class="fav-badge not-installed">GET</span>`;
    }

    // Action button label
    const actionLabel = isInstalled ? (isActive ? '✓' : '▶') : '↗';
    const actionTitle = isInstalled ? (isActive ? 'Currently active' : 'Apply theme') : 'Open in Web Store';

    item.innerHTML = `
      <div class="fav-icon-wrap">
        <img class="fav-icon" src="" alt="" />
        <div class="fav-icon-placeholder">◈</div>
      </div>
      <div class="fav-info">
        <div class="fav-name">${escapeHtml(fav.name)}</div>
        <div class="fav-meta">${badgeHtml}</div>
      </div>
      <div class="fav-actions">
        <button class="fav-action-btn apply" title="${actionTitle}">${actionLabel}</button>
        <button class="fav-action-btn remove" title="Remove from favorites">✕</button>
      </div>
    `;

    // Set icon
    const imgEl = item.querySelector('.fav-icon');
    const phEl = item.querySelector('.fav-icon-placeholder');
    if (fav.iconUrl) {
      setIcon(imgEl, phEl, fav.iconUrl);
    }

    // Apply button
    const applyBtn = item.querySelector('.fav-action-btn.apply');
    if (isActive) {
      applyBtn.disabled = true;
    } else {
      applyBtn.onclick = () => handleThemeAction(fav, isInstalled);
    }

    // Remove button
    item.querySelector('.fav-action-btn.remove').onclick = (e) => {
      e.stopPropagation();
      removeFavorite(fav.id);
    };

    listEl.appendChild(item);
  });
}

// ── Toast ─────────────────────────────────────────────────────────────────────

let toastTimer = null;

function showToast(message, type = '') {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.className = 'toast show' + (type ? ` ${type}` : '');

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.className = 'toast';
  }, 2000);
}

// ── Utils ─────────────────────────────────────────────────────────────────────

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Boot ──────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', init);
