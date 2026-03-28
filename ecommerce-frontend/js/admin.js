// admin.js — Admin dashboard

document.addEventListener('DOMContentLoaded', () => {
    if (!Auth.isLoggedIn() || !Auth.isAdmin()) {
        showToast('Admin access required', 'error');
        setTimeout(() => window.location.href = 'index.html', 1000);
        return;
    }
    loadDashboard();
    setupTabs();
});

async function loadDashboard() {
    await Promise.all([loadProducts(), loadOrders(), loadCategories()]);
}

// ===== TAB NAVIGATION =====
function setupTabs() {
    document.querySelectorAll('[data-tab]').forEach(btn => {
        btn.addEventListener('click', () => {
            const tabName = btn.dataset.tab;
            document.querySelectorAll('[data-tab]').forEach(b => b.classList.remove('active'));
            document.querySelectorAll('.tab-pane').forEach(p => p.style.display = 'none');
            btn.classList.add('active');
            const pane = document.getElementById(`tab-${tabName}`);
            if (pane) pane.style.display = 'block';
        });
    });
    const firstBtn = document.querySelector('[data-tab]');
    if (firstBtn) firstBtn.click();
}

// ===== PRODUCTS =====
async function loadProducts() {
    const tbody = document.getElementById('products-tbody');
    if (!tbody) return;
    try {
        const resp = await API.products.getAll(0, 50);
        const products = resp?.data?.content || [];
        tbody.innerHTML = products.map(p => `
            <tr>
                <td>${p.id}</td>
                <td><img src="${p.imageUrl || ''}" style="width:40px;height:40px;object-fit:cover;border-radius:6px;vertical-align:middle;margin-right:8px"
                         onerror="this.style.display='none'"> ${p.name}</td>
                <td>${p.categoryName || '—'}</td>
                <td>${formatCurrency(p.price)}</td>
                <td>${p.stockQuantity}</td>
                <td><span class="badge ${p.active ? 'badge-success' : 'badge-danger'}">${p.active ? 'Active' : 'Hidden'}</span></td>
                <td style="display:flex;gap:6px">
                    <button class="btn btn-secondary btn-sm" onclick="openEditProduct(${p.id})">Edit</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteProduct(${p.id})">Delete</button>
                </td>
            </tr>`).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--text-muted)">No products</td></tr>';
    } catch (err) { if (tbody) tbody.innerHTML = `<tr><td colspan="7">Error: ${err.message}</td></tr>`; }
}

async function deleteProduct(id) {
    if (!confirm('Delete this product?')) return;
    try {
        await API.products.delete(id);
        showToast('Product deleted', 'success');
        loadProducts();
    } catch (err) { showToast(err.message, 'error'); }
}

function openAddProduct() {
    document.getElementById('product-form-title').textContent = 'Add Product';
    document.getElementById('product-form').reset();
    document.getElementById('product-id').value = '';
    document.getElementById('product-modal').style.display = 'flex';
    loadCategorySelect();
}

async function openEditProduct(id) {
    try {
        const resp = await API.products.getById(id);
        const p = resp?.data;
        if (!p) return;
        document.getElementById('product-form-title').textContent = 'Edit Product';
        document.getElementById('product-id').value = p.id;
        document.getElementById('p-name').value = p.name;
        document.getElementById('p-description').value = p.description || '';
        document.getElementById('p-price').value = p.price;
        document.getElementById('p-stock').value = p.stockQuantity;
        document.getElementById('p-image').value = p.imageUrl || '';
        document.getElementById('product-modal').style.display = 'flex';
        await loadCategorySelect(p.categoryId);
    } catch (err) { showToast(err.message, 'error'); }
}

async function loadCategorySelect(selectedId) {
    const select = document.getElementById('p-category');
    if (!select) return;
    try {
        const resp = await API.categories.getAll();
        const cats = resp?.data || [];
        select.innerHTML = cats.map(c => `<option value="${c.id}" ${c.id == selectedId ? 'selected' : ''}>${c.name}</option>`).join('');
    } catch (_) {}
}

