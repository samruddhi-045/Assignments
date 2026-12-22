const views = {
    students: {
        title: 'Students',
        singular: 'student',
        headers: ['Name', 'Email', 'Age', 'Department'],
        sort: [['id', 'ID'], ['firstName', 'First name'], ['lastName', 'Last name'], ['age', 'Age'], ['email', 'Email']],
        cells: student => [`${student.firstName} ${student.lastName}`, student.email, student.age, student.department?.name ?? 'Unassigned']
    },
    departments: {
        title: 'Departments',
        singular: 'department',
        headers: ['Name', 'Description'],
        sort: [['id', 'ID'], ['name', 'Name']],
        cells: department => [department.name, department.description || '—']
    }
};

const elements = Object.fromEntries([
    'page-title', 'table-title', 'add-record', 'sort-field', 'sort-direction', 'refresh',
    'table-head', 'table-body', 'list-state', 'page-info', 'previous', 'next', 'notice',
    'student-count', 'department-count', 'editor', 'editor-form', 'editor-title',
    'form-fields', 'form-error', 'save-record', 'close-editor', 'cancel-editor'
].map(id => [id, document.getElementById(id)]));

const state = { view: 'students', page: 0, size: 8, sortBy: 'id', sortDir: 'asc', request: 0 };
let editing = null;
let saving = false;

