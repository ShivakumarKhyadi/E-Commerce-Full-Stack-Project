// ==========================================
// api.js — Centralized API Client
// ==========================================

const API_BASE = 'http://localhost:8080/api';

// ===== Token Management =====
const Auth = {
    getToken: () => localStorage.getItem('token'),
    setToken: (token) => localStorage.setItem('token', token),
    removeToken: () => localStorage.removeItem('token'),
    getUser: () => {
        const u = localStorage.getItem('user');
        return u ? JSON.parse(u) : null;
    },
    setUser: (user) => localStorage.setItem('user', JSON.stringify(user)),
    removeUser: () => localStorage.removeItem('user'),
    isLoggedIn: () => !!localStorage.getItem('token'),
    isAdmin: () => {
        const user = Auth.getUser();
        return user && user.roles && user.roles.includes('ROLE_ADMIN');
    },
    logout: () => {
        Auth.removeToken();
        Auth.removeUser();
        window.location.href = '/login.html';
    }
};

// ===== Fetch Wrapper =====
async function apiFetch(endpoint, options = {}) {
    const token = Auth.getToken();
    const headers = {
        'Content-Type': 'application/json',
        ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
        ...options.headers
    };

    const config = { ...options, headers };
    const url = endpoint.startsWith('http') ? endpoint : `${API_BASE}${endpoint}`;

    try {
        const response = await fetch(url, config);
        const data = await response.json().catch(() => null);

        if (response.status === 401) {
            Auth.logout();
            return;
        }

        if (!response.ok) {
            const message = data?.message || `HTTP error ${response.status}`;
            throw new Error(message);
        }

        return data;
    } catch (err) {
        if (err.name === 'TypeError' && err.message.includes('fetch')) {
            throw new Error('Cannot connect to server. Please ensure the backend is running on port 8080.');
        }
        throw err;
    }
}

// ===== API Methods =====
const API = {
    // Auth
    auth: {
        login: (email, password) => apiFetch('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password })
        }),
        register: (data) => apiFetch('/auth/register', {
            method: 'POST',
            body: JSON.stringify(data)
        })
    },

    // Products
    products: {
        getAll: (page = 0, size = 12, sortBy = 'createdAt', sortDir = 'desc') =>
            apiFetch(`/products?page=${page}&size=${size}&sortBy=${sortBy}&sortDir=${sortDir}`),
        getById: (id) => apiFetch(`/products/${id}`),
        search: (keyword = '', categoryId = '', page = 0, size = 12) => {
            const params = new URLSearchParams();
            if (keyword) params.set('keyword', keyword);
            if (categoryId) params.set('categoryId', categoryId);
            params.set('page', page);
            params.set('size', size);
            return apiFetch(`/products/search?${params}`);
        },
        create: (data) => apiFetch('/products', { method: 'POST', body: JSON.stringify(data) }),
        update: (id, data) => apiFetch(`/products/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
        delete: (id) => apiFetch(`/products/${id}`, { method: 'DELETE' })
    },

    // Categories
    categories: {
        getAll: () => apiFetch('/categories'),
        getById: (id) => apiFetch(`/categories/${id}`),
        create: (data) => apiFetch('/categories', { method: 'POST', body: JSON.stringify(data) }),
        update: (id, data) => apiFetch(`/categories/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
        delete: (id) => apiFetch(`/categories/${id}`, { method: 'DELETE' })
    },

    // Cart
    cart: {
        get: () => apiFetch('/cart'),
        add: (productId, quantity) => apiFetch('/cart/add', {
            method: 'POST',
            body: JSON.stringify({ productId, quantity })
        }),
        update: (cartItemId, quantity) => apiFetch(`/cart/items/${cartItemId}?quantity=${quantity}`, { method: 'PUT' }),
        remove: (cartItemId) => apiFetch(`/cart/items/${cartItemId}`, { method: 'DELETE' }),
        clear: () => apiFetch('/cart/clear', { method: 'DELETE' })
    },

    // Orders
    orders: {
        place: (data) => apiFetch('/orders', { method: 'POST', body: JSON.stringify(data) }),
        getMyOrders: (page = 0, size = 10) => apiFetch(`/orders/my-orders?page=${page}&size=${size}`),
        getById: (id) => apiFetch(`/orders/${id}`),
        getAll: (page = 0, size = 20) => apiFetch(`/orders/all?page=${page}&size=${size}`),
        updateStatus: (id, status) => apiFetch(`/orders/${id}/status?status=${status}`, { method: 'PUT' })
    },

    // Payments
    payments: {
        getByOrderId: (orderId) => apiFetch(`/payments/order/${orderId}`),
        retry: (orderId, method) => apiFetch(`/payments/retry/${orderId}?paymentMethod=${method}`, { method: 'POST' })
    }
};

