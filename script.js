// ===== Data (no database: arrays saved in localStorage) =====
const DAY = 864e5, KEY = "auctionhouse";
const money = n => "₹" + Number(n).toLocaleString("en-IN");
const esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");

function seed() {
  const rows = [
    ["Monsoon Over the Ghats, oil on canvas", "Art", "Classical Paintings", "🖼️", 85000, 3, true],
    ["Bronze Dancer Sculpture", "Art", "Sculptures", "🗿", 42000, 6, false],
    ["Chola-era Style Coin Set", "Antiques", "Ancient Coins", "🪙", 18000, 1, false],
    ["First Edition Poetry Volume", "Antiques", "Rare Books", "📚", 12000, 9, false],
    ["Vintage Rosewood Armchair", "Antiques", "Vintage Furniture", "🪑", 30000, 4, false],
    ["Diamond Solitaire Necklace", "Jewelry", "Diamond Jewelry", "💎", 240000, 2, true],
    ["1964 Chronograph Wristwatch", "Jewelry", "Luxury Watches", "⌚", 175000, 5, true],
    ["1957 Classic Roadster", "Automobiles", "Classic Cars", "🚗", 2200000, 12, true],
    ["Restored 1972 Motorcycle", "Automobiles", "Vintage Motorcycles", "🏍️", 160000, 7, false],
    ["Emerald Cocktail Ring", "Jewelry", "Gemstones", "💍", 56000, -1, false]
  ];
  return {
    auctions: rows.map(([title, category, sub, icon, price, days, premium], i) => ({
      id: i + 1, title, category, sub, icon, start: price, price, premium,
      end: Date.now() + days * DAY + i * 36e5, seller: "seller@demo.com",
      description: `${title}. Catalogued under ${sub}, inspected by our specialists and offered with a condition report.`
    })),
    bids: [{ item: 10, user: "demo@demo.com", amount: 56000, time: Date.now() - 2 * DAY }],
    users: [{ name: "Demo Bidder", email: "demo@demo.com", pass: hash("demo123"), watch: [], paid: [] }],
    mails: [], user: null
  };
}
function hash(s) { let h = 5381; for (const c of s) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h; } // demo only, not real security
let db;
try { db = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
db = db || seed();
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} };

// ===== Helpers =====
const $ = s => document.querySelector(s);
const me = () => db.users.find(u => u.email === db.user);
const item = id => db.auctions.find(a => a.id == id);
const bidsOf = id => db.bids.filter(b => b.item == id).sort((a, b) => b.amount - a.amount);
const step = p => p < 25000 ? 500 : p < 100000 ? 1000 : p < 500000 ? 5000 : 25000; // bid increment
const live = a => a.end > Date.now();
function left(end) {
  let s = Math.floor((end - Date.now()) / 1000);
  if (s <= 0) return "Auction closed";
  return `${Math.floor(s / 86400)}d ${Math.floor(s / 3600) % 24}h ${Math.floor(s / 60) % 60}m ${s % 60}s`;
}
function toast(t) {
  const el = $("#toast"); el.textContent = t; el.style.display = "block";
  clearTimeout(toast.t); toast.t = setTimeout(() => el.style.display = "none", 3500);
}
function mail(subject) { db.mails.unshift({ to: db.user, subject, time: Date.now() }); } // simulated email
const card = a => `<a class="card" href="#item/${a.id}"><div class="art">${a.icon}</div><div>
 ${a.premium ? '<span class="tag">Premium</span>' : ""}<h3>${esc(a.title)}</h3>
 <div class="price">${money(a.price)}</div><small data-end="${a.end}">${left(a.end)}</small></div></a>`;
