const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); }

// Yetkazib berish narxi bot tomonidan ?d=10000 sifatida uzatiladi
const params = new URLSearchParams(location.search);
const DELIVERY = parseInt(params.get("d")) || 10000;

const CATEGORIES = [
  { id: "all", name: "🔥 Barchasi" },
  { id: "lavash", name: "🌯 Lavash" },
  { id: "burger", name: "🍔 Burger" },
  { id: "hotdog", name: "🌭 Hot-dog" },
  { id: "snack", name: "🍟 Sneklar" },
  { id: "drink", name: "🥤 Ichimliklar" },
];

// ID lar backend/config.py dagi MENU bilan bir xil bo'lishi shart!
const PRODUCTS = [
  { id: "lav1", cat: "lavash", emoji: "🌯", name: "Klassik lavash", desc: "Tovuq go'shti, salat, pomidor, sous", price: 28000 },
  { id: "lav2", cat: "lavash", emoji: "🌯", name: "Pishloqli lavash", desc: "Tovuq, mozzarella, bodring, sous", price: 32000 },
  { id: "lav3", cat: "lavash", emoji: "🌶️", name: "Achchiq lavash", desc: "Tovuq, jalapeno, achchiq sous", price: 30000 },
  { id: "lav4", cat: "lavash", emoji: "🥙", name: "Mini lavash", desc: "Kichik porsiya, tovuq, salat", price: 22000 },
  { id: "bur1", cat: "burger", emoji: "🍔", name: "Gamburger", desc: "Mol go'shti kotleti, salat, sous", price: 25000 },
  { id: "bur2", cat: "burger", emoji: "🍔", name: "Chizburger", desc: "Kotlet, cheddar pishlog'i, bodring", price: 28000 },
  { id: "bur3", cat: "burger", emoji: "🥩", name: "Double burger", desc: "Ikki kotlet, ikki qavat pishloq", price: 38000 },
  { id: "bur4", cat: "burger", emoji: "🍗", name: "Chicken burger", desc: "Qarsildoq tovuq filesi, salat", price: 27000 },
  { id: "hd1", cat: "hotdog", emoji: "🌭", name: "Klassik hot-dog", desc: "Sosiska, ketchup, xardal", price: 15000 },
  { id: "hd2", cat: "hotdog", emoji: "🌭", name: "Pishloqli hot-dog", desc: "Sosiska, erigan pishloq, piyoz", price: 18000 },
  { id: "hd3", cat: "hotdog", emoji: "🌭", name: "Jumbo hot-dog", desc: "Katta sosiska, ikki xil sous", price: 22000 },
  { id: "sn1", cat: "snack", emoji: "🍟", name: "Kartoshka fri", desc: "Qarsildoq kartoshka, tuz", price: 14000 },
  { id: "sn2", cat: "snack", emoji: "🥔", name: "Rustik kartoshka", desc: "Dolchinli bo'laklar, sous", price: 16000 },
  { id: "sn3", cat: "snack", emoji: "🍗", name: "Naggets (6 dona)", desc: "Tovuq naggetslari, sous", price: 20000 },
  { id: "sn4", cat: "snack", emoji: "🧀", name: "Cheese sticks", desc: "Qovurilgan pishloq tayoqchalari", price: 22000 },
  { id: "dr1", cat: "drink", emoji: "🥤", name: "Coca-Cola 0.5L", desc: "Sovuq gazli ichimlik", price: 8000 },
  { id: "dr2", cat: "drink", emoji: "🧃", name: "Fanta 0.5L", desc: "Apelsinli gazli ichimlik", price: 8000 },
  { id: "dr3", cat: "drink", emoji: "🥤", name: "Pepsi 0.5L", desc: "Sovuq gazli ichimlik", price: 8000 },
  { id: "dr4", cat: "drink", emoji: "💧", name: "Suv 0.5L", desc: "Gazsiz ichimlik suvi", price: 4000 },
  { id: "dr5", cat: "drink", emoji: "🍋", name: "Limonli choy", desc: "Muzdek choy, limon", price: 10000 },
];

const cart = {}; // id -> qty
let activeCat = "all";
let query = "";

