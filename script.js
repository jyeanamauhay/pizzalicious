/* Pizzalicious: menu, pizza builder, cart, checkout and order tracking.
   Everything is kept in the browser with localStorage. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const peso = n => '₱' + n.toLocaleString('en-PH');
const safe = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const load = (k, d) => { try { return JSON.parse(localStorage.getItem('pz_' + k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem('pz_' + k, JSON.stringify(v)); } catch {} };

const menu = [
  { id: 'm3', name: 'Pepperoni Pizza', price: 300, top: 'Pepperoni, mozzarella, tomato sauce' },
  { id: 'm1', name: 'Garden Supreme Pizza', price: 450, veg: true, top: 'Tomato, mushroom, black olive, peppers' },
  { id: 'm2', name: 'Italian Tomato Pizza', price: 350, veg: true, top: 'Sliced tomato, mozzarella, herbs' },
  { id: 'm4', name: 'Broccoli Tomato Pizza', price: 500, top: 'Chicken, broccoli, tomato, red pepper' },
  { id: 'm5', name: 'Sicilian Pizza', price: 450, top: 'Salami, olives, cherry tomato, basil' },
  { id: 'm6', name: 'Margherita Pizza', price: 350, veg: true, top: 'Mozzarella, tomato sauce, basil' },
  { id: 'm7', name: 'Ham and Mushroom Pizza', price: 300, top: 'Ham, mushroom, mozzarella' },
  { id: 'm8', name: 'Meat Feast Pizza', price: 250, top: 'Pepperoni, ham, dill, mozzarella' },
  { id: 'm9', name: 'Hawaiian Pizza', price: 350, top: 'Ham, pineapple, mozzarella' }
];
const sizes = [['10 inch', 0], ['12 inch', 100], ['14 inch', 200]], crusts = [['Classic', 0], ['Thin', 0], ['Cheese-stuffed', 90]], extras = [['Extra cheese', 60], ['Mushroom', 40], ['Jalapeño', 35], ['Black olives', 40]];
const posts = [
  { i: 'blog1', t: 'How to reheat pizza so the crust stays crisp', b: ['Use a pan, not a microwave. Put the slice in a dry pan over medium heat for two minutes.', 'Add a few drops of water away from the slice, cover, and wait one more minute. The steam melts the cheese while the base stays crisp.'] },
  { i: 'blog2', t: 'Why slow dough tastes better', b: ['Dough that rests overnight in the fridge has time to build flavour. It also stretches without fighting back.', 'Take it out an hour before baking so it warms up and relaxes.'] },
  { i: 'blog3', t: 'Yes, pineapple belongs on pizza', b: ['Sweet fruit and salty ham work for the same reason salted caramel does.', 'Drain the pineapple well first. Wet fruit is what makes a soggy pizza.'] }
];
let cart = load('cart', []), love = load('love', []), filter = 'all', step = 'cart';
const item = id => menu.find(p => p.id === id);
const unit = l => item(l.id).price + sizes[l.size][1] + crusts[l.crust][1] + l.extras.reduce((s, e) => s + extras[e][1], 0);
cart = cart.filter(l => item(l.id));

function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 2400); }

/* Hero */
let h = 0, turn = 0;
function hero(d) {
  h = (h + d + menu.length) % menu.length; turn += d * 120; const p = menu[h], im = $('#spin');
  im.style.opacity = 0; im.style.transform = `rotate(${turn}deg)`;
  setTimeout(() => { im.src = `assets/${p.id}.webp`; im.alt = p.name; im.style.opacity = 1; }, 220);
  $('#heroName').textContent = p.name; $('#heroPrice').textContent = peso(p.price);
}
$('#next').onclick = () => hero(1); $('#prev').onclick = () => hero(-1); $('#heroAdd').onclick = () => build(menu[h].id);

/* Menu */
function grid() {
  const q = $('#q').value.trim().toLowerCase(), s = $('#sort').value;
  let l = menu.filter(p => (filter === 'all' || (filter === 'veg' && p.veg) || (filter === 'meat' && !p.veg) || (filter === 'love' && love.includes(p.id))) && (p.name + ' ' + p.top).toLowerCase().includes(q));
  if (s) l = [...l].sort((a, b) => s === 'low' ? a.price - b.price : b.price - a.price);
  $('#grid').innerHTML = l.map(p => `<article class="card"><button class="pie" data-build="${p.id}" aria-label="Customise ${p.name}"><img src="assets/${p.id}.webp" alt="" loading="lazy"></button>
    <button class="love" data-love="${p.id}" aria-pressed="${love.includes(p.id)}" aria-label="Save ${p.name}"><svg viewBox="0 0 24 24"><path d="M12 20S3.5 15 3.5 9A4.6 4.6 0 0 1 12 6.6 4.6 4.6 0 0 1 20.500 9C20.500 15 12 20 12 20z"/></svg></button>
    <h3>${p.name}</h3><p>${p.top}${p.veg ? ' <span class="veg">Vegetarian</span>' : ''}</p><div class="foot"><b>${peso(p.price)}</b><button class="add" data-build="${p.id}">Add</button></div></article>`).join('')
    || `<p class="none">${filter === 'love' && !q ? 'Nothing saved yet. Tap a heart to keep a pizza here.' : 'No pizza matches that. Try another topping.'}</p>`;
}
$('#q').oninput = $('#sort').onchange = grid;
$('#filters').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; filter = b.dataset.f; $$('[data-f]').forEach(x => x.setAttribute('aria-pressed', x === b)); grid(); };
$('#grid').onclick = e => {
  const b = e.target.closest('[data-build]'), l = e.target.closest('[data-love]');
  if (b) build(b.dataset.build);
  if (l) { const id = l.dataset.love; love = love.includes(id) ? love.filter(x => x !== id) : [...love, id]; save('love', love); grid(); $(`[data-love=${id}]`)?.focus(); }
};

