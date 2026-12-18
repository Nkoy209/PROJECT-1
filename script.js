// ===== Local Storage Key =====
const STORAGE_KEY = "katangaRecords";

// Load saved records from localStorage, or start with an empty array
let records = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];

// ===== DOM Elements =====
const trackerForm = document.getElementById("tracker-form");
const formMessage = document.getElementById("form-message");
const recordsList = document.getElementById("records-list");
const activeMonthLabel = document.getElementById("active-month-label");

// Form inputs
const entryTypeSelect = document.getElementById("entry-type");
const entryCategorySelect = document.getElementById("entry-category");

// Summary elements
const totalIncomeEl = document.getElementById("total-income");
const totalExpensesEl = document.getElementById("total-expenses");
const totalSalariesEl = document.getElementById("total-salaries");
const profitBeforeSalariesEl = document.getElementById("profit-before-salaries");
const netProfitEl = document.getElementById("net-profit");

// Filter elements
const filterMonth = document.getElementById("filter-month");
const filterType = document.getElementById("filter-type");
const filterStatus = document.getElementById("filter-status");
const filterSearch = document.getElementById("filter-search");

// Category options mapped by entry type
const CATEGORIES_BY_TYPE = {
  income: [
    { value: "Sales", label: "Sales" }
  ],
  salary: [
    { value: "Salary", label: "Salary / Payroll" }
  ],
  expense: [
    { value: "Stock", label: "Stock / Inventory" },
    { value: "Delivery", label: "Delivery" },
    { value: "Utilities", label: "Utilities" },
    { value: "Other", label: "Other" }
  ]
};

// ===== Helper Functions =====
function saveRecords() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
}

function formatAmount(amount) {
  return amount.toFixed(2);
}

function updateCategoryOptions() {
  if (!entryTypeSelect || !entryCategorySelect) return;

  const selectedType = entryTypeSelect.value;
  const options = CATEGORIES_BY_TYPE[selectedType] || [];

  entryCategorySelect.innerHTML = "";

  options.forEach((opt) => {
    const optionEl = document.createElement("option");
    optionEl.value = opt.value;
    optionEl.textContent = opt.label;
    entryCategorySelect.appendChild(optionEl);
  });
}

// ===== Add New Record =====
if (trackerForm) {
  trackerForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const date = document.getElementById("entry-date").value;
    const type = entryTypeSelect.value;
    const category = entryCategorySelect.value;
    const description = document.getElementById("entry-description").value.trim();
    const amount = parseFloat(document.getElementById("entry-amount").value);
    const status = document.getElementById("entry-status").value;

    if (!date || !description || isNaN(amount) || amount <= 0) {
      formMessage.textContent = "Please fill in all fields with valid values.";
      return;
    }

    const newRecord = {
      id: Date.now(),
      date,
      type,
      category,
      description,
      amount,
      status
    };

    records.push(newRecord);
    saveRecords();
    trackerForm.reset();
    updateCategoryOptions();
    formMessage.textContent = "Record added successfully!";

    // Clear the confirmation message after 3 seconds
    setTimeout(() => {
      formMessage.textContent = "";
    }, 3000);

    renderApp();
  });
}

// ===== Toggle Paid / Pending Status =====
function toggleStatus(id) {
  records = records.map((record) => {
    if (record.id === id) {
      return {
        ...record,
        status: record.status === "Paid" ? "Pending" : "Paid"
      };
    }
    return record;
  });
  saveRecords();
  renderApp();
}

// ===== Delete Record =====
function deleteRecord(id) {
  records = records.filter((record) => record.id !== id);
  saveRecords();
  renderApp();
}

// ===== Render Summary Totals & Filtered List =====
function renderApp() {
  if (!recordsList) return;

  const selectedMonth = filterMonth.value;
  const selectedType = filterType.value;
  const selectedStatus = filterStatus.value;
  const searchQuery = filterSearch.value.trim().toLowerCase();

  // Update the heading to show which month is active
  const selectedOptionText = filterMonth.options[filterMonth.selectedIndex].text;
  activeMonthLabel.textContent = selectedOptionText;

  // 1. Filter records by the selected month (for summary calculations)
  const monthRecords = records.filter((record) => {
    if (selectedMonth === "all") return true;
    return record.date.startsWith(selectedMonth);
  });

  // Calculate summary totals using ONLY records marked "Paid"
  let totalIncome = 0;
  let totalExpenses = 0;
  let totalSalaries = 0;

  monthRecords.forEach((record) => {
    if (record.status !== "Paid") return;

    if (record.type === "income") {
      totalIncome += record.amount;
    } else if (record.type === "expense") {
      totalExpenses += record.amount;
    } else if (record.type === "salary") {
      totalSalaries += record.amount;
    }
  });

  const profitBeforeSalaries = totalIncome - totalExpenses;
  const netProfit = totalIncome - totalExpenses - totalSalaries;

  totalIncomeEl.textContent = formatAmount(totalIncome);
  totalExpensesEl.textContent = formatAmount(totalExpenses);
  totalSalariesEl.textContent = formatAmount(totalSalaries);
  profitBeforeSalariesEl.textContent = formatAmount(profitBeforeSalaries);
  netProfitEl.textContent = formatAmount(netProfit);

  // 2. Apply Type, Status, and Search filters for the visible list
  const visibleRecords = monthRecords.filter((record) => {
    const matchesType = selectedType === "all" || record.type === selectedType;
    const matchesStatus = selectedStatus === "all" || record.status === selectedStatus;
    const matchesSearch =
      record.description.toLowerCase().includes(searchQuery) ||
      record.category.toLowerCase().includes(searchQuery);

    return matchesType && matchesStatus && matchesSearch;
  });

  // Sort newest dates first
  visibleRecords.sort((a, b) => b.date.localeCompare(a.date));

  // Clear and rebuild the list
  recordsList.innerHTML = "";

  if (visibleRecords.length === 0) {
    const emptyItem = document.createElement("li");
    emptyItem.textContent = "No records found for this filter.";
    recordsList.appendChild(emptyItem);
    return;
  }

  visibleRecords.forEach((record) => {
    const li = document.createElement("li");
    li.className = "record-item";

    const infoDiv = document.createElement("div");
    infoDiv.innerHTML = `
      <strong>${record.description}</strong> (${record.category})<br />
      <span>${record.date} &bull; ${record.type.toUpperCase()} &bull; <strong>${record.status}</strong></span><br />
      <span>Amount: <strong>${formatAmount(record.amount)}</strong></span>
    `;

    const actionsDiv = document.createElement("div");
    actionsDiv.className = "record-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.textContent = record.status === "Paid" ? "Mark Pending" : "Mark Paid";
    toggleBtn.addEventListener("click", () => toggleStatus(record.id));

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", () => deleteRecord(record.id));

    actionsDiv.appendChild(toggleBtn);
    actionsDiv.appendChild(deleteBtn);

    li.appendChild(infoDiv);
    li.appendChild(actionsDiv);
    recordsList.appendChild(li);
  });
}

// ===== Event Listeners =====
if (entryTypeSelect) {
  entryTypeSelect.addEventListener("change", updateCategoryOptions);
}

if (filterMonth) {
  filterMonth.addEventListener("change", renderApp);
  filterType.addEventListener("change", renderApp);
  filterStatus.addEventListener("change", renderApp);
  filterSearch.addEventListener("input", renderApp);
}

// Initial setup on page load
updateCategoryOptions();
renderApp();