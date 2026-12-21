/* الشام — تطبيق الزبون */

/* ============ طبقة البيانات (معزولة: مكان واحد للتبديل) ============ */
const API = {
  endpoint: 'https://script.google.com/macros/s/AKfycbx7IVjSrM8ECI9nmoouEm93INJFAfMBrZXAq6thHEJQLz0X0OWUE2srso9N4ba634Yu8w/exec',
  async submitOrder(order) {
    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(order)
    });
    return res.json();
  },
  async getOrderStatus(number) {
    const res = await fetch(this.endpoint + '?action=check&number=' + encodeURIComponent(number), { cache: 'no-store' });
    return res.json();
  },
  async getOrders(adminKey) {
    const res = await fetch(this.endpoint + '?action=list&key=' + encodeURIComponent(adminKey), { cache: 'no-store' });
    return res.json();
  }
};

const BIZ = window.MENU.business;
const CATS = window.MENU.categories;
const CART_KEY = 'alsham_cart_v1';
const STATUS_AR = { 'جديد': 'جديد', 'قيد التحضير': 'قيد التحضير', 'تم التسليم': 'تم التسليم', 'ملغي': 'ملغي' };

let cart = loadCart();

/* ============ أدوات ============ */
const $ = (s) => document.querySelector(s);
const el = (tag, cls, txt) => { const n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
const money = (n) => Number(n).toLocaleString('ar-EG');

function loadCart() {
  try { const raw = localStorage.getItem(CART_KEY); return raw ? JSON.parse(raw) : []; } catch (e) { return []; }
}
function saveCart() {
  try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {}
}
function cartCount() { return cart.reduce((s, i) => s + i.qty, 0); }
function cartTotal() { return cart.reduce((s, i) => s + i.qty * i.price, 0); }

/* ============ المنيو ============ */
function renderMenu() {
  const cats = $('#cats');
  const body = $('#menuBody');
  cats.innerHTML = '';
  body.innerHTML = '';

  const all = el('button', 'cat-chip on', 'الكل');
  all.dataset.cat = 'all';
  cats.appendChild(all);

  CATS.forEach((c) => {
    const chip = el('button', 'cat-chip', c.name);
    chip.dataset.cat = c.id;
    cats.appendChild(chip);
  });

  CATS.forEach((c) => {
    const block = el('section', 'cat-block');
    block.id = 'cat-' + c.id;
    block.dataset.cat = c.id;

    const head = el('div', 'cat-title');
    head.appendChild(el('h3', null, c.name));
    head.appendChild(el('i'));
    block.appendChild(head);

    const grid = el('div', 'grid');
    c.items.forEach((it) => grid.appendChild(cardFor(c, it)));
    block.appendChild(grid);
    body.appendChild(block);
  });

  cats.addEventListener('click', (e) => {
    const btn = e.target.closest('.cat-chip');
    if (!btn) return;
    const id = btn.dataset.cat;
    document.querySelectorAll('.cat-chip').forEach((b) => b.classList.toggle('on', b === btn));
    document.querySelectorAll('.cat-block').forEach((b) => {
      b.hidden = id !== 'all' && b.dataset.cat !== id;
    });
    if (id !== 'all') {
      const t = document.getElementById('cat-' + id);
      if (t) window.scrollTo({ top: t.offsetTop - 120, behavior: 'smooth' });
    }
  });
}

function cardFor(cat, item) {
  const card = el('article', 'card');

  const media = el('div', 'card-media');
  if (cat.img) {
    const img = el('img');
    img.src = cat.img;
    img.alt = item.name;
    img.loading = 'lazy';
    media.appendChild(img);
  } else {
    media.classList.add('ph');
    media.appendChild(el('span', null, item.name.split(' ')[0]));
  }
  card.appendChild(media);

  const body = el('div', 'card-body');
  body.appendChild(el('div', 'card-name', item.name));
  if (item.desc) body.appendChild(el('p', 'card-desc', item.desc));

  const foot = el('div', 'card-foot');
  const priceBox = el('div', 'price');
  const hasSizes = Array.isArray(item.prices) && item.prices.length > 1;

  if (hasSizes) {
    const chips = el('div', 'sizes');
    item.prices.forEach((p) => {
      const b = el('button', 'size-chip', money(p));
      b.type = 'button';
      b.addEventListener('click', () => {
        chips.querySelectorAll('.size-chip').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        priceBox.dataset.picked = String(p);
        priceBox.innerHTML = '<small>السعر المختار</small> ' + money(p);
        addBtn.dataset.price = String(p);
        addBtn.textContent = 'أضف';
      });
      chips.appendChild(b);
    });
    priceBox.dataset.picked = String(item.prices[0]);
    priceBox.innerHTML = '<small>من</small> ' + money(Math.min.apply(null, item.prices));
    body.appendChild(chips);
  } else {
    const p = item.price != null ? item.price : (item.prices ? item.prices[0] : 0);
    priceBox.textContent = money(p);
  }

  const addBtn = el('button', 'add', 'أضف');
  addBtn.type = 'button';
  addBtn.dataset.price = String(item.price != null ? item.price : (item.prices ? item.prices[0] : 0));
  addBtn.addEventListener('click', () => {
    const price = Number(addBtn.dataset.price || 0);
    addToCart(item.name, price, cat.name);
    addBtn.textContent = 'تمت الإضافة ✓';
    setTimeout(() => { addBtn.textContent = 'أضف'; }, 1200);
  });

  foot.appendChild(priceBox);
  foot.appendChild(addBtn);
  body.appendChild(foot);
  card.appendChild(body);
  return card;
}

/* ============ السلة ============ */
function addToCart(name, price, catName) {
  const key = name + '|' + price;
  const found = cart.find((i) => i.key === key);
  if (found) found.qty += 1;
  else cart.push({ key, name, price, qty: 1, cat: catName });
  saveCart();
  renderCart();
  bumpCart();
}

function changeQty(key, delta) {
  const it = cart.find((i) => i.key === key);
  if (!it) return;
  it.qty += delta;
  if (it.qty <= 0) cart = cart.filter((i) => i.key !== key);
  saveCart();
  renderCart();
}

function renderCart() {
  const body = $('#cartBody');
  const count = cartCount();
  $('#cartCount').textContent = count;
  $('#cartTotal').textContent = money(cartTotal());
  $('#formTotal').textContent = money(cartTotal());
  $('#fabCount').textContent = count + ' صنف';
  $('#fabTotal').textContent = money(cartTotal());
  $('#fabCart').hidden = count === 0;

  body.innerHTML = '';
  if (!cart.length) {
    body.appendChild(el('div', 'empty', 'السلة فاضية — اختار من المنيو.'));
    return;
  }
  cart.forEach((it) => {
    const row = el('div', 'ci');
    const left = el('div');
    left.appendChild(el('div', 'ci-name', it.name));
    const meta = el('div', 'ci-meta');
    meta.innerHTML = 'الكمية <bdi>' + money(it.qty) + '</bdi> · السعر <bdi>' + money(it.price) + '</bdi> · الإجمالي <bdi>' + money(it.price * it.qty) + '</bdi>';
    left.appendChild(meta);
    const right = el('div', 'ci-right');
    const q = el('div', 'qty');
    const minus = el('button', null, '−'); minus.type = 'button';
    minus.addEventListener('click', () => changeQty(it.key, -1));
    const num = el('span', null, String(it.qty));
    const plus = el('button', null, '+'); plus.type = 'button';
    plus.addEventListener('click', () => changeQty(it.key, 1));
    q.append(minus, num, plus);
    right.appendChild(q);
    row.append(left, right);
    body.appendChild(row);
  });
}

function bumpCart() {
  const btn = $('#cartBtn');
  btn.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.15)' }, { transform: 'scale(1)' }], { duration: 320 });
}

