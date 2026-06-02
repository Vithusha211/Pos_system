"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notify = void 0;
exports.toast = toast;
exports.showConfirm = showConfirm;
exports.showAlert = showAlert;
const TOAST_ICONS = {
    success: "✓",
    error: "✕",
    warning: "⚠",
    info: "ℹ",
};
let toastContainer = null;
function getToastContainer() {
    if (!toastContainer || !document.body.contains(toastContainer)) {
        toastContainer = document.createElement("div");
        toastContainer.id = "toast-container";
        toastContainer.className = "toast-container";
        toastContainer.setAttribute("aria-live", "polite");
        document.body.appendChild(toastContainer);
    }
    return toastContainer;
}
function toast(message, type = "info", durationMs = 4500) {
    const container = getToastContainer();
    const el = document.createElement("div");
    el.className = `toast toast-${type}`;
    el.innerHTML = `
    <span class="toast-icon" aria-hidden="true">${TOAST_ICONS[type]}</span>
    <span class="toast-message">${escapeHtml(message)}</span>
    <button type="button" class="toast-close" aria-label="Close">&times;</button>
  `;
    container.appendChild(el);
    requestAnimationFrame(() => el.classList.add("toast-show"));
    const remove = () => {
        el.classList.remove("toast-show");
        el.classList.add("toast-hide");
        window.setTimeout(() => el.remove(), 280);
    };
    el.querySelector(".toast-close")?.addEventListener("click", remove);
    if (durationMs > 0)
        window.setTimeout(remove, durationMs);
}
exports.notify = {
    success: (message, durationMs = 4500) => toast(message, "success", durationMs),
    error: (message, durationMs = 6000) => toast(message, "error", durationMs),
    warning: (message, durationMs = 5500) => toast(message, "warning", durationMs),
    info: (message, durationMs = 4500) => toast(message, "info", durationMs),
};
function showConfirm(title, message, options = {}) {
    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.className = "modal-overlay";
        const confirmLabel = options.confirmLabel ?? "Confirm";
        const cancelLabel = options.cancelLabel ?? "Cancel";
        const confirmClass = options.danger ? "btn btn-danger" : "btn btn-primary";
        overlay.innerHTML = `
      <div class="modal confirm-modal">
        <h2>${escapeHtml(title)}</h2>
        <p class="modal-message">${escapeHtml(message)}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="notify-cancel">${escapeHtml(cancelLabel)}</button>
          <button type="button" class="${confirmClass}" id="notify-confirm">${escapeHtml(confirmLabel)}</button>
        </div>
      </div>
    `;
        document.body.appendChild(overlay);
        const close = (result) => {
            overlay.remove();
            resolve(result);
        };
        overlay.querySelector("#notify-cancel")?.addEventListener("click", () => close(false));
        overlay.querySelector("#notify-confirm")?.addEventListener("click", () => close(true));
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay)
                close(false);
        });
    });
}
/** Modal popup for messages that need a clear OK action. */
function showAlert(title, message) {
    return new Promise((resolve) => {
        const overlay = document.createElement("div");
        overlay.className = "modal-overlay";
        overlay.innerHTML = `
      <div class="modal confirm-modal">
        <h2>${escapeHtml(title)}</h2>
        <p class="modal-message">${escapeHtml(message)}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-primary" id="notify-ok">OK</button>
        </div>
      </div>
    `;
        document.body.appendChild(overlay);
        const close = () => {
            overlay.remove();
            resolve();
        };
        overlay.querySelector("#notify-ok")?.addEventListener("click", close);
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay)
                close();
        });
    });
}
function escapeHtml(s) {
    const el = document.createElement("div");
    el.textContent = s;
    return el.innerHTML;
}
