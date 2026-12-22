const services = {
    students: {
        url: '/api/students',
        singular: 'student',
        status: document.getElementById('student-service-status')
    },
    departments: {
        url: `${location.protocol}//${location.hostname}:8082/api/departments`,
        singular: 'department',
        status: document.getElementById('department-service-status')
    }
};
const notice = document.getElementById('notice');
const editor = document.getElementById('editor');
const form = document.getElementById('record-form');
const fields = document.getElementById('form-fields');
const formError = document.getElementById('form-error');
const detailsDialog = document.getElementById('details-dialog');
const detailsBody = document.getElementById('details-body');
const loads = { students: 0, departments: 0 };
let departmentRecords = [];
let editing = null;
let busy = false;
let detailsRequest = 0;

document.getElementById('eureka-link').href = `${location.protocol}//${location.hostname}:8761`;

async function request(view, path = '', options = {}) {
    const headers = { Accept: 'application/json' };
    if (options.body) headers['Content-Type'] = 'application/json';
    const response = await fetch(services[view].url + path, {
        method: options.method || 'GET',
        headers,
        body: options.body ? JSON.stringify(options.body) : undefined
    });
    if (response.status === 204) return null;
    const type = response.headers.get('content-type') || '';
    const data = type.includes('json') ? await response.json() : await response.text();
    if (!response.ok) throw new Error(`HTTP ${response.status} · ${data?.detail || data?.message || 'Request failed'}`);
    return data;
}

function showNotice(message = '', error = false) {
    notice.textContent = message;
    notice.classList.toggle('error', error);
    notice.hidden = !message;
}

function showFormError(message = '') {
    formError.textContent = message;
    formError.hidden = !message;
}

function serviceStatus(view, value, message) {
    services[view].status.dataset.status = value;
    services[view].status.textContent = message;
}

function listState(view, message = '', error = false) {
    const element = document.getElementById(`${view}-state`);
    element.textContent = message;
    element.classList.toggle('error', error);
    element.hidden = !message;
}

function setBusy(value) {
    busy = value;
    form.querySelectorAll('input, textarea, button').forEach(control => { control.disabled = value; });
}

function renderRecords(view, records) {
    const container = document.getElementById(`${view}-list`);
    const items = records.map(record => {
        const item = document.createElement('article');
        item.className = 'record';
        const name = document.createElement('h3');
        name.textContent = record.name;
        const id = document.createElement('span');
        id.className = 'record-id';
        id.textContent = `ID ${record.id}`;
        item.append(name, id);

        const lines = view === 'students' ? [record.email, `Department ID ${record.departmentId}`] : [record.description || 'No description'];
        for (const line of lines) {
            const text = document.createElement('p');
            text.textContent = line;
            item.append(text);
        }
        const actions = document.createElement('div');
        actions.className = 'record-actions';
        const buttons = [];
        if (view === 'students') buttons.push(['View details', 'details', () => openDetails(record.id)]);
        buttons.push(['Edit', '', () => openEditor(view, record.id)], ['Delete', 'delete', () => removeRecord(view, record)]);
        for (const [label, className, handler] of buttons) {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = className;
            button.textContent = label;
            button.addEventListener('click', handler);
            actions.append(button);
        }
        item.append(actions);
        return item;
    });
    container.replaceChildren(...items);
}

async function loadRecords(view) {
    const version = ++loads[view];
    document.getElementById(`${view}-list`).replaceChildren();
    listState(view, `Loading ${view}…`);
    serviceStatus(view, 'checking', 'Checking…');
    try {
        const records = await request(view);
        if (version !== loads[view]) return;
        records.sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
        if (view === 'departments') departmentRecords = records;
        renderRecords(view, records);
        document.getElementById(`${view}-count`).textContent = `${records.length} ${records.length === 1 ? services[view].singular : view}`;
        listState(view, records.length ? '' : `No ${view} yet. Use the Add button to create a record.`);
        serviceStatus(view, 'up', 'API reachable');
    } catch (error) {
        if (version !== loads[view]) return;
        if (view === 'departments') departmentRecords = [];
        document.getElementById(`${view}-count`).textContent = 'Unavailable';
        listState(view, `Could not load ${view}. ${error.message}. Use Refresh services to try again.`, true);
        serviceStatus(view, 'down', 'API unavailable');
    }
}