const table = (head, rows) => rows.length ? `<div class="scroll"><table><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr>
 ${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join("")}</tr>`).join("")}</table></div>` : "<p>Nothing here yet. Browse the <a href='#auctions'><u>live auctions</u></a>.</p>";
const field = (name, label, type = "text", extra = "") => `<label>${label}<input name="${name}" type="${type}" required ${extra}></label>`;
const link = a => `<a href="#item/${a.id}">${esc(a.title)}</a>`;

// ===== Pages =====
const pages = {
  home() {
    const open = db.auctions.filter(live), top = open.find(a => a.premium) || open[0];
    return `<section class="hero"><div><h1>Rare things, sold in the open.</h1>
    <p>Bid on art, antiques, jewellery and classic automobiles. Every bid is visible and every lot has a closing time.</p>
    <a class="btn" href="#auctions">Browse auctions</a></div>${top ? card(top) : ""}</section>
    <section><h2>Featured auctions</h2><div class="grid">${open.slice(0, 4).map(card).join("")}</div></section>
    <section class="soft"><h2>Categories</h2><div class="grid">${[["Art", "🖼️"], ["Antiques", "🏺"], ["Jewelry", "💎"], ["Automobiles", "🚗"]]
      .map(([c, i]) => `<a href="#auctions/${c}"><h3>${i} ${c}</h3></a>`).join("")}</div></section>
    <section><h2>Auction calendar</h2>${table(["Closes", "Lot"], [...open].sort((a, b) => a.end - b.end).slice(0, 5).map(a => [new Date(a.end).toDateString(), link(a)]))}
    <h2>What bidders say</h2><div class="grid"><p>“The bid history made it easy to decide my limit.” <br>Sample collector, Chennai</p>
    <p>“Listing my chair took two minutes.” <br>Sample seller, Coimbatore</p></div></section>`;
  },
  auctions(cat = "") {
    return `<section><h2>All auctions</h2><div class="filters" id="filters">
    <input id="q" placeholder="Search lots"><select id="cat"><option value="">All categories</option>${["Art", "Antiques", "Jewelry", "Automobiles"]
      .map(c => `<option ${c === cat ? "selected" : ""}>${c}</option>`).join("")}</select>
    <input id="max" type="number" min="0" placeholder="Maximum price">
    <select id="sort"><option value="soon">Ending soon</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select>
    <select id="prem"><option value="">All lots</option><option value="1">Premium only</option></select></div>
    <div class="grid" id="list"></div></section>`;
  },
  item(id) {
    const a = item(id); if (!a) return pages.home();
    const next = a.price + (bidsOf(a.id).length ? step(a.price) : 0), watching = me()?.watch.includes(a.id);
    return `<section class="split"><div><div class="art" id="main">${a.icon}</div>
    <div class="thumbs">${[0, 1, 2].map(v => `<div class="art v${v}" data-view="${v}">${a.icon}</div>`).join("")}</div></div>
    <div><h2>${esc(a.title)}</h2><p>${esc(a.description)}</p><p><small>${a.category} / ${esc(a.sub)}</small></p>
    <p>Current bid</p><div class="price">${money(a.price)}</div><p data-end="${a.end}">${left(a.end)}</p>
    ${live(a) ? `<form id="bid" data-id="${a.id}">${field("amount", `Your bid (minimum ${money(next)})`, "number", `min="${next}" value="${next}"`)}
    <small>Increment: ${money(step(a.price))}. With 10% buyer's premium you would pay <b id="total">${money(Math.round(next * 1.1))}</b>.</small>
    <button class="btn">Place bid</button></form>` : ""}
    <p><button class="btn alt" data-watch="${a.id}">${watching ? "Remove from watchlist" : "Add to watchlist"}</button></p></div></section>
    <section><h2>Bid history</h2>${table(["Bidder", "Amount", "Time"], bidsOf(a.id).map(b =>
      [esc(db.users.find(u => u.email === b.user)?.name || "Bidder"), money(b.amount), new Date(b.time).toLocaleString()]))}</section>`;
  },
  register() {
    const code = Math.floor(1000 + Math.random() * 9000);
    return `<section><h2>Register to bid</h2><form id="reg" data-code="${code}">${field("name", "Full name")}${field("email", "Email", "email")}
    ${field("phone", "Phone (10 digits)", "tel", 'pattern="[0-9]{10}"')}${field("pass", "Password (6 or more characters)", "password", 'minlength="6"')}
    <p>Verification code (simulated): <b>${code}</b></p>${field("code", "Type the code")}
    <label><input type="checkbox" required style="width:auto"> I accept the bidding terms</label><button class="btn">Create account</button></form></section>`;
  },
  login() {
    if (me()) return `<section><h2>Signed in as ${esc(me().name)}</h2><button class="btn" data-logout>Log out</button></section>`;
    return `<section><h2>Log in</h2><form id="log">${field("email", "Email", "email")}${field("pass", "Password", "password")}
    <button class="btn">Log in</button><small>Demo account: demo@demo.com / demo123</small><a href="#register"><u>Create an account</u></a></form></section>`;
  },
  dashboard() {
    const u = me(); if (!u) return pages.login();
    const mine = [...new Set(db.bids.filter(b => b.user === u.email).map(b => b.item))].map(item);
    const won = mine.filter(a => !live(a) && bidsOf(a.id)[0].user === u.email);
    return `<section><h2>Bidder dashboard: ${esc(u.name)}</h2><h3>My bids</h3>
    ${table(["Lot", "Current", "Status"], mine.map(a => [link(a), money(a.price), bidsOf(a.id)[0].user === u.email ? (live(a) ? "Winning" : "Won") : (live(a) ? "Outbid" : "Lost")]))}
    <h3>Watchlist</h3>${table(["Lot", "Current", "Time left"], u.watch.map(item).map(a => [link(a), money(a.price), `<span data-end="${a.end}">${left(a.end)}</span>`]))}
    <h3>Won items</h3>${table(["Lot", "Total with premium", "Payment"], won.map(a => [link(a), money(Math.round(a.price * 1.1)),
      u.paid.some(p => p.id === a.id) ? "Paid" : `<button class="btn" data-pay="${a.id}">Pay (simulated)</button>`]))}
    <h3>Payment history</h3>${table(["Lot", "Amount", "Date"], u.paid.map(p => [link(item(p.id)), money(p.amount), new Date(p.time).toLocaleDateString()]))}
    <h3>Email notifications (simulated)</h3>${table(["Subject", "Time"], db.mails.filter(m => m.to === u.email).map(m => [esc(m.subject), new Date(m.time).toLocaleString()]))}</section>`;
  },
  seller() {
    const u = me(); if (!u) return pages.login();
    const mine = db.auctions.filter(a => a.seller === u.email), sold = mine.filter(a => !live(a) && bidsOf(a.id).length);
    return `<section><h2>Seller dashboard</h2><p>${mine.length} listings, ${sold.length} sold, sales ${money(sold.reduce((s, a) => s + a.price, 0))}</p>
    ${table(["Lot", "Price", "Bids", "Action"], mine.map(a => [link(a), money(a.price), bidsOf(a.id).length,
      bidsOf(a.id).length ? "Locked (has bids)" : `<button class="btn alt" data-del="${a.id}">Delete</button>`]))}
    <h3>List an item</h3><form id="sell">${field("title", "Title")}<label>Category<select name="category"><option>Art</option><option>Antiques</option><option>Jewelry</option><option>Automobiles</option></select></label>
    <label>Description<textarea name="description" required></textarea></label>${field("start", "Starting price (₹)", "number", 'min="100"')}
    ${field("days", "Duration in days", "number", 'min="1" max="30" value="7"')}<button class="btn">Publish listing</button></form></section>`;
  },
  about: () => `<section><h2>About AuctionHouse</h2><p>AuctionHouse is a fictional house built for this project, imagined as a Chennai saleroom for collectors of art and heritage objects.</p></section>
    <section class="soft"><div class="grid"><div><h3>Our values</h3><p>Clear provenance, open bidding and honest condition reports.</p></div>
    <div><h3>Our team</h3><p>An auctioneer, an art specialist, a gemmologist and a client services lead.</p></div>
    <div><h3>Expertise</h3><p>Paintings, coins, books, jewellery, watches and classic vehicles.</p></div></div></section>`,
  contact: () => `<section class="split"><div><h2>Contact us</h2><p>12 Sample Street, Chennai<br>+91 00000 00000<br>hello@auctionhouse.example</p></div>
    <form id="ask">${field("name", "Name")}${field("email", "Email", "email")}<label>Message<textarea name="msg" required></textarea></label><button class="btn">Send inquiry</button></form></section>`,
  blog: () => `<section><h2>Auction news</h2><div class="grid">${[
    ["How to set a bidding limit", "Decide your top price before the final hour, and include the buyer's premium in it."],
    ["Featured: the 1957 roadster", "Our headline automobile lot. Ask for the condition report before you bid."],
    ["Market insight: provenance", "Receipts and ownership records often matter as much as the object itself."]
  ].map(([t, p]) => `<article class="card"><div><h3>${t}</h3><p>${p}</p></div></article>`).join("")}</div></section>`
};

// ===== Router =====
function render() {
  const [page, arg] = location.hash.slice(1).split("/");
  $("#app").innerHTML = (pages[page] || pages.home)(arg);
  $("#account").textContent = me() ? "My account" : "Log in";
  $("#menu").classList.remove("open");
  if ($("#list")) filter();
}
function filter() {
  const q = $("#q").value.toLowerCase(), cat = $("#cat").value, max = +$("#max").value, sort = $("#sort").value;
  const list = db.auctions.filter(a => live(a) && a.title.toLowerCase().includes(q) && (!cat || a.category === cat)
    && (!max || a.price <= max) && (!$("#prem").value || a.premium))
    .sort((a, b) => sort === "low" ? a.price - b.price : sort === "high" ? b.price - a.price : a.end - b.end);
  $("#list").innerHTML = list.map(card).join("") || "<p>No lots match. Clear a filter to see more.</p>";
}

// ===== Events =====
document.addEventListener("input", e => {
  if (e.target.closest("#filters")) filter();
  if (e.target.name === "amount") $("#total").textContent = money(Math.round(e.target.value * 1.1));
});
document.addEventListener("click", e => {
  const t = e.target.closest("button,[data-view]"); if (!t) return;
  const d = t.dataset;
  if (t.id === "burger") return $("#menu").classList.toggle("open");
  if (t.id === "theme") return document.body.classList.toggle("dark");
  if (d.view) return $("#main").className = "art v" + d.view;
  if (!(d.watch || d.pay || d.del || "logout" in d)) return;
  if ("logout" in d) db.user = null;
  else if (!me()) { location.hash = "login"; return; }
  else if (d.watch) { const w = me().watch, i = w.indexOf(+d.watch); i < 0 ? w.push(+d.watch) : w.splice(i, 1); }
  else if (d.pay) { const a = item(d.pay); me().paid.push({ id: a.id, amount: Math.round(a.price * 1.1), time: Date.now() }); mail("Payment received: " + a.title); }
  else if (d.del) {
    db.auctions = db.auctions.filter(a => a.id != d.del);
    db.users.forEach(u => u.watch = u.watch.filter(i => i != d.del));
  }
  save(); render();
});
document.addEventListener("submit", e => {
  e.preventDefault();
  const form = e.target, f = Object.fromEntries(new FormData(form));
  if (form.id === "reg") {
    if (f.code !== form.dataset.code) return toast("The verification code does not match.");
    f.email = f.email.toLowerCase();
    if (db.users.some(u => u.email === f.email)) return toast("That email is already registered. Log in instead.");
    db.users.push({ name: f.name, email: f.email, pass: hash(f.pass), watch: [], paid: [] });
    db.user = f.email; mail("Welcome to AuctionHouse"); location.hash = "dashboard"; toast("Account created");
  } else if (form.id === "log") {
    const u = db.users.find(u => u.email === f.email.toLowerCase() && u.pass === hash(f.pass));
    if (!u) return toast("Email or password is incorrect.");
    db.user = u.email; location.hash = "dashboard";
  } else if (form.id === "bid") {
    if (!me()) { location.hash = "login"; return toast("Log in to place a bid."); }
    const a = item(form.dataset.id), amount = +f.amount, min = a.price + (bidsOf(a.id).length ? step(a.price) : 0);
    if (!live(a)) return toast("This auction has closed.");
    if (a.seller === db.user) return toast("You cannot bid on your own listing.");
    if (amount < min) return toast("Bid at least " + money(min));
    a.price = amount; db.bids.push({ item: a.id, user: db.user, amount, time: Date.now() });
    mail(`Bid of ${money(amount)} placed on ${a.title}`); toast("Bid placed");
  } else if (form.id === "sell") {
    db.auctions.push({ id: Date.now(), title: f.title, category: f.category, sub: "Seller listing", icon: "🏷️", premium: false,
      start: +f.start, price: +f.start, end: Date.now() + f.days * DAY, seller: db.user, description: f.description });
    toast("Listing published");
  } else { form.reset(); return toast("Inquiry sent (simulated)"); }
  save(); render();
});
setInterval(() => document.querySelectorAll("[data-end]").forEach(el => el.textContent = left(+el.dataset.end)), 1000);
window.addEventListener("hashchange", () => { render(); scrollTo(0, 0); });
render();
