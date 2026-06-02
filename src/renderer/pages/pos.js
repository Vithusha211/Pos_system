"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderPos = renderPos;
const data_service_js_1 = require("../services/data-service.js");
const invoice_js_1 = require("../utils/invoice.js");
const book_image_js_1 = require("../services/book-image.js");
const phone_js_1 = require("../utils/phone.js");
const notify_js_1 = require("../utils/notify.js");
function renderPos(container, user) {
    let cart = [];
    let discountPercent = 0;
    let customerId = "";
    let customerPhoneSearch = "";
    let categoryFilter = "all";
    let searchQuery = "";
    function calcTotals() {
        const data = (0, data_service_js_1.getCachedData)();
        const subtotal = cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
        const discountAmount = (subtotal * discountPercent) / 100;
        const afterDiscount = subtotal - discountAmount;
        const taxAmount = (afterDiscount * data.settings.taxPercent) / 100;
        const total = afterDiscount + taxAmount;
        return { subtotal, discountAmount, taxAmount, total };
    }
    function draw() {
        const data = (0, data_service_js_1.getCachedData)();
        const { subtotal, discountAmount, taxAmount, total } = calcTotals();
        const categories = [...data.categories].sort((a, b) => a.name.localeCompare(b.name));
        const phoneMatches = customerPhoneSearch
            ? data.customers.filter((c) => c.phone && (0, phone_js_1.phoneMatchesQuery)(c.phone, customerPhoneSearch))
            : [];
        const selectedCustomer = customerId
            ? data.customers.find((c) => c.id === customerId)
            : undefined;
        container.innerHTML = `
      <div class="pos-layout">
        <div class="pos-catalog">
          <div class="toolbar pos-toolbar">
            <input class="search" id="pos-search" placeholder="Search books..." value="${escapeAttr(searchQuery)}" />
          </div>
          <div class="pos-category-tabs" id="pos-category-tabs">
            <button type="button" class="pos-category-tab ${categoryFilter === "all" ? "active" : ""}" data-category="all">All</button>
            ${categories
            .map((c) => `<button type="button" class="pos-category-tab ${categoryFilter === c.name ? "active" : ""}" data-category="${escapeAttr(c.name)}">${escapeHtml(c.name)}</button>`)
            .join("")}
          </div>
          <div class="pos-product-grid" id="pos-product-grid">
            ${data.books
            .map((b) => {
            const inCart = (0, data_service_js_1.cartQtyForBook)(cart, b.id);
            const available = (0, data_service_js_1.getAvailableStock)(b.id, inCart);
            const outOfStock = available <= 0;
            const searchText = `${b.title} ${b.author} ${b.category}`.toLowerCase();
            const imageHtml = b.imagePath
                ? `<img class="pos-product-img" src="${(0, book_image_js_1.bookImageUrl)(b.imagePath)}" alt="${escapeAttr(b.title)}" />`
                : `<div class="pos-product-image-placeholder">📖</div>`;
            return `<button type="button" class="pos-product-card ${outOfStock ? "out-of-stock" : ""}"
                  data-add="${b.id}"
                  data-category="${escapeAttr(b.category)}"
                  data-search="${escapeAttr(searchText)}"
                  ${outOfStock ? "disabled" : ""}
                  title="${outOfStock ? "Out of stock" : `Add ${escapeAttr(b.title)}`}">
                  <div class="pos-product-image">
                    ${imageHtml}
                    ${inCart > 0 ? `<span class="pos-product-qty-badge">${inCart}</span>` : ""}
                  </div>
                  <div class="pos-product-info">
                    <strong class="pos-product-title">${escapeHtml(b.title)}</strong>
                    <span class="pos-product-price">${(0, data_service_js_1.formatCurrency)(b.price, data.settings.currency)}</span>
                    <span class="pos-product-stock">${outOfStock ? "Out of stock" : `${available} available`}</span>
                  </div>
                </button>`;
        })
            .join("") || '<p class="empty-state">No books in catalog</p>'}
          </div>
        </div>
        <div class="panel cart-panel">
          <h3>Cart</h3>
          <div class="form-group pos-customer-field">
            <label>Customer mobile (optional)</label>
            <input
              id="pos-customer-phone"
              type="tel"
              inputmode="tel"
              autocomplete="off"
              placeholder="Enter mobile number to find customer..."
              value="${escapeAttr(customerPhoneSearch)}"
            />
            ${selectedCustomer
            ? `<div class="pos-customer-selected">
                    <span>${escapeHtml(selectedCustomer.name)}${selectedCustomer.phone ? ` · ${escapeHtml(selectedCustomer.phone)}` : ""}</span>
                    <button type="button" class="btn btn-sm btn-secondary" id="pos-customer-clear">Clear</button>
                  </div>`
            : customerPhoneSearch && phoneMatches.length > 0
                ? `<div class="pos-customer-matches" id="pos-customer-matches">
                      ${phoneMatches
                    .map((c) => `<button type="button" class="pos-customer-match" data-pick-customer="${c.id}">
                              <strong>${escapeHtml(c.name)}</strong>
                              <span>${escapeHtml(c.phone)}</span>
                            </button>`)
                    .join("")}
                    </div>`
                : customerPhoneSearch.length >= 3 && phoneMatches.length === 0
                    ? `<p class="pos-customer-hint">No customer found — customer will be set to none.</p>`
                    : ""}
          </div>
          <div id="cart-items">
            ${cart.length === 0
            ? '<p class="empty-state">Tap a book to add it to the cart</p>'
            : cart
                .map((item, idx) => {
                const book = data.books.find((b) => b.id === item.bookId);
                const thumb = book?.imagePath
                    ? `<img class="cart-line-thumb" src="${(0, book_image_js_1.bookImageUrl)(book.imagePath)}" alt="" />`
                    : `<div class="cart-line-thumb cart-line-thumb-empty">📖</div>`;
                return `<div class="cart-line">
                <div class="cart-line-main">
                  ${thumb}
                  <div class="cart-line-details">
                    <strong>${escapeHtml(item.title)}</strong>
                    <span>× ${item.quantity}</span>
                    <span class="cart-line-price">${(0, data_service_js_1.formatCurrency)(item.unitPrice * item.quantity, data.settings.currency)}</span>
                  </div>
                </div>
                <div class="cart-line-actions">
                  <button class="btn btn-sm btn-secondary" data-inc="${idx}">+</button>
                  <button class="btn btn-sm btn-secondary" data-dec="${idx}">−</button>
                  <button class="btn btn-sm btn-danger" data-rm="${idx}">×</button>
                </div>
              </div>`;
            })
                .join("")}
          </div>
          <div class="form-row" style="margin-top:1rem">
            <div class="form-group">
              <label>Discount %</label>
              <input id="pos-discount" type="number" min="0" max="100" value="${discountPercent}" />
            </div>
            <div class="form-group">
              <label>Tax (${data.settings.taxPercent}%)</label>
              <input disabled value="${(0, data_service_js_1.formatCurrency)(taxAmount, data.settings.currency)}" />
            </div>
          </div>
          <p>Subtotal: ${(0, data_service_js_1.formatCurrency)(subtotal, data.settings.currency)}</p>
          <p>Discount: −${(0, data_service_js_1.formatCurrency)(discountAmount, data.settings.currency)}</p>
          <p class="cart-total">Total: ${(0, data_service_js_1.formatCurrency)(total, data.settings.currency)}</p>
          <div class="form-group">
            <label>Payment</label>
            <select id="pos-payment">
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div class="pos-actions">
            <button class="btn btn-primary" style="width:100%" id="checkout" ${cart.length === 0 ? "disabled" : ""}>Complete Sale</button>
            <button class="btn btn-secondary" style="width:100%" id="checkout-pdf" ${cart.length === 0 ? "disabled" : ""}>Complete Sale & Download PDF</button>
            <button class="btn btn-secondary" style="width:100%" id="checkout-print" ${cart.length === 0 ? "disabled" : ""}>Complete Sale & Print</button>
          </div>
          <button class="btn btn-secondary" style="width:100%;margin-top:0.5rem" id="clear-cart">Clear Cart</button>
        </div>
      </div>
      <div class="invoice-print" id="invoice-print"></div>
    `;
        filterPosProducts(container);
        container.querySelector("#pos-search")?.addEventListener("input", (e) => {
            searchQuery = e.target.value.toLowerCase();
            filterPosProducts(container);
        });
        container.querySelectorAll(".pos-category-tab").forEach((btn) => {
            btn.addEventListener("click", () => {
                categoryFilter = btn.dataset.category ?? "all";
                draw();
            });
        });
        container.querySelector("#pos-customer-phone")?.addEventListener("input", (e) => {
            customerPhoneSearch = e.target.value;
            customerId = "";
            const digits = (0, phone_js_1.normalizePhoneDigits)(customerPhoneSearch);
            if (digits.length >= 7) {
                const exact = (0, data_service_js_1.getCachedData)().customers.filter((c) => c.phone && (0, phone_js_1.normalizePhoneDigits)(c.phone) === digits);
                if (exact.length === 1)
                    customerId = exact[0].id;
            }
            draw();
        });
        container.querySelector("#pos-customer-clear")?.addEventListener("click", () => {
            customerId = "";
            customerPhoneSearch = "";
            draw();
        });
        container.querySelectorAll("[data-pick-customer]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const id = btn.dataset.pickCustomer;
                const customer = (0, data_service_js_1.getCachedData)().customers.find((c) => c.id === id);
                if (customer) {
                    customerId = customer.id;
                    customerPhoneSearch = customer.phone;
                }
                draw();
            });
        });
        container.querySelector("#pos-discount")?.addEventListener("change", (e) => {
            discountPercent = Math.min(100, Math.max(0, Number(e.target.value)));
            draw();
        });
        container.querySelectorAll("[data-add]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const id = btn.dataset.add;
                const book = (0, data_service_js_1.getCachedData)().books.find((b) => b.id === id);
                const existing = cart.find((c) => c.bookId === id);
                const inCart = existing?.quantity ?? 0;
                const available = (0, data_service_js_1.getAvailableStock)(id, inCart);
                if (!book || available <= 0)
                    return notify_js_1.notify.warning("Not enough stock");
                if (existing)
                    existing.quantity += 1;
                else
                    cart.push({
                        bookId: book.id,
                        title: book.title,
                        quantity: 1,
                        unitPrice: book.price,
                    });
                draw();
            });
        });
        container.querySelectorAll("[data-inc]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const idx = Number(btn.dataset.inc);
                const item = cart[idx];
                const inCart = item.quantity;
                const available = (0, data_service_js_1.getAvailableStock)(item.bookId, inCart);
                if (available <= 0)
                    return notify_js_1.notify.warning("Not enough stock");
                item.quantity += 1;
                draw();
            });
        });
        container.querySelectorAll("[data-dec]").forEach((btn) => {
            btn.addEventListener("click", () => {
                const idx = Number(btn.dataset.dec);
                cart[idx].quantity -= 1;
                if (cart[idx].quantity <= 0)
                    cart.splice(idx, 1);
                draw();
            });
        });
        container.querySelectorAll("[data-rm]").forEach((btn) => {
            btn.addEventListener("click", () => {
                cart.splice(Number(btn.dataset.rm), 1);
                draw();
            });
        });
        container.querySelector("#clear-cart")?.addEventListener("click", () => {
            cart = [];
            draw();
        });
        const runCheckout = (mode) => {
            void completeSale(mode);
        };
        container.querySelector("#checkout")?.addEventListener("click", () => runCheckout("sale"));
        container.querySelector("#checkout-pdf")?.addEventListener("click", () => runCheckout("pdf"));
        container.querySelector("#checkout-print")?.addEventListener("click", () => runCheckout("print"));
    }
    async function completeSale(mode) {
        if (cart.length === 0)
            return;
        const saleItems = [...cart];
        const appData = (0, data_service_js_1.getCachedData)();
        if (!(0, data_service_js_1.deductStockForSale)(saleItems)) {
            notify_js_1.notify.error("Insufficient stock for one or more items. Inventory was not changed.");
            draw();
            return;
        }
        const totals = calcTotals();
        const invoiceNumber = `INV-${Date.now().toString(36).toUpperCase()}`;
        const saleId = (0, data_service_js_1.generateId)("sale");
        const now = new Date().toISOString();
        if (customerId) {
            const customer = appData.customers.find((c) => c.id === customerId);
            if (customer) {
                customer.loyaltyPoints += Math.floor(totals.total);
            }
        }
        const payment = container.querySelector("#pos-payment").value;
        const paymentLabel = payment.charAt(0).toUpperCase() + payment.slice(1);
        const customerRecord = customerId ? appData.customers.find((c) => c.id === customerId) : undefined;
        const customerName = customerRecord?.name ?? "none";
        const customerPhone = customerRecord?.phone || undefined;
        appData.sales.push({
            id: saleId,
            invoiceNumber,
            items: saleItems,
            subtotal: totals.subtotal,
            discountPercent,
            discountAmount: totals.discountAmount,
            taxPercent: appData.settings.taxPercent,
            taxAmount: totals.taxAmount,
            total: totals.total,
            customerId: customerId || undefined,
            cashierId: user.id,
            cashierName: user.fullName,
            paymentMethod: payment,
            status: "completed",
            createdAt: now,
        });
        const invoice = {
            storeName: appData.settings.storeName,
            currency: appData.settings.currency,
            invoiceNumber,
            createdAt: now,
            cashierName: user.fullName,
            customerName,
            customerPhone,
            items: saleItems,
            subtotal: totals.subtotal,
            discountPercent,
            discountAmount: totals.discountAmount,
            taxAmount: totals.taxAmount,
            total: totals.total,
            paymentMethod: paymentLabel,
        };
        cart = [];
        discountPercent = 0;
        customerId = "";
        customerPhoneSearch = "";
        await (0, data_service_js_1.saveData)(appData);
        draw();
        if (mode === "pdf") {
            const result = await (0, invoice_js_1.downloadInvoicePdf)(invoice);
            if (!result.ok && !result.cancelled) {
                notify_js_1.notify.error(`PDF download failed: ${result.error ?? "Unknown error"}`);
            }
            else if (result.ok) {
                notify_js_1.notify.success(`Sale completed. Invoice saved as PDF.\n${result.filePath ?? ""}`);
            }
            return;
        }
        if (mode === "print") {
            (0, invoice_js_1.printInvoice)(invoice);
            return;
        }
        notify_js_1.notify.success(`Sale completed successfully.\nInvoice: ${invoiceNumber}`);
    }
    function filterPosProducts(root) {
        root.querySelectorAll(".pos-product-card").forEach((card) => {
            const el = card;
            const matchesCategory = categoryFilter === "all" || el.dataset.category === categoryFilter;
            const search = el.dataset.search ?? "";
            const matchesSearch = !searchQuery || search.includes(searchQuery);
            el.style.display = matchesCategory && matchesSearch ? "" : "none";
        });
    }
    draw();
}
function escapeHtml(s) {
    const d = document.createElement("div");
    d.textContent = s;
    return d.innerHTML;
}
function escapeAttr(s) {
    return s.replace(/"/g, "&quot;");
}
