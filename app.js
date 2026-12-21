/* ==========================================================================
   TROPICAL MADNESS — Interactive Storefront, Cart Drawer, Carousel & Walkthrough
   ========================================================================== */

(function () {
  document.documentElement.classList.add('js-ready');

  // 1. Mobile Navigation Drawer
  const menuBtn = document.querySelector('[data-mobile-menu]');
  const mobileDrawer = document.querySelector('[data-mobile-drawer]');
  if (menuBtn && mobileDrawer) {
    menuBtn.addEventListener('click', () => {
      const open = mobileDrawer.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
      menuBtn.textContent = open ? '✕' : '☰';
    });
  }

  // 2. Scroll Reveal (respects reduced motion)
  const reveals = document.querySelectorAll('.reveal');
  if (reveals.length && !window.matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('in-view');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    reveals.forEach((el) => io.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('in-view'));
  }

  // 3. Interactive Flavor Spotlight (index.html)
  const FLAVORS = {
    'sea-salt': {
      sku: 'TM-101 · 3 OZ BAG · 12-MO SHELF LIFE',
      name: 'Sea Salt (Salado)',
      tagline: 'Pure Ecuadorian green plantain crunch finished with crisp sea salt.',
      crunch: 'Loud, ridge-cut snap — engineered to scoop thick guacamole without breaking.',
      pairing: 'Chunky guac, ceviche, cold crisp lager, or straight from the 26 oz Mega Jar.',
      upc: 'UPC 7 93573 05261 2',
      accent: '#D92B2B',
      badge: 'Best Seller'
    },
    'sweet': {
      sku: 'TM-102 · 3 OZ BAG · 12-MO SHELF LIFE',
      name: 'Sweet Madurito',
      tagline: 'Naturally sun-ripened golden plantains with warm caramelized sweetness.',
      crunch: 'Light, snappy crispness that satisfies sweet cravings without refined-sugar crash.',
      pairing: 'Afternoon coffee, Greek yogurt bowls, peanut butter dip, or movie night.',
      upc: 'UPC 7 93573 05260 5',
      accent: '#E07A12',
      badge: 'Family Favorite'
    },
    'garlic': {
      sku: 'TM-103 · 3 OZ BAG · 12-MO SHELF LIFE',
      name: 'Garlic (Ajo)',
      tagline: 'Savory roasted garlic folded onto golden kettle-crisp plantain slices.',
      crunch: 'Bold, aromatic crunch built for serious savory snackers and foodies.',
      pairing: 'Mojo dip, hummus, grilled steak platters, and game-day snack boards.',
      upc: 'UPC 7 93573 05262 9',
      accent: '#5B2A86',
      badge: 'Foodie Cult Pick'
    },
    'spicy-lime': {
      sku: 'TM-104 · 3 OZ BAG · 12-MO SHELF LIFE',
      name: 'Spicy Lime (Picante con Limón)',
      tagline: 'Bright zesty lime hit followed by an addictive slow-building chili kick.',
      crunch: 'Electric, finger-dusting heat designed for TikTok Shop crunch-ASMR.',
      pairing: 'Fresh mango salsa, micheladas, beach coolers, and late-night cravings.',
      upc: 'UPC 7 93573 15232 9',
      accent: '#0E5CAD',
      badge: 'Viral Hook Flavor'
    }
  };

  const flavorTabs = document.querySelectorAll('[data-flavor-tab]');
  if (flavorTabs.length) {
    const skuEl = document.getElementById('flavor-sku');
    const nameEl = document.getElementById('flavor-name');
    const tagEl = document.getElementById('flavor-tagline');
    const crunchEl = document.getElementById('flavor-crunch');
    const pairEl = document.getElementById('flavor-pairing');
    const upcEl = document.getElementById('flavor-upc');
    const badgeEl = document.getElementById('flavor-badge');

    flavorTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-flavor-tab');
        const data = FLAVORS[key];
        if (!data) return;
        flavorTabs.forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (skuEl) skuEl.textContent = data.sku;
        if (nameEl) nameEl.textContent = data.name;
        if (tagEl) tagEl.textContent = data.tagline;
        if (crunchEl) crunchEl.textContent = data.crunch;
        if (pairEl) pairEl.textContent = data.pairing;
        if (upcEl) upcEl.textContent = data.upc;
        if (badgeEl) {
          badgeEl.textContent = data.badge;
          badgeEl.style.background = data.accent;
          badgeEl.style.color = '#FFFFFF';
        }
      });
    });
  }

  // 4. Purchase Mode Toggle (One-Time vs Subscribe & Save 15%) + Slide-Out Cart Drawer
  let purchaseMode = 'sub'; // default Subscribe & Save 15%
  const PRODUCTS = {
    'variety-box': {
      id: 'variety-box',
      name: 'Four-Flavor Discovery Box (8 × 3 oz)',
      img: 'assets/variety-four-flavors.jpg',
      oneTime: 24.99,
      sub: 21.24,
      meta: 'Sea Salt, Sweet, Garlic & Spicy Lime'
    },
    'mega-jar': {
      id: 'mega-jar',
      name: 'The 26 oz Mega Jar Pantry Twin-Pack',
      img: 'assets/mega-jar-hero.jpg',
      oneTime: 26.99,
      sub: 22.94,
      meta: '52 oz total · 62% more per jar'
    },
    'strips-pack': {
      id: 'strips-pack',
      name: 'Crunchy Plantain Strips Family Bundle',
      img: 'assets/hero-crunch-spread.jpg',
      oneTime: 22.99,
      sub: 19.54,
      meta: '2 × 12 oz Family + 4 × 2.5 oz Grab Packs'
    },
    'heritage-drop': {
      id: 'heritage-drop',
      name: 'Heritage Roots & Limited Drop Box',
      img: 'assets/blue-ocean-drops.jpg',
      oneTime: 27.99,
      sub: 23.79,
      meta: 'Boniato, Malanga & Small-Batch Drops'
    }
  };

  let cart = [
    { id: 'variety-box', qty: 1, mode: 'sub' }
  ];

  const toggleBtns = document.querySelectorAll('[data-purchase-mode]');
  function updateDisplayedPrices() {
    document.querySelectorAll('[data-product-price]').forEach((el) => {
      const pid = el.getAttribute('data-product-price');
      const p = PRODUCTS[pid];
      if (!p) return;
      const now = purchaseMode === 'sub' ? p.sub : p.oneTime;
      const compare = purchaseMode === 'sub' ? `<span class="price-compare">$${p.oneTime.toFixed(2)}</span>` : '';
      el.innerHTML = `$${now.toFixed(2)}${compare}`;
    });
    document.querySelectorAll('[data-mode-caption]').forEach((el) => {
      el.textContent = purchaseMode === 'sub' ? 'Every 21 days · Cancel anytime' : 'One-time DTC order';
    });
  }

  toggleBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      purchaseMode = btn.getAttribute('data-purchase-mode');
      toggleBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      updateDisplayedPrices();
    });
  });

  const cartDrawer = document.getElementById('cart-drawer');
  const cartBackdrop = document.getElementById('cart-backdrop');
  const cartItemsEl = document.getElementById('cart-items');
  const cartSubtotalEl = document.getElementById('cart-subtotal');
  const cartProgressText = document.getElementById('cart-progress-text');
  const cartProgressFill = document.getElementById('cart-progress-fill');
  const cartBadges = document.querySelectorAll('[data-cart-count]');

  function openCart() {
    if (!cartDrawer || !cartBackdrop) return;
    cartDrawer.classList.add('open');
    cartBackdrop.classList.add('open');
  }

  function closeCart() {
    if (!cartDrawer || !cartBackdrop) return;
    cartDrawer.classList.remove('open');
    cartBackdrop.classList.remove('open');
  }

  function renderCart() {
    const totalCount = cart.reduce((s, i) => s + i.qty, 0);
    cartBadges.forEach((b) => (b.textContent = String(totalCount)));

    if (!cartItemsEl) return;
    if (!cart.length) {
      cartItemsEl.innerHTML = '<p style="color:var(--muted);text-align:center;padding:32px 12px;">Your crunch box is empty. Add a Variety Box or 26 oz Mega Jar to preview the DTC checkout experience.</p>';
      if (cartSubtotalEl) cartSubtotalEl.textContent = '$0.00';
      if (cartProgressText) cartProgressText.textContent = 'Add $35.00 for Free US Shipping';
      if (cartProgressFill) cartProgressFill.style.width = '0%';
      return;
    }

    let subtotal = 0;
    cartItemsEl.innerHTML = cart.map((item, idx) => {
      const p = PRODUCTS[item.id];
      const unit = item.mode === 'sub' ? p.sub : p.oneTime;
      subtotal += unit * item.qty;
      return `
        <div class="cart-item">
          <img src="${p.img}" alt="${p.name}" />
          <div>
            <div style="font-weight:800;font-size:14px;line-height:1.25;">${p.name}</div>
            <div style="font-size:12px;color:var(--muted);margin:3px 0 8px;">${item.mode === 'sub' ? 'Subscribe & Save 15% (Every 21 Days)' : 'One-Time Purchase'}</div>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div class="qty-row">
                <button class="qty-btn" type="button" data-qty-dec="${idx}" aria-label="Decrease quantity">−</button>
                <span style="font-weight:800;font-size:13px;">${item.qty}</span>
                <button class="qty-btn" type="button" data-qty-inc="${idx}" aria-label="Increase quantity">+</button>
              </div>
              <strong style="font-family:var(--font-display);color:var(--green);">$ ${(unit * item.qty).toFixed(2)}</strong>
            </div>
          </div>
        </div>
      `;
    }).join('');

    if (cartSubtotalEl) cartSubtotalEl.textContent = `$${subtotal.toFixed(2)}`;
    const freeShipAt = 35;
    const pct = Math.min(100, Math.round((subtotal / freeShipAt) * 100));
    if (cartProgressFill) cartProgressFill.style.width = pct + '%';
    if (cartProgressText) {
      cartProgressText.textContent = subtotal >= freeShipAt
        ? 'Unlocked: FREE US Shipping + Priority Factory-Direct Pack!'
        : `Add $${(freeShipAt - subtotal).toFixed(2)} more to unlock Free US Shipping`;
    }

    cartItemsEl.querySelectorAll('[data-qty-inc]').forEach((b) => {
      b.addEventListener('click', () => {
        const i = Number(b.getAttribute('data-qty-inc'));
        cart[i].qty += 1;
        renderCart();
      });
    });
    cartItemsEl.querySelectorAll('[data-qty-dec]').forEach((b) => {
      b.addEventListener('click', () => {
        const i = Number(b.getAttribute('data-qty-dec'));
        cart[i].qty -= 1;
        if (cart[i].qty <= 0) cart.splice(i, 1);
        renderCart();
      });
    });
  }

  document.querySelectorAll('[data-add-to-box]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const pid = btn.getAttribute('data-add-to-box');
      const existing = cart.find((c) => c.id === pid && c.mode === purchaseMode);
      if (existing) existing.qty += 1;
      else cart.push({ id: pid, qty: 1, mode: purchaseMode });
      renderCart();
      openCart();
    });
  });

  document.querySelectorAll('[data-open-cart]').forEach((b) => b.addEventListener('click', openCart));
  document.querySelectorAll('[data-close-cart]').forEach((b) => b.addEventListener('click', closeCart));
  if (cartBackdrop) cartBackdrop.addEventListener('click', closeCart);

  const demoCheckoutBtn = document.getElementById('demo-checkout-btn');
  const demoCheckoutMsg = document.getElementById('demo-checkout-msg');
  if (demoCheckoutBtn && demoCheckoutMsg) {
    demoCheckoutBtn.addEventListener('click', () => {
      demoCheckoutMsg.style.display = 'block';
    });
  }

  // VIP Drop Preview Form (no network submit)
  const vipForm = document.getElementById('vip-drop-form');
  const vipConfirm = document.getElementById('vip-drop-confirm');
  if (vipForm && vipConfirm) {
    vipForm.addEventListener('submit', (e) => {
      e.preventDefault();
      vipConfirm.style.display = 'block';
      vipForm.reset();
    });
  }

  // 5. Interactive Instagram Carousel (creative.html)
  const slides = document.querySelectorAll('[data-carousel-slide]');
  const prevBtn = document.getElementById('carousel-prev');
  const nextBtn = document.getElementById('carousel-next');
  const counterEl = document.getElementById('carousel-counter');
  if (slides.length) {
    let idx = 0;
    function showSlide(n) {
      idx = (n + slides.length) % slides.length;
      slides.forEach((s, i) => {
        s.style.display = i === idx ? 'grid' : 'none';
      });
      if (counterEl) counterEl.textContent = `Slide ${idx + 1} of ${slides.length}`;
    }
    if (prevBtn) prevBtn.addEventListener('click', () => showSlide(idx - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => showSlide(idx + 1));
    showSlide(0);
  }

  // 6. Script Tabs (creative.html)
  const scriptTabs = document.querySelectorAll('[data-script-tab]');
  const scriptPanels = document.querySelectorAll('[data-script-panel]');
  if (scriptTabs.length) {
    scriptTabs.forEach((tab) => {
      tab.addEventListener('click', () => {
        const target = tab.getAttribute('data-script-tab');
        scriptTabs.forEach((t) => t.classList.remove('active'));
        tab.classList.add('active');
        scriptPanels.forEach((p) => {
          p.style.display = p.getAttribute('data-script-panel') === target ? 'block' : 'none';
        });
      });
    });
  }

  // 7. Walkthrough Feedback & Export (walkthrough.html)
  const fbState = {};
  document.querySelectorAll('[data-fb-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const step = btn.getAttribute('data-fb-step');
      const rating = btn.getAttribute('data-fb-rating');
      fbState[step] = { ...(fbState[step] || {}), rating };
      const group = btn.parentElement.querySelectorAll('[data-fb-step]');
      group.forEach((b) => b.classList.remove('active-love', 'active-tweak', 'active-question'));
      btn.classList.add('active-' + rating);
      updateReviewedCount();
    });
  });

  document.querySelectorAll('[data-fb-note]').forEach((input) => {
    input.addEventListener('input', () => {
      const step = input.getAttribute('data-fb-note');
      fbState[step] = { ...(fbState[step] || {}), note: input.value.trim() };
    });
  });

  function updateReviewedCount() {
    const el = document.getElementById('reviewed-count');
    if (el) el.textContent = String(Object.keys(fbState).filter((k) => fbState[k].rating).length);
  }

  const exportBtn = document.getElementById('export-feedback-btn');
  const exportStatus = document.getElementById('export-status');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const summary = {
        brand: 'Tropical Madness',
        reviewedAt: new Date().toISOString(),
        chapters: fbState
      };
      const blob = new Blob([JSON.stringify(summary, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'tropical-madness-walkthrough-feedback.json';
      a.click();
      URL.revokeObjectURL(url);
      if (exportStatus) {
        exportStatus.textContent = 'Feedback summary downloaded — ready to share back.';
        exportStatus.style.display = 'block';
      }
    });
  }

  updateDisplayedPrices();
  renderCart();
})();
