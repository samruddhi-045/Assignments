const rows = document.getElementById('employee-rows');
const listState = document.getElementById('list-state');
const search = document.getElementById('search');
const notice = document.getElementById('notice');
const editor = document.getElementById('editor');
const form = document.getElementById('employee-form');
const formError = document.getElementById('form-error');
const formatSalary = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

let employees = [];
let editingId = null;
let busy = false;
let loadVersion = 0;
let listReady = false;

async function request(path = '', options = {}) {
    const response = await fetch(`/api/employees${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json' }
    });
    const data = await response.json();
    if (!response.ok) {
        const errors = ['name', 'email', 'department', 'salary'].filter(field => data[field])
            .map(field => `${field[0].toUpperCase()}${field.slice(1)}: ${data[field]}`);
        const message = response.status >= 500 ? 'The server could not complete the request.'
            : errors.join(' ') || data.message || `Request failed (${response.status}).`;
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

function render() {
    if (!listReady) return;
    const query = search.value.trim().toLowerCase();
    const filtered = employees.filter(employee => [employee.name, employee.email, employee.department]
        .some(value => value.toLowerCase().includes(query)));
    const records = filtered.map(employee => {
        const row = document.createElement('tr');
        const fields = [['Name', employee.name], ['Email', employee.email], ['Department', employee.department], ['Salary', formatSalary.format(employee.salary)]];
        for (const [label, value] of fields) {
            const cell = document.createElement('td');
            cell.dataset.label = label;
            cell.textContent = value;
            if (label === 'Salary') cell.className = 'salary';
            row.append(cell);
        }
        const actions = document.createElement('td');
        actions.className = 'actions';
        for (const [label, handler] of [['Edit', () => openEditor(employee.id)], ['Delete', () => removeEmployee(employee)]]) {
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
    rows.replaceChildren(...records);
    document.getElementById('record-count').textContent = `${filtered.length} of ${employees.length} employees`;
    setListState(records.length ? '' : employees.length ? 'No employees match your search.' : 'No employees yet. Use Add employee to create a record.');
}

async function loadEmployees() {
    const version = ++loadVersion;
    listReady = false;
    rows.replaceChildren();
    setListState('Loading employees…');
    try {
        const result = await request();
        if (version !== loadVersion) return;
        employees = result.sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
        document.getElementById('employee-count').textContent = employees.length;
        const departments = new Set(employees.map(employee => employee.department.trim().toLowerCase()));
        document.getElementById('department-count').textContent = departments.size;
        listReady = true;
        render();
    } catch (error) {
        if (version !== loadVersion) return;
        document.getElementById('record-count').textContent = 'Records unavailable';
        document.getElementById('employee-count').textContent = '—';
        document.getElementById('department-count').textContent = '—';
        setListState(`Could not load employees. ${error.message} Use Refresh to try again.`, true);
    }
}

async function openEditor(id = null) {
    if (editor.open) return;
    editingId = id;
    form.reset();
    document.getElementById('editor-title').textContent = id == null ? 'Add employee' : 'Edit employee';
    showFormError();
    editor.showModal();
    setBusy(true);
    try {
        if (id != null) {
            const employee = await request(`/${id}`);
            for (const field of ['name', 'email', 'department', 'salary']) {
                form.elements.namedItem(field).value = employee[field];
            }
        }
        setBusy(false);
        form.elements.namedItem('name').focus();
    } catch (error) {
        showFormError(`Could not load employee. ${error.message}`);
        setBusy(false);
        document.getElementById('save-employee').disabled = true;
    }
}

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || document.getElementById('save-employee').disabled) return;
    const fields = new FormData(form);
    const employee = {
        name: fields.get('name').trim(),
        email: fields.get('email').trim(),
        department: fields.get('department').trim(),
        salary: Number(fields.get('salary'))
    };
    const id = editingId;
    setBusy(true);
    showFormError();
    try {
        await request(id == null ? '' : `/${id}`, {
            method: id == null ? 'POST' : 'PUT',
            body: JSON.stringify(employee)
        });
    } catch (error) {
        showFormError(error.message);
        return;
    } finally {
        setBusy(false);
    }
    editor.close();
    showNotice(id == null ? 'Employee added successfully.' : 'Employee updated successfully.');
    loadEmployees();
});

async function removeEmployee(employee) {
    if (!window.confirm(`Delete ${employee.name}?`)) return;
    try {
        await request(`/${employee.id}`, { method: 'DELETE' });
        showNotice('Employee deleted successfully.');
        await loadEmployees();
    } catch (error) {
        showNotice(error.message, true);
    }
}

function closeEditor() {
    if (!busy) editor.close();
}

document.getElementById('add-employee').addEventListener('click', () => openEditor());
document.getElementById('close-editor').addEventListener('click', closeEditor);
document.getElementById('cancel-editor').addEventListener('click', closeEditor);
editor.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
document.getElementById('refresh').addEventListener('click', () => { showNotice(); loadEmployees(); });
search.addEventListener('input', render);
loadEmployees();
