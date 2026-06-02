"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.receiptPageSize = receiptPageSize;
exports.saleToInvoiceDetails = saleToInvoiceDetails;
exports.buildInvoicePrintHtml = buildInvoicePrintHtml;
exports.buildInvoicePdfHtml = buildInvoicePdfHtml;
exports.downloadInvoicePdf = downloadInvoicePdf;
exports.printInvoice = printInvoice;
const notify_js_1 = require("../utils/notify.js");
const data_service_js_1 = require("../services/data-service.js");
/** Receipt width for CSS @page (print/PDF use this, not Electron pageSize microns). */
function receiptPageSize(itemCount) {
    return {
        widthMm: 80,
        heightMm: Math.max(160, 95 + itemCount * 9),
    };
}
function saleToInvoiceDetails(sale, data) {
    const customer = sale.customerId
        ? data.customers.find((c) => c.id === sale.customerId)
        : undefined;
    return {
        storeName: data.settings.storeName,
        currency: data.settings.currency,
        invoiceNumber: sale.invoiceNumber,
        createdAt: sale.createdAt,
        cashierName: sale.cashierName,
        customerName: customer?.name ?? "none",
        customerPhone: customer?.phone || undefined,
        items: sale.items,
        subtotal: sale.subtotal,
        discountPercent: sale.discountPercent,
        discountAmount: sale.discountAmount,
        taxAmount: sale.taxAmount,
        total: sale.total,
        paymentMethod: sale.paymentMethod.charAt(0).toUpperCase() + sale.paymentMethod.slice(1),
    };
}
function formatReceiptDate(iso) {
    return new Date(iso).toLocaleString(undefined, {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
}
function buildReceiptBody(d) {
    const itemRows = d.items
        .map((i) => {
        const lineTotal = (0, data_service_js_1.formatCurrency)(i.unitPrice * i.quantity, d.currency);
        const unitPrice = (0, data_service_js_1.formatCurrency)(i.unitPrice, d.currency);
        return `<tr>
        <td class="item-name">${escapeHtml(i.title)}</td>
        <td class="item-qty">${i.quantity}</td>
        <td class="item-amt">${lineTotal}</td>
      </tr>
      <tr class="item-detail"><td colspan="3">${i.quantity} × ${unitPrice}</td></tr>`;
    })
        .join("");
    const customerLines = d.customerName && d.customerName !== "none"
        ? `<p><span>Customer</span><span>${escapeHtml(d.customerName)}</span></p>
         ${d.customerPhone ? `<p><span>Mobile</span><span>${escapeHtml(d.customerPhone)}</span></p>` : ""}`
        : `<p><span>Customer</span><span>none</span></p>`;
    return `
    <div class="receipt-header">
      <p class="receipt-store">${escapeHtml(d.storeName)}</p>
      <p class="receipt-tagline">SALES RECEIPT</p>
    </div>
    <div class="receipt-divider">================================</div>
    <div class="receipt-meta">
      <p><span>Invoice</span><span>${escapeHtml(d.invoiceNumber)}</span></p>
      <p><span>Date</span><span>${formatReceiptDate(d.createdAt)}</span></p>
      <p><span>Cashier</span><span>${escapeHtml(d.cashierName)}</span></p>
      ${customerLines}
    </div>
    <div class="receipt-divider">--------------------------------</div>
    <table class="receipt-items">
      <thead><tr><th>Item</th><th>Qty</th><th>Amt</th></tr></thead>
      <tbody>${itemRows}</tbody>
    </table>
    <div class="receipt-divider">--------------------------------</div>
    <div class="receipt-totals">
      <p><span>Subtotal</span><span>${(0, data_service_js_1.formatCurrency)(d.subtotal, d.currency)}</span></p>
      ${d.discountAmount > 0
        ? `<p><span>Discount (${d.discountPercent}%)</span><span>−${(0, data_service_js_1.formatCurrency)(d.discountAmount, d.currency)}</span></p>`
        : ""}
      <p><span>Tax</span><span>${(0, data_service_js_1.formatCurrency)(d.taxAmount, d.currency)}</span></p>
    </div>
    <div class="receipt-divider receipt-divider-bold">================================</div>
    <p class="receipt-grand-total"><span>TOTAL</span><span>${(0, data_service_js_1.formatCurrency)(d.total, d.currency)}</span></p>
    <div class="receipt-divider receipt-divider-bold">================================</div>
    <p class="receipt-payment"><span>Payment</span><span>${escapeHtml(d.paymentMethod)}</span></p>
    <p class="receipt-thanks">Thank you for your purchase!</p>
    <p class="receipt-footer">${escapeHtml(d.invoiceNumber)}</p>
  `;
}
const RECEIPT_CSS = `
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    font-family: "Courier New", Courier, monospace;
    font-size: 11px;
    line-height: 1.35;
    color: #000;
    background: #fff;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  @page { size: 80mm auto; margin: 2mm; }
  .receipt {
    width: 72mm;
    max-width: 72mm;
    margin: 0 auto;
    padding: 3mm 2mm;
  }
  .receipt-header { text-align: center; margin-bottom: 4px; }
  .receipt-store { font-size: 14px; font-weight: bold; letter-spacing: 0.5px; }
  .receipt-tagline { font-size: 10px; margin-top: 2px; }
  .receipt-divider {
    text-align: center;
    font-size: 10px;
    letter-spacing: -0.5px;
    margin: 4px 0;
    overflow: hidden;
    white-space: nowrap;
  }
  .receipt-divider-bold { font-weight: bold; }
  .receipt-meta p,
  .receipt-totals p,
  .receipt-payment {
    display: flex;
    justify-content: space-between;
    gap: 8px;
    margin: 2px 0;
    font-size: 10px;
  }
  .receipt-meta span:last-child,
  .receipt-totals span:last-child,
  .receipt-payment span:last-child { text-align: right; word-break: break-word; }
  .receipt-items { width: 100%; border-collapse: collapse; margin: 2px 0; font-size: 10px; }
  .receipt-items th {
    text-align: left;
    font-weight: bold;
    border-bottom: 1px dashed #000;
    padding: 2px 0;
  }
  .receipt-items th:nth-child(2),
  .receipt-items th:nth-child(3),
  .receipt-items .item-qty,
  .receipt-items .item-amt { text-align: right; }
  .receipt-items td { padding: 2px 0; vertical-align: top; }
  .receipt-items .item-name { max-width: 38mm; word-break: break-word; }
  .receipt-items .item-detail td {
    font-size: 9px;
    color: #333;
    padding-bottom: 3px;
    border-bottom: 1px dotted #ccc;
  }
  .receipt-grand-total {
    display: flex;
    justify-content: space-between;
    font-size: 13px;
    font-weight: bold;
    margin: 4px 0;
  }
  .receipt-thanks { text-align: center; margin: 8px 0 4px; font-size: 10px; }
  .receipt-footer { text-align: center; font-size: 9px; color: #444; }
`;
function buildInvoiceReceiptDocument(d) {
    const { widthMm, heightMm } = receiptPageSize(d.items.length);
    return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${escapeHtml(d.invoiceNumber)}</title>
  <style>
    @page { size: ${widthMm}mm ${heightMm}mm; margin: 2mm; }
    ${RECEIPT_CSS}
  </style>
</head>
<body>
  <div class="receipt">${buildReceiptBody(d)}</div>
</body>
</html>`;
}
function buildInvoicePrintHtml(d) {
    return `<div class="receipt">${buildReceiptBody(d)}</div>`;
}
function buildInvoicePdfHtml(d) {
    return buildInvoiceReceiptDocument(d);
}
async function downloadInvoicePdf(invoice) {
    return window.bookPos.exportReportPdf({
        html: buildInvoicePdfHtml(invoice),
        defaultFileName: `${invoice.invoiceNumber}.pdf`,
        dialogTitle: "Save Receipt PDF",
    });
}
function printInvoice(invoice) {
    const iframe = document.createElement("iframe");
    iframe.setAttribute("aria-hidden", "true");
    iframe.style.cssText =
        "position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden;";
    document.body.appendChild(iframe);
    const frameDoc = iframe.contentDocument ?? iframe.contentWindow?.document;
    if (!frameDoc) {
        iframe.remove();
        notify_js_1.notify.error("Could not open print view.");
        return;
    }
    frameDoc.open();
    frameDoc.write(buildInvoiceReceiptDocument(invoice));
    frameDoc.close();
    const doPrint = () => {
        try {
            iframe.contentWindow?.focus();
            iframe.contentWindow?.print();
        }
        finally {
            window.setTimeout(() => iframe.remove(), 1000);
        }
    };
    if (iframe.contentWindow?.document.readyState === "complete") {
        window.setTimeout(doPrint, 150);
    }
    else {
        iframe.onload = () => window.setTimeout(doPrint, 150);
    }
}
function escapeHtml(s) {
    const el = document.createElement("div");
    el.textContent = s;
    return el.innerHTML;
}
