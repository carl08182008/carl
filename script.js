"use strict";

// ==========================================
// CARL POS - POINT OF SALE MANAGEMENT SYSTEM
// ==========================================

const LOW_STOCK_LIMIT = 5;

// ==========================================
// 1. DEFAULT PRODUCTS
// ==========================================

const CATEGORY_ICONS = {
    Sushi: "🍣",
    Rice: "🍙",
    Noodles: "🍜",
    Sides: "🍤",
    Sweets: "🍡",
    Drinks: "🍵"
};

const defaultProducts = [
    { id: 1, name: "Salmon Sushi",   icon: "🍣", image: DEFAULT_IMAGES[1], price: 120, stock: 20, category: "Sushi" },
    { id: 2, name: "Onigiri",        icon: "🍙", image: DEFAULT_IMAGES[2], price: 45,  stock: 25, category: "Rice" },
    { id: 3, name: "Tonkotsu Ramen", icon: "🍜", image: DEFAULT_IMAGES[3], price: 220, stock: 15, category: "Noodles" },
    { id: 4, name: "Bento Box",      icon: "🍱", image: DEFAULT_IMAGES[4], price: 260, stock: 12, category: "Rice" },
    { id: 5, name: "Ebi Tempura",    icon: "🍤", image: DEFAULT_IMAGES[5], price: 150, stock: 18, category: "Sides" },
    { id: 6, name: "Gyoza",          icon: "🥟", image: DEFAULT_IMAGES[6], price: 95,  stock: 22, category: "Sides" },
    { id: 7, name: "Dango",          icon: "🍡", image: DEFAULT_IMAGES[7], price: 65,  stock: 20, category: "Sweets" },
    { id: 8, name: "Matcha Tea",     icon: "🍵", image: DEFAULT_IMAGES[8], price: 80,  stock: 30, category: "Drinks" }
];

function getIcon(product) {
    return product.icon || CATEGORY_ICONS[product.category] || "🍱";
}

// Shows the product photo if there is one, otherwise the emoji.
function productPicHTML(product) {
    if (product.image) {
        return `<img src="${escapeHTML(product.image)}" alt="${escapeHTML(product.name)}">`;
    }

    return `<span class="emoji">${escapeHTML(getIcon(product))}</span>`;
}

// ==========================================
// 2. SYSTEM DATA
// ==========================================

function loadData(key, fallback) {
    try {
        const saved = localStorage.getItem(key);
        return saved ? JSON.parse(saved) : fallback;
    } catch (error) {
        console.error("Unable to load saved data:", error);
        return fallback;
    }
}

let products = loadData("carl_products_jp", defaultProducts);
let transactions = loadData("carl_transactions", []);

// Give the default menu their photos, including products saved earlier
// without one. A photo you removed on purpose ("") is left alone.
products.forEach(product => {
    const original = defaultProducts.find(
        item => item.id === product.id && item.name === product.name
    );

    if (original && product.image === undefined) {
        product.image = original.image;
    }
});

let cart = [];
let selectedCategory = "All";
let editingProductId = null;
let currentReceipt = null;
let pendingImage = "";

// ==========================================
// 3. SAVE DATA
// ==========================================

function saveData() {
    try {
        localStorage.setItem("carl_products_jp", JSON.stringify(products));
        localStorage.setItem("carl_transactions", JSON.stringify(transactions));
    } catch (error) {
        console.error("Unable to save data:", error);
        alert("Storage is full! Try using smaller product photos.");
    }
}

// ==========================================
// 4. HELPER FUNCTIONS
// ==========================================

function money(amount) {
    return "₱" + Number(amount || 0).toLocaleString("en-PH", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];
    });
}

function formatDate(date) {
    return new Date(date).toLocaleString("en-PH", {
        dateStyle: "medium",
        timeStyle: "short"
    });
}

// ==========================================
// 5. PAGE NAVIGATION
// ==========================================

