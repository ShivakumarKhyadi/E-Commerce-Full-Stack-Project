// cart.js — Cart page logic

document.addEventListener('DOMContentLoaded', () => {
    if (!Auth.isLoggedIn()) { window.location.href = 'login.html'; return; }
    loadCart();
});

async function loadCart() {
    const container = document.getElementById('cart-items');
    const emptyState = document.getElementById('cart-empty');
    const cartContent = document.getElementById('cart-content');
    if (!container) return;

    container.innerHTML = '<div class="skeleton" style="height:100px;border-radius:12px;margin-bottom:12px"></div>'.repeat(3);

    try {
        const resp = await API.cart.get();
        const cart = resp?.data;
        if (!cart || !cart.cartItems || cart.cartItems.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
            if (cartContent) cartContent.style.display = 'none';
            return;
        }
        if (emptyState) emptyState.style.display = 'none';
        if (cartContent) cartContent.style.display = 'grid';
        renderCartItems(cart);
        renderSummary(cart);
    } catch (err) {
        container.innerHTML = `<div class="empty-state"><div class="empty-state-icon">⚠️</div><h3>Error loading cart</h3><p>${err.message}</p></div>`;
    }
}

function renderCartItems(cart) {
    const container = document.getElementById('cart-items');
    container.innerHTML = cart.cartItems.map(item => `
        <div class="cart-item" id="cart-item-${item.id}">
            <img class="cart-item-img"
                src="${item.productImageUrl || 'https://via.placeholder.com/80x80?text=Item'}"
                alt="${item.productName}"
                onerror="this.src='https://via.placeholder.com/80x80?text=Item'">
            <div class="cart-item-info">
                <div class="cart-item-name">${item.productName}</div>
                <div class="cart-item-price">${formatCurrency(item.price)} each</div>
                <div style="color:var(--text-muted);font-size:.8rem">Subtotal: ${formatCurrency(item.subtotal)}</div>
            </div>
            <div class="qty-controls">
                <button class="qty-btn" onclick="updateQty(${item.id}, ${item.quantity - 1})">−</button>
                <span class="qty-value" id="qty-${item.id}">${item.quantity}</span>
                <button class="qty-btn" onclick="updateQty(${item.id}, ${item.quantity + 1})">+</button>
            </div>
            <button class="btn btn-danger btn-sm" onclick="removeItem(${item.id})">🗑</button>
        </div>
    `).join('');
}

function renderSummary(cart) {
    const el = document.getElementById('cart-total');
    const itemCount = document.getElementById('cart-item-count');
    const subtotal = document.getElementById('cart-subtotal');
    if (el) el.textContent = formatCurrency(cart.totalAmount);
    if (itemCount) itemCount.textContent = cart.totalItems;
    if (subtotal) subtotal.textContent = formatCurrency(cart.totalAmount);
}

async function updateQty(itemId, newQty) {
    if (newQty < 0) return;
    try {
        const resp = await API.cart.update(itemId, newQty);
        const cart = resp?.data;
        if (cart) {
            if (!cart.cartItems || cart.cartItems.length === 0) {
                loadCart(); updateCartBadge(); return;
            }
            renderCartItems(cart);
            renderSummary(cart);
            updateCartBadge();
        }
    } catch (err) { showToast(err.message || 'Update failed', 'error'); }
}

async function removeItem(itemId) {
    try {
        const resp = await API.cart.remove(itemId);
        const cart = resp?.data;
        if (cart && cart.cartItems.length === 0) { loadCart(); updateCartBadge(); return; }
        if (cart) { renderCartItems(cart); renderSummary(cart); }
        updateCartBadge();
        showToast('Item removed', 'info');
    } catch (err) { showToast(err.message || 'Remove failed', 'error'); }
}

async function clearCart() {
    if (!confirm('Clear all items from cart?')) return;
    try {
        await API.cart.clear();
        loadCart();
        updateCartBadge();
        showToast('Cart cleared', 'info');
    } catch (err) { showToast(err.message, 'error'); }
}

function goToCheckout() {
    if (!Auth.isLoggedIn()) { window.location.href = 'login.html'; return; }
    window.location.href = 'checkout.html';
}
