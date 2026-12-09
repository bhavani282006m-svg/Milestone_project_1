const form = document.getElementById('transactionForm');
const descriptionInput = document.getElementById('description');
const amountInput = document.getElementById('amount');
const typeInput = document.getElementById('type');
const categoryInput = document.getElementById('category');
const dateInput = document.getElementById('date');
const formError = document.getElementById('formError');
const transactionList = document.getElementById('transactionList');
const filterType = document.getElementById('filterType');
const searchInput = document.getElementById('searchInput');
const themeToggle = document.getElementById('themeToggle');

const STORAGE_KEY = 'pennywise-transactions';
let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');

const today = new Date();
dateInput.value = today.toISOString().slice(0, 10);
document.getElementById('todayLabel').textContent = today.toLocaleDateString('en-IN', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric'
});

const formatCurrency = value => new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', maximumFractionDigits: 2
}).format(value);

const saveTransactions = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
};

const updateSummary = () => {
  const income = transactions
    .filter(item => item.type === 'income')
    .reduce((total, item) => total + item.amount, 0);
  const expenses = transactions
    .filter(item => item.type === 'expense')
    .reduce((total, item) => total + item.amount, 0);

  document.getElementById('totalIncome').textContent = formatCurrency(income);
  document.getElementById('totalExpenses').textContent = formatCurrency(expenses);
  document.getElementById('balance').textContent = formatCurrency(income - expenses);
  document.getElementById('transactionCount').textContent =
    `${transactions.length} ${transactions.length === 1 ? 'record' : 'records'}`;
};

const renderTransactions = () => {
  const searchTerm = searchInput.value.trim().toLowerCase();
  const selectedType = filterType.value;

  const visibleTransactions = transactions
    .filter(item => selectedType === 'all' || item.type === selectedType)
    .filter(item => `${item.description} ${item.category}`.toLowerCase().includes(searchTerm))
    .sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id);

  if (visibleTransactions.length === 0) {
    const hasTransactions = transactions.length > 0;
    transactionList.innerHTML = `
      <div class="empty-state">
        <span class="empty-icon">${hasTransactions ? '⌕' : '◷'}</span>
        <h3>${hasTransactions ? 'No matching transactions' : 'No transactions yet'}</h3>
        <p>${hasTransactions ? 'Try changing your search or filter.' : 'Add your first income or expense to get started.'}</p>
      </div>`;
    return;
  }

  transactionList.innerHTML = visibleTransactions.map(item => `
    <article class="transaction-item ${item.type}">
      <div class="transaction-symbol">${item.type === 'income' ? '↗' : '↘'}</div>
      <div class="transaction-info">
        <p class="transaction-title">${escapeHTML(item.description)}</p>
        <p class="transaction-meta">${escapeHTML(item.category)} · ${formatDate(item.date)}</p>
      </div>
      <div class="transaction-right">
        <span class="transaction-amount">${item.type === 'income' ? '+' : '−'}${formatCurrency(item.amount)}</span>
        <button class="delete-button" type="button" data-id="${item.id}" aria-label="Delete ${escapeHTML(item.description)}">×</button>
      </div>
    </article>`).join('');
};

const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
})[char]);

const formatDate = date => new Date(`${date}T00:00:00`).toLocaleDateString('en-IN', {
  day: 'numeric', month: 'short', year: 'numeric'
});

const refreshUI = () => {
  updateSummary();
  renderTransactions();
};

form.addEventListener('submit', event => {
  event.preventDefault();

  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const date = dateInput.value;

  if (!description || !date || !categoryInput.value || !typeInput.value) {
    formError.textContent = 'Please complete all fields.';
    return;
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    formError.textContent = 'Please enter an amount greater than zero.';
    amountInput.focus();
    return;
  }

  transactions.push({
    id: Date.now(),
    description,
    amount,
    type: typeInput.value,
    category: categoryInput.value,
    date
  });

  saveTransactions();
  refreshUI();
  form.reset();
  dateInput.value = today.toISOString().slice(0, 10);
  formError.textContent = '';
  descriptionInput.focus();
});

transactionList.addEventListener('click', event => {
  const deleteButton = event.target.closest('.delete-button');
  if (!deleteButton) return;

  const transactionId = Number(deleteButton.dataset.id);
  transactions = transactions.filter(item => item.id !== transactionId);
  saveTransactions();
  refreshUI();
});

filterType.addEventListener('change', renderTransactions);
searchInput.addEventListener('input', renderTransactions);

themeToggle.addEventListener('click', () => {
  document.body.classList.toggle('dark');
  const isDark = document.body.classList.contains('dark');
  themeToggle.innerHTML = isDark ? '☀ <span>Light mode</span>' : '☾ <span>Dark mode</span>';
  localStorage.setItem('pennywise-theme', isDark ? 'dark' : 'light');
});

if (localStorage.getItem('pennywise-theme') === 'dark') {
  document.body.classList.add('dark');
  themeToggle.innerHTML = '☀ <span>Light mode</span>';
}

refreshUI();
