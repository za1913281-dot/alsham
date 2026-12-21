/* الشام — تطبيق الزبون (واجهة تطبيق موبايل) */

/* ===== طبقة البيانات — مكان واحد لتبديل الباك-إند ===== */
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
const CART_KEY = 'alsham_cart_v2';

const $ = (s) => document.querySelector(s);
const el = (t, c, x) => { const n = document.createElement(t); if (c) n.className = c; if (x != null) n.textContent = x; return n; };
const money = (n) => Number(n).toLocaleString('ar-EG');
const AR_D = '٠١٢٣٤٥٦٧٨٩';
const toAr = (s) => String(s).replace(/[0-9]/g, (d) => AR_D[+d]);
const toEn = (s) => String(s).replace(/[٠-٩]/g, (d) => String(AR_D.indexOf(d)));
function orderNumText(n) {
  const raw = String(n || '');
  return toAr(raw.replace(/^SH-/i, 'شام-'));
}
function orderNumKey(s) {
  const t = toEn(String(s || '')).replace(/\s+/g, '').replace(/^شام-/,'SH-');
  return t.toUpperCase();
}
const arNum = (n) => Number(n).toLocaleString('ar-EG', { useGrouping: false });

let cart = loadCart();
let currentItem = null;
let currentQty = 1;
let currentExtras = [];

function loadCart() {
  try { const r = localStorage.getItem(CART_KEY); return r ? JSON.parse(r) : []; } catch (e) { return []; }
}
function saveCart() { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch (e) {} }
const cartCount = () => cart.reduce((s, i) => s + i.qty, 0);
const cartTotal = () => cart.reduce((s, i) => s + i.qty * i.price, 0);

function itemImage(cat, item) { return cat.img || 'img/mixed-grill.jpg'; }
function priceOf(it) { return it.price != null ? it.price : (it.prices ? Math.min.apply(null, it.prices) : 0); }
function priceText(it) {
  if (it.price != null) return money(it.price);
  if (it.prices) return 'من ' + money(it.prices[0]);
  return '—';
}

/* ===== الرئيسية ===== */
const BANNERS = [
  { cat: 'family', name: 'وجبة عائلية ١', img: 'img/mixed-grill.jpg', tag: 'تكفي الأهل', desc: 'قطعة بروست + كرسبي + ربع فراخ + ربع فاهيتا، مع أرز وكريمة وبطاطس وعيش سوري' },
  { cat: 'sand-shawarma', name: 'ساندوتش شاورما فراخ', tag: 'الأشهر عندنا', desc: 'شاورما فراخ عيش سوري' },
  { cat: 'shawaya', name: 'دجاجة شواية سوري', tag: 'مشاوي على الفحم', desc: 'شواية سوري على الفحم' }
];

function findItem(catId, name) {
  const c = CATS.find((x) => x.id === catId);
  if (!c) return null;
  return c.items.find((i) => i.name === name) || c.items[0];
}

function renderHome() {
  const bwrap = $('#banners');
  const dots = $('#dots');
  bwrap.innerHTML = '';
  dots.innerHTML = '';
  BANNERS.forEach((b, idx) => {
    const c = CATS.find((x) => x.id === b.cat);
    const it = findItem(b.cat, b.name);
    const card = el('article', 'banner');
    const img = el('img'); img.src = b.img || itemImage(c, it); img.alt = b.name; img.loading = idx === 0 ? 'eager' : 'lazy';
    const inner = el('div', 'banner-in');
    inner.appendChild(el('small', null, b.tag));
    inner.appendChild(el('h3', null, b.name));
    inner.appendChild(el('p', null, b.desc));
    inner.appendChild(el('div', 'p', priceText(it)));
    card.append(img, inner);
    card.addEventListener('click', () => openItem(c, it));
    bwrap.appendChild(card);
    const d = el('span', 'dot' + (idx === 0 ? ' on' : ''));
    dots.appendChild(d);
  });

  bwrap.addEventListener('scroll', () => {
    const i = Math.round(bwrap.scrollLeft / bwrap.clientWidth);
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
  });

  const row = $('#catsRow');
  row.innerHTML = '';
  CATS.slice(0, 8).forEach((c) => {
    const b = el('button', 'cat');
    const im = el('div', 'cat-img');
    if (c.img) {
      im.style.backgroundImage = 'url("' + c.img + '")';
      const i = el('img'); i.src = c.img; i.alt = c.name; i.loading = 'eager'; im.appendChild(i);
    }
    b.append(im, el('span', null, c.name));
    b.addEventListener('click', () => { goTab('menu'); selectCat(c.id); });
    row.appendChild(b);
  });

  const rail1 = $('#rail1');
  const rail2 = $('#rail2');
  rail1.innerHTML = ''; rail2.innerHTML = '';

  const picks = [
    ['sand-shawarma', 'ساندوتش شاورما فراخ'],
    ['arabi', 'وجبة عربي دبل'],
    ['shawaya', 'نصف دجاجة شواية سوري'],
    ['moqablat', 'كريمة التوم'],
    ['family', 'وجبة عائلية ٢'],
    ['torta', null]
  ];
  picks.forEach(([cid, nm]) => {
    const c = CATS.find((x) => x.id === cid);
    if (!c) return;
    const it = nm ? (c.items.find((i) => i.name === nm) || c.items[0]) : c.items[0];
    rail1.appendChild(railCard(c, it));
  });

  requestAnimationFrame(() => {
    document.querySelectorAll('.rail,.cats-row,.banners').forEach((r) => { r.scrollLeft = 0; });
  });

  const sh = CATS.find((x) => x.id === 'shawaya');
  const sd = CATS.find((x) => x.id === 'sada');
  [...(sh ? sh.items.slice(0, 3) : []), ...(sd ? sd.items.slice(0, 2) : [])].forEach((it) => {
    const c = it.name.indexOf('سادة') >= 0 ? sd : sh;
    rail2.appendChild(railCard(c, it));
  });
}

