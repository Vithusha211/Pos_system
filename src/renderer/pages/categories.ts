import type { Category } from "../../shared/types.js";
import {
  generateId,
  getCachedData,
  saveData,
} from "../services/data-service.js";
import { notify, showConfirm } from "../utils/notify.js";

export function renderCategories(container: HTMLElement): void {
  let search = "";

  function draw(): void {
    const data = getCachedData();
    const filtered = data.categories
      .filter(
        (c) =>
          !search ||
          c.name.toLowerCase().includes(search) ||
          c.description.toLowerCase().includes(search)
      )
      .sort((a, b) => a.name.localeCompare(b.name));

    container.innerHTML = `
      <div class="toolbar">
        <input class="search" id="category-search" placeholder="Search categories..." value="${escapeAttr(search)}" />
        <button class="btn btn-primary" id="add-category">+ Add Category</button>
      </div>
      <div class="panel">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Description</th>
              <th>Books</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            ${
              filtered
                .map((c) => {
                  const bookCount = data.books.filter((b) => b.category === c.name).length;
                  return `<tr>
                <td>${escapeHtml(c.name)}</td>
                <td>${escapeHtml(c.description || "—")}</td>
                <td>${bookCount}</td>
                <td>
                  <button class="btn btn-sm btn-secondary" data-edit="${c.id}">Edit</button>
                  <button class="btn btn-sm btn-danger" data-del="${c.id}">Delete</button>
                </td>
              </tr>`;
                })
                .join("") ||
              '<tr><td colspan="4" class="empty-state">No categories yet. Add one to assign books.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    `;

    container.querySelector("#category-search")?.addEventListener("input", (e) => {
      search = (e.target as HTMLInputElement).value.toLowerCase();
      draw();
    });

    container.querySelector("#add-category")?.addEventListener("click", () =>
      openCategoryModal(null, draw)
    );

    container.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const category = getCachedData().categories.find(
          (c) => c.id === (btn as HTMLElement).dataset.edit
        );
        if (category) openCategoryModal(category, draw);
      });
    });

    container.querySelectorAll("[data-del]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const appData = getCachedData();
        const id = (btn as HTMLElement).dataset.del!;
        const category = appData.categories.find((c) => c.id === id);
        if (!category) return;

        const bookCount = appData.books.filter((b) => b.category === category.name).length;
        if (bookCount > 0) {
          notify.warning(
            `Cannot delete "${category.name}" — ${bookCount} book(s) use this category. Reassign them first.`
          );
          return;
        }
        if (
          !(await showConfirm("Delete Category", `Delete category "${category.name}"?`, {
            confirmLabel: "Delete",
            danger: true,
          }))
        )
          return;

        appData.categories = appData.categories.filter((c) => c.id !== id);
        await saveData(appData);
        draw();
      });
    });
  }

  draw();
}

function openCategoryModal(category: Category | null, onSave: () => void): void {
  const c = category ?? {
    id: "",
    name: "",
    description: "",
    createdAt: "",
  };

  const overlay = document.createElement("div");
  overlay.className = "modal-overlay";
  overlay.innerHTML = `
    <div class="modal">
      <h2>${category ? "Edit Category" : "Add Category"}</h2>
      <form id="category-form">
        <div class="form-group">
          <label>Name</label>
          <input name="name" required maxlength="80" value="${escapeAttr(c.name)}" placeholder="e.g. Fiction" />
        </div>
        <div class="form-group">
          <label>Description</label>
          <textarea name="description" rows="3" placeholder="Optional description">${escapeHtml(c.description)}</textarea>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" id="cancel-category">Cancel</button>
          <button type="submit" class="btn btn-primary">Save</button>
        </div>
      </form>
    </div>
  `;

  document.body.appendChild(overlay);
  overlay.querySelector("#cancel-category")?.addEventListener("click", () => overlay.remove());
  overlay.addEventListener("click", (e) => {
    if (e.target === overlay) overlay.remove();
  });

  overlay.querySelector("#category-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const name = String(fd.get("name")).trim();
    const description = String(fd.get("description")).trim();

    if (!name) {
      notify.warning("Category name is required.");
      return;
    }

    const appData = getCachedData();
    const duplicate = appData.categories.find(
      (x) => x.name.toLowerCase() === name.toLowerCase() && x.id !== category?.id
    );
    if (duplicate) {
      notify.warning(`Category "${duplicate.name}" already exists.`);
      return;
    }

    const now = new Date().toISOString();
    const previousName = category?.name;

    if (category) {
      const idx = appData.categories.findIndex((x) => x.id === category.id);
      if (idx >= 0) {
        appData.categories[idx] = {
          ...category,
          name,
          description,
        };
      }
      if (previousName && previousName !== name) {
        for (const book of appData.books) {
          if (book.category === previousName) {
            book.category = name;
            book.updatedAt = now;
          }
        }
      }
    } else {
      appData.categories.push({
        id: generateId("cat"),
        name,
        description,
        createdAt: now,
      });
    }

    await saveData(appData);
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