async function api(path, options = {}) {
    const response = await fetch(`/api/${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options.headers }
    });
    const type = response.headers.get('content-type') || '';
    const data = type.includes('json') ? await response.json() : await response.text();
    if (!response.ok) {
        const message = response.status >= 500 ? 'The server could not complete the request.'
            : data?.errors ? Object.values(data.errors).join(' ') : data?.message || data?.detail || `Request failed (${response.status}).`;
        throw new Error(message);
    }
    return data;
}

function listUrl(view, page, size, sortBy = 'id', sortDir = 'asc') {
    return `${view}?${new URLSearchParams({ page, size, sortBy, sortDir })}`;
}

function showNotice(message = '', error = false) {
    elements.notice.textContent = message;
    elements.notice.classList.toggle('error', error);
    elements.notice.hidden = !message;
}

function setListState(message = '', error = false) {
    elements['list-state'].textContent = message;
    elements['list-state'].hidden = !message;
    elements['list-state'].classList.toggle('error', error);
}

function setBusy(busy) {
    saving = busy;
    elements['save-record'].disabled = busy;
    elements['close-editor'].disabled = busy;
    elements['cancel-editor'].disabled = busy;
    elements['form-fields'].querySelectorAll('input, select, textarea').forEach(control => { control.disabled = busy; });
}

function configureView(view) {
    const config = views[view];
    state.view = view;
    state.page = 0;
    state.sortBy = 'id';
    state.sortDir = 'asc';
    elements['page-title'].textContent = config.title;
    elements['table-title'].textContent = `${config.singular[0].toUpperCase()}${config.singular.slice(1)} records`;
    elements['add-record'].textContent = `+ Add ${config.singular}`;
    elements['sort-field'].replaceChildren(...config.sort.map(([value, label]) => new Option(label, value)));
    elements['sort-direction'].value = state.sortDir;
    document.querySelectorAll('[data-view]').forEach(button => {
        const active = button.dataset.view === view;
        button.setAttribute('aria-pressed', String(active));
        button.classList.toggle(button.classList.contains('nav-item') ? 'active' : 'selected', active);
    });
    const row = document.createElement('tr');
    [...config.headers, 'Actions'].forEach(heading => {
        const th = document.createElement('th');
        th.scope = 'col';
        th.textContent = heading;
        if (heading === 'Actions') th.className = 'actions';
        row.append(th);
    });
    elements['table-head'].replaceChildren(row);
    showNotice();
    loadRecords();
}

function renderRows(records, view) {
    const rows = records.map(record => {
        const row = document.createElement('tr');
        for (const [index, value] of views[view].cells(record).entries()) {
            const cell = document.createElement('td');
            cell.dataset.label = views[view].headers[index];
            cell.textContent = value;
            row.append(cell);
        }
        const actions = document.createElement('td');
        actions.className = 'actions';
        for (const [label, handler] of [['Edit', () => openEditor(record.id)], ['Delete', () => deleteRecord(record.id)]]) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = `row-button${label === 'Delete' ? ' delete' : ''}`;
            button.textContent = label;
            button.addEventListener('click', handler);
            actions.append(button);
        }
        row.append(actions);
        return row;
    });
    elements['table-body'].replaceChildren(...rows);
}

async function loadRecords() {
    const request = ++state.request;
    const { view, page, size, sortBy, sortDir } = state;
    elements['table-body'].replaceChildren();
    elements.previous.disabled = true;
    elements.next.disabled = true;
    setListState(`Loading ${view}…`);
    try {
        const result = await api(listUrl(view, page, size, sortBy, sortDir));
        if (request !== state.request) return;
        const lastPage = Math.max(0, result.totalPages - 1);
        if (page > lastPage) {
            state.page = lastPage;
            return loadRecords();
        }
        renderRows(result.content, view);
        setListState(result.content.length ? '' : `No ${view} yet. Use the Add button to create a record.`);
        elements['page-info'].textContent = result.totalElements
            ? `${page * size + 1}–${page * size + result.content.length} of ${result.totalElements} records`
            : '0 records';
        elements.previous.disabled = page === 0;
        elements.next.disabled = page + 1 >= result.totalPages;
    } catch (error) {
        if (request !== state.request) return;
        setListState(`Could not load ${view}. ${error.message} Use Refresh to try again.`, true);
        elements['page-info'].textContent = 'Records unavailable';
    }
}

async function loadCounts() {
    const totals = [['students', 'student-count'], ['departments', 'department-count']];
    await Promise.all(totals.map(async ([view, id]) => {
        try {
            const result = await api(listUrl(view, 0, 1));
            elements[id].textContent = result.totalElements;
        } catch {
            elements[id].textContent = '—';
        }
    }));
}

function showFormError(message = '') {
    elements['form-error'].textContent = message;
    elements['form-error'].hidden = !message;
}

async function departmentOptions(select, selected) {
    let page = 0;
    let result;
    do {
        result = await api(listUrl('departments', page++, 100, 'name'));
        result.content.forEach(department => select.add(new Option(department.name, department.id)));
    } while (page < result.totalPages);
    select.value = selected == null ? '' : String(selected);
}

async function openEditor(id = null) {
    if (elements.editor.open) return;
    const view = state.view;
    editing = { view, id };
    const config = views[view];
    elements['editor-title'].textContent = `${id == null ? 'Add' : 'Edit'} ${config.singular}`;
    elements['form-fields'].replaceChildren(document.getElementById(`${view}-fields`).content.cloneNode(true));
    showFormError();
    elements.editor.showModal();
    setBusy(true);
    try {
        const record = id == null ? {} : await api(`${view}/${id}`);
        const form = elements['editor-form'];
        for (const [key, value] of Object.entries(record)) {
            const input = form.elements.namedItem(key);
            if (input && key !== 'department') input.value = value ?? '';
        }
        if (view === 'students') await departmentOptions(form.elements.namedItem('department'), record.department?.id);
        setBusy(false);
        form.querySelector('input').focus();
    } catch (error) {
        showFormError(`Could not load the form. ${error.message}`);
        setBusy(false);
        elements['save-record'].disabled = true;
    }
}

function closeEditor() {
    if (!saving) elements.editor.close();
}

elements['editor-form'].addEventListener('submit', async event => {
    event.preventDefault();
    if (!editing || saving) return;
    const { view, id } = editing;
    const fields = new FormData(event.target);
    const payload = view === 'students' ? {
        firstName: fields.get('firstName').trim(),
        lastName: fields.get('lastName').trim(),
        email: fields.get('email').trim(),
        age: Number(fields.get('age')),
        department: fields.get('department') ? { id: Number(fields.get('department')) } : null
    } : { name: fields.get('name').trim(), description: fields.get('description').trim() };
    setBusy(true);
    showFormError();
    try {
        await api(id == null ? view : `${view}/${id}`, {
            method: id == null ? 'POST' : 'PUT',
            body: JSON.stringify(payload)
        });
        setBusy(false);
        elements.editor.close();
        showNotice(`${views[view].singular[0].toUpperCase()}${views[view].singular.slice(1)} ${id == null ? 'added' : 'updated'} successfully.`);
        await Promise.all([loadRecords(), loadCounts()]);
    } catch (error) {
        showFormError(error.message);
    } finally {
        setBusy(false);
    }
});

async function deleteRecord(id) {
    const view = state.view;
    if (!window.confirm(`Delete this ${views[view].singular}?`)) return;
    try {
        await api(`${view}/${id}`, { method: 'DELETE' });
        showNotice(`${views[view].singular[0].toUpperCase()}${views[view].singular.slice(1)} deleted successfully.`);
        await Promise.all([loadRecords(), loadCounts()]);
    } catch (error) {
        showNotice(view === 'departments'
            ? `${error.message} If students belong to this department, reassign them before deleting it.`
            : error.message, true);
    }
}

document.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => configureView(button.dataset.view)));
elements['add-record'].addEventListener('click', () => openEditor());
elements['close-editor'].addEventListener('click', closeEditor);
elements['cancel-editor'].addEventListener('click', closeEditor);
elements.editor.addEventListener('cancel', event => { if (saving) event.preventDefault(); });
elements.editor.addEventListener('close', () => { if (!elements.editor.open) editing = null; });
elements['sort-field'].addEventListener('change', event => { state.sortBy = event.target.value; state.page = 0; loadRecords(); });
elements['sort-direction'].addEventListener('change', event => { state.sortDir = event.target.value; state.page = 0; loadRecords(); });
elements.previous.addEventListener('click', () => { state.page--; loadRecords(); });
elements.next.addEventListener('click', () => { state.page++; loadRecords(); });
elements.refresh.addEventListener('click', () => { showNotice(); loadRecords(); loadCounts(); });

configureView('students');
loadCounts();