/* ============ الدرج والنوافذ ============ */
function openCart() { $('#drawerBack').hidden = false; $('#cartDrawer').hidden = false; }
function closeCart() { $('#drawerBack').hidden = true; $('#cartDrawer').hidden = true; }
function openModal(id) { $('#modalBack').hidden = false; $(id).hidden = false; }
function closeModal(id) { $(id).hidden = true; if (['#checkoutModal', '#doneModal', '#trackModal'].every((s) => $(s).hidden)) $('#modalBack').hidden = true; }

/* ============ الشيك أوت ============ */
function orderType() { return document.querySelector('input[name="otype"]:checked').value; }

function validate() {
  const name = $('#fName').value.trim();
  const phone = $('#fPhone').value.trim();
  const addr = $('#fAddr').value.trim();
  const type = orderType();
  if (name.length < 2) return 'اكتب اسمك.';
  if (!/^01[0125][0-9]{8}$/.test(phone)) return 'رقم الموبايل لازم يكون ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.';
  if (type === 'delivery' && addr.length < 6) return 'اكتب العنوان بالتفصيل عشان الطلب يوصلك.';
  if (!cart.length) return 'السلة فاضية.';
  return null;
}

function makeNumber() {
  const t = Date.now().toString().slice(-6);
  const r = Math.floor(Math.random() * 90 + 10);
  return 'SH-' + t + r;
}