function railCard(cat, item) {
  const card = el('article', 'rcard');
  const im = el('div', 'rcard-img');
  const i = el('img'); i.src = itemImage(cat, item); i.alt = item.name; i.loading = 'lazy';
  im.appendChild(i);
  const b = el('div', 'rcard-b');
  b.appendChild(el('b', null, item.name));
  b.appendChild(el('div', 'price', priceText(item)));
  const add = el('button', 'add-mini', 'أضف للسلة');
  add.addEventListener('click', (e) => {
    e.stopPropagation();
    if (Array.isArray(item.prices) && item.prices.length > 1) { openItem(cat, item); return; }
    addToCart(item.name, priceOf(item), null);
    add.textContent = 'تمت الإضافة ✓';
    setTimeout(() => { add.textContent = 'أضف للسلة'; }, 1200);
  });
  b.appendChild(add);
  card.append(im, b);
  card.addEventListener('click', () => openItem(cat, item));
  return card;
}

/* ===== المنيو ===== */
function renderMenu() {
  const chips = $('#chips');
  chips.innerHTML = '';
  const all = el('button', 'chip on', 'الكل');
  all.dataset.cat = 'all';
  chips.appendChild(all);
  CATS.forEach((c) => {
    const b = el('button', 'chip', c.name);
    b.dataset.cat = c.id;
    chips.appendChild(b);
  });
  chips.addEventListener('click', (e) => {
    const b = e.target.closest('.chip');
    if (b) selectCat(b.dataset.cat);
  });
  renderMenuBody('all', '');
}

