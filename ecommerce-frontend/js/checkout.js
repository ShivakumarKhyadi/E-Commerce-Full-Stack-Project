// checkout.js — Order placement and payment

document.addEventListener('DOMContentLoaded', () => {
    if (!Auth.isLoggedIn()) { window.location.href = 'login.html'; return; }
    loadCartSummary();
    setupCheckoutForm();
});

async function loadCartSummary() {
    try {
        const resp = await API.cart.get();
        const cart = resp?.data;
        if (!cart || !cart.cartItems || cart.cartItems.length === 0) {
            showToast('Your cart is empty!', 'warning');
            setTimeout(() => window.location.href = 'cart.html', 1200);
            return;
        }
        renderOrderSummary(cart);
    } catch (err) { showToast(err.message, 'error'); }
}

function renderOrderSummary(cart) {
    const itemsEl = document.getElementById('summary-items');
    const totalEl = document.getElementById('summary-total');
    const subtotalEl = document.getElementById('summary-subtotal');
    if (itemsEl) {
        itemsEl.innerHTML = cart.cartItems.map(item => `
            <div class="summary-row">
                <span>${item.productName} × ${item.quantity}</span>
                <span>${formatCurrency(item.subtotal)}</span>
            </div>`).join('');
    }
    if (subtotalEl) subtotalEl.textContent = formatCurrency(cart.totalAmount);
    if (totalEl) totalEl.textContent = formatCurrency(cart.totalAmount);
}

function setupCheckoutForm() {
    const form = document.getElementById('checkout-form');
    if (!form) return;

    const user = Auth.getUser();
    if (user) {
        const addrInput = form.querySelector('#shippingAddress');
        if (addrInput && user.address) addrInput.value = user.address;
    }

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = form.querySelector('[type=submit]');
        const shippingAddress = form.querySelector('#shippingAddress').value.trim();
        const notes = form.querySelector('#notes')?.value.trim() || '';
        const paymentMethod = form.querySelector('input[name=paymentMethod]:checked')?.value || 'CARD';

        if (!shippingAddress) { showToast('Please enter shipping address', 'warning'); return; }

        setButtonLoading(btn, true, 'Placing order...');
        try {
            const resp = await API.orders.place({ shippingAddress, notes, paymentMethod });
            const order = resp?.data;
            if (order) {
                updateCartBadge();
                const payment = order.payment;
                const paySuccess = payment?.status === 'SUCCESS';
                showOrderConfirmation(order, paySuccess);
            }
        } catch (err) {
            showToast(err.message || 'Failed to place order', 'error');
        } finally { setButtonLoading(btn, false); }
    });

    document.querySelectorAll('.payment-method').forEach(method => {
        method.addEventListener('click', () => {
            document.querySelectorAll('.payment-method').forEach(m => m.classList.remove('selected'));
            method.classList.add('selected');
            const radio = method.querySelector('input[type=radio]');
            if (radio) radio.checked = true;
        });
    });
}

function showOrderConfirmation(order, paymentSuccess) {
    const overlay = document.getElementById('confirmation-modal');
    if (!overlay) return;
    const icon = document.getElementById('confirm-icon');
    const title = document.getElementById('confirm-title');
    const msg = document.getElementById('confirm-message');
    const orderId = document.getElementById('confirm-order-id');
    const payStatus = document.getElementById('confirm-pay-status');

    if (icon) icon.textContent = paymentSuccess ? '🎉' : '⚠️';
    if (title) title.textContent = paymentSuccess ? 'Order Placed!' : 'Order Placed — Payment Pending';
    if (msg) msg.textContent = paymentSuccess
        ? 'Your payment was successful. Your order is being processed.'
        : 'Your order was placed but payment failed. You can retry payment from My Orders.';
    if (orderId) orderId.textContent = '#' + order.id;
    if (payStatus) {
        payStatus.textContent = paymentSuccess ? 'SUCCESS' : 'FAILED';
        payStatus.className = `status-badge status-${paymentSuccess ? 'SUCCESS' : 'FAILED'}`;
    }
    overlay.style.display = 'flex';
}