/* Builder */
let cur;
function build(id) {
  cur = { id, size: 0, crust: 0, extras: [], qty: 1 }; const p = item(id), f = $('#bForm');
  const radio = (n, l) => l.map(([t, c], i) => `<label><input type="radio" name="${n}" value="${i}" ${i ? '' : 'checked'}><span>${t}${c ? ' +' + peso(c) : ''}</span></label>`).join('');
  $('#build img').src = `assets/${id}.webp`; $('#build img').alt = p.name;
  f.innerHTML = `<h3 id="bName">${p.name}</h3><p>${p.top}</p><fieldset><legend>Size</legend><div class="opts">${radio('size', sizes)}</div></fieldset><fieldset><legend>Crust</legend><div class="opts">${radio('crust', crusts)}</div></fieldset>
    <fieldset><legend>Extras</legend><div class="opts">${extras.map(([t, c], i) => `<label><input type="checkbox" name="extras" value="${i}"><span>${t} +${peso(c)}</span></label>`).join('')}</div></fieldset>
    <div class="buy"><div class="qty"><button type="button" data-q="-1" aria-label="One less">−</button><b>1</b><button type="button" data-q="1" aria-label="One more">+</button></div><button class="btn"></button></div>`;
  price(); $('#build').showModal();
}
function price() { const f = $('#bForm'); cur.size = +f.size.value; cur.crust = +f.crust.value; cur.extras = $$('[name=extras]:checked', f).map(c => +c.value); $('.qty b', f).textContent = cur.qty; $('.btn', f).textContent = `Add for ${peso(unit(cur) * cur.qty)}`; $('#build img').style.transform = `scale(${.86 + cur.size * .1}) rotate(${cur.size * 20}deg)`; }
$('#bForm').onchange = price;
$('#bForm').onclick = e => { const b = e.target.closest('[data-q]'); if (b) { cur.qty = Math.min(20, Math.max(1, cur.qty + +b.dataset.q)); price(); } };
$('#bForm').onsubmit = () => {
  const key = l => [l.id, l.size, l.crust, l.extras].join('|'), same = cart.find(l => key(l) === key(cur));
  same ? same.qty = Math.min(20, same.qty + cur.qty) : cart.push(cur);
  sync(); toast(item(cur.id).name + ' added to cart'); const c = $('#cartBtn'); c.classList.remove('hop'); void c.offsetWidth; c.classList.add('hop');
};