function selectCat(id) {
  document.querySelectorAll('#chips .chip').forEach((b) => b.classList.toggle('on', b.dataset.cat === id));
  const head = $('#catPageHead');
  const cat = CATS.find((c) => c.id === id);
  head.innerHTML = '';
  if (cat) {
    head.hidden = false;
    const img = el('div', 'cat-page-img');
    if (cat.img) { const i = el('img'); i.src = cat.img; i.alt = cat.name; img.appendChild(i); }
    const tx = el('div', 'cat-page-tx');
    tx.appendChild(el('h2', null, cat.name));
    const row = el('div', 'cat-page-row');
    row.appendChild(el('small', null, arNum(cat.items.length) + ' صنف'));
    const back = el('button', 'link', 'كل الأقسام');
    back.type = 'button';
    back.addEventListener('click', () => { head.hidden = true; selectCat('all'); });
    row.appendChild(back);
    tx.appendChild(row);
    head.append(img, tx);
  } else {
    head.hidden = true;
  }
  renderMenuBody(id, $('#q2').value.trim());
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderMenuBody(catId, q) {
  const body = $('#menuBody');
  body.innerHTML = '';
  const list = catId === 'all' ? CATS : CATS.filter((c) => c.id === catId);
  const nq = norm(q);
  list.forEach((c) => {
    const items = nq ? c.items.filter((i) => norm(i.name).indexOf(nq) >= 0) : c.items;
    if (!items.length) return;
    const head = el('div', 'cat-head');
    head.append(el('h3', null, c.name), el('i'));
    body.appendChild(head);
    const ml = el('div', 'mlist');
    items.forEach((it) => ml.appendChild(menuRow(c, it)));
    body.appendChild(ml);
  });
  if (!body.children.length) {
    const n = el('div', 'empty-note');
    n.appendChild(el('b', null, 'مفيش نتائج'));
    n.appendChild(el('span', null, 'جرّب كلمة تانية.'));
    body.appendChild(n);
  }
}

function menuRow(cat, item) {
  const row = el('article', 'mrow');
  const im = el('div', 'mrow-img');
  if (cat.img) { const i = el('img'); i.src = cat.img; i.alt = item.name; i.loading = 'eager'; im.appendChild(i); }
  else im.textContent = '•';
  const b = el('div', 'mrow-b');
  b.appendChild(el('b', null, item.name));
  if (item.desc) b.appendChild(el('small', null, item.desc));
  b.appendChild(el('div', 'price', priceText(item)));
  const add = el('button', 'mrow-add', '+');
  add.addEventListener('click', (e) => {
    e.stopPropagation();
    if (Array.isArray(item.prices) && item.prices.length > 1) { openItem(cat, item); return; }
    addToCart(item.name, priceOf(item), null);
    add.textContent = '✓';
    setTimeout(() => { add.textContent = '+'; }, 1000);
  });
  row.append(im, b, add);
  row.addEventListener('click', () => openItem(cat, item));
  return row;
}

/* ===== صفحة الصنف ===== */
function openItem(cat, item) {
  currentItem = { cat, item, price: priceOf(item), sizeLabel: '' };
  currentQty = 1;
  $('#itemImg').src = itemImage(cat, item);
  $('#itemImg').alt = item.name;
  $('#itemName').textContent = item.name;
  $('#itemDesc').textContent = item.desc || '';
  $('#itemDesc').hidden = !item.desc;

  const opts = $('#itemOpts');
  opts.innerHTML = '';
  if (Array.isArray(item.prices) && item.prices.length > 1) {
    const g = el('div', 'opt-group');
    const sizeWords = (Array.isArray(cat.sizes) ? cat.sizes.join(' ') : '');
    const gname = /وسط|كبير|الشام/.test(sizeWords) ? 'الحجم' : 'النوع';
    const h = el('h4', null, gname);
    h.appendChild(el('span', 'opt-badge', 'مطلوب'));
    g.appendChild(h);
    const wrap = el('div', 'opts');
    item.prices.forEach((p, idx) => {
      const b = el('button', 'opt' + (idx === 0 ? ' on' : ''));
      b.type = 'button';
      const lab = (Array.isArray(cat.sizes) && cat.sizes[idx]) ? cat.sizes[idx] : '';
      if (lab) { b.appendChild(el('i', 'opt-lab', lab)); }
      b.appendChild(el('b', 'opt-price', money(p)));
      b.addEventListener('click', () => {
        wrap.querySelectorAll('.opt').forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        currentItem.price = p;
        currentItem.sizeLabel = lab;
        $('#itemPrice').textContent = money(p);
        updateItemTotal();
      });
      wrap.appendChild(b);
    });
    g.appendChild(wrap);
    opts.appendChild(g);
    currentItem.price = item.prices[0];
    currentItem.sizeLabel = (Array.isArray(cat.sizes) && cat.sizes[0]) ? cat.sizes[0] : '';
  }
  const ext = $('#itemExtras');
  ext.innerHTML = '';
  currentExtras = [];
  const exCat = CATS.find((c) => c.id === 'extras');
  if (exCat && exCat.items.length) {
    const g = el('div', 'opt-group');
    g.appendChild(el('h4', null, 'إضافات (اختياري)'));
    const wrap = el('div', 'exts');
    exCat.items.slice(0, 6).forEach((x) => {
      const b = el('button', 'ext');
      b.type = 'button';
      b.appendChild(el('span', null, x.name));
      b.appendChild(el('b', null, priceText(x)));
      b.addEventListener('click', () => {
        const i = currentExtras.findIndex((e) => e.name === x.name);
        if (i >= 0) { currentExtras.splice(i, 1); b.classList.remove('on'); }
        else { currentExtras.push({ name: x.name, price: priceOf(x) }); b.classList.add('on'); }
        updateItemTotal();
      });
      wrap.appendChild(b);
    });
    g.appendChild(wrap);
    ext.appendChild(g);
  }

  const rel = $('#itemRel');
  rel.innerHTML = '';
  const others = (cat.items || []).filter((x) => x !== item).slice(0, 4);
  if (others.length) {
    rel.appendChild(el('h4', null, 'أصناف تانية من ' + cat.name));
    const row = el('div', 'rel-row');
    others.forEach((o) => {
      const c = el('button', 'rel-card');
      c.type = 'button';
      c.appendChild(el('b', null, o.name));
      c.appendChild(el('span', null, priceText(o)));
      c.addEventListener('click', () => openItem(cat, o));
      row.appendChild(c);
    });
    rel.appendChild(row);
  }
  $('#itemPrice').textContent = money(currentItem.price);
  $('#qVal').textContent = arNum(1);
  $('#itemNotes').value = '';
  updateItemTotal();
  showSheet('#itemSheet');
}

function updateItemTotal() {
  const ex = currentExtras.reduce((s, e) => s + e.price, 0);
  $('#itemTotal').textContent = money((currentItem.price + ex) * currentQty);
}

function addCurrentToCart() {
  const ex = currentExtras.reduce((s, e) => s + e.price, 0);
  const exNames = currentExtras.map((e) => e.name).join(' + ');
  const name = currentItem.item.name + (exNames ? ' + ' + exNames : '');
  addToCart(name, currentItem.price + ex, $('#itemNotes').value.trim(), currentItem.sizeLabel || '');
  hideSheet('#itemSheet');
  openCart();
}

/* ===== السلة ===== */
function addToCart(name, price, note, size) {
  const key = name + '|' + price;
  const f = cart.find((i) => i.key === key);
  if (f) f.qty += 1;
  else cart.push({ key, name, price, qty: 1, note: note || '', size: size || '' });
  saveCart();
  renderCart();
  syncBadge();
}

function changeQty(key, d) {
  const it = cart.find((i) => i.key === key);
  if (!it) return;
  it.qty += d;
  if (it.qty <= 0) cart = cart.filter((i) => i.key !== key);
  saveCart();
  renderCart();
  syncBadge();
}

function syncBadge() {
  const n = cartCount();
  const b = $('#cartCount');
  b.textContent = n;
  b.classList.toggle('hide', n === 0);
}

function renderCart() {
  const body = $('#cartBody');
  body.innerHTML = '';
  $('#cartTotal').textContent = money(cartTotal());
  $('#formTotal').textContent = money(cartTotal());
  if (!cart.length) {
    const n = el('div', 'empty-note');
    n.appendChild(el('b', null, 'السلة فاضية'));
    n.appendChild(el('span', null, 'اختار من المنيو وابدأ طلبك.'));
    body.appendChild(n);
    return;
  }
  cart.forEach((it) => {
    const row = el('div', 'citem');
    const left = el('div');
    left.appendChild(el('b', null, it.name));
    const small = el('small');
    small.innerHTML = 'الكمية <bdi>' + money(it.qty) + '</bdi>' + (it.size ? '<br>' + it.size : '');
    left.appendChild(small);
    if (it.note) left.appendChild(el('small', null, 'ملاحظة: ' + it.note));
    const right = el('div', 'citem-r');
    right.appendChild(el('div', 'price', money(it.price * it.qty)));
    const st = el('div', 'stepper light');
    const minus = el('button', null, '−'); minus.type = 'button';
    minus.addEventListener('click', () => changeQty(it.key, -1));
    const plus = el('button', null, '+'); plus.type = 'button';
    plus.addEventListener('click', () => changeQty(it.key, 1));
    st.append(minus, el('span', null, money(it.qty)), plus);
    right.appendChild(st);
    row.append(left, right);
    body.appendChild(row);
  });
}

/* ===== الشيك أوت ===== */
function orderType() { return document.querySelector('input[name="otype"]:checked').value; }

function validate() {
  if (!cart.length) return 'السلة فاضية.';
  if ($('#fName').value.trim().length < 2) return 'اكتب اسمك.';
  if (!/^01[0125][0-9]{8}$/.test($('#fPhone').value.trim())) return 'رقم الموبايل لازم ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.';
  if (orderType() === 'delivery' && $('#fAddr').value.trim().length < 6) return 'اكتب العنوان بالتفصيل.';
  return null;
}

function makeNumber() {
  return 'SH-' + Date.now().toString().slice(-6) + Math.floor(Math.random() * 90 + 10);
}

async function submitOrder(e) {
  if (e) e.preventDefault();
  const err = $('#formErr');
  const msg = validate();
  if (msg) { err.textContent = msg; err.hidden = false; return; }
  err.hidden = true;
  const btn = $('#submitBtn');
  btn.disabled = true; btn.textContent = 'جاري الإرسال…';

  const payload = {
    number: makeNumber(),
    name: $('#fName').value.trim(),
    phone: $('#fPhone').value.trim(),
    type: orderType(),
    address: orderType() === 'delivery' ? $('#fAddr').value.trim() : '',
    notes: $('#fNotes').value.trim(),
    items: cart.map((i) => ({ name: i.name + (i.note ? ' (' + i.note + ')' : ''), qty: i.qty, price: i.price })),
    total: cartTotal()
  };

  try {
    const res = await API.submitOrder(payload);
    if (!res || !res.ok) throw new Error('failed');
    const num = res.number || payload.number;
    $('#doneNum').textContent = orderNumText(num);
    $('#trackNum').value = orderNumText(num);
    cart = []; saveCart(); renderCart(); syncBadge();
    hideSheet('#checkoutSheet');
    showSheet('#doneSheet');
    localStorage.setItem('alsham_last_order', num);
    try {
      const all = JSON.parse(localStorage.getItem('alsham_orders') || '[]');
      all.unshift({ num: num, total: payload.total, type: payload.type, address: payload.address, items: payload.items, date: new Date().toISOString() });
      localStorage.setItem('alsham_orders', JSON.stringify(all.slice(0, 20)));
    } catch (e) {}
    renderMyOrders();
    renderNotifs();
  } catch (ex) {
    err.textContent = 'مش قادرين نرسل الطلب دلوقتي. جرّب تاني أو كلم المطعم على 01050908519.';
    err.hidden = false;
  } finally {
    btn.disabled = false; btn.textContent = 'تأكيد الطلب';
  }
}

/* ===== التتبع ===== */
const STEPS = [
  { key: 'new', t: 'تم استلام الطلب', s: 'المطعم استلم طلبك' },
  { key: 'prep', t: 'قيد التحضير', s: 'المطبخ بيجهّز الطلب' },
  { key: 'assign', t: 'إسناد المندوب', s: 'الإدارة بتحدد المندوب' },
  { key: 'done', t: 'تم التسليم', s: 'الطلب وصل' }
];

function statusIndex(st) {
  if (st === 'جديد') return 1;
  if (st === 'قيد التحضير') return 2;
  if (st === 'تم التسليم') return 4;
  return 1;
}

function renderTimeline(status, num) {
  const wrap = $('#timelineWrap');
  wrap.hidden = false;
  wrap.innerHTML = '';

  const head = el('div', 'ord-head');
  const hb = el('div');
  hb.appendChild(el('small', null, 'رقم الطلب'));
  hb.appendChild(el('b', null, orderNumText(num)));
  head.appendChild(hb);
  head.appendChild(el('span', 'ord-chip', status));
  wrap.appendChild(head);

  const tlCard = el('div', 'tl-card');
  const ul = el('ul', 'tl');
  const idx = statusIndex(status);
  STEPS.forEach((s, i) => {
    const li = el('li', i < idx ? 'done' : (i === idx ? 'now' : ''));
    li.appendChild(el('span', 'node', i < idx ? '✓' : arNum(i + 1)));
    const tx = el('div', 'tl-tx');
    tx.appendChild(el('b', null, s.t));
    tx.appendChild(el('small', null, s.s));
    li.appendChild(tx);
    ul.appendChild(li);
  });
  tlCard.appendChild(ul);
  wrap.appendChild(tlCard);

  const mapWrap = el('div', 'map-wrap lg');
  const mapDiv = el('div'); mapDiv.id = 'map2';
  mapWrap.appendChild(mapDiv);
  wrap.appendChild(mapWrap);

  const locBtn = el('button', 'btn-line loc-btn', 'حدد موقعي على الخريطة');
  locBtn.type = 'button';
  locBtn.addEventListener('click', () => {
    if (!navigator.geolocation) { locBtn.textContent = 'جهازك مش بيدعم تحديد الموقع'; return; }
    locBtn.textContent = 'بنجيب موقعك…';
    navigator.geolocation.getCurrentPosition((p) => {
      const m = window.__trackMap;
      if (m) {
        L.circleMarker([p.coords.latitude, p.coords.longitude], { radius: 8, color: '#2f7d4f', weight: 3, fillColor: '#2f7d4f', fillOpacity: .9 })
          .addTo(m).bindPopup('موقعك').openPopup();
        m.fitBounds([[27.1970622, 31.1760646], [p.coords.latitude, p.coords.longitude]], { padding: [30, 30] });
      }
      locBtn.textContent = 'موقعك ظهر على الخريطة';
    }, () => { locBtn.textContent = 'مقدرناش نجيب موقعك، جرّب تاني'; });
  });
  wrap.appendChild(locBtn);

  const cap = el('div', 'captain');
  const av = el('div', 'captain-av');
  av.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.4-3.6 4.2-5.4 7.5-5.4S18.1 16.4 19.5 20"/></svg>';
  const info = el('div');
  info.appendChild(el('b', null, 'الكابتن هيتحدد بعد الإسناد'));
  info.appendChild(el('small', null, 'الإدارة هي اللي بتسند الطلب للمندوب'));
  cap.append(av, info);
  wrap.appendChild(cap);

  const br = el('div', 'branch-card');
  const bb = el('div');
  bb.appendChild(el('small', null, 'الفرع'));
  bb.appendChild(el('b', null, 'أسيوط، شارع الأزهر، أمام أبراج القضاة'));
  br.appendChild(bb);
  const call = el('a', 'btn-line sm', 'اتصل بالمطعم');
  call.href = 'tel:' + BIZ.phone;
  br.appendChild(call);
  wrap.appendChild(br);

  initMap('map2');
  window.scrollTo(0, 0);
}

function myOrders() {
  try { return JSON.parse(localStorage.getItem('alsham_orders') || '[]'); } catch (e) { return []; }
}

function arDate(iso) {
  try { return new Date(iso).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); } catch (e) { return ''; }
}

