/**
 * ================================================================
 * BITEQ — Order Completion Page
 * complete.js
 * ================================================================
 */

"use strict";

/* ================================================================
   INIT
   ================================================================ */

document.addEventListener("DOMContentLoaded", () => {

  // Read order ID from URL  (?order=ORD-123456)
  const { order } = getParams();

  // Show: "Order ID: XXX completed"
  const msgEl = document.getElementById("orderMessage");
  if (msgEl) {
    if (order) {
      msgEl.innerHTML =
        `Order ID: <span class="order-id-value">${order}</span> completed`;
    } else {
      msgEl.innerHTML =
        `<span style="color:var(--text-muted);font-weight:500;">
           No order ID found in URL.
         </span>`;
    }
  }

  // Update page title
  if (order) document.title = `Order ${order} — Complete`;
});

/* ================================================================
   CONFIRM COMPLETION BUTTON
   ================================================================ */

function confirmCompletion() {
  const btn   = document.getElementById("btnConfirm");
  const sub   = document.getElementById("cardSub");
  const icon  = document.getElementById("iconRing");
  const { order } = getParams();

  // Prevent double-click
  if (btn?.dataset.done === "true") return;
  if (btn) btn.dataset.done = "true";

  // Update UI
  if (icon) icon.textContent = "🍽️";
  if (sub)  sub.innerHTML    = "<strong>Order marked as completed.</strong><br/>Enjoy your meal! 🎉";
  if (btn) {
    btn.innerHTML         = "🍽️ &nbsp;Enjoy your meal!";
    btn.style.opacity     = "0.7";
    btn.style.pointerEvents = "none";
  }

  // Log to sheet
  sendToSheet({ orderId: order, status: "completed", time: new Date().toISOString() });

  showToast("Order marked as completed! 🎉", "success", 4000);
}

/* ================================================================
   TOAST
   ================================================================ */

function showToast(msg, type = "success", duration = 3000) {
  const container = document.getElementById("toastContainer");
  if (!container) return;

  const icons = { success: "✅", error: "❌", info: "ℹ️" };
  const toast = document.createElement("div");
  toast.className = `toast toast--${type}`;
  toast.innerHTML = `<div class="toast__icon">${icons[type] ?? "💬"}</div><span>${msg}</span>`;
  container.appendChild(toast);

  const timer = setTimeout(() => dismiss(toast), duration);
  toast.addEventListener("click", () => { clearTimeout(timer); dismiss(toast); });
}

function dismiss(toast) {
  toast.classList.add("is-leaving");
  toast.addEventListener("animationend", () => toast.remove(), { once: true });
}