function showPage(pageName) {
    document.querySelectorAll(".page").forEach(page => {
        page.classList.remove("active");
    });

    document.querySelectorAll(".nav-btn").forEach(button => {
        button.classList.remove("active");
    });

    const selectedPage = document.getElementById(pageName);

    if (!selectedPage) return;

    selectedPage.classList.add("active");

    const activeButton = document.querySelector(
        `.nav-btn[data-page="${pageName}"]`
    );

    if (activeButton) {
        activeButton.classList.add("active");
    }

    const pageTitles = {
        dashboard: ["Dashboard", "Welcome back! Here's your business overview."],
        pos: ["Point of Sale", "Select products and process customer payments."],
        inventory: ["Inventory", "Manage your products, prices, and stocks."],
        transactions: ["Transactions", "View your previous sales and receipts."]
    };

    document.getElementById("pageTitle").textContent =
        pageTitles[pageName][0];

    document.getElementById("pageSubtitle").textContent =
        pageTitles[pageName][1];
}

// ==========================================
// 6. DASHBOARD
// ==========================================

function updateDashboard() {
    const revenue = transactions.reduce(
        (sum, transaction) => sum + Number(transaction.total || 0),
        0
    );

    const lowStock = products.filter(
        product => product.stock <= LOW_STOCK_LIMIT
    ).length;

    document.getElementById("dashRevenue").textContent = money(revenue);

    document.getElementById("dashOrders").textContent =
        transactions.length;

    document.getElementById("dashProducts").textContent =
        products.length;

    document.getElementById("dashLowStock").textContent = lowStock;

    const recent = transactions.slice(0, 5);

    document.getElementById("recentTransactions").innerHTML =
        recent.length === 0
            ? `<tr><td colspan="4">No transactions yet.</td></tr>`
            : recent.map(transaction => `
                <tr>
                    <td>${escapeHTML(transaction.id)}</td>
                    <td>${formatDate(transaction.date)}</td>
                    <td>${transaction.items.reduce(
                        (sum, item) => sum + item.quantity, 0
                    )}</td>
                    <td>${money(transaction.total)}</td>
                </tr>
            `).join("");
}

// ==========================================
// 7. PRODUCT CATEGORIES
// ==========================================

function renderCategories() {
    const categories = [
        "All",
        ...new Set(products.map(product => product.category))
    ];

    document.getElementById("categories").innerHTML =
        categories.map(category => `
            <button
                class="category-btn ${selectedCategory === category ? "active" : ""}"
                onclick="selectCategory('${escapeHTML(category)}')">
                ${escapeHTML(category)}
            </button>
        `).join("");
}

function selectCategory(category) {
    selectedCategory = category;
    renderCategories();
    renderProducts();
}

// ==========================================
// 8. PRODUCT DISPLAY
// ==========================================

function renderProducts() {
    const search = document
        .getElementById("productSearch")
        .value.toLowerCase();

    const filteredProducts = products.filter(product => {
        const matchesSearch = product.name.toLowerCase().includes(search);

        const matchesCategory =
            selectedCategory === "All" ||
            product.category === selectedCategory;

        return matchesSearch && matchesCategory;
    });

    document.getElementById("productGrid").innerHTML =
        filteredProducts.length === 0
            ? `<p>No products found.</p>`
            : filteredProducts.map(product => `
                <div class="product-card">
                    <div class="product-image">
                        ${productPicHTML(product)}
                    </div>

                    <div class="product-category">
                        ${escapeHTML(product.category)}
                    </div>

                    <h3>${escapeHTML(product.name)}</h3>

                    <p class="product-price">
                        ${money(product.price)}
                    </p>

                    <p class="product-stock">
                        Stock: ${product.stock}
                    </p>

                    <button
                        onclick="addToCart(${product.id})"
                        ${product.stock <= 0 ? "disabled" : ""}>
                        ${product.stock <= 0 ? "Out of Stock" : "Add to Cart"}
                    </button>
                </div>
            `).join("");
}

// ==========================================
// 9. ADD PRODUCT TO CART
// ==========================================

function addToCart(productId) {
    const product = products.find(item => item.id === productId);

    if (!product || product.stock <= 0) {
        alert("This product is out of stock!");
        return;
    }

    const existingItem = cart.find(item => item.id === productId);

    if (existingItem) {
        if (existingItem.quantity >= product.stock) {
            alert("Not enough stock available!");
            return;
        }

        existingItem.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            icon: getIcon(product),
            price: product.price,
            quantity: 1
        });
    }

    renderCart();
}