function renderMyOrders() {
  const box = $('#myOrders');
  if (!box) return;
  box.innerHTML = '';
  const list = myOrders();
  if (!list.length) {
    const n = el('div', 'empty-note');
    n.appendChild(el('b', null, 'مفيش طلبات سابقة'));
    n.appendChild(el('span', null, 'أول ما تطلب، طلبك هيظهر هنا وتقدر تتابعه.'));
    box.appendChild(n);
    return;
  }
  list.forEach((o) => {
    const c = el('div', 'ord-card');
    const top = el('div', 'ord-card-top');
    const tx = el('div');
    tx.appendChild(el('b', null, orderNumText(o.num)));
    tx.appendChild(el('small', null, arDate(o.date) + (o.type === 'pickup' ? ' · استلام' : ' · توصيل')));
    top.appendChild(tx);
    top.appendChild(el('div', 'price', money(o.total)));
    c.appendChild(top);
    const det = el('div', 'ord-det');
    det.hidden = true;
    (o.items || []).forEach((it) => {
      const row = el('div', 'ord-line');
      row.appendChild(el('span', null, it.name));
      row.appendChild(el('b', null, money(it.qty) + ' × ' + money(it.price) + ' = ' + money(it.qty * it.price)));
      det.appendChild(row);
    });
    const totRow = el('div', 'ord-line ord-total');
    totRow.appendChild(el('span', null, 'إجمالي الطلب'));
    totRow.appendChild(el('b', null, money(o.total)));
    det.appendChild(totRow);
    if (o.address) {
      const ad = el('div', 'ord-line');
      ad.appendChild(el('span', null, 'العنوان'));
      ad.appendChild(el('b', null, o.address));
      det.appendChild(ad);
    }
    c.appendChild(det);
    const acts = el('div', 'ord-acts');
    const b1 = el('button', 'link', 'تفاصيل الطلب');
    b1.type = 'button';
    b1.addEventListener('click', () => { det.hidden = !det.hidden; b1.textContent = det.hidden ? 'تفاصيل الطلب' : 'إخفاء التفاصيل'; });
    const b2 = el('button', 'link', 'تتبع');
    b2.type = 'button';
    b2.addEventListener('click', () => {
      $('#trackNum').value = orderNumText(o.num);
      window.scrollTo(0, 0);
      trackOrder();
    });
    acts.append(b1, b2);
    c.appendChild(acts);
    box.appendChild(c);
  });
}