const $ = (id) => document.getElementById(id);
const money = (n) => n.toLocaleString("ru-RU").replace(/ /g, " ") + " so'm";
const byId = (id) => PRODUCTS.find((p) => p.id === id);
const subtotal = () => Object.entries(cart).reduce((s, [id, q]) => s + byId(id).price * q, 0);
const count = () => Object.values(cart).reduce((s, q) => s + q, 0);

function change(id, d) {
  const q = (cart[id] || 0) + d;
  if (q <= 0) delete cart[id]; else cart[id] = Math.min(q, 50);
  tg?.HapticFeedback?.selectionChanged();
  render();
}

function renderCategories() {
  $("categories").innerHTML = CATEGORIES.map(
    (c) => `<button class="cat ${c.id === activeCat ? "active" : ""}" data-cat="${c.id}">${c.name}</button>`
  ).join("");
}

function qtyControl(id, cls = "") {
  const q = cart[id] || 0;
  if (!q) return `<button class="add-btn" data-add="${id}">+ Qo'shish</button>`;
  return `<div class="qty ${cls}">
    <button class="minus" data-minus="${id}">−</button><span>${q}</span><button data-add="${id}">+</button>
  </div>`;
}

function renderProducts() {
  const q = query.trim().toLowerCase();
  const list = PRODUCTS.filter(
    (p) => (activeCat === "all" || p.cat === activeCat) &&
           (!q || p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q))
  );
  $("products").innerHTML = list.length
    ? list.map((p) => `
      <div class="card">
        <div class="pic">${p.emoji}</div>
        <div class="info">
          <div class="name">${p.name}</div>
          <div class="desc">${p.desc}</div>
          <div class="price">${money(p.price)}</div>
          ${qtyControl(p.id)}
        </div>
      </div>`).join("")
    : `<div class="empty">😕 Hech narsa topilmadi</div>`;
}

function renderCart() {
  const ids = Object.keys(cart);
  const box = $("cart-items");
  if (!ids.length) {
    box.innerHTML = `<div class="cart-empty">Savatcha hozircha bo'sh 🛒</div>`;
    $("cart-summary").innerHTML = "";
    $("order-btn").disabled = true;
    return;
  }
  box.innerHTML = ids.map((id) => {
    const p = byId(id);
    return `<div class="cart-item">
      <div class="ci-name">${p.emoji} ${p.name}<small>${money(p.price)} × ${cart[id]} = ${money(p.price * cart[id])}</small></div>
      ${qtyControl(id)}
    </div>`;
  }).join("");
  const sub = subtotal();
  $("cart-summary").innerHTML = `
    <div class="row"><span>Taomlar</span><span>${money(sub)}</span></div>
    <div class="row"><span>🚚 Yetkazib berish</span><span>${money(DELIVERY)}</span></div>
    <div class="row total"><span>Jami</span><span>${money(sub + DELIVERY)}</span></div>`;
  $("order-btn").disabled = false;
}

function render() {
  renderProducts();
  renderCart();
  const sub = subtotal();
  $("cart-btn").textContent = `🛒 Savatcha (${money(count() ? sub + DELIVERY : 0)})`;
}

function submitOrder() {
  if (!count()) return;
  const items = Object.entries(cart).map(([id, qty]) => {
    const p = byId(id);
    return { id, name: p.name, price: p.price, qty };
  });
  const payload = { items, delivery: DELIVERY, total: subtotal() + DELIVERY };
  if (tg) {
    tg.sendData(JSON.stringify(payload));
  } else {
    alert("Telegram tashqarisida test rejimi:\n" + JSON.stringify(payload, null, 2));
  }
}

document.addEventListener("click", (e) => {
  const t = e.target.closest("button");
  if (!t) return;
  if (t.dataset.add) change(t.dataset.add, 1);
  else if (t.dataset.minus) change(t.dataset.minus, -1);
  else if (t.dataset.cat) { activeCat = t.dataset.cat; renderCategories(); renderProducts(); }
});
$("search").addEventListener("input", (e) => { query = e.target.value; renderProducts(); });
$("cart-btn").addEventListener("click", () => $("overlay").classList.remove("hidden"));
$("close-cart").addEventListener("click", () => $("overlay").classList.add("hidden"));
$("overlay").addEventListener("click", (e) => { if (e.target.id === "overlay") $("overlay").classList.add("hidden"); });
$("order-btn").addEventListener("click", submitOrder);

renderCategories();
render();