// ==========================================
// 10. CHANGE CART QUANTITY
// ==========================================

function changeQuantity(productId, amount) {
    const item = cart.find(item => item.id === productId);
    const product = products.find(item => item.id === productId);

    if (!item || !product) return;

    const newQuantity = item.quantity + amount;

    if (newQuantity <= 0) {
        cart = cart.filter(item => item.id !== productId);
    } else if (newQuantity > product.stock) {
        alert("Not enough stock available!");
        return;
    } else {
        item.quantity = newQuantity;
    }

    renderCart();
}

// ==========================================
// 11. CLEAR CART
// ==========================================

function clearCart() {
    cart = [];

    document.getElementById("cash").value = "";

    renderCart();
}

// ==========================================
// 12. DISPLAY CART
// ==========================================

function renderCart() {
    const cartContainer = document.getElementById("cartItems");

    document.getElementById("cartCount").textContent =
        cart.reduce((sum, item) => sum + item.quantity, 0);

    if (cart.length === 0) {
        cartContainer.innerHTML = `
            <div class="empty-cart">
                <div>🛒</div>
                <h3>Your cart is empty</h3>
                <p>Add products to start an order.</p>
            </div>
        `;
    } else {
        cartContainer.innerHTML = cart.map(item => `
            <div class="cart-item">

                <div class="cart-item-top">
                    <strong>${escapeHTML(item.icon || "")} ${escapeHTML(item.name)}</strong>
                    <span>${money(item.price * item.quantity)}</span>
                </div>

                <div class="cart-item-bottom">

                    <div class="quantity-control">
                        <button onclick="changeQuantity(${item.id}, -1)">−</button>

                        <span>${item.quantity}</span>

                        <button onclick="changeQuantity(${item.id}, 1)">+</button>
                    </div>

                    <small>${money(item.price)} each</small>

                </div>

            </div>
        `).join("");
    }

    updateTotals();
}

// ==========================================
// 13. GET TOTALS
// ==========================================

function getTotals() {
    const subtotal = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    // No tax: total is equal to subtotal.
    const total = subtotal;

    return { subtotal, total };
}

// ==========================================
// 14. UPDATE TOTALS
// ==========================================

function updateTotals() {
    const { total } = getTotals();

    document.getElementById("total").textContent = money(total);

    updateChange();
}

// ==========================================
// 15. UPDATE CHANGE
// ==========================================

function updateChange() {
    const { total } = getTotals();

    const cash = Number(document.getElementById("cash").value);

    const change = Number.isFinite(cash)
        ? Math.max(0, cash - total)
        : 0;

    document.getElementById("change").textContent = money(change);
}

// Random order number from 1 to 99 (avoids numbers already used).
function generateOrderId() {
    const used = new Set(transactions.map(transaction => transaction.id));
    const free = [];

    for (let number = 1; number <= 99; number++) {
        if (!used.has("ORD-" + number)) free.push(number);
    }

    const pool = free.length > 0
        ? free
        : Array.from({ length: 99 }, (_, index) => index + 1);

    return "ORD-" + pool[Math.floor(Math.random() * pool.length)];
}

// ==========================================
// 16. CHECKOUT
// ==========================================

function checkout() {
    if (cart.length === 0) {
        alert("Your shopping cart is empty!");
        return;
    }

    const { subtotal, total } = getTotals();

    const cash = Number(document.getElementById("cash").value);

    if (
        document.getElementById("cash").value.trim() === "" ||
        !Number.isFinite(cash) ||
        cash < total
    ) {
        alert("Insufficient cash! Please enter the correct amount.");
        return;
    }

    // Check stock before processing.
    for (const item of cart) {
        const product = products.find(product => product.id === item.id);

        if (!product || product.stock < item.quantity) {
            alert("Insufficient stock for " + item.name);
            return;
        }
    }

    // Deduct product stock.
    cart.forEach(item => {
        const product = products.find(product => product.id === item.id);
        product.stock -= item.quantity;
    });

    // Create transaction.
    const transaction = {
        id: generateOrderId(),
        date: new Date().toISOString(),
        items: cart.map(item => ({ ...item })),
        subtotal: subtotal,
        total: total,
        cash: cash,
        change: cash - total
    };

    transactions.unshift(transaction);

    saveData();

    currentReceipt = transaction;

    cart = [];

    document.getElementById("cash").value = "";

    renderCart();
    renderProducts();
    renderInventory();
    updateDashboard();
    renderTransactions();

    showReceipt(transaction);
}