function renderNotifs() {
  const box = $('#notifBody');
  if (!box) return;
  box.innerHTML = '';
  const list = myOrders();
  if (!list.length) {
    const n = el('div', 'empty-note');
    n.appendChild(el('b', null, 'مفيش إشعارات'));
    n.appendChild(el('span', null, 'هتلاقي هنا أي تحديث على طلباتك.'));
    box.appendChild(n);
    return;
  }
  list.slice(0, 6).forEach((o) => {
    const c = el('div', 'notif');
    c.appendChild(el('b', null, 'طلبك ' + orderNumText(o.num)));
    c.appendChild(el('span', null, 'المطعم استلم الطلب وهيراجعه ويحدد المندوب.'));
    c.appendChild(el('small', null, arDate(o.date)));
    box.appendChild(c);
  });
}

async function trackOrder() {
  const num = orderNumKey($('#trackNum').value.trim());
  const out = $('#trackOut');
  out.hidden = false;
  if (!num) { out.textContent = 'اكتب رقم الطلب الأول.'; return; }
  out.textContent = 'بنشوف حالة الطلب…';
  try {
    const res = await API.getOrderStatus(num);
    if (res && res.ok && res.found) {
      out.hidden = true;
      $('#trackNum').value = orderNumText(num);
      $('#trackNum').value = orderNumText(num);
      renderTimeline(res.status, num);
    } else {
      out.textContent = 'مفيش طلب بالرقم ده. راجع الرقم أو كلم المطعم.';
      $('#timelineWrap').hidden = true;
    }
  } catch (e) {
    out.textContent = 'مش قادرين نجيب الحالة دلوقتي. جرّب تاني.';
  }
}

