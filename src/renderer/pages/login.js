"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderLogin = renderLogin;
function renderLogin(container, onLogin) {
    container.innerHTML = `
    <div class="login-screen">
      <div class="login-card">
        <h1>📚 Book Haven Store</h1>
        <p class="subtitle">Sign in to continue</p>
        <div id="login-error" class="error-msg" style="display:none"></div>
        <form id="login-form">
          <div class="form-group">
            <label for="username">Username</label>
            <input id="username" name="username" required autocomplete="username" />
          </div>
          <div class="form-group">
            <label for="password">Password</label>
            <input id="password" name="password" type="password" required autocomplete="current-password" />
          </div>
          <div class="login-actions">
            <button type="submit" class="btn btn-primary">Sign In</button>
          </div>
        </form>
      </div>
    </div>
  `;
    const form = container.querySelector("#login-form");
    const errorEl = container.querySelector("#login-error");
    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        errorEl.style.display = "none";
        const username = form.querySelector("#username").value.trim();
        const password = form.querySelector("#password").value;
        try {
            await onLogin(username, password);
        }
        catch (err) {
            errorEl.textContent = err instanceof Error ? err.message : "Login failed";
            errorEl.style.display = "block";
        }
    });
}