// ===== Toast Notification System =====
function initToasts() {
    if (!document.getElementById('toast-container')) {
        const container = document.createElement('div');
        container.id = 'toast-container';
        container.className = 'toast-container';
        document.body.appendChild(container);
    }
}

function showToast(message, type = 'info', duration = 4000) {
    initToasts();
    const icons = { success: '✅', error: '❌', warning: '⚠️', info: 'ℹ️' };
    const container = document.getElementById('toast-container');

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <span class="toast-icon">${icons[type] || icons.info}</span>
        <span class="toast-message">${message}</span>
    `;
    container.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 350);
    }, duration);
}

// ===== Loading State Helpers =====
function setButtonLoading(btn, loading, loadingText = 'Loading...') {
    if (!btn) return;
    if (loading) {
        btn._originalHTML = btn.innerHTML;
        btn.innerHTML = `<span class="loader"></span> ${loadingText}`;
        btn.disabled = true;
    } else {
        btn.innerHTML = btn._originalHTML || btn.innerHTML;
        btn.disabled = false;
    }
}

// ===== Cart Badge Updater =====
async function updateCartBadge() {
    const badge = document.getElementById('cart-count');
    if (!badge || !Auth.isLoggedIn()) return;
    try {
        const resp = await API.cart.get();
        if (resp?.data) {
            badge.textContent = resp.data.totalItems || 0;
            badge.style.display = resp.data.totalItems > 0 ? 'flex' : 'none';
        }
    } catch (_) {}
}

// ===== Currency Formatter =====
const formatCurrency = (amount) => '₹' + Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
});

// ===== Date Formatter =====
const formatDate = (dateStr) => {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric'
    });
};

// ===== Navbar Scroll Effect =====
function initNavbarScroll() {
    const nav = document.querySelector('.navbar');
    if (!nav) return;
    window.addEventListener('scroll', () => {
        nav.classList.toggle('scrolled', window.scrollY > 20);
    });
}

// ===== Mobile Nav Toggle =====
function initMobileNav() {
    const hamburger = document.getElementById('hamburger');
    const navLinks = document.querySelector('.nav-links');
    if (hamburger && navLinks) {
        hamburger.addEventListener('click', () => navLinks.classList.toggle('open'));
    }
}

// ===== Navbar Auth State =====
function renderNavAuth() {
    const navAuth = document.getElementById('nav-auth');
    if (!navAuth) return;
    if (Auth.isLoggedIn()) {
        const user = Auth.getUser();
        navAuth.innerHTML = `
            <span style="color:var(--text-secondary);font-size:.85rem;font-weight:500">
                Hi, ${user?.firstName || 'User'}
            </span>
            ${Auth.isAdmin() ? `<a href="admin.html" class="btn btn-outline btn-sm">⚙ Admin</a>` : ''}
            <button onclick="Auth.logout()" class="btn btn-secondary btn-sm">Logout</button>
        `;
    } else {
        navAuth.innerHTML = `
            <a href="login.html" class="btn btn-secondary btn-sm">Login</a>
            <a href="register.html" class="btn btn-primary btn-sm">Register</a>
        `;
    }
}

// ===== Active Nav Link =====
function setActiveNavLink() {
    const page = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.nav-link').forEach(link => {
        const href = link.getAttribute('href');
        link.classList.toggle('active', href === page);
    });
}

// ===== Init on DOM Ready =====
document.addEventListener('DOMContentLoaded', () => {
    initNavbarScroll();
    initMobileNav();
    renderNavAuth();
    setActiveNavLink();
    updateCartBadge();
});