/* ===== المساعد ===== */
const BOT_INTRO = 'أهلاً بيك. أنا مساعد الشام، اسألني عن الأصناف والأسعار والعنوان والتوصيل.';

function norm(s) {
  return (s || '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/[ًٌٍَُِّْـ]/g, '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

function botAnswer(qRaw) {
  const q = norm(qRaw);
  if (!q) return 'اكتب سؤالك وأنا أجاوب.';
  if (/منيو|اكل|أكل|عندكم|عندكو/.test(q)) return 'عندنا: ' + CATS.map((c) => c.name).join(' · ') + '. اكتب اسم الأكلة أو القسم.';
  if (/عنوان|فين|مكان/.test(q)) return 'المطعم في <b>' + BIZ.address + '</b>.';
  if (/رقم|تليفون|واتس|كلم/.test(q)) return 'رقم المطعم والواتساب: <b dir="ltr">' + BIZ.phone + '</b>.';
  if (/توصيل|بتوصلوا|بتوصلو|دليفري|منطق/.test(q)) return 'بنوصل في أسيوط. لتأكيد منطقتك كلم المطعم على <b dir="ltr">' + BIZ.phone + '</b>.';
  if (/وقت|مده|كام دقيق/.test(q)) return 'وقت التوصيل مش محدد رسميًا في بياناتنا، فمش هخترع رقم. كلم المطعم: <b dir="ltr">' + BIZ.phone + '</b>.';
  if (/ساعات|مواعيد|فاتح|مفتوح/.test(q)) return 'ساعات العمل مش متأكدة عندنا — اتصل قبل ما تيجي: <b dir="ltr">' + BIZ.phone + '</b>.';
  if (/عرض|عروض|خصم/.test(q)) return 'مفيش عروض متأكدة مسجلة دلوقتي.';
  if (/ازاي.*اطلب|اوردر/.test(q)) return 'اختار الصنف، اضغط أضف للسلة، وبعدها «إتمام الطلب» واكتب اسمك ورقمك.';

  const hits = [];
  CATS.forEach((c) => c.items.forEach((it) => {
    const n = norm(it.name);
    if (n.indexOf(q) >= 0 || q.indexOf(n) >= 0) hits.push({ c, it });
  }));
  if (hits.length) return 'لقيتلك: ' + hits.slice(0, 4).map((h) => h.it.name + ' — <b>' + priceText(h.it) + '</b>').join(' · ');

  const cat = CATS.find((c) => norm(c.name).indexOf(q) >= 0 || q.indexOf(norm(c.name)) >= 0);
  if (cat) return 'قسم <b>' + cat.name + '</b>: ' + cat.items.slice(0, 6).map((i) => i.name + ' — ' + priceText(i)).join(' · ');

  return 'مش لاقي المعلومة دي عندي. اسألني عن الأصناف أو الأسعار أو العنوان، أو كلم المطعم على <b dir="ltr">' + BIZ.phone + '</b>.';
}

function botSay(text, who) {
  const b = $('#botBody');
  const m = el('div', 'msg ' + (who === 'bot' ? 'from-bot' : 'from-me'));
  m.innerHTML = text;
  b.appendChild(m);
  b.scrollTop = b.scrollHeight;
}

/* ===== التابات والنوافذ ===== */
const VIEWS = { home: '#view-home', menu: '#view-menu', orders: '#view-orders', offers: '#view-offers', account: '#view-account' };

function goTab(name) {
  Object.keys(VIEWS).forEach((k) => { $(VIEWS[k]).hidden = k !== name; });
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.tab === name));
  window.scrollTo({ top: 0 });
  const ap = document.querySelector('.app'); if (ap) ap.scrollTop = 0;
  if (name === 'orders') renderMyOrders();
  if (name === 'account' && !window.__mapReady) initMap('map');
}

