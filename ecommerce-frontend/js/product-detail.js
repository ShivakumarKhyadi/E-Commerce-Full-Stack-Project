// product-detail.js — Product detail page

document.addEventListener('DOMContentLoaded', async () => {
    const params = new URLSearchParams(window.location.search);
    const id = params.get('id');
    if (!id) { window.location.href = 'products.html'; return; }
    await loadProduct(id);
});

async function loadProduct(id) {
    try {
        const resp = await API.products.getById(id);
        const p = resp?.data;
        if (!p) { showToast('Product not found', 'error'); return; }
        renderProduct(p);
    } catch (err) {
        document.getElementById('product-container').innerHTML = `
            <div class="empty-state"><div class="empty-state-icon">❌</div>
            <h3>Product not found</h3><p>${err.message}</p>
            <a href="products.html" class="btn btn-primary">Back to Products</a></div>`;
    }
}

function renderProduct(p) {
    document.title = `${p.name} — ShopStar`;
    const el = document.getElementById('product-container');
    if (!el) return;
    const inStock = p.stockQuantity > 0;
    el.innerHTML = `
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:start" class="product-detail-grid">
        <div>
            <div style="border-radius:20px;overflow:hidden;aspect-ratio:1;background:var(--bg-secondary)">
                <img src="${p.imageUrl || 'https://via.placeholder.com/600x600?text=No+Image'}"
                     alt="${p.name}" style="width:100%;height:100%;object-fit:cover"
                     onerror="this.src='https://via.placeholder.com/600x600?text=No+Image'">
            </div>
        </div>
        <div>
            <div class="breadcrumb" style="margin-bottom:16px">
                <a href="index.html">Home</a> › <a href="products.html">Products</a> › <span>${p.name}</span>
            </div>
            <span class="badge badge-primary" style="margin-bottom:12px">${p.categoryName || 'Uncategorized'}</span>
            <h1 style="font-family:'Outfit',sans-serif;font-size:2rem;font-weight:700;margin:12px 0">${p.name}</h1>
            <div style="font-size:2rem;font-weight:800;color:var(--secondary);margin:16px 0">${formatCurrency(p.price)}</div>
            <div style="color:var(--text-secondary);line-height:1.8;margin-bottom:24px">${p.description || 'No description available.'}</div>
            <div style="display:flex;gap:12px;align-items:center;margin-bottom:24px">
                <span class="${inStock ? 'badge badge-success' : 'badge badge-danger'}">
                    ${inStock ? '✓ In Stock' : '✗ Out of Stock'}
                </span>
                ${inStock && p.stockQuantity <= 10 ? `<span class="badge badge-warning">Only ${p.stockQuantity} left</span>` : ''}
            </div>
            <div style="display:flex;gap:12px;align-items:center;margin-bottom:28px">
                <label style="font-size:.85rem;color:var(--text-secondary);font-weight:600">QTY</label>
                <div class="qty-controls" style="background:var(--bg-glass)">
                    <button class="qty-btn" onclick="changeQty(-1)">−</button>
                    <span class="qty-value" id="qty-display">1</span>
                    <button class="qty-btn" onclick="changeQty(1)">+</button>
                </div>
            </div>
            <div style="display:flex;gap:12px;flex-wrap:wrap">
                <button class="btn btn-primary btn-lg" onclick="addToCart(${p.id})" ${!inStock ? 'disabled' : ''} id="add-to-cart-btn">
                    🛒 Add to Cart
                </button>
                <button class="btn btn-secondary btn-lg" onclick="buyNow(${p.id})" ${!inStock ? 'disabled' : ''}>
                    ⚡ Buy Now
                </button>
            </div>
            <div style="margin-top:32px;padding-top:24px;border-top:1px solid var(--border)">
                <div style="display:flex;gap:24px;flex-wrap:wrap">
                    <div style="text-align:center"><div style="font-size:1.5rem">🚚</div><div style="font-size:.78rem;color:var(--text-muted)">Free Delivery</div></div>
                    <div style="text-align:center"><div style="font-size:1.5rem">🔄</div><div style="font-size:.78rem;color:var(--text-muted)">Easy Returns</div></div>
                    <div style="text-align:center"><div style="font-size:1.5rem">🔒</div><div style="font-size:.78rem;color:var(--text-muted)">Secure Payment</div></div>
                </div>
            </div>
        </div>
    </div>`;

    // Mobile responsive
    const grid = el.querySelector('.product-detail-grid');
    if (window.innerWidth < 768 && grid) {
        grid.style.gridTemplateColumns = '1fr';
    }
}

let currentQty = 1;
function changeQty(delta) {
    currentQty = Math.max(1, currentQty + delta);
    const el = document.getElementById('qty-display');
    if (el) el.textContent = currentQty;
}

async function addToCart(productId) {
    if (!Auth.isLoggedIn()) { showToast('Please login to add items to cart', 'warning'); setTimeout(() => window.location.href = 'login.html', 1000); return; }
    const btn = document.getElementById('add-to-cart-btn');
    setButtonLoading(btn, true, 'Adding...');
    try {
        await API.cart.add(productId, currentQty);
        showToast(`Added ${currentQty} item(s) to cart! 🛒`, 'success');
        updateCartBadge();
    } catch (err) { showToast(err.message || 'Failed to add', 'error'); }
    finally { setButtonLoading(btn, false); }
}

async function buyNow(productId) {
    if (!Auth.isLoggedIn()) { window.location.href = 'login.html'; return; }
    try {
        await API.cart.add(productId, currentQty);
        updateCartBadge();
        window.location.href = 'checkout.html';
    } catch (err) { showToast(err.message || 'Failed', 'error'); }
}