function refreshServices() {
    showNotice();
    loadRecords('students');
    loadRecords('departments');
}

async function openEditor(view, id = null) {
    if (editor.open) return;
    editing = { view, id };
    document.getElementById('editor-title').textContent = `${id == null ? 'Add' : 'Edit'} ${services[view].singular}`;
    fields.replaceChildren(document.getElementById(`${view}-fields`).content.cloneNode(true));
    showFormError();
    editor.showModal();
    setBusy(true);
    try {
        if (view === 'students') {
            const options = document.getElementById('department-options');
            for (const department of departmentRecords) {
                const option = document.createElement('option');
                option.value = department.id;
                option.label = department.name;
                options.append(option);
            }
        }
        if (id != null) {
            const record = await request(view, `/${id}`);
            for (const [key, value] of Object.entries(record)) {
                const input = form.elements.namedItem(key);
                if (input) input.value = value ?? '';
            }
        }
        setBusy(false);
        fields.querySelector('input').focus();
    } catch (error) {
        showFormError(`Could not load record. ${error.message}`);
        setBusy(false);
        document.getElementById('save-record').disabled = true;
    }
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (!editing || busy || document.getElementById('save-record').disabled) return;
    const { view, id } = editing;
    const values = new FormData(form);
    const record = view === 'students' ? {
        name: values.get('name').trim(), email: values.get('email').trim(), departmentId: Number(values.get('departmentId'))
    } : { name: values.get('name').trim(), description: values.get('description').trim() };
    setBusy(true);
    showFormError();
    try {
        await request(view, id == null ? '' : `/${id}`, { method: id == null ? 'POST' : 'PUT', body: record });
    } catch (error) {
        showFormError(error.message);
        return;
    } finally {
        setBusy(false);
    }
    editor.close();
    showNotice(`Record ${id == null ? 'added' : 'updated'} successfully.`);
    loadRecords(view);
});

async function removeRecord(view, record) {
    if (!window.confirm(`Delete ${record.name}?`)) return;
    try {
        await request(view, `/${record.id}`, { method: 'DELETE' });
        showNotice('Record deleted successfully.');
        loadRecords(view);
    } catch (error) {
        showNotice(error.message, true);
    }
}

function detailGroup(title, entries) {
    const group = document.createElement('section');
    group.className = 'details-group';
    const heading = document.createElement('h3');
    heading.textContent = title;
    const values = document.createElement('dl');
    for (const [label, value] of entries) {
        const dt = document.createElement('dt');
        const dd = document.createElement('dd');
        dt.textContent = label;
        dd.textContent = value;
        values.append(dt, dd);
    }
    group.append(heading, values);
    return group;
}

async function openDetails(id) {
    if (detailsDialog.open) return;
    const version = ++detailsRequest;
    detailsBody.textContent = 'Loading student and department details…';
    detailsDialog.showModal();
    try {
        const { student, department } = await request('students', `/${id}/details`);
        if (!detailsDialog.open || version !== detailsRequest) return;
        detailsBody.replaceChildren(
            detailGroup('Student', [['ID', student.id], ['Name', student.name], ['Email', student.email], ['Department ID', student.departmentId]]),
            detailGroup('Department', [['ID', department.id], ['Name', department.name], ['Description', department.description || '—']])
        );
    } catch (error) {
        if (!detailsDialog.open || version !== detailsRequest) return;
        const message = document.createElement('p');
        message.className = 'details-error';
        message.textContent = `Could not retrieve linked details. ${error.message}`;
        detailsBody.replaceChildren(message);
    }
}

function closeEditor() {
    if (!busy) editor.close();
}

document.getElementById('refresh').addEventListener('click', refreshServices);
document.getElementById('add-student').addEventListener('click', () => openEditor('students'));
document.getElementById('add-department').addEventListener('click', () => openEditor('departments'));
document.getElementById('close-editor').addEventListener('click', closeEditor);
document.getElementById('cancel-editor').addEventListener('click', closeEditor);
editor.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
document.getElementById('close-details').addEventListener('click', () => detailsDialog.close());
document.getElementById('done-details').addEventListener('click', () => detailsDialog.close());
refreshServices();