/* Cart, checkout, tracking */
const sub = () => cart.reduce((s, l) => s + unit(l) * l.qty, 0), fee = () => sub() >= 800 ? 0 : 60;
const desc = l => [sizes[l.size][0], crusts[l.crust][0] + ' crust', ...l.extras.map(e => extras[e][0])].join(', ');
function sync() { save('cart', cart); $('#count').textContent = cart.reduce((s, l) => s + l.qty, 0); }
const totals = () => `<div class="sum"><div><span>Subtotal</span><span>${peso(sub())}</span></div><div><span>Delivery</span><span>${fee() ? peso(fee()) : 'Free'}</span></div><div class="t"><span>Total</span><span>${peso(sub() + fee())}</span></div></div>`;
const steps = ['Order received', 'In the oven', 'Out for delivery', 'Delivered'];
function view() {
  const b = $('#cBody'), o = load('order', null);
  if (step === 'track' && o) {
    const s = Math.min(3, Math.floor((Date.now() - o.at) / 12000));
    b.innerHTML = `<h3 id="cTitle">${s === 3 ? 'Enjoy, ' + safe(o.name) : 'On it, ' + safe(o.name)}</h3><p>Order ${o.no}, ${peso(o.total)}, paying with ${safe(o.pay)}.</p><ol class="track">${steps.map((t, i) => `<li class="${i <= s ? 'on' : ''}">${t}</li>`).join('')}</ol><p>This is a sped-up demo. No pizza is being made.</p><button class="btn full" data-go="menu">Back to menu</button>`;
    clearTimeout(view.t); if (s < 3) view.t = setTimeout(() => $('#cart').open && step === 'track' && view(), 1500); return;
  }
  if (step === 'pay' && cart.length) {
    b.innerHTML = `<h3 id="cTitle">Delivery</h3><form id="pay" novalidate><label>Name<input name="name" autocomplete="name" required></label><label>Mobile number<input name="phone" type="tel" autocomplete="tel" placeholder="09XX XXX XXXX" required></label><label>Address<textarea name="address" rows="2" autocomplete="street-address" required></textarea></label><label>Pay on delivery with<select name="pay"><option>Cash</option><option>GCash</option><option>Maya</option></select></label>${totals()}<button class="btn full">Place order</button></form><button class="link" data-go="cart">Back to cart</button>`; return;
  }
  step = 'cart';
  b.innerHTML = `<h3 id="cTitle">Your cart</h3>` + (cart.length ? cart.map((l, i) => `<div class="line"><img src="assets/${l.id}.webp" alt=""><div><b>${item(l.id).name}</b><small>${desc(l)}</small><div class="qty"><button data-n="${i}" data-d="-1" aria-label="One less">−</button><b>${l.qty}</b><button data-n="${i}" data-d="1" aria-label="One more">+</button></div></div><div><b>${peso(unit(l) * l.qty)}</b><br><button class="rm" data-n="${i}" data-d="0">Remove</button></div></div>`).join('') + totals() + (fee() ? `<p>Add ${peso(800 - sub())} more for free delivery.</p><br>` : '') + `<button class="btn full" data-go="pay">Check out</button>` : `<p>Nothing here yet. Pick a pizza and it will show up.</p><br><button class="btn full" data-go="menu">See the menu</button>`) + (o ? `<button class="link" data-go="track">View last order</button>` : '');
}
$('#cartBtn').onclick = () => { step = 'cart'; view(); $('#cart').showModal(); };
$('#cBody').onclick = e => {
  const g = e.target.closest('[data-go]'), n = e.target.closest('[data-n]');
  if (g) { if (g.dataset.go === 'menu') { $('#cart').close(); $('#menu').scrollIntoView(); } else { step = g.dataset.go; view(); } }
  if (n) { const i = +n.dataset.n, d = +n.dataset.d; d ? cart[i].qty = Math.min(20, cart[i].qty + d) : cart[i].qty = 0; cart = cart.filter(l => l.qty > 0); sync(); view(); }
};
function check(f) {
  $$('.err', f).forEach(e => e.remove()); let ok = true;
  $$('[required]', f).forEach(i => {
    const v = i.value.trim(); let m = '';
    if (!v) m = 'Please fill this in'; else if (i.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) m = 'Check the email address'; else if (i.type === 'tel' && !/^(09|\+?639)\d{9}$/.test(v.replace(/[\s-]/g, ''))) m = 'Use a number like 0917 123 4567';
    i.setAttribute('aria-invalid', !!m); if (m) { i.insertAdjacentHTML('afterend', `<span class="err">${m}</span>`); if (ok) i.focus(); ok = false; }
  }); return ok;
}
$('#cBody').addEventListener('submit', e => {
  e.preventDefault(); const f = e.target; if (!check(f)) return;
  save('order', { no: 'PZ' + String(Date.now()).slice(-5), name: f.elements.name.value.trim().split(' ')[0], pay: f.elements.pay.value, total: sub() + fee(), at: Date.now() });
  cart = []; sync(); step = 'track'; view();
});

/* Blog, contact, chrome */
$('#posts').innerHTML = posts.map((p, i) => `<button data-p="${i}"><span><img src="assets/${p.i}.webp" alt="" loading="lazy"></span><h3>${p.t}</h3></button>`).join('');
$('#posts').onclick = e => { const b = e.target.closest('[data-p]'); if (!b) return; const p = posts[b.dataset.p]; $('#pBody').innerHTML = `<img src="assets/${p.i}.webp" alt=""><article><h3>${p.t}</h3>${p.b.map(x => `<p>${x}</p>`).join('')}</article>`; $('#post').showModal(); };
$('#msg').onsubmit = e => { e.preventDefault(); const f = e.target; $('.note', f).textContent = ''; if (!check(f)) return; f.reset(); $('.note', f).textContent = 'Thanks! This is a demo, so your message was not sent anywhere.'; };
$$('dialog').forEach(d => d.onclick = e => (e.target === d || e.target.closest('[data-x]')) && d.close());
const nav = $('#nav'), tog = o => { nav.classList.toggle('open', o); $('#burger').setAttribute('aria-expanded', o); };
$('#burger').onclick = () => tog(!nav.classList.contains('open')); nav.onclick = () => tog(false);
grid(); sync();
