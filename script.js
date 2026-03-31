
let data = JSON.parse(localStorage.getItem('salesData')) || [];
let recovery = JSON.parse(localStorage.getItem('recoveryData')) || [];
let editId = null;
let currentFilter = '';

const date = document.getElementById('date');
const shop = document.getElementById('shop');
const product = document.getElementById('product');
const qty = document.getElementById('qty');
const price = document.getElementById('price');
const monthFilter = document.getElementById('monthFilter');
const tableBody = document.getElementById('tableBody');
const shopSelect = document.getElementById('shopSelect');
const totalAmount = document.getElementById('totalAmount');
const recoveryInput = document.getElementById('recoveryInput');
const remaining = document.getElementById('remaining');
const recoveryTable = document.getElementById('recoveryTable');

function saveData() {
    localStorage.setItem('salesData', JSON.stringify(data));
    localStorage.setItem('recoveryData', JSON.stringify(recovery));
}

// ---------- Tabs ----------
function showTab(tab) {
    document.getElementById('salesTab').classList.add('hidden');
    document.getElementById('recoveryTab').classList.add('hidden');

    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));

    if (tab === 'sales') {
        document.getElementById('salesTab').classList.remove('hidden');
        document.querySelectorAll('.tab-btn')[0].classList.add('active');
    } else {
        document.getElementById('recoveryTab').classList.remove('hidden');
        document.querySelectorAll('.tab-btn')[1].classList.add('active');
    }
}

// ---------- SALES ----------
function addEntry() {
    let obj = {
        id: editId || Date.now(),
        date: date.value,
        shop: shop.value,
        product: product.value,
        qty: +qty.value,
        price: +price.value
    };

    if (!obj.date || !obj.shop || !obj.product || !obj.qty || !obj.price) {
        alert("Fill all fields");
        return;
    }

    obj.total = Number((obj.qty * obj.price).toFixed(2));

    if (editId) {
        data = data.map(d => d.id === editId ? obj : d);
        editId = null;
        document.getElementById("saveBtnText").innerText = "Save Entry";
    } else {
        data.push(obj);
    }

    saveData();
    displayData();
    populateShops();
    clearForm();
}

function displayData() {
    let filtered = currentFilter 
        ? data.filter(d => d.date.startsWith(currentFilter)) 
        : data;

    tableBody.innerHTML = '';

    let totalQty = 0;
    let totalAmount = 0;

    filtered.forEach(item => {
        tableBody.innerHTML += `
        <tr>
            <td>${item.date}</td>
            <td>${item.shop}</td>
            <td>${item.product}</td>
            <td>${item.qty}</td>
            <td>${item.total.toFixed(2)}</td>
            <td>
                <div class="action-buttons">
                    <button class="btn btn-edit" onclick="editEntry(${item.id})">Edit</button>
                    <button class="btn btn-danger" onclick="deleteEntry(${item.id})">Delete</button>
                </div>
            </td>
        </tr>
        `;

        totalQty += item.qty;
        totalAmount += item.total;
    });

    document.getElementById("totalQty").innerText = totalQty;
    document.getElementById("totalAmount").innerText =  totalAmount.toFixed(2);
    document.getElementById("avgSale").innerText = (filtered.length ? (totalAmount / filtered.length).toFixed(2) : "0.00");
}

function editEntry(id) {
    let item = data.find(d => d.id === id);

    date.value = item.date;
    shop.value = item.shop;
    product.value = item.product;
    qty.value = item.qty;
    price.value = item.price;

    editId = id;
    document.getElementById("saveBtnText").innerText = "Update Entry";
}

function deleteEntry(id) {
    if (confirm("Delete this entry?")) {
        data = data.filter(d => d.id !== id);
        saveData();
        displayData();
    }
}

function filterMonth() {
    currentFilter = monthFilter.value;
    displayData();
}

function clearForm() {
    date.value = "";
    shop.value = "";
    product.value = "";
    qty.value = "";
    price.value = "";
}

// ---------- EXPORT ----------
function exportData() {
    let rows = [["Date", "Shop", "Product", "Qty", "Total"]];
    data.forEach(d => rows.push([d.date, d.shop, d.product, d.qty, d.total]));

    let csv = rows.map(r => r.join(",")).join("\n");
    let blob = new Blob([csv], { type: "text/csv" });

    let a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sales.csv";
    a.click();
}

// ---------- RECOVERY ----------
function populateShops() {
    let shops = [...new Set(data.map(d => d.shop))];
    shopSelect.innerHTML = '<option value="">Select Shop</option>';
    shops.forEach(s => shopSelect.innerHTML += `<option>${s}</option>`);
}

shopSelect.addEventListener("change", loadShopData);
recoveryInput.addEventListener("input", updateRemaining);

function loadShopData() {
    let s = shopSelect.value;

    let total = data.filter(d => d.shop === s).reduce((a, b) => a + b.total, 0);
    let rec = recovery.filter(r => r.shop === s).reduce((a, b) => a + b.amount, 0);

    totalAmount.value = total.toFixed(2);
    remaining.value = (total - rec).toFixed(2);
}

function updateRemaining() {
    let total = +totalAmount.value || 0;
    let prev = recovery.filter(r => r.shop === shopSelect.value).reduce((a, b) => a + b.amount, 0);
    let current = +recoveryInput.value || 0;

    remaining.value = (total - (prev + current)).toFixed(2);
}

function saveRecovery() {
    let s = shopSelect.value;
    let amt = +recoveryInput.value;

    if (!s || !amt) {
        alert("Select shop and enter amount");
        return;
    }

    recovery.push({ shop: s, amount: amt });

    saveData();
    loadShopData();
    showRecovery();

    recoveryInput.value = "";
}

function showRecovery() {
    recoveryTable.innerHTML = '';

    let shopTotals = {};

    data.forEach(d => {
        shopTotals[d.shop] = (shopTotals[d.shop] || 0) + d.total;
    });

    let totalRec = 0, totalPending = 0, totalSales = 0;

    Object.keys(shopTotals).forEach(s => {
        let total = shopTotals[s];
        let rec = recovery.filter(r => r.shop === s).reduce((a, b) => a + b.amount, 0);
        let rem = total - rec;
        let percent = total ? ((rec / total) * 100).toFixed(1) : 0;

        recoveryTable.innerHTML += `
        <tr>
            <td>${s}</td>
            <td>${total.toFixed(2)}</td>
            <td>${rec.toFixed(2)}</td>
            <td>${rem.toFixed(2)}</td>
            <td>${percent}%</td>
        </tr>
        `;

        totalRec += rec;
        totalPending += rem;
        totalSales += total;
    });

    document.getElementById("totalRecovered").innerText =  totalRec.toFixed(2);
    document.getElementById("totalPending").innerText =  totalPending.toFixed(2);
    document.getElementById("recoveryRate").innerText = totalSales ? ((totalRec / totalSales) * 100).toFixed(1) + "%" : "0%";
}

// ---------- INIT ----------
populateShops();
displayData();
showRecovery();
