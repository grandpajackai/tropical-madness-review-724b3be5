/* Tropical Madness — Persistent Cart Engine, Drawer & Shared Storefront Chrome */
(function () {
  "use strict";

  const CART_KEY = "tm_store_cart_v1";
  const FREE_SHIP_THRESHOLD = 45.0;

  function loadCart() {
    try {
      const raw = localStorage.getItem(CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveCart(items) {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch (e) {}
  }

  let cart = loadCart();

  function money(n) {
    return "$" + Number(n || 0).toFixed(2);
  }

  function showToast(msg) {
    let el = document.getElementById("tm-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "tm-toast";
      el.className = "tm-toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._timer);
    el._timer = setTimeout(function () {
      el.classList.remove("show");
    }, 2600);
  }

  function ensureDrawer() {
    if (document.getElementById("tm-cart-drawer")) return;
    const html = `
      <div id="tm-cart-backdrop" class="tm-drawer-backdrop" aria-hidden="true"></div>
      <aside id="tm-cart-drawer" class="tm-cart-drawer" aria-label="Shopping cart" aria-hidden="true">
        <div class="tm-drawer-head">
          <div>
            <p class="tm-eyebrow" style="margin:0 0 2px;">Your Pantry Bag</p>
            <h2 class="tm-drawer-title">Cart (<span id="tm-drawer-count">0</span>)</h2>
          </div>
          <button type="button" class="tm-icon-btn" id="tm-cart-close" aria-label="Close cart">&times;</button>
        </div>

        <div class="tm-ship-bar-wrap">
          <p id="tm-ship-msg" class="tm-ship-msg"></p>
          <div class="tm-ship-track"><div id="tm-ship-fill" class="tm-ship-fill"></div></div>
        </div>

        <div id="tm-cart-items" class="tm-drawer-body"></div>

        <div id="tm-cart-upsell" class="tm-drawer-upsell" hidden></div>

        <div class="tm-drawer-foot">
          <div class="tm-foot-row">
            <span>Subtotal</span>
            <strong id="tm-cart-subtotal">$0.00</strong>
          </div>
          <p class="tm-foot-note">Taxes and shipping calculated at checkout. 30-day freshness guarantee.</p>
          <button type="button" id="tm-checkout-btn" class="tm-btn tm-btn-primary tm-btn-block">Proceed to Checkout</button>
          <div id="tm-checkout-confirm" class="tm-checkout-confirm" hidden>
            <strong>Order reserved!</strong>
            <p>Your Tropical Madness order is queued for checkout. Thank you for snacking with our family.</p>
          </div>
        </div>
      </aside>
    `;
    const wrap = document.createElement("div");
    wrap.innerHTML = html;
    while (wrap.firstElementChild) {
      document.body.appendChild(wrap.firstElementChild);
    }

    document.getElementById("tm-cart-backdrop").addEventListener("click", closeCart);
    document.getElementById("tm-cart-close").addEventListener("click", closeCart);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeCart();
    });

    document.getElementById("tm-checkout-btn").addEventListener("click", function () {
      if (!cart.length) return;
      const box = document.getElementById("tm-checkout-confirm");
      if (box) box.hidden = false;
      showToast("Checkout ready — thank you for your order!");
    });
  }

  function openCart() {
    ensureDrawer();
    renderCart();
    const drawer = document.getElementById("tm-cart-drawer");
    const backdrop = document.getElementById("tm-cart-backdrop");
    drawer.classList.add("open");
    backdrop.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeCart() {
    const drawer = document.getElementById("tm-cart-drawer");
    const backdrop = document.getElementById("tm-cart-backdrop");
    if (!drawer) return;
    drawer.classList.remove("open");
    backdrop.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
    const box = document.getElementById("tm-checkout-confirm");
    if (box) box.hidden = true;
  }

  function addItem(item) {
    // item: { key, slug, name, variant, sub, unitPrice, img, qty }
    const qty = Math.max(1, Number(item.qty) || 1);
    const key = item.key || (item.slug + "|" + (item.variant || "") + "|" + (item.sub ? "sub" : "once"));
    const existing = cart.find(function (c) { return c.key === key; });
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({
        key: key,
        slug: item.slug,
        name: item.name,
        variant: item.variant || "",
        sub: Boolean(item.sub),
        unitPrice: Number(item.unitPrice),
        img: item.img || "assets/hero-crunch-spread.jpg",
        qty: qty
      });
    }
    saveCart(cart);
    renderCart();
    openCart();
    showToast("Added " + item.name + " to cart");
  }

  function quickAddBySlug(slug, qty) {
    const p = window.TM_GET_PRODUCT ? window.TM_GET_PRODUCT(slug) : null;
    if (!p) return;
    const opt = p.packOptions[0];
    addItem({
      slug: p.slug,
      name: p.name,
      variant: opt.label,
      sub: false,
      unitPrice: opt.price,
      img: p.img,
      qty: qty || 1
    });
  }

  function updateQty(key, delta) {
    const idx = cart.findIndex(function (c) { return c.key === key; });
    if (idx === -1) return;
    cart[idx].qty += delta;
    if (cart[idx].qty <= 0) {
      cart.splice(idx, 1);
    }
    saveCart(cart);
    renderCart();
  }

  function removeKey(key) {
    cart = cart.filter(function (c) { return c.key !== key; });
    saveCart(cart);
    renderCart();
  }

  function renderCart() {
    const totalCount = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    const subtotal = cart.reduce(function (s, i) { return s + i.unitPrice * i.qty; }, 0);

    document.querySelectorAll("[data-cart-count]").forEach(function (el) {
      el.textContent = String(totalCount);
      el.classList.toggle("has-items", totalCount > 0);
    });

    const drawer = document.getElementById("tm-cart-drawer");
    if (!drawer) return;

    document.getElementById("tm-drawer-count").textContent = String(totalCount);
    document.getElementById("tm-cart-subtotal").textContent = money(subtotal);

    const remaining = Math.max(0, FREE_SHIP_THRESHOLD - subtotal);
    const pct = Math.min(100, (subtotal / FREE_SHIP_THRESHOLD) * 100);
    document.getElementById("tm-ship-fill").style.width = pct.toFixed(1) + "%";
    document.getElementById("tm-ship-msg").innerHTML =
      remaining <= 0
        ? "You unlocked <strong>Free U.S. Shipping</strong> on this order."
        : "Add <strong>" + money(remaining) + "</strong> more for <strong>Free U.S. Shipping</strong>.";

    const body = document.getElementById("tm-cart-items");
    const upsell = document.getElementById("tm-cart-upsell");
    const checkoutBtn = document.getElementById("tm-checkout-btn");

    if (!cart.length) {
      body.innerHTML = `
        <div class="tm-empty-cart">
          <p class="tm-empty-title">Your bag is empty</p>
          <p class="tm-empty-sub">Explore our Ecuadorian kettle-cooked plantain and heritage root chips.</p>
          <a href="collections.html" class="tm-btn tm-btn-outline">Shop All Flavors</a>
        </div>
      `;
      upsell.hidden = true;
      checkoutBtn.disabled = true;
      return;
    }

    checkoutBtn.disabled = false;
    body.innerHTML = cart.map(function (item) {
      const subTag = item.sub ? '<span class="tm-line-sub">Subscribe &amp; Save 15% · Monthly</span>' : '';
      return `
        <div class="tm-cart-line">
          <img src="${item.img}" alt="${item.name}" class="tm-line-img" />
          <div class="tm-line-info">
            <div class="tm-line-top">
              <a href="product.html?slug=${encodeURIComponent(item.slug)}" class="tm-line-name">${item.name}</a>
              <button type="button" class="tm-line-rm" data-rm-key="${encodeURIComponent(item.key)}" aria-label="Remove item">&times;</button>
            </div>
            ${item.variant ? '<p class="tm-line-var">' + item.variant + '</p>' : ''}
            ${subTag}
            <div class="tm-line-bottom">
              <div class="tm-qty-step">
                <button type="button" data-qty-key="${encodeURIComponent(item.key)}" data-qty-delta="-1" aria-label="Decrease quantity">&minus;</button>
                <span>${item.qty}</span>
                <button type="button" data-qty-key="${encodeURIComponent(item.key)}" data-qty-delta="1" aria-label="Increase quantity">+</button>
              </div>
              <strong class="tm-line-price">${money(item.unitPrice * item.qty)}</strong>
            </div>
          </div>
        </div>
      `;
    }).join("");

    body.querySelectorAll("[data-qty-key]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        updateQty(decodeURIComponent(btn.dataset.qtyKey), Number(btn.dataset.qtyDelta));
      });
    });
    body.querySelectorAll("[data-rm-key]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        removeKey(decodeURIComponent(btn.dataset.rmKey));
      });
    });

    // Smart 1-click upsell
    const hasMega = cart.some(function (c) { return c.slug === "mega-jar-twin-pack"; });
    const hasVar = cart.some(function (c) { return c.slug === "four-flavor-variety-box"; });
    const upsellSlug = !hasMega ? "mega-jar-twin-pack" : (!hasVar ? "four-flavor-variety-box" : null);
    if (upsellSlug && window.TM_GET_PRODUCT) {
      const up = window.TM_GET_PRODUCT(upsellSlug);
      upsell.hidden = false;
      upsell.innerHTML = `
        <p class="tm-upsell-label">Complete Your Pantry</p>
        <div class="tm-upsell-row">
          <img src="${up.img}" alt="${up.name}" />
          <div class="tm-upsell-meta">
            <strong>${up.shortName}</strong>
            <span>${money(up.basePrice)}</span>
          </div>
          <button type="button" class="tm-btn tm-btn-sm tm-btn-outline" id="tm-upsell-add">+ Add</button>
        </div>
      `;
      document.getElementById("tm-upsell-add").addEventListener("click", function () {
        quickAddBySlug(up.slug, 1);
      });
    } else {
      upsell.hidden = true;
    }
  }

  function initSharedChrome() {
    ensureDrawer();
    renderCart();

    document.querySelectorAll("[data-open-cart]").forEach(function (btn) {
      btn.addEventListener("click", openCart);
    });

    document.addEventListener("click", function (e) {
      const quickBtn = e.target.closest("[data-quick-add]");
      if (quickBtn) {
        e.preventDefault();
        quickAddBySlug(quickBtn.dataset.quickAdd, 1);
      }
    });

    // Mobile nav toggle
    const menuBtn = document.querySelector("[data-nav-toggle]");
    const mobileNav = document.querySelector("[data-mobile-nav]");
    if (menuBtn && mobileNav) {
      menuBtn.addEventListener("click", function () {
        const open = mobileNav.classList.toggle("open");
        menuBtn.setAttribute("aria-expanded", String(open));
      });
    }

    // Newsletter forms
    document.querySelectorAll("[data-newsletter-form]").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        const input = form.querySelector("input[type='email']");
        if (input && input.value.trim()) {
          showToast("Welcome to the Tropical Madness club! Check your inbox for 10% off.");
          input.value = "";
        }
      });
    });
  }

  window.TM_CART = {
    addItem: addItem,
    quickAddBySlug: quickAddBySlug,
    open: openCart,
    close: closeCart,
    toast: showToast
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSharedChrome);
  } else {
    initSharedChrome();
  }
})();