function closeProductModal() {
    document.getElementById('product-modal').style.display = 'none';
}

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('product-form');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const id = document.getElementById('product-id').value;
        const data = {
            name: document.getElementById('p-name').value,
            description: document.getElementById('p-description').value,
            price: parseFloat(document.getElementById('p-price').value),
            stockQuantity: parseInt(document.getElementById('p-stock').value),
            imageUrl: document.getElementById('p-image').value,
            categoryId: parseInt(document.getElementById('p-category').value)
        };
        try {
            if (id) { await API.products.update(id, data); showToast('Product updated!', 'success'); }
            else { await API.products.create(data); showToast('Product created!', 'success'); }
            closeProductModal();
            loadProducts();
        } catch (err) { showToast(err.message, 'error'); }
    });
});

// ===== ORDERS =====
async function loadOrders() {
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) return;
    try {
        const resp = await API.orders.getAll(0, 50);
        const orders = resp?.data?.content || [];
        tbody.innerHTML = orders.map(o => `
            <tr>
                <td>#${o.id}</td>
                <td>${o.userEmail || '—'}</td>
                <td>${formatCurrency(o.totalAmount)}</td>
                <td><span class="status-badge status-${o.status}">${o.status}</span></td>
                <td>${formatDate(o.createdAt)}</td>
                <td>
                    <select onchange="updateOrderStatus(${o.id}, this.value)" class="form-select" style="padding:6px 10px;font-size:.8rem;width:auto">
                        ${['PENDING','PROCESSING','SHIPPED','DELIVERED','CANCELLED'].map(s =>
                            `<option value="${s}" ${s === o.status ? 'selected' : ''}>${s}</option>`
                        ).join('')}
                    </select>
                </td>
            </tr>`).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">No orders</td></tr>';
    } catch (err) { if (tbody) tbody.innerHTML = `<tr><td colspan="6">Error: ${err.message}</td></tr>`; }
}

async function updateOrderStatus(id, status) {
    try {
        await API.orders.updateStatus(id, status);
        showToast('Status updated!', 'success');
    } catch (err) { showToast(err.message, 'error'); loadOrders(); }
}

// ===== CATEGORIES =====
async function loadCategories() {
    const tbody = document.getElementById('categories-tbody');
    if (!tbody) return;
    try {
        const resp = await API.categories.getAll();
        const cats = resp?.data || [];
        tbody.innerHTML = cats.map(c => `
            <tr>
                <td>${c.id}</td>
                <td>${c.name}</td>
                <td>${c.productCount || 0}</td>
                <td><span class="badge ${c.active ? 'badge-success' : 'badge-danger'}">${c.active ? 'Active' : 'Hidden'}</span></td>
                <td><button class="btn btn-danger btn-sm" onclick="deleteCategory(${c.id})">Delete</button></td>
            </tr>`).join('') || '<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">No categories</td></tr>';
    } catch (err) { if (tbody) tbody.innerHTML = `<tr><td colspan="5">Error: ${err.message}</td></tr>`; }
}

async function deleteCategory(id) {
    if (!confirm('Delete this category?')) return;
    try {
        await API.categories.delete(id);
        showToast('Category deleted', 'success');
        loadCategories();
    } catch (err) { showToast(err.message, 'error'); }
}

function openAddCategory() { document.getElementById('category-modal').style.display = 'flex'; }
function closeCategoryModal() { document.getElementById('category-modal').style.display = 'none'; }

document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('category-form');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const data = {
            name: document.getElementById('c-name').value,
            description: document.getElementById('c-description').value,
            imageUrl: document.getElementById('c-image').value
        };
        try {
            await API.categories.create(data);
            showToast('Category created!', 'success');
            closeCategoryModal();
            loadCategories();
            form.reset();
        } catch (err) { showToast(err.message, 'error'); }
    });
});