function showSheet(sel) { $('#scrim').hidden = false; $(sel).hidden = false; }
function hideSheet(sel) {
  $(sel).hidden = true;
  if (['#itemSheet', '#cartSheet', '#checkoutSheet', '#doneSheet'].every((s) => $(s).hidden)) $('#scrim').hidden = true;
}
function openCart() { renderCart(); showSheet('#cartSheet'); }

/* ===== الخريطة ===== */
function initMap(id) {
  if (!window.L) return;
  const node = document.getElementById(id || 'map');
  if (!node || node.__inited) return;
  const lat = 27.1970622, lon = 31.1760646;
  const map = L.map(node, { scrollWheelZoom: false, attributionControl: false }).setView([lat, lon], 17);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(map);
  const pin = L.divIcon({
    className: 'pin-wrap',
    html: '<svg width="34" height="44" viewBox="0 0 34 44"><path d="M17 43C17 43 32 26.6 32 16A15 15 0 1 0 2 16c0 10.6 15 27 15 27z" fill="#C9A227" stroke="#0C0A08" stroke-width="2"/><circle cx="17" cy="16" r="5.6" fill="#0C0A08"/></svg>',
    iconSize: [34, 44], iconAnchor: [17, 43], popupAnchor: [0, -40]
  });
  L.marker([lat, lon], { icon: pin }).addTo(map).bindPopup('الشام — شارع الأزهر، أمام أبراج القضاة');
  node.__inited = true;
  if (id === 'map2') window.__trackMap = map;
  if (id === 'map') window.__mapReady = true;
  setTimeout(() => map.invalidateSize(), 200);
}

/* ===== الأحداث ===== */
function bind() {
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => goTab(t.dataset.tab)));
  document.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => goTab(b.dataset.go)));

  $('#cartBtn').addEventListener('click', openCart);
  $('#bellBtn').addEventListener('click', () => { renderNotifs(); showSheet('#notifSheet'); });
  $('#notifClose').addEventListener('click', () => hideSheet('#notifSheet'));
  $('#cartClose').addEventListener('click', () => hideSheet('#cartSheet'));
  $('#itemClose').addEventListener('click', () => hideSheet('#itemSheet'));
  $('#coClose').addEventListener('click', () => hideSheet('#checkoutSheet'));
  $('#scrim').addEventListener('click', () => {
    ['#itemSheet', '#cartSheet', '#checkoutSheet', '#doneSheet'].forEach((s) => hideSheet(s));
  });

  $('#qMinus').addEventListener('click', () => { if (currentQty > 1) { currentQty--; $('#qVal').textContent = arNum(currentQty); updateItemTotal(); } });
  $('#qPlus').addEventListener('click', () => { currentQty++; $('#qVal').textContent = arNum(currentQty); updateItemTotal(); });
  $('#itemAdd').addEventListener('click', addCurrentToCart);

  $('#goCheckout').addEventListener('click', () => {
    if (!cart.length) return;
    renderProfile();
    hideSheet('#cartSheet');
    showSheet('#checkoutSheet');
  });
  $('#submitBtn').addEventListener('click', submitOrder);
  $('#orderForm').addEventListener('submit', submitOrder);
  document.querySelectorAll('input[name="otype"]').forEach((r) => r.addEventListener('change', () => {
    $('#addrField').hidden = orderType() !== 'delivery';
  }));

  $('#doneClose').addEventListener('click', () => hideSheet('#doneSheet'));
  $('#doneTrack').addEventListener('click', () => { hideSheet('#doneSheet'); goTab('orders'); trackOrder(); });
  $('#trackGo').addEventListener('click', trackOrder);

  $('#q').addEventListener('input', (e) => {
    const v = e.target.value.trim();
    if (v) { goTab('menu'); $('#q2').value = v; selectCat('all'); }
  });
  $('#q2').addEventListener('input', (e) => renderMenuBody(currentChip(), e.target.value.trim()));

  $('#bellBtn').addEventListener('click', () => {
    goTab('orders');
    const last = localStorage.getItem('alsham_last_order');
    if (last) { $('#trackNum').value = last; trackOrder(); }
  });
  $('#locBtn').addEventListener('click', () => goTab('account'));

  $('#botBtn').addEventListener('click', () => {
    const p = $('#botPanel');
    p.hidden = !p.hidden;
    document.body.classList.toggle('bot-open', !p.hidden);
    if (!p.hidden && !$('#botBody').children.length) botSay(BOT_INTRO, 'bot');
  });
  $('#botClose').addEventListener('click', () => { $('#botPanel').hidden = true; document.body.classList.remove('bot-open'); });
  $('#botForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('#botInput').value.trim();
    if (!v) return;
    botSay(v.replace(/[<>]/g, ''), 'me');
    $('#botInput').value = '';
    setTimeout(() => botSay(botAnswer(v), 'bot'), 200);
  });
}