// ==========================================
// 17. RECEIPT
// ==========================================

function showReceipt(transaction) {
    const receiptItems = transaction.items.map(item => `
        <div class="receipt-line">
            <span>
                ${escapeHTML(item.name)} x ${item.quantity}
            </span>

            <strong>
                ${money(item.price * item.quantity)}
            </strong>
        </div>
    `).join("");

    document.getElementById("receiptContent").innerHTML = `
        <div class="receipt-content">

            <h2>CARL POS</h2>
            <p>Point of Sale Management System</p>

            <hr>

            <p><strong>Receipt:</strong> ${escapeHTML(transaction.id)}</p>

            <p><strong>Date:</strong> ${formatDate(transaction.date)}</p>

            <hr>

            ${receiptItems}

            <hr>

            <div class="receipt-line">
                <span>Total Payment</span>
                <strong>${money(transaction.total)}</strong>
            </div>

            <div class="receipt-line">
                <span>Cash Received</span>
                <strong>${money(transaction.cash)}</strong>
            </div>

            <div class="receipt-line">
                <span>Change</span>
                <strong>${money(transaction.change)}</strong>
            </div>

            <hr>

            <p>Thank you for your purchase!</p>
            <p>Please come again.</p>

        </div>
    `;

    document.getElementById("receiptModal").classList.remove("hidden");
}

function closeReceipt() {
    document.getElementById("receiptModal").classList.add("hidden");
}

