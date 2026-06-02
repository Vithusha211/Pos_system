import type { Book } from "../../shared/types.js";

import {

  generateId,

  getCachedData,

  saveData,

  formatCurrency,
  isBookLowStock,
} from "../services/data-service.js";

import {
  bookImageUrl,
  getPickedImagePreview,
  clearBookImageCache,
} from "../services/book-image.js";

import { notify, showConfirm } from "../utils/notify.js";
import { getToken } from "../services/session.js";
import { useApiBackend } from "../services/api-client.js";

export function renderBooks(container: HTMLElement): void {
  let search = "";



  function draw(): void {

    const data = getCachedData();

    const filtered = data.books.filter(

      (b) =>

        !search ||

        b.title.toLowerCase().includes(search) ||

        b.author.toLowerCase().includes(search) ||

        b.isbn.includes(search) ||

        b.category.toLowerCase().includes(search)

    );



    container.innerHTML = `

      <div class="toolbar">

        <input class="search" id="book-search" placeholder="Search title, author, ISBN, category..." value="${escapeAttr(search)}" />

        <button class="btn btn-primary" id="add-book">+ Add Book</button>

      </div>

      <div class="panel">

        <table>

          <thead>

            <tr>

              <th>Cover</th><th>Title</th><th>Author</th><th>Category</th><th>ISBN</th>

              <th>Publisher</th><th>Price</th><th>Qty</th><th></th>

            </tr>

          </thead>

          <tbody>

            ${filtered

              .map(

                (b) => `<tr class="${isBookLowStock(b) ? "row-low-stock" : ""}">

              <td class="book-cover-cell">${renderBookThumb(b)}</td>

              <td>${escapeHtml(b.title)}</td>

              <td>${escapeHtml(b.author)}</td>

              <td>${escapeHtml(b.category)}</td>

              <td>${escapeHtml(b.isbn)}</td>

              <td>${escapeHtml(b.publisher)}</td>

              <td>${formatCurrency(b.price, data.settings.currency)}</td>

              <td>${isBookLowStock(b) ? `<span class="badge badge-low">${b.quantity}</span>` : `<span class="badge badge-ok">${b.quantity}</span>`}</td>

              <td>

                <button class="btn btn-sm btn-secondary" data-edit="${b.id}">Edit</button>

                <button class="btn btn-sm btn-danger" data-del="${b.id}">Delete</button>

              </td>

            </tr>`

              )

              .join("")}

          </tbody>

        </table>

      </div>

    `;



    container.querySelector("#book-search")?.addEventListener("input", (e) => {

      search = (e.target as HTMLInputElement).value.toLowerCase();

      draw();

    });

    container.querySelector("#add-book")?.addEventListener("click", () => openBookModal(null, draw));

    container.querySelectorAll("[data-edit]").forEach((btn) => {

      btn.addEventListener("click", () => {

        const id = (btn as HTMLElement).dataset.edit!;

        const book = getCachedData().books.find((b) => b.id === id);

        if (book) openBookModal(book, draw);

      });

    });

    container.querySelectorAll("[data-del]").forEach((btn) => {

      btn.addEventListener("click", async () => {

        if (
          !(await showConfirm("Delete Book", "Delete this book?", {
            confirmLabel: "Delete",
            danger: true,
          }))
        )
          return;

        const data = getCachedData();

        const book = data.books.find((b) => b.id === (btn as HTMLElement).dataset.del);

        if (book?.imagePath) {

          await window.bookPos.removeBookImage(book.imagePath);

          clearBookImageCache(book.imagePath);

        }

        data.books = data.books.filter((b) => b.id !== (btn as HTMLElement).dataset.del);

        await saveData(data);

        draw();

      });

    });

  }



  draw();

}



function renderBookThumb(book: Book): string {

  if (!book.imagePath) {

    return `<div class="book-thumb book-thumb-empty" title="No cover">📖</div>`;

  }

  return `<img class="book-thumb" src="${bookImageUrl(book.imagePath)}" alt="${escapeAttr(book.title)}" />`;

}