function currentChip() {
  const on = document.querySelector('#chips .chip.on');
  return on ? on.dataset.cat : 'all';
}

/* ===== بيانات العميل ===== */
const PROFILE_KEY = 'alsham_profile';
let suPhotoData = '';

function getProfile() {
  try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || 'null'); } catch (e) { return null; }
}

function renderProfile() {
  const p = getProfile();
  const av = $('#meAvatar');
  if (!av) return;
  av.innerHTML = '';
  if (p && p.photo) { const im = new Image(); im.src = p.photo; im.alt = ''; av.appendChild(im); }
  else if (p && p.name) av.textContent = p.name.trim().charAt(0);
  $('#meName').textContent = (p && p.name) ? p.name : 'بياناتك';
  $('#mePhone').textContent = (p && p.phone) ? p.phone : 'اضغط «تعديل بياناتي»';
  if (p) {
    if (!$('#fName').value) $('#fName').value = p.name || '';
    if (!$('#fPhone').value) $('#fPhone').value = p.phone || '';
  }
}

function openSignup(edit) {
  const p = getProfile() || {};
  suPhotoData = p.photo || '';
  $('#suName').value = p.name || '';
  $('#suPhone').value = p.phone || '';
  $('#suErr').hidden = true;
  $('#suClose').hidden = !edit;
  const img = $('#suPhoto'), ph = $('#suPhotoPh');
  if (suPhotoData) { img.src = suPhotoData; img.hidden = false; ph.hidden = true; }
  else { img.hidden = true; ph.hidden = false; }
  $('#signup').hidden = false;
}

function closeSignup() { $('#signup').hidden = true; }

function bindSignup() {
  $('#suPhotoInput').addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    if (!f) return;
    const rd = new FileReader();
    rd.onload = () => {
      const im = new Image();
      im.onload = () => {
        const max = 260;
        const sc = Math.min(1, max / Math.max(im.width, im.height));
        const cv = document.createElement('canvas');
        cv.width = Math.round(im.width * sc);
        cv.height = Math.round(im.height * sc);
        cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
        suPhotoData = cv.toDataURL('image/jpeg', 0.82);
        $('#suPhoto').src = suPhotoData;
        $('#suPhoto').hidden = false;
        $('#suPhotoPh').hidden = true;
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(f);
  });
  $('#suSave').addEventListener('click', () => {
    const nm = $('#suName').value.trim();
    const ph = $('#suPhone').value.trim();
    const err = $('#suErr');
    if (nm.length < 2) { err.textContent = 'اكتب اسمك.'; err.hidden = false; return; }
    if (!/^01[0125][0-9]{8}$/.test(ph)) { err.textContent = 'رقم الموبايل لازم ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.'; err.hidden = false; return; }
    localStorage.setItem(PROFILE_KEY, JSON.stringify({ name: nm, phone: ph, photo: suPhotoData || '', saved: true }));
    err.hidden = true;
    closeSignup();
    renderProfile();
    $('#fName').value = nm;
    $('#fPhone').value = ph;
  });
  $('#suClose').addEventListener('click', closeSignup);
  $('#meEdit').addEventListener('click', () => openSignup(true));
}

document.addEventListener('DOMContentLoaded', () => {
  const sp = $('#splash');
  if (sp) setTimeout(() => { sp.classList.add('off'); setTimeout(() => sp.remove(), 500); }, 900);
  renderHome();
  renderMenu();
  renderCart();
  syncBadge();
  bind();
  renderMyOrders();
  bindSignup();
  renderProfile();
  if (!getProfile()) setTimeout(() => openSignup(false), 1100);
  const last = localStorage.getItem('alsham_last_order');
  if (last) $('#trackNum').value = orderNumText(last);
});