async function submitOrder(e) {
  e.preventDefault();
  const err = $('#formErr');
  const msg = validate();
  if (msg) { err.textContent = msg; err.hidden = false; return; }
  err.hidden = true;

  const btn = $('#submitBtn');
  btn.disabled = true;
  btn.textContent = 'جاري إرسال الطلب…';

  const payload = {
    number: makeNumber(),
    name: $('#fName').value.trim(),
    phone: $('#fPhone').value.trim(),
    type: orderType(),
    address: orderType() === 'delivery' ? $('#fAddr').value.trim() : '',
    notes: $('#fNotes').value.trim(),
    items: cart.map((i) => ({ name: i.name, qty: i.qty, price: i.price })),
    total: cartTotal()
  };

  try {
    const res = await API.submitOrder(payload);
    if (!res || !res.ok) throw new Error(res && res.error ? res.error : 'failed');
    $('#doneNum').textContent = res.number || payload.number;
    $('#trackNum').value = res.number || payload.number;
    cart = [];
    saveCart();
    renderCart();
    closeModal('#checkoutModal');
    closeCart();
    openModal('#doneModal');
  } catch (ex) {
    err.textContent = 'مش عارفين نرسل الطلب دلوقتي. جرّب تاني أو اتصل بالمطعم على 01050908519.';
    err.hidden = false;
  } finally {
    btn.disabled = false;
    btn.textContent = 'تأكيد الطلب';
  }
}

/* ============ التتبع ============ */
async function trackOrder() {
  const num = $('#trackNum').value.trim();
  const out = $('#trackOut');
  out.hidden = false;
  if (!num) { out.innerHTML = 'اكتب رقم الطلب الأول.'; return; }
  out.innerHTML = 'بنشوف حالة الطلب…';
  try {
    const res = await API.getOrderStatus(num);
    if (res && res.ok && res.found) {
      const st = STATUS_AR[res.status] || res.status;
      out.innerHTML = 'الطلب <b>' + num + '</b> حالته: <b>' + st + '</b>';
    } else {
      out.innerHTML = 'مفيش طلب بالرقم ده. راجع الرقم أو كلم المطعم.';
    }
  } catch (e) {
    out.innerHTML = 'مش قادرين نجيب الحالة دلوقتي. جرّب تاني.';
  }
}

/* ============ مساعد الشام ============ */
const BOT_INTRO = 'أهلاً بيك في الشام 👋 أنا مساعد الشام. اسألني عن المنيو أو الأسعار أو العنوان، أو اكتب «المنيو».';