function openBookModal(book: Book | null, onSave: () => void): void {

  const data = getCachedData();

  const categories = [...data.categories].sort((a, b) => a.name.localeCompare(b.name));

  const defaultCategory = categories[0]?.name ?? "";

  const b = book ?? {

    id: "",

    title: "",

    author: "",

    category: defaultCategory,

    price: 0,

    quantity: 0,

    isbn: "",

    publisher: "",

    imagePath: undefined,

    lowStockThreshold: data.settings.lowStockDefault,

    createdAt: "",

    updatedAt: "",

  };



  let pendingImageSource: string | null = null;

  let removeImage = false;



  const categoryField =

    categories.length === 0

      ? `<p class="empty-state" style="margin:0">No categories yet. <a href="#" id="goto-categories">Create a category</a> first.</p>`

      : `<select name="category" required>

          ${[

            ...categories,

            ...(b.category && !categories.some((c) => c.name === b.category)

              ? [{ id: "", name: b.category, description: "", createdAt: "" }]

              : []),

          ]

            .map(

              (c) =>

                `<option value="${escapeAttr(c.name)}" ${b.category === c.name ? "selected" : ""}>${escapeHtml(c.name)}</option>`

            )

            .join("")}

        </select>`;



  const overlay = document.createElement("div");

  overlay.className = "modal-overlay";

  overlay.innerHTML = `

    <div class="modal" style="max-width:560px">

      <h2>${book ? "Edit Book" : "Add Book"}</h2>

      <form id="book-form">

        <div class="book-image-field">

          <div class="book-image-preview" id="book-image-preview">

            <div class="book-image-placeholder">📖</div>

          </div>

          <div class="book-image-actions">

            <button type="button" class="btn btn-secondary btn-sm" id="pick-book-image">Choose cover image</button>

            <button type="button" class="btn btn-secondary btn-sm" id="remove-book-image" style="display:none">Remove image</button>

            <p class="book-image-hint">JPG, PNG, WebP, or GIF — kept at its original location on your computer</p>

          </div>

        </div>

        <div class="form-group"><label>Title</label><input name="title" required value="${escapeAttr(b.title)}" /></div>

        <div class="form-row">

          <div class="form-group"><label>Author</label><input name="author" required value="${escapeAttr(b.author)}" /></div>

          <div class="form-group"><label>Category</label>${categoryField}</div>

        </div>

        <div class="form-row">

          <div class="form-group"><label>ISBN</label><input name="isbn" required value="${escapeAttr(b.isbn)}" /></div>

          <div class="form-group"><label>Publisher</label><input name="publisher" value="${escapeAttr(b.publisher)}" /></div>

        </div>

        <div class="form-row">

          <div class="form-group"><label>Price</label><input name="price" type="number" step="0.01" min="0" inputmode="decimal" required value="${b.price}" /></div>

          <div class="form-group"><label>Quantity</label><input name="quantity" type="number" min="0" required value="${b.quantity}" /></div>

        </div>

        <div class="form-group"><label>Low stock threshold</label><input name="lowStockThreshold" type="number" min="0" value="${b.lowStockThreshold}" /></div>

        <div class="modal-actions">

          <button type="button" class="btn btn-secondary" id="cancel-book">Cancel</button>

          <button type="submit" class="btn btn-primary">Save</button>

        </div>

      </form>

    </div>

  `;

  document.body.appendChild(overlay);



  const previewEl = overlay.querySelector("#book-image-preview") as HTMLElement;

  const removeBtn = overlay.querySelector("#remove-book-image") as HTMLButtonElement;



  const updatePreview = (src: string | null): void => {

    if (!previewEl) return;

    if (src) {

      previewEl.innerHTML = `<img class="book-image-preview-img" src="${src}" alt="Book cover preview" />`;

      removeBtn.style.display = "";

    } else {

      previewEl.innerHTML = `<div class="book-image-placeholder">📖</div>`;

      removeBtn.style.display = "none";

    }

  };



  void (async () => {

    if (b.imagePath) {

      updatePreview(bookImageUrl(b.imagePath));

    }

  })();



  overlay.querySelector("#pick-book-image")?.addEventListener("click", async () => {

    const result = await window.bookPos.pickBookImage();

    if (!result.ok) {

      if (result.error) notify.error(result.error);

      return;

    }

    pendingImageSource = result.filePath ?? null;

    removeImage = false;

    if (pendingImageSource) {

      const previewSrc = await getPickedImagePreview(pendingImageSource);

      updatePreview(previewSrc);

    }

  });



  overlay.querySelector("#remove-book-image")?.addEventListener("click", () => {

    pendingImageSource = null;

    removeImage = true;

    updatePreview(null);

  });



  overlay.querySelector("#cancel-book")?.addEventListener("click", () => overlay.remove());

  overlay.querySelector("#goto-categories")?.addEventListener("click", (e) => {

    e.preventDefault();

    overlay.remove();

    document.querySelector<HTMLElement>('.nav-link[data-page="categories"]')?.click();

  });

  overlay.addEventListener("click", (e) => {

    if (e.target === overlay) overlay.remove();

  });

  const priceInput = overlay.querySelector('input[name="price"]') as HTMLInputElement | null;

  priceInput?.addEventListener("input", () => {

    const cleaned = priceInput.value.replace(/[^\d.]/g, "");

    const parts = cleaned.split(".");

    priceInput.value = parts.length <= 2 ? cleaned : `${parts[0]}.${parts.slice(1).join("")}`;

  });



  overlay.querySelector("#book-form")?.addEventListener("submit", async (e) => {

    e.preventDefault();

    if (categories.length === 0) {

      notify.warning("Create at least one category before adding a book.");

      return;

    }

    const form = e.target as HTMLFormElement;

    const fd = new FormData(form);

    const now = new Date().toISOString();

    const appData = getCachedData();

    const parsedPrice = Number(fd.get("price"));

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {

      notify.warning("Price must be a valid number.");

      return;

    }



    const bookId = book?.id ?? generateId("b");

    let imagePath = removeImage ? undefined : book?.imagePath;



    if (pendingImageSource) {

      if (book?.imagePath) {

        await window.bookPos.removeBookImage(book.imagePath);

        clearBookImageCache(book.imagePath);

      }

      const saved = await window.bookPos.saveBookImage({

        bookId,

        sourcePath: pendingImageSource,

      });

      if (!saved.ok) {

        notify.error(saved.error ?? "Could not link book image.");

        return;

      }

      imagePath = saved.imagePath;

      clearBookImageCache(imagePath);

    } else if (removeImage && book?.imagePath) {

      await window.bookPos.removeBookImage(book.imagePath);

      clearBookImageCache(book.imagePath);

    }



    const entry: Book = {

      id: bookId,

      title: String(fd.get("title")),

      author: String(fd.get("author")),

      category: String(fd.get("category")),

      isbn: String(fd.get("isbn")),

      publisher: String(fd.get("publisher")),

      price: parsedPrice,

      quantity: Number(fd.get("quantity")),

      lowStockThreshold: Number(fd.get("lowStockThreshold")),

      imagePath,

      createdAt: book?.createdAt ?? now,

      updatedAt: now,

    };

    if (book) {

      const idx = appData.books.findIndex((x) => x.id === book.id);

      if (idx >= 0) appData.books[idx] = entry;

    } else {

      appData.books.push(entry);

    }

    await saveData(appData);

    if (entry.imagePath && useApiBackend()) {
      const token = getToken();
      if (token) {
        const uploaded = await window.bookPos.uploadBookCover({
          bookId: entry.id,
          imagePath: entry.imagePath,
          token,
        });
        if (uploaded.ok && uploaded.imagePath) {
          entry.imagePath = uploaded.imagePath;
          const idx = appData.books.findIndex((x) => x.id === entry.id);
          if (idx >= 0) appData.books[idx] = { ...entry, imagePath: uploaded.imagePath };
          await saveData(appData, { silent: true });
        } else if (!uploaded.ok) {
          notify.warning(uploaded.error ?? "Book saved but cover upload failed.");
        }
      }
    }

    overlay.remove();

    onSave();

  });

}



function escapeHtml(s: string): string {

  const d = document.createElement("div");

  d.textContent = s;

  return d.innerHTML;

}



function escapeAttr(s: string): string {

  return s.replace(/"/g, "&quot;");

}


