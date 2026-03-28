// home.js — Homepage: featured products and categories

document.addEventListener('DOMContentLoaded', async () => {
    await Promise.all([loadFeaturedProducts(), loadCategories()]);
});

async function loadFeaturedProducts() {
    const grid = document.getElementById('featured-grid');
    if (!grid) return;
    grid.innerHTML = '<div class="skeleton" style="height:320px;border-radius:12px"></div>'.repeat(4);
    try {
        const resp = await API.products.getAll(0, 8, 'createdAt', 'desc');
        const products = resp?.data?.content || [];
        if (products.length === 0) { grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1"><p>No products yet.</p></div>'; return; }
        grid.innerHTML = products.map(p => {
            const inStock = p.stockQuantity > 0;
            return `
            <div class="product-card animate-fade-in">
                <div class="product-image-wrapper">
                    <a href="product-detail.html?id=${p.id}">
                        <img src="${p.imageUrl || 'https://via.placeholder.com/400x300'}" alt="${p.name}" loading="lazy"
                             onerror="this.src='https://via.placeholder.com/400x300?text=No+Image'">
                    </a>
                    ${!inStock ? '<span class="product-badge badge-out">Out of Stock</span>' : ''}
                </div>
                <div class="product-body">
                    <span class="product-category">${p.categoryName || ''}</span>
                    <a href="product-detail.html?id=${p.id}"><div class="product-name">${p.name}</div></a>
                    <div class="product-price">${formatCurrency(p.price)}</div>
                </div>
                <div class="product-actions">
                    <a href="product-detail.html?id=${p.id}" class="btn btn-secondary btn-sm" style="flex:1">View</a>
                    <button class="btn btn-primary btn-sm" style="flex:1" onclick="quickAdd(${p.id})" ${!inStock ? 'disabled' : ''}>
                        🛒 Add
                    </button>
                </div>
            </div>`;
        }).join('');
    } catch (err) {
        grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><div class="empty-state-icon">⚠️</div><p>${err.message}</p></div>`;
    }
}

async function loadCategories() {
    const grid = document.getElementById('categories-grid');
    if (!grid) return;
    try {
        const resp = await API.categories.getAll();
        const categories = resp?.data || [];
        grid.innerHTML = categories.map(c => `
            <a href="products.html?categoryId=${c.id}" class="category-card">
                <img src="${c.imageUrl || 'https://via.placeholder.com/400x225?text=' + encodeURIComponent(c.name)}"
                     alt="${c.name}" loading="lazy"
                     onerror="this.src='https://via.placeholder.com/400x225?text=${encodeURIComponent(c.name)}'">
                <div class="category-overlay">
                    <div>
                        <div class="category-name">${c.name}</div>
                        <div class="category-count">${c.productCount} products</div>
                    </div>
                </div>
            </a>`).join('');
    } catch (err) {
        if (grid) grid.innerHTML = '<p style="color:var(--text-muted)">Could not load categories.</p>';
    }
}

async function quickAdd(productId) {
    if (!Auth.isLoggedIn()) { showToast('Please login first', 'warning'); setTimeout(() => window.location.href = 'login.html', 1000); return; }
    try {
        await API.cart.add(productId, 1);
        showToast('Added to cart! 🛒', 'success');
        updateCartBadge();
    } catch (err) { showToast(err.message || 'Failed to add', 'error'); }
}

// Handle category filter from URL params on products page
if (window.location.pathname.includes('products.html')) {
    const params = new URLSearchParams(window.location.search);
    const catId = params.get('categoryId');
    if (catId) {
        document.addEventListener('DOMContentLoaded', () => {
            currentCategoryId = catId;
        });
    }
}
