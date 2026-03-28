// products.js — Product listing, search, filter, pagination

let currentPage = 0;
let currentKeyword = '';
let currentCategoryId = '';
const PAGE_SIZE = 12;

document.addEventListener('DOMContentLoaded', async () => {
    await loadCategories();
    await loadProducts();
    setupSearch();
});

async function loadCategories() {
    try {
        const resp = await API.categories.getAll();
        const categories = resp?.data || [];
        const container = document.getElementById('category-filters');
        if (!container) return;
        const chips = categories.map(c =>
            `<button class="chip" data-id="${c.id}" onclick="filterByCategory(${c.id}, this)">${c.name}</button>`
        ).join('');
        container.innerHTML = `<button class="chip active" onclick="filterByCategory('', this)">All</button>${chips}`;
    } catch (_) {}
}

async function loadProducts() {
    const resp = await API.products.search(currentKeyword, currentCategoryId, currentPage, PAGE_SIZE);

    console.log("FULL RESPONSE:", resp);  // DEBUG

    const data = resp?.data;
    console.log("DATA:", data);

    const products = data?.content || [];
    console.log("PRODUCTS:", products);

    if (products.length === 0) {
        grid.innerHTML = `<div>No products found</div>`;
    return;
    }
    grid.innerHTML = products.map(renderProductCard).join('');

    grid.innerHTML = '<div class="skeleton" style="height:320px;border-radius:12px"></div>'.repeat(8);

    try {
        const resp = await API.products.search(currentKeyword, currentCategoryId, currentPage, PAGE_SIZE);
        const data = resp?.data?.content ? resp.data : resp;
        if (!data || data.content.length === 0) {
            grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
                <div class="empty-state-icon">🔍</div>
                <h3>No products found</h3>
                <p>Try a different search term or category.</p>
                <button class="btn btn-primary" onclick="resetFilters()">Clear Filters</button>
            </div>`;
            if (countEl) countEl.textContent = '0 products';
            renderPagination(0, 0);
            return;
        }
        if (countEl) countEl.textContent = `${data.totalElements} product${data.totalElements !== 1 ? 's' : ''} found`;
        grid.innerHTML = data.content.map(renderProductCard).join('');
        renderPagination(data.page, data.totalPages);
    } catch (err) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1">
            <div class="empty-state-icon">⚠️</div>
            <h3>Could not load products</h3>
            <p>${err.message}</p>
        </div>`;
    }
}

function renderProductCard(p) {
    const stockClass = p.stockQuantity === 0 ? 'out' : p.stockQuantity <= 5 ? 'low' : '';
    const stockText = p.stockQuantity === 0 ? 'Out of Stock' : p.stockQuantity <= 5 ? `Only ${p.stockQuantity} left` : 'In Stock';
    return `
    <div class="product-card animate-fade-in">
        <div class="product-image-wrapper">
            <a href="product-detail.html?id=${p.id}">
                <img src="${p.imageUrl || 'https://via.placeholder.com/400x300?text=No+Image'}"
                     alt="${p.name}" loading="lazy"
                     onerror="this.src='https://via.placeholder.com/400x300?text=No+Image'">
            </a>
            ${p.stockQuantity === 0 ? '<span class="product-badge badge-out">Out of Stock</span>' : ''}
        </div>
        <div class="product-body">
            <span class="product-category">${p.categoryName || ''}</span>
            <a href="product-detail.html?id=${p.id}"><div class="product-name">${p.name}</div></a>
            <div class="product-price">${formatCurrency(p.price)}</div>
            <div class="product-stock ${stockClass}">${stockText}</div>
        </div>
        <div class="product-actions">
            <a href="product-detail.html?id=${p.id}" class="btn btn-secondary btn-sm" style="flex:1">View</a>
            <button class="btn btn-primary btn-sm" style="flex:1"
                onclick="addToCart(${p.id})" ${p.stockQuantity === 0 ? 'disabled' : ''}>
                🛒 Add
            </button>
        </div>
    </div>`;
}

function renderPagination(currentPg, totalPages) {
    const container = document.getElementById('pagination');
    if (!container || totalPages <= 1) { if (container) container.innerHTML = ''; return; }
    let html = `<button class="page-btn" onclick="goToPage(${currentPg - 1})" ${currentPg === 0 ? 'disabled' : ''}>‹</button>`;
    for (let i = 0; i < totalPages; i++) {
        if (totalPages > 7 && Math.abs(i - currentPg) > 2 && i !== 0 && i !== totalPages - 1) {
            if (i === 1 || i === totalPages - 2) html += `<span style="color:var(--text-muted);padding:0 4px">…</span>`;
            continue;
        }
        html += `<button class="page-btn ${i === currentPg ? 'active' : ''}" onclick="goToPage(${i})">${i + 1}</button>`;
    }
    html += `<button class="page-btn" onclick="goToPage(${currentPg + 1})" ${currentPg >= totalPages - 1 ? 'disabled' : ''}>›</button>`;
    container.innerHTML = html;
}

function goToPage(page) {
    if (page < 0) return;
    currentPage = page;
    loadProducts();
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function filterByCategory(id, el) {
    currentCategoryId = id;
    currentPage = 0;
    document.querySelectorAll('.chip').forEach(c => c.classList.remove('active'));
    if (el) el.classList.add('active');
    loadProducts();
}

function resetFilters() {
    currentKeyword = '';
    currentCategoryId = '';
    currentPage = 0;
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.value = '';
    document.querySelectorAll('.chip').forEach((c, i) => c.classList.toggle('active', i === 0));
    loadProducts();
}

function setupSearch() {
    const input = document.getElementById('search-input');
    const btn = document.getElementById('search-btn');
    if (!input) return;
    let timeout;
    input.addEventListener('input', () => {
        clearTimeout(timeout);
        timeout = setTimeout(() => { currentKeyword = input.value.trim(); currentPage = 0; loadProducts(); }, 500);
    });
    if (btn) btn.addEventListener('click', () => { currentKeyword = input.value.trim(); currentPage = 0; loadProducts(); });
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { clearTimeout(timeout); currentKeyword = input.value.trim(); currentPage = 0; loadProducts(); } });
}

async function addToCart(productId) {
    if (!Auth.isLoggedIn()) { showToast('Please login to add items to cart', 'warning'); setTimeout(() => window.location.href = 'login.html', 1000); return; }
    try {
        await API.cart.add(productId, 1);
        showToast('Added to cart! 🛒', 'success');
        updateCartBadge();
    } catch (err) { showToast(err.message || 'Failed to add to cart', 'error'); }
}
