const searchInput = document.getElementById('catalog-search');
const filterButtons = Array.from(document.querySelectorAll('[data-filter-category]'));
const cards = Array.from(document.querySelectorAll('[data-product-card]'));
const countEl = document.getElementById('catalog-count');
const emptyEl = document.getElementById('catalog-empty');
const resetBtn = document.getElementById('catalog-reset');
const emptyResetBtn = document.getElementById('empty-reset-btn');

let activeCategory = 'all';

function updateChipStyles() {
  filterButtons.forEach((btn) => {
    const isSelected = btn.dataset.filterCategory === activeCategory;
    btn.classList.toggle('bg-plum', isSelected);
    btn.classList.toggle('text-white', isSelected);
    btn.classList.toggle('shadow-sm', isSelected);
    btn.classList.toggle('hover:bg-plum-dark', isSelected);
    btn.classList.toggle('border', !isSelected);
    btn.classList.toggle('border-lilac', !isSelected);
    btn.classList.toggle('bg-blush/50', !isSelected);
    btn.classList.toggle('text-plum', !isSelected);
    btn.classList.toggle('hover:bg-blush-deep', !isSelected);
  });
}

function applyFilters() {
  const query = (searchInput && 'value' in searchInput ? String(searchInput.value) : '')
    .trim()
    .slice(0, 80)
    .toLowerCase();
  let visible = 0;

  cards.forEach((card) => {
    const cat = card.dataset.category ?? '';
    const name = card.dataset.name ?? '';
    const tags = card.dataset.tags ?? '';
    const matchesCat = activeCategory === 'all' || cat === activeCategory;
    const matchesQuery = !query || name.includes(query) || tags.includes(query);
    const show = matchesCat && matchesQuery;
    card.classList.toggle('hidden', !show);
    if (show) visible++;
  });

  if (countEl) {
    countEl.textContent =
      visible === 1 ? 'Mostrando 1 creación' : `Mostrando ${visible} creaciones`;
  }
  emptyEl?.classList.toggle('hidden', visible > 0);
  resetBtn?.classList.toggle('hidden', activeCategory === 'all' && !query);
}

function resetFilters() {
  activeCategory = 'all';
  if (searchInput && 'value' in searchInput) searchInput.value = '';
  const url = new URL(window.location.href);
  url.searchParams.delete('categoria');
  window.history.replaceState({}, '', url);
  updateChipStyles();
  applyFilters();
}

const initialParam = new URLSearchParams(window.location.search).get('categoria');
if (initialParam && filterButtons.some((b) => b.dataset.filterCategory === initialParam)) {
  activeCategory = initialParam;
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    activeCategory = btn.dataset.filterCategory ?? 'all';
    const url = new URL(window.location.href);
    if (activeCategory === 'all') {
      url.searchParams.delete('categoria');
    } else {
      url.searchParams.set('categoria', activeCategory);
    }
    window.history.replaceState({}, '', url);
    updateChipStyles();
    applyFilters();
  });
});

searchInput?.addEventListener('input', applyFilters);
resetBtn?.addEventListener('click', resetFilters);
emptyResetBtn?.addEventListener('click', resetFilters);

updateChipStyles();
applyFilters();
