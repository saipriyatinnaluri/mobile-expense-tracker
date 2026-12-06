const DB_NAME = 'expense-tracker-db';
const STORE = 'expenses';
let db;
let expenses = [];

const $ = (id) => document.getElementById(id);
const money = (n) => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR'
}).format(n);

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE)) {
        database.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function getAllExpenses() {
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readonly').objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function saveExpense(expense) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).add(expense);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function removeExpense(id) {
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE, 'readwrite').objectStore(STORE).delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
  });
}

async function refresh() {
  expenses = await getAllExpenses();
  expenses.sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);
  render();
}

function render() {
  const total = expenses.reduce((sum, item) => sum + Number(item.amount), 0);
  $('total').textContent = money(total);
  $('count').textContent = `${expenses.length} transaction${expenses.length === 1 ? '' : 's'}`;

  const filter = $('filter').value;
  const visible = filter === 'All' ? expenses : expenses.filter(e => e.category === filter);
  const list = $('expense-list');
  list.replaceChildren();

  if (!visible.length) {
    const empty = document.createElement('div');
    empty.className = 'empty';
    empty.textContent = filter === 'All' ? 'Your expenses will appear here.' : `No ${filter.toLowerCase()} expenses yet.`;
    list.append(empty);
    return;
  }

  const icons = {Food:'🍲',Travel:'🚌',Shopping:'🛍️',Bills:'🧾',Education:'📚',Other:'📌'};
  visible.forEach(expense => {
    const row = document.createElement('div');
    row.className = 'item';
    const dot = document.createElement('div');
    dot.className = 'dot';
    dot.textContent = icons[expense.category] || '📌';
    const details = document.createElement('div');
    details.className = 'details';
    const title = document.createElement('strong');
    title.textContent = expense.title;
    const meta = document.createElement('small');
    meta.textContent = `${expense.category} · ${new Date(expense.date + 'T00:00:00').toLocaleDateString('en-IN')}`;
    details.append(title, meta);
    const right = document.createElement('div');
    right.className = 'right';
    const price = document.createElement('div');
    price.className = 'price';
    price.textContent = money(expense.amount);
    const del = document.createElement('button');
    del.className = 'delete';
    del.type = 'button';
    del.textContent = 'Delete';
    del.addEventListener('click', async () => {
      if (confirm(`Delete "${expense.title}"?`)) {
        await removeExpense(expense.id);
        await refresh();
      }
    });
    right.append(price, del);
    row.append(dot, details, right);
    list.append(row);
  });
}

$('expense-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = $('title').value.trim();
  const amount = Number($('amount').value);
  const date = $('date').value;
  if (!title || !Number.isFinite(amount) || amount <= 0 || !date) {
    $('message').textContent = 'Please enter valid expense details.';
    return;
  }
  await saveExpense({ title, amount, date, category: $('category').value });
  $('expense-form').reset();
  $('date').value = new Date().toISOString().slice(0, 10);
  $('message').textContent = 'Expense saved on this device!';
  await refresh();
});

$('filter').addEventListener('change', render);

$('export').addEventListener('click', () => {
  const blob = new Blob([JSON.stringify(expenses, null, 2)], {type:'application/json'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'expense-backup.json';
  a.click();
  URL.revokeObjectURL(url);
});

$('import-file').addEventListener('change', async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = JSON.parse(await file.text());
    if (!Array.isArray(data)) throw new Error('Invalid backup');
    for (const item of data) {
      if (typeof item.title !== 'string' || !Number.isFinite(Number(item.amount)) ||
          !['Food','Travel','Shopping','Bills','Education','Other'].includes(item.category) ||
          typeof item.date !== 'string') throw new Error('Invalid expense record');
      await saveExpense({title:item.title, amount:Number(item.amount), category:item.category, date:item.date});
    }
    $('message').textContent = 'Backup imported successfully.';
    await refresh();
  } catch {
    $('message').textContent = 'Could not import this JSON file.';
  }
  event.target.value = '';
});

(async function start() {
  $('date').value = new Date().toISOString().slice(0, 10);
  try {
    db = await openDatabase();
    await refresh();
  } catch (error) {
    $('expense-list').textContent = 'Your browser could not open local storage. Try Chrome.';
    console.error(error);
  }
})();
