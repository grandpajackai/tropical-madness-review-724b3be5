/* ==========================================================================
   TROPICAL MADNESS V2 — UNIFIED INTERACTIVE STOREFRONT, CART & MOTION ENGINE
   ========================================================================== */
(function () {
  "use strict";

  // 1. Scroll Progress Bar
  const progressBar = document.getElementById("scroll-progress");
  let ticking = false;
  function updateScroll() {
    ticking = false;
    if (!progressBar) return;
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    const pct = max > 0 ? (h.scrollTop / max) * 100 : 0;
    progressBar.style.width = pct.toFixed(2) + "%";
  }
  window.addEventListener("scroll", function () {
    if (!ticking) {
      window.requestAnimationFrame(updateScroll);
      ticking = true;
    }
  }, { passive: true });
  updateScroll();

  // 2. Mobile Menu Toggle
  const menuBtn = document.querySelector("[data-mobile-menu]");
  const mobileNav = document.querySelector("[data-mobile-nav]");
  if (menuBtn && mobileNav) {
    menuBtn.addEventListener("click", function () {
      const open = mobileNav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", String(open));
    });
  }

  // 3. Staggered Reveal Animations
  const reveals = document.querySelectorAll(".reveal");
  function revealInView() {
    const cutoff = window.innerHeight + 140;
    reveals.forEach(function (el) {
      if (!el.classList.contains("visible") && el.getBoundingClientRect().top < cutoff) {
        el.classList.add("visible");
      }
    });
  }
  if ("IntersectionObserver" in window && reveals.length) {
    const io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) {
          e.target.classList.add("visible");
          io.unobserve(e.target);
        }
      });
    }, { threshold: 0.01, rootMargin: "160px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
    window.addEventListener("scroll", revealInView, { passive: true });
    revealInView();
  } else {
    reveals.forEach(function (el) { el.classList.add("visible"); });
  }

  // 4. Toast Helper
  let toastTimer = null;
  function showToast(msg) {
    let el = document.getElementById("tm-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "tm-toast";
      el.className = "toast";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }
  window.tmToast = showToast;

  // 5. Pinned Scroll-Driven "4 Flavors of Madness" Stage (index.html)
  const FLAVORS = {
    "TM-101": {
      slug: "sea-salt-plantain",
      sku: "TM-101 · 3 OZ BAG",
      name: "Sea Salt (Saladito)",
      tagline: "The OG Ecuadorian kettle crunch. Crisp green plantains + flaky sea salt.",
      bg: "#C82323",
      img: "assets/variety-four-flavors.jpg",
      crunch: 98,
      heat: 10,
      upc: "7 93573 05261 2",
      pair: "Chunky guac, ceviche, or straight out of the bag at 11 PM."
    },
    "TM-102": {
      slug: "sweet-madurito",
      sku: "TM-102 · 3 OZ BAG",
      name: "Sweet Madurito",
      tagline: "Sun-ripened golden plantains caramelized to natural perfection. Zero added cane sugar.",
      bg: "#D95D14",
      img: "assets/hero-crunch-spread.jpg",
      crunch: 86,
      heat: 5,
      upc: "7 93573 05260 5",
      pair: "Afternoon cafecito, kids' lunchboxes, or salty-sweet trail mixes."
    },
    "TM-103": {
      slug: "garlic-ajo-plantain",
      sku: "TM-103 · 3 OZ BAG",
      name: "Garlic (Ajo)",
      tagline: "Savory roasted garlic punch on thick-cut green plantain medallions.",
      bg: "#5E1E80",
      img: "assets/plantain-strips-pack.jpg",
      crunch: 96,
      heat: 22,
      upc: "7 93573 05262 9",
      pair: "Mojo dip, cold cerveza, and game-day snack boards."
    },
    "TM-104": {
      slug: "spicy-lime-plantain",
      sku: "TM-104 · 3 OZ BAG",
      name: "Spicy Lime",
      tagline: "Electric zesty lime + bright chili kick that wakes up every snack break.",
      bg: "#0B5ED7",
      img: "assets/blue-ocean-drops.jpg",
      crunch: 97,
      heat: 84,
      upc: "7 93573 15232 9",
      pair: "Mango salsa, micheladas, and backyard cookouts."
    }
  };

  const stageCard = document.getElementById("flavor-showcase");
  const chapters = document.querySelectorAll("[data-flavor-chapter]");
  const pills = document.querySelectorAll("[data-flavor-pill]");

  function setActiveFlavor(code) {
    const f = FLAVORS[code];
    if (!f || !stageCard) return;
    stageCard.style.setProperty("--stage-bg", f.bg);
    function setTxt(id, val) { var n = document.getElementById(id); if (n) n.textContent = val; }
    setTxt("stage-sku", f.sku);
    setTxt("stage-name", f.name);
    setTxt("stage-tagline", f.tagline);
    setTxt("stage-pair", f.pair);
    setTxt("stage-upc", "UPC " + f.upc);
    setTxt("stage-crunch-val", f.crunch + "%");
    setTxt("stage-heat-val", f.heat + "%");
    const cBar = document.getElementById("stage-crunch-bar");
    const hBar = document.getElementById("stage-heat-bar");
    if (cBar) cBar.style.width = f.crunch + "%";
    if (hBar) hBar.style.width = f.heat + "%";
    const img = document.getElementById("stage-img");
    if (img) img.src = f.img;
    const viewLink = document.getElementById("stage-view-link");
    if (viewLink) viewLink.href = "product.html?slug=" + f.slug;
    const addBtn = document.getElementById("stage-add-btn");
    if (addBtn) {
      addBtn.dataset.addProduct = f.slug;
      addBtn.textContent = "Add " + f.name.split(" ")[0] + " 6-Pack →";
    }

    chapters.forEach(function (c) { c.classList.toggle("active", c.dataset.flavorChapter === code); });
    pills.forEach(function (p) { p.classList.toggle("active", p.dataset.flavorPill === code); });
  }

  if (stageCard && chapters.length) {
    setActiveFlavor("TM-101");
    chapters.forEach(function (ch) {
      ch.addEventListener("click", function () { setActiveFlavor(ch.dataset.flavorChapter); });
    });
    pills.forEach(function (p) {
      p.addEventListener("click", function () {
        const code = p.dataset.flavorPill;
        setActiveFlavor(code);
        const target = document.querySelector('[data-flavor-chapter="' + code + '"]');
        if (target && window.innerWidth >= 960) {
          target.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      });
    });

    if ("IntersectionObserver" in window) {
      const fio = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (e.isIntersecting) {
            setActiveFlavor(e.target.dataset.flavorChapter);
          }
        });
      }, { rootMargin: "-35% 0px -45% 0px", threshold: 0.1 });
      chapters.forEach(function (ch) { fio.observe(ch); });
    }
  }

  // 6. Unified Persistent Crunch Box Cart Drawer (localStorage: tm_v2_cart)
  let subscribeMode = true;
  const CART_KEY = "tm_v2_cart";
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]"); } catch (e) { cart = []; }

  const FALLBACK_PRODUCTS = {
    "variety-box": { id: "four-flavor-variety-box", name: "4-Flavor Madness Variety Box (8 Bags)", price: 24.00, img: "assets/variety-four-flavors.jpg" },
    "mega-jar": { id: "mega-jar-twin-pack", name: "26 oz Mega Jar Twin-Pack (Sea Salt)", price: 22.00, img: "assets/mega-jar-hero.jpg" },
    "strips-pack": { id: "crunchy-plantain-strips", name: "12 oz Crunchy Plantain Strips (4-Pack)", price: 24.00, img: "assets/plantain-strips-pack.jpg" },
    "pantry-bundle": { id: "full-pantry-bundle", name: "The Full Madness Pantry Bundle", price: 39.00, img: "assets/hero-crunch-spread.jpg" }
  };

  function effectivePrice(base) {
    return subscribeMode ? +(base * 0.85).toFixed(2) : +base.toFixed(2);
  }

  function refreshCatalogPrices() {
    document.querySelectorAll("[data-price-base]").forEach(function (el) {
      const base = parseFloat(el.dataset.priceBase);
      el.textContent = "$" + effectivePrice(base).toFixed(2);
    });
    document.querySelectorAll("[data-price-strike]").forEach(function (el) {
      el.style.display = subscribeMode ? "inline" : "none";
    });
  }

  document.querySelectorAll("[data-sub-mode]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      subscribeMode = btn.dataset.subMode === "sub";
      document.querySelectorAll("[data-sub-mode]").forEach(function (b) { b.classList.toggle("active", b === btn); });
      refreshCatalogPrices();
    });
  });
  refreshCatalogPrices();

  function saveCart() {
    try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
  }

  function renderCart() {
    const countEl = document.getElementById("cart-count");
    const itemsEl = document.getElementById("cart-items");
    const subEl = document.getElementById("cart-subtotal");
    const shipEl = document.getElementById("cart-shipping-msg");
    const barEl = document.getElementById("cart-shipping-bar");

    const totalQty = cart.reduce(function (s, i) { return s + i.qty; }, 0);
    const subtotal = cart.reduce(function (s, i) { return s + i.price * i.qty; }, 0);

    if (countEl) countEl.textContent = String(totalQty);
    if (subEl) subEl.textContent = "$" + subtotal.toFixed(2);

    const freeThreshold = 35;
    if (shipEl && barEl) {
      if (subtotal >= freeThreshold) {
        shipEl.textContent = "Unlocked! FREE Ecuador-to-Door US Shipping.";
        barEl.style.width = "100%";
      } else {
        const rem = (freeThreshold - subtotal).toFixed(2);
        shipEl.textContent = "Add $" + rem + " more to unlock FREE US shipping.";
        barEl.style.width = Math.min(100, (subtotal / freeThreshold) * 100) + "%";
      }
    }

    if (!itemsEl) return;
    if (!cart.length) {
      itemsEl.innerHTML = '<div style="text-align:center;padding:36px 16px;color:#364B3F;"><img src="assets/tm-mascot-badge.png" alt="Tropical Madness Mascot" style="width:76px;margin:0 auto 12px;"/><p style="font-weight:800;margin:0 0 6px;">Your Crunch Box is empty!</p><p style="font-size:13.5px;margin:0;">Add a 4-Flavor Variety Box or 26 oz Mega Jar to get crunching.</p></div>';
      return;
    }
    itemsEl.innerHTML = cart.map(function (item, idx) {
      return '<div class="cart-item">' +
        '<img src="' + item.img + '" alt="' + item.name + '">' +
        '<div style="flex:1;min-width:0;">' +
          '<div style="font-weight:800;font-size:14px;line-height:1.25;">' + item.name + '</div>' +
          '<div class="mono" style="font-size:11.5px;color:#364B3F;margin:3px 0 8px;">' + item.plan + ' · $' + item.price.toFixed(2) + '</div>' +
          '<div class="qty-ctrl">' +
            '<button type="button" data-qty-delta="-1" data-idx="' + idx + '" aria-label="Decrease quantity">−</button>' +
            '<span>' + item.qty + '</span>' +
            '<button type="button" data-qty-delta="1" data-idx="' + idx + '" aria-label="Increase quantity">+</button>' +
          '</div>' +
        '</div>' +
        '<button type="button" data-remove-idx="' + idx + '" aria-label="Remove item" style="background:none;border:none;font-size:18px;color:#7a8a80;">✕</button>' +
      '</div>';
    }).join("");

    itemsEl.querySelectorAll("[data-qty-delta]").forEach(function (b) {
      b.addEventListener("click", function () {
        const i = parseInt(b.dataset.idx, 10);
        const d = parseInt(b.dataset.qtyDelta, 10);
        cart[i].qty += d;
        if (cart[i].qty <= 0) cart.splice(i, 1);
        saveCart();
        renderCart();
      });
    });
    itemsEl.querySelectorAll("[data-remove-idx]").forEach(function (b) {
      b.addEventListener("click", function () {
        cart.splice(parseInt(b.dataset.removeIdx, 10), 1);
        saveCart();
        renderCart();
      });
    });
  }

  const drawer = document.getElementById("cart-drawer");
  const backdrop = document.getElementById("drawer-backdrop");
  function openCart() {
    if (drawer) drawer.classList.add("open");
    if (backdrop) backdrop.classList.add("open");
  }
  function closeCart() {
    if (drawer) drawer.classList.remove("open");
    if (backdrop) backdrop.classList.remove("open");
  }

  document.querySelectorAll("[data-open-cart]").forEach(function (b) { b.addEventListener("click", openCart); });
  document.querySelectorAll("[data-close-cart]").forEach(function (b) { b.addEventListener("click", closeCart); });
  if (backdrop) backdrop.addEventListener("click", closeCart);

  function addItemToCart(item) {
    const qty = item.qty || 1;
    const existing = cart.find(function (c) { return c.id === item.id && c.plan === item.plan; });
    if (existing) existing.qty += qty;
    else cart.push({ id: item.id, name: item.name, img: item.img, plan: item.plan, price: +Number(item.price).toFixed(2), qty: qty });
    saveCart();
    renderCart();
    openCart();
    showToast("Added " + item.name + " to Crunch Box!");
  }

  function resolveProduct(key) {
    if (window.TMCatalog) {
      const p = window.TMCatalog.getBySlug(key);
      if (p) return { id: p.slug, name: p.name, price: p.basePrice, img: p.img };
    }
    return FALLBACK_PRODUCTS[key] || null;
  }

  // Delegate clicks for any [data-add-product] button (static or dynamically rendered)
  document.addEventListener("click", function (e) {
    const btn = e.target.closest("[data-add-product]");
    if (!btn) return;
    const key = btn.dataset.addProduct;
    const p = resolveProduct(key);
    if (!p) return;
    const useSub = btn.dataset.forceOnce === "true" ? false : subscribeMode;
    const plan = useSub ? "Subscribe & Save 15%" : "One-Time Purchase";
    const price = useSub ? +(p.price * 0.85).toFixed(2) : p.price;
    addItemToCart({ id: p.id, name: p.name, img: p.img, plan: plan, price: price, qty: 1 });
  });

  const checkoutBtn = document.getElementById("cart-checkout-btn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", function () {
      if (!cart.length) {
        showToast("Your Crunch Box is empty — add a flavor first!");
        return;
      }
      showToast("Proceeding to secure checkout — your Crunch Box is ready!");
    });
  }
  renderCart();

  // Crunch Club email form
  const clubForm = document.getElementById("crunch-club-form");
  if (clubForm) {
    clubForm.addEventListener("submit", function (e) {
      e.preventDefault();
      const input = clubForm.querySelector('input[type="email"]');
      if (input) input.value = "";
      showToast("Welcome to Crunch Club! Check your inbox for 15% off.");
    });
  }

  // Expose unified store API for collections.html, product.html & Variety Box builder
  window.TMStore = {
    addItem: addItemToCart,
    openCart: openCart,
    closeCart: closeCart,
    isSubscribeMode: function () { return subscribeMode; },
    effectivePrice: effectivePrice,
    refreshPrices: refreshCatalogPrices
  };

  // 7. Creative Studio: Carousel + Script Tabs (walkthrough/creative compatibility)
  const slides = document.querySelectorAll("[data-carousel-slide]");
  const dots = document.querySelectorAll("[data-carousel-dot]");
  let slideIdx = 0;
  function showSlide(n) {
    if (!slides.length) return;
    slideIdx = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) { s.style.display = i === slideIdx ? "grid" : "none"; });
    dots.forEach(function (d, i) { d.classList.toggle("active", i === slideIdx); });
  }
  if (slides.length) {
    showSlide(0);
    const prev = document.querySelector("[data-carousel-prev]");
    const next = document.querySelector("[data-carousel-next]");
    if (prev) prev.addEventListener("click", function () { showSlide(slideIdx - 1); });
    if (next) next.addEventListener("click", function () { showSlide(slideIdx + 1); });
    dots.forEach(function (d, i) { d.addEventListener("click", function () { showSlide(i); }); });
  }

  const scriptTabs = document.querySelectorAll("[data-script-tab]");
  const scriptPanels = document.querySelectorAll("[data-script-panel]");
  if (scriptTabs.length) {
    scriptTabs.forEach(function (t) {
      t.addEventListener("click", function () {
        const key = t.dataset.scriptTab;
        scriptTabs.forEach(function (b) { b.classList.toggle("active", b === t); });
        scriptPanels.forEach(function (p) { p.style.display = p.dataset.scriptPanel === key ? "block" : "none"; });
      });
    });
  }

  // 8. Executive Walkthrough: Feedback Ratings + Export JSON
  const FB_KEY = "tm_v2_walkthrough_fb";
  let fb = {};
  try { fb = JSON.parse(localStorage.getItem(FB_KEY) || "{}"); } catch (e) { fb = {}; }

  function updateFbSummary() {
    const counts = { love: 0, tweak: 0, question: 0 };
    Object.values(fb).forEach(function (v) { if (v.rating && counts[v.rating] !== undefined) counts[v.rating]++; });
    const el = document.getElementById("fb-summary");
    if (el) el.textContent = counts.love + " Love It · " + counts.tweak + " Tweak · " + counts.question + " Question";
  }

  document.querySelectorAll("[data-fb-chapter]").forEach(function (row) {
    const ch = row.dataset.fbChapter;
    const saved = fb[ch] || {};
    const btns = row.querySelectorAll(".rate-btn");
    const input = row.querySelector(".note-input");

    btns.forEach(function (b) {
      if (saved.rating === b.dataset.val) b.classList.add("selected");
      b.addEventListener("click", function () {
        fb[ch] = fb[ch] || {};
        fb[ch].rating = b.dataset.val;
        btns.forEach(function (x) { x.classList.toggle("selected", x === b); });
        try { localStorage.setItem(FB_KEY, JSON.stringify(fb)); } catch (e) {}
        updateFbSummary();
      });
    });
    if (input) {
      if (saved.note) input.value = saved.note;
      input.addEventListener("input", function () {
        fb[ch] = fb[ch] || {};
        fb[ch].note = input.value;
        try { localStorage.setItem(FB_KEY, JSON.stringify(fb)); } catch (e) {}
      });
    }
  });
  updateFbSummary();

  const exportBtn = document.getElementById("export-fb-btn");
  if (exportBtn) {
    exportBtn.addEventListener("click", function () {
      const payload = { brand: "Tropical Madness V2", exportedAt: new Date().toISOString(), chapters: fb };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "tropical-madness-v2-feedback.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("Feedback JSON downloaded!");
    });
  }
})();