function norm(s) {
  return (s || '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[ًٌٍَُِّْـ]/g, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

function findItems(q) {
  const nq = norm(q);
  const hits = [];
  CATS.forEach((c) => c.items.forEach((it) => {
    const n = norm(it.name);
    if (nq && (n.includes(nq) || nq.includes(n))) hits.push({ cat: c, item: it });
  }));
  return hits;
}

function priceText(it) {
  if (it.price != null) return money(it.price);
  if (it.prices) return it.prices.map(money).join(' / ');
  return '—';
}

function botAnswer(qRaw) {
  const q = norm(qRaw);

  if (!q) return 'اكتب سؤالك وأنا أجاوب.';
  if (/^(المنيو|منيو|اكل|أكل|عندكم ايه|عندكو ايه|ايه عندكم)/.test(q) || q === 'menu') {
    return 'المنيو عندنا: ' + CATS.map((c) => c.name).join(' · ') + '. اكتب اسم القسم أو اسم الأكلة وأنا أقولك السعر.';
  }
  if (/عنوان|فين|مكان|لوكيشن/.test(q)) {
    return 'المطعم في <b>' + BIZ.address + '</b>. وتقدر تفتح الخريطة من قسم «الفرع» تحت.';
  }
  if (/رقم|تليفون|هاتف|واتس|كلم/.test(q)) {
    return 'رقم المطعم والواتساب: <b dir="ltr">' + BIZ.phone + '</b>.';
  }
  if (/توصيل|بتوصلوا|بتوصلو|دليفري|منطقه|مناطق/.test(q)) {
    return 'بنوصل في أسيوط. عشان تتأكد إن منطقتك داخل التوصيل، كلم المطعم على <b dir="ltr">' + BIZ.phone + '</b>.';
  }
  if (/وقت|كام دقيقه|قد ايه|مده|شحن|يوصل امتي/.test(q)) {
    return 'وقت التوصيل مش محدد رسميًا عندنا في البيانات، فمش هخترعلك رقم. كلم المطعم على <b dir="ltr">' + BIZ.phone + '</b> وهما يقولولك المدة الحالية.';
  }
  if (/ساعات|مواعيد|فاتح|مفتوح|بتقفلوا|بتفتحوا/.test(q)) {
    return 'ساعات العمل مش متأكدة عندنا، فالأفضل تتصل قبل ما تيجي: <b dir="ltr">' + BIZ.phone + '</b>.';
  }
  if (/عرض|عروض|خصم|تخفيض/.test(q)) {
    return 'مفيش عروض متأكدة مسجلة عندي دلوقتي. لو في عرض جديد هيتكتب على صفحة المطعم على فيسبوك.';
  }
  if (/ازاي ا طلب|اطلب ازاي|ازاي اطلب|اوردر/.test(q)) {
    return 'الطلب من الموقع نفسه: اختار من المنيو، اضغط «أضف»، وبعدين «إتمام الطلب» واكتب اسمك ورقمك ونوع الطلب. هيطلعلك رقم طلب تتتبع بيه الحالة.';
  }

  // بحث في أصناف المنيو
  const hits = findItems(qRaw);
  if (hits.length) {
    const top = hits.slice(0, 4).map((h) => h.item.name + ' — <b>' + priceText(h.item) + '</b> (' + h.cat.name + ')');
    return 'لقيتلك: ' + top.join(' · ');
  }

  const catHit = CATS.find((c) => norm(c.name).includes(q) || q.includes(norm(c.name)));
  if (catHit) {
    const list = catHit.items.slice(0, 6).map((it) => it.name + ' — ' + priceText(it));
    return 'قسم <b>' + catHit.name + '</b>: ' + list.join(' · ');
  }

  return 'مش لاقي المعلومة دي عندي. تقدر تسألني عن الأصناف والأسعار والعنوان والتوصيل، أو تكلم المطعم على <b dir="ltr">' + BIZ.phone + '</b>.';
}

function botSay(text, who) {
  const body = $('#botBody');
  const m = el('div', 'msg ' + who);
  m.innerHTML = text;
  body.appendChild(m);
  body.scrollTop = body.scrollHeight;
}

/* ============ الخريطة ============ */
function initMap() {
  if (!window.L) return;
  const lat = 27.1970622, lon = 31.1760647;
  const map = L.map('map', { scrollWheelZoom: false }).setView([lat, lon], 16);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap'
  }).addTo(map);
  L.marker([lat, lon]).addTo(map).bindPopup('الشام للمأكولات السورية<br>شارع الأزهر، أمام أبراج القضاة');
}

/* ============ ربط الأحداث ============ */
function bind() {
  $('#cartBtn').addEventListener('click', openCart);
  $('#fabCart').addEventListener('click', openCart);
  $('#closeCart').addEventListener('click', closeCart);
  $('#drawerBack').addEventListener('click', closeCart);
  $('#modalBack').addEventListener('click', () => {
    closeModal('#checkoutModal'); closeModal('#doneModal'); closeModal('#trackModal');
  });
  $('#closeCheckout').addEventListener('click', () => closeModal('#checkoutModal'));
  $('#closeTrack').addEventListener('click', () => closeModal('#trackModal'));
  $('#goCheckout').addEventListener('click', () => {
    if (!cart.length) { openCart(); return; }
    closeCart();
    openModal('#checkoutModal');
  });
  $('#orderForm').addEventListener('submit', submitOrder);
  $('#doneClose').addEventListener('click', () => closeModal('#doneModal'));
  $('#trackBtn').addEventListener('click', () => { closeModal('#doneModal'); openModal('#trackModal'); });
  $('#trackGo').addEventListener('click', trackOrder);

  document.querySelectorAll('input[name="otype"]').forEach((r) => {
    r.addEventListener('change', () => {
      $('#addrField').hidden = orderType() !== 'delivery';
    });
  });

  $('#botBtn').addEventListener('click', () => {
    const p = $('#botPanel');
    p.hidden = !p.hidden;
    if (!p.hidden && !$('#botBody').children.length) botSay(BOT_INTRO, 'bot');
  });
  $('#botClose').addEventListener('click', () => { $('#botPanel').hidden = true; });
  $('#botForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#botInput').value.trim();
    if (!v) return;
    botSay(v.replace(/[<>]/g, ''), 'me');
    $('#botInput').value = '';
    setTimeout(() => botSay(botAnswer(v), 'bot'), 250);
  });
}

/* ============ تشغيل ============ */
function watchHero() {
  const hero = document.querySelector('.hero');
  const fab = document.querySelector('.fab-bot');
  if (!hero || !fab || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => fab.classList.toggle('hide', en.isIntersecting));
  }, { threshold: 0.25 });
  io.observe(hero);
}

document.addEventListener('DOMContentLoaded', () => {
  renderMenu();
  watchHero();
  renderCart();
  bind();
  initMap();
});