function printReceipt() {
    if (!currentReceipt) return;

    const receiptContent =
        document.getElementById("receiptContent").innerHTML;

    const printWindow = window.open("", "", "width=400,height=600");

    if (!printWindow) {
        alert("Please allow pop-ups to print the receipt.");
        return;
    }

    printWindow.document.write(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>CARL POS Receipt</title>

            <style>
                body {
                    font-family: Arial, sans-serif;
                    padding: 20px;
                    color: black;
                }

                .receipt-content {
                    text-align: center;
                }

                .receipt-line {
                    display: flex;
                    justify-content: space-between;
                    padding: 7px 0;
                    font-size: 13px;
                }

                hr {
                    border: none;
                    border-top: 1px dashed black;
                    margin: 12px 0;
                }

                p {
                    font-size: 12px;
                }
            </style>
        </head>

        <body>
            ${receiptContent}

            <script>
                window.onload = function() {
                    window.print();
                    window.onafterprint = function() {
                        window.close();
                    };
                };
            <\/script>
        </body>
        </html>
    `);

    printWindow.document.close();
}

// ==========================================
// 18. INVENTORY FORM
// ==========================================

function openProductForm() {
    editingProductId = null;

    document.getElementById("formTitle").textContent =
        "Add New Product";

    document.getElementById("newName").value = "";
    document.getElementById("newPrice").value = "";
    document.getElementById("newStock").value = "";
    document.getElementById("newIcon").value = "";
    document.getElementById("newCategory").value = "Sushi";

    pendingImage = "";
    document.getElementById("newImage").value = "";
    renderImagePreview();

    document.getElementById("productForm").classList.remove("hidden");
}

function closeProductForm() {
    document.getElementById("productForm").classList.add("hidden");

    editingProductId = null;
}

// ==========================================
// 18B. PRODUCT PHOTO UPLOAD
// ==========================================

const MAX_IMAGE_SIZE = 500; // px, keeps saved data small

function renderImagePreview() {
    const preview = document.getElementById("imagePreview");

    preview.innerHTML = pendingImage
        ? `<img src="${escapeHTML(pendingImage)}" alt="Preview">`
        : `<span class="emoji">🖼️</span>`;

    document.getElementById("removeImage").classList.toggle(
        "hidden",
        !pendingImage
    );
}

function handleImageUpload(event) {
    const file = event.target.files[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
        alert("Please choose an image file.");
        return;
    }

    const reader = new FileReader();

    reader.onload = () => {
        const img = new Image();

        img.onload = () => {
            const scale = Math.min(
                1,
                MAX_IMAGE_SIZE / Math.max(img.width, img.height)
            );

            const canvas = document.createElement("canvas");
            canvas.width = Math.round(img.width * scale);
            canvas.height = Math.round(img.height * scale);

            canvas.getContext("2d").drawImage(
                img, 0, 0, canvas.width, canvas.height
            );

            pendingImage = canvas.toDataURL("image/jpeg", 0.82);
            renderImagePreview();
        };

        img.onerror = () => alert("Unable to read this image.");
        img.src = reader.result;
    };

    reader.readAsDataURL(file);
}

function removeImage() {
    pendingImage = "";
    document.getElementById("newImage").value = "";
    renderImagePreview();
}

// ==========================================
// 19. SAVE PRODUCT
// ==========================================

function saveProduct() {
    const name = document.getElementById("newName").value.trim();
    const price = Number(document.getElementById("newPrice").value);
    const stock = Number(document.getElementById("newStock").value);
    const category = document.getElementById("newCategory").value;
    const icon = document.getElementById("newIcon").value.trim() ||
        CATEGORY_ICONS[category] || "🍱";

    if (!name) {
        alert("Please enter a product name.");
        return;
    }

    if (!Number.isFinite(price) || price <= 0) {
        alert("Please enter a valid product price.");
        return;
    }

    if (!Number.isInteger(stock) || stock < 0) {
        alert("Please enter a valid stock quantity.");
        return;
    }

    if (editingProductId !== null) {
        const product = products.find(
            product => product.id === editingProductId
        );

        if (product) {
            product.name = name;
            product.price = price;
            product.stock = stock;
            product.category = category;
            product.icon = icon;
            product.image = pendingImage;
        }
    } else {
        const newProduct = {
            id: Date.now(),
            name: name,
            price: price,
            stock: stock,
            category: category,
            icon: icon,
            image: pendingImage
        };

        products.push(newProduct);
    }

    saveData();

    closeProductForm();

    renderProducts();
    renderInventory();
    renderCategories();
    updateDashboard();
}

// ==========================================
// 20. EDIT PRODUCT
// ==========================================

function editProduct(productId) {
    const product = products.find(
        product => product.id === productId
    );

    if (!product) return;

    editingProductId = productId;

    document.getElementById("formTitle").textContent =
        "Edit Product";

    document.getElementById("newName").value = product.name;
    document.getElementById("newPrice").value = product.price;
    document.getElementById("newStock").value = product.stock;
    document.getElementById("newIcon").value = product.icon || "";
    document.getElementById("newCategory").value = product.category;

    pendingImage = product.image || "";
    document.getElementById("newImage").value = "";
    renderImagePreview();

    document.getElementById("productForm").classList.remove("hidden");
}

// ==========================================
// 21. DELETE PRODUCT
// ==========================================

function deleteProduct(productId) {
    const product = products.find(
        product => product.id === productId
    );

    if (!product) return;

    const isInCart = cart.some(item => item.id === productId);

    if (isInCart) {
        alert("Remove this product from the cart before deleting it.");
        return;
    }

    if (!confirm("Are you sure you want to delete " + product.name + "?")) {
        return;
    }

    products = products.filter(
        product => product.id !== productId
    );

    saveData();

    renderProducts();
    renderInventory();
    renderCategories();
    updateDashboard();
}

// ==========================================
// 22. INVENTORY TABLE
// ==========================================

function renderInventory() {
    const table = document.getElementById("inventoryTable");

    if (products.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="6">No products available.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = products.map(product => {
        let stockStatus = "good";
        let statusText = "In Stock";

        if (product.stock === 0) {
            stockStatus = "out";
            statusText = "Out of Stock";
        } else if (product.stock <= LOW_STOCK_LIMIT) {
            stockStatus = "low";
            statusText = "Low Stock";
        }

        return `
            <tr>
                <td>
                    <span class="thumb">${productPicHTML(product)}</span>
                    ${escapeHTML(product.name)}
                </td>

                <td>${escapeHTML(product.category)}</td>

                <td>${money(product.price)}</td>

                <td>${product.stock}</td>

                <td>
                    <span class="stock ${stockStatus}">
                        ${statusText}
                    </span>
                </td>

                <td>
                    <button
                        class="action-btn"
                        onclick="editProduct(${product.id})">
                        Edit
                    </button>

                    <button
                        class="action-btn delete-btn"
                        onclick="deleteProduct(${product.id})">
                        Delete
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

// ==========================================
// 23. TRANSACTION HISTORY
// ==========================================

function renderTransactions() {
    const table = document.getElementById("transactionTable");

    if (transactions.length === 0) {
        table.innerHTML = `
            <tr>
                <td colspan="8">No transactions available.</td>
            </tr>
        `;
        return;
    }

    table.innerHTML = transactions.map(transaction => {
        const totalItems = transaction.items.reduce(
            (sum, item) => sum + item.quantity,
            0
        );

        return `
            <tr>
                <td>${escapeHTML(transaction.id)}</td>

                <td>${formatDate(transaction.date)}</td>

                <td>${totalItems}</td>

                <td>${money(transaction.subtotal)}</td>

                <td>${money(transaction.total)}</td>

                <td>${money(transaction.cash)}</td>

                <td>${money(transaction.change)}</td>

                <td>
                    <button
                        class="action-btn"
                        onclick="viewTransaction('${escapeHTML(transaction.id)}')">
                        View
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

// ==========================================
// 24. VIEW PREVIOUS RECEIPT
// ==========================================

function viewTransaction(transactionId) {
    const transaction = transactions.find(
        transaction => transaction.id === transactionId
    );

    if (!transaction) {
        alert("Transaction not found.");
        return;
    }

    currentReceipt = transaction;
    showReceipt(transaction);
}

// ==========================================
// 25. EXPORT TRANSACTIONS TO CSV
// ==========================================

function exportTransactions() {
    if (transactions.length === 0) {
        alert("No transactions available to export.");
        return;
    }

    const headers = [
        "Order ID",
        "Date",
        "Products",
        "Subtotal",
        "Total",
        "Cash",
        "Change"
    ];

    const rows = transactions.map(transaction => {
        const productNames = transaction.items
            .map(item => `${item.name} x${item.quantity}`)
            .join("; ");

        return [
            transaction.id,
            formatDate(transaction.date),
            productNames,
            transaction.subtotal,
            transaction.total,
            transaction.cash,
            transaction.change
        ];
    });

    const csvContent = [
        headers,
        ...rows
    ].map(row =>
        row.map(value =>
            `"${String(value).replace(/"/g, '""')}"`
        ).join(",")
    ).join("\n");

    const blob = new Blob([csvContent], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "CARL_POS_Transactions.csv";

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    URL.revokeObjectURL(url);
}

// ==========================================
// 26. INITIALIZE SYSTEM
// ==========================================

function initializePOS() {
    document.getElementById("currentDate").textContent =
        new Date().toLocaleDateString("en-PH", {
            dateStyle: "full"
        });

    // Navigation buttons
    document.querySelectorAll(".nav-btn").forEach(button => {
        button.addEventListener("click", () => {
            showPage(button.dataset.page);
        });
    });

    // Product search
    document.getElementById("productSearch").addEventListener(
        "input",
        renderProducts
    );

    // Product photo upload
    document.getElementById("newImage").addEventListener(
        "change",
        handleImageUpload
    );

    // Cash input
    document.getElementById("cash").addEventListener(
        "input",
        updateChange
    );

    // Initial display
    renderCategories();
    renderProducts();
    renderCart();
    renderInventory();
    renderTransactions();
    updateDashboard();

    saveData();
}

// Start the system after the HTML loads.
document.addEventListener("DOMContentLoaded", initializePOS);