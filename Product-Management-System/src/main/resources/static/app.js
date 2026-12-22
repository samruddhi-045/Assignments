const grid = document.getElementById('product-grid');
const listState = document.getElementById('list-state');
const notice = document.getElementById('notice');
const editor = document.getElementById('editor');
const form = document.getElementById('product-form');
const formError = document.getElementById('form-error');
const categoryFilter = document.getElementById('category-filter');
const previous = document.getElementById('previous');
const next = document.getElementById('next');
const formatPrice = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const state = { page: 0, size: 10, category: '', sortBy: 'id', sortDir: 'asc', request: 0 };
let editingId = null;
let busy = false;

async function request(path = '', options = {}) {
    const response = await fetch(`/api/products${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json' }
    });
    if (response.status === 204) return null;
    const type = response.headers.get('content-type') || '';
    const data = type.includes('json') ? await response.json() : await response.text();
    if (!response.ok) {
        const message = response.status >= 500 ? 'The server could not complete the request.'
            : data?.detail || data?.message || `Request failed (${response.status}).`;
        throw new Error(message);
    }
    return data;
}

function showNotice(message = '', error = false) {
    notice.textContent = message;
    notice.classList.toggle('error', error);
    notice.hidden = !message;
}

function setListState(message = '', error = false) {
    listState.textContent = message;
    listState.classList.toggle('error', error);
    listState.hidden = !message;
}

function showFormError(message = '') {
    formError.textContent = message;
    formError.hidden = !message;
}

function setBusy(value) {
    busy = value;
    form.querySelectorAll('input, button').forEach(control => { control.disabled = value; });
}

function renderProducts(products) {
    const records = products.map(product => {
        const card = document.createElement('article');
        card.className = 'product-card';

        const meta = document.createElement('div');
        meta.className = 'card-meta';
        const category = document.createElement('span');
        category.className = 'card-category';
        category.textContent = product.category;
        const id = document.createElement('span');
        id.className = 'card-id';
        id.textContent = 'ID ' + product.id;
        meta.append(category, id);

        const name = document.createElement('h3');
        name.textContent = product.name;

        const values = document.createElement('dl');
        values.className = 'card-values';
        for (const [label, value] of [['Price', formatPrice.format(product.price)], ['Quantity', product.quantity]]) {
            const group = document.createElement('div');
            const term = document.createElement('dt');
            term.textContent = label;
            const detail = document.createElement('dd');
            detail.textContent = value;
            group.append(term, detail);
            values.append(group);
        }

        const actions = document.createElement('div');
        actions.className = 'card-actions';
        for (const [label, handler] of [['Edit', () => openEditor(product.id)], ['Delete', () => removeProduct(product)]]) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = label === 'Delete' ? 'row-button delete' : 'row-button';
            button.textContent = label;
            button.addEventListener('click', handler);
            actions.append(button);
        }
        card.append(meta, name, values, actions);
        return card;
    });
    grid.replaceChildren(...records);
}

async function loadProducts() {
    const version = ++state.request;
    const { page, size, category, sortBy, sortDir } = state;
    grid.replaceChildren();
    previous.disabled = true;
    next.disabled = true;
    setListState('Loading products…');
    const params = new URLSearchParams({ page, size, sort: `${sortBy},${sortDir}` });
    if (category) params.set('category', category);
    try {
        const result = await request(`?${params}`);
        if (version !== state.request) return;
        const details = result.page;
        const lastPage = Math.max(0, details.totalPages - 1);
        if (page > lastPage) {
            state.page = lastPage;
            return loadProducts();
        }
        renderProducts(result.content);
        document.getElementById('record-count').textContent = category
            ? `${details.totalElements} products in ${category}` : `${details.totalElements} products`;
        setListState(result.content.length ? '' : category ? 'No products match this category.' : 'No products yet. Use Add product to create a record.');
        document.getElementById('page-info').textContent = details.totalElements
            ? `${page * size + 1}–${page * size + result.content.length} of ${details.totalElements} products` : '0 products';
        previous.disabled = page === 0;
        next.disabled = page + 1 >= details.totalPages;
    } catch (error) {
        if (version !== state.request) return;
        document.getElementById('record-count').textContent = 'Products unavailable';
        document.getElementById('page-info').textContent = 'Products unavailable';
        setListState(`Could not load products. ${error.message} Use Refresh to try again.`, true);
    }
}

async function openEditor(id = null) {
    if (editor.open) return;
    editingId = id;
    form.reset();
    document.getElementById('editor-title').textContent = id == null ? 'Add product' : 'Edit product';
    showFormError();
    editor.showModal();
    setBusy(true);
    try {
        if (id != null) {
            const product = await request(`/${id}`);
            for (const field of ['name', 'category', 'price', 'quantity']) {
                form.elements.namedItem(field).value = product[field];
            }
        }
        setBusy(false);
        form.elements.namedItem('name').focus();
    } catch (error) {
        showFormError(`Could not load product. ${error.message}`);
        setBusy(false);
        document.getElementById('save-product').disabled = true;
    }
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || document.getElementById('save-product').disabled) return;
    const fields = new FormData(form);
    const product = {
        name: fields.get('name').trim(),
        category: fields.get('category').trim(),
        price: Number(fields.get('price')),
        quantity: Number(fields.get('quantity'))
    };
    const id = editingId;
    setBusy(true);
    showFormError();
    try {
        await request(id == null ? '' : `/${id}`, {
            method: id == null ? 'POST' : 'PUT',
            body: JSON.stringify(product)
        });
    } catch (error) {
        showFormError(error.message);
        return;
    } finally {
        setBusy(false);
    }
    editor.close();
    showNotice(id == null ? 'Product added successfully.' : 'Product updated successfully.');
    loadProducts();
});

async function removeProduct(product) {
    if (!window.confirm(`Delete ${product.name}?`)) return;
    try {
        await request(`/${product.id}`, { method: 'DELETE' });
        showNotice('Product deleted successfully.');
        loadProducts();
    } catch (error) {
        showNotice(error.message, true);
    }
}

function applyFilter(category) {
    state.category = category;
    state.page = 0;
    loadProducts();
}

function closeEditor() {
    if (!busy) editor.close();
}

document.getElementById('add-product').addEventListener('click', () => openEditor());
document.getElementById('close-editor').addEventListener('click', closeEditor);
document.getElementById('cancel-editor').addEventListener('click', closeEditor);
editor.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
document.getElementById('refresh').addEventListener('click', () => { showNotice(); loadProducts(); });
document.getElementById('filter-form').addEventListener('submit', event => {
    event.preventDefault();
    applyFilter(categoryFilter.value.trim());
});
document.getElementById('clear-filter').addEventListener('click', () => { categoryFilter.value = ''; applyFilter(''); });
document.getElementById('sort-field').addEventListener('change', event => { state.sortBy = event.target.value; state.page = 0; loadProducts(); });
document.getElementById('sort-direction').addEventListener('change', event => { state.sortDir = event.target.value; state.page = 0; loadProducts(); });
document.getElementById('page-size').addEventListener('change', event => { state.size = Number(event.target.value); state.page = 0; loadProducts(); });
previous.addEventListener('click', () => { state.page--; loadProducts(); });
next.addEventListener('click', () => { state.page++; loadProducts(); });
loadProducts();
