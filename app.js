// ── Category colours (matches the pie chart colours in the screenshot) ──
const CATEGORY_COLORS = {
  Food:          '#4caf50', // green
  Transport:     '#2196f3', // blue
  Tax:           '#ff9800', // orange
  Entertainment: '#9c27b0', // purple
  Health:        '#e91e63', // pink
  Other:         '#607d8b', // grey
};

// ── LocalStorage helpers ──
const STORAGE_KEY = 'expense_transactions';

function loadTransactions() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

function saveTransactions(transactions) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// ── State ──
let transactions = loadTransactions();

// ── DOM refs ──
const form            = document.getElementById('transactionForm');
const itemNameInput   = document.getElementById('itemName');
const amountInput     = document.getElementById('amount');
const categorySelect  = document.getElementById('category');
const totalBalanceEl  = document.getElementById('totalBalance');
const transactionList = document.getElementById('transactionList');
const emptyMsg        = document.getElementById('emptyMsg');
const canvas          = document.getElementById('pieChart');
const ctx             = canvas.getContext('2d');
const chartLegend     = document.getElementById('chartLegend');

// ── Render: balance ──
function renderBalance() {
  const total = transactions.reduce((sum, t) => sum + t.amount, 0);
  totalBalanceEl.textContent = formatCurrency(total);
}

// ── Render: transaction list ──
function renderTransactions() {
  transactionList.innerHTML = '';

  if (transactions.length === 0) {
    emptyMsg.style.display = 'block';
    return;
  }
  emptyMsg.style.display = 'none';

  transactions.forEach((t) => {
    const li = document.createElement('li');
    li.className = 'transaction-item';

    li.innerHTML = `
      <div class="transaction-info">
        <div class="transaction-name">${escapeHtml(t.name)}</div>
        <div class="transaction-amount">${formatCurrency(t.amount)}</div>
        <span class="transaction-category">${escapeHtml(t.category)}</span>
      </div>
      <button class="btn-delete" data-id="${t.id}" aria-label="Delete ${escapeHtml(t.name)}">Delete</button>
    `;

    transactionList.appendChild(li);
  });
}

// ── Render: pie chart ──
function renderChart() {
  // Aggregate spending by category
  const totals = {};
  transactions.forEach((t) => {
    totals[t.category] = (totals[t.category] || 0) + t.amount;
  });

  const categories = Object.keys(totals);
  const grandTotal = Object.values(totals).reduce((s, v) => s + v, 0);

  const cx = canvas.width / 2;
  const cy = canvas.height / 2;
  const radius = Math.min(cx, cy) - 10;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  if (grandTotal === 0 || categories.length === 0) {
    // Draw empty grey circle
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, 2 * Math.PI);
    ctx.fillStyle = '#e0e0e0';
    ctx.fill();
    chartLegend.innerHTML = '';
    return;
  }

  let startAngle = -Math.PI / 2; // start from top

  categories.forEach((cat) => {
    const slice = (totals[cat] / grandTotal) * 2 * Math.PI;
    const color = CATEGORY_COLORS[cat] || '#607d8b';

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, startAngle + slice);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    // White gap between slices
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.stroke();

    startAngle += slice;
  });

  // Legend
  chartLegend.innerHTML = '';
  categories.forEach((cat) => {
    const color = CATEGORY_COLORS[cat] || '#607d8b';
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `
      <span class="legend-swatch" style="background:${color}"></span>
      <span>${escapeHtml(cat)}</span>
    `;
    chartLegend.appendChild(item);
  });
}

// ── Full render ──
function render() {
  renderBalance();
  renderTransactions();
  renderChart();
}

// ── Add transaction ──
form.addEventListener('submit', (e) => {
  e.preventDefault();

  const name     = itemNameInput.value.trim();
  const amount   = parseFloat(amountInput.value);
  const category = categorySelect.value;

  if (!name || isNaN(amount) || amount <= 0) return;

  const transaction = {
    id: Date.now().toString(),
    name,
    amount,
    category,
  };

  transactions.push(transaction);
  saveTransactions(transactions);
  render();

  // Reset form
  form.reset();
  itemNameInput.focus();
});

// ── Delete transaction (event delegation) ──
transactionList.addEventListener('click', (e) => {
  const btn = e.target.closest('.btn-delete');
  if (!btn) return;

  const id = btn.dataset.id;
  transactions = transactions.filter((t) => t.id !== id);
  saveTransactions(transactions);
  render();
});

// ── Utilities ──
function formatCurrency(value) {
  return '$' + value.toFixed(2);
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ── Init ──
render();
