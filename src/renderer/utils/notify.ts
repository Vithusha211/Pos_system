export type ToastType = "success" | "error" | "warning" | "info";

const TOAST_ICONS: Record<ToastType, string> = {
  success: "✓",
  error: "✕",
  warning: "⚠",
  info: "ℹ",
};

let toastContainer: HTMLElement | null = null;

function getToastContainer(): HTMLElement {
  if (!toastContainer || !document.body.contains(toastContainer)) {
    toastContainer = document.createElement("div");
    toastContainer.id = "toast-container";
    toastContainer.className = "toast-container";
    toastContainer.setAttribute("aria-live", "polite");
    document.body.appendChild(toastContainer);
  }
  return toastContainer;
}

export function toast(message: string, type: ToastType = "info", durationMs = 4500): void {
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

  const remove = (): void => {
    el.classList.remove("toast-show");
    el.classList.add("toast-hide");
    window.setTimeout(() => el.remove(), 280);
  };

  el.querySelector(".toast-close")?.addEventListener("click", remove);
  if (durationMs > 0) window.setTimeout(remove, durationMs);
}

export const notify = {
  success: (message: string, durationMs = 4500) => toast(message, "success", durationMs),
  error: (message: string, durationMs = 6000) => toast(message, "error", durationMs),
  warning: (message: string, durationMs = 5500) => toast(message, "warning", durationMs),
  info: (message: string, durationMs = 4500) => toast(message, "info", durationMs),
};

export interface ConfirmOptions {
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

export function showConfirm(
  title: string,
  message: string,
  options: ConfirmOptions = {}
): Promise<boolean> {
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

    const close = (result: boolean): void => {
      overlay.remove();
      resolve(result);
    };

    overlay.querySelector("#notify-cancel")?.addEventListener("click", () => close(false));
    overlay.querySelector("#notify-confirm")?.addEventListener("click", () => close(true));
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close(false);
    });
  });
}

/** Modal popup for messages that need a clear OK action. */
export function showAlert(title: string, message: string): Promise<void> {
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
    const close = (): void => {
      overlay.remove();
      resolve();
    };
    overlay.querySelector("#notify-ok")?.addEventListener("click", close);
    overlay.addEventListener("click", (e) => {
      if (e.target === overlay) close();
    });
  });
}

function escapeHtml(s: string): string {
  const el = document.createElement("div");
  el.textContent = s;
  return el.innerHTML;
}
