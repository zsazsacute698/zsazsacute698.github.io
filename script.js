// ====== Utilities ======
const rupiah = n => n.toLocaleString("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));
function toast(msg) { const el = $("#toast"); el.textContent = msg; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 1600); }

// ====== Theme ======
const themeToggle = $("#themeToggle"); const root = document.documentElement;
function loadTheme(){ const saved = localStorage.getItem("theme"); if(saved==="dark") root.classList.add("dark"); }
themeToggle?.addEventListener("click",()=>{ root.classList.toggle("dark"); localStorage.setItem("theme", root.classList.contains("dark")?"dark":"light"); });
loadTheme();

// ====== Nav mobile ======
$("#menuBtn")?.addEventListener("click", () => $("#navLinks").classList.toggle("open"));

// ====== Slider ======
let slideIndex = 0; const slidesEl = $("#slides"); const dotsEl = $("#dots");
function buildDots(){ const c = slidesEl.children.length; dotsEl.innerHTML=""; for(let i=0;i<c;i++){ const b=document.createElement("button"); b.setAttribute("role","tab"); b.addEventListener("click",()=>goSlide(i)); if(i===slideIndex) b.classList.add("active"); dotsEl.appendChild(b);} }
function goSlide(i){ slideIndex = (i + slidesEl.children.length) % slidesEl.children.length; slidesEl.style.transform = `translateX(-${slideIndex*100}%)`; buildDots(); }
$("#prevSlide")?.addEventListener("click",()=>goSlide(slideIndex-1));
$("#nextSlide")?.addEventListener("click",()=>goSlide(slideIndex+1));
buildDots(); setInterval(()=>goSlide(slideIndex+1), 5000);

// ====== Products render ======
const listEl = $(".products");
function badgeSpan(b){
  if(!b) return "";
  const map = { "best-seller":"Best Seller", "new":"New", "limited":"Limited" };
  return `<span class="badge product ${b}">${map[b]||b}</span>`;
}
function cardTemplate(p){
  return `<article class="card" data-animate data-id="${p.id}" data-cat="${p.cat}">
    ${badgeSpan(p.badge)}
    <img src="${p.img}" alt="${p.name}" loading="lazy" />
    <div class="info">
      <h3>${p.name}</h3>
      <div class="meta"><span class="rate">${"★".repeat(5).split("").map(_=>`<i aria-hidden="true"></i>`).join("")}</span> <span>${p.rating}</span></div>
      <p class="tiny dim">${p.desc}</p>
      <div class="between"><span class="price">${rupiah(p.price)}</span><span class="tiny dim">${p.cat}</span></div>
    </div>
    <div class="actions">
      <div class="qty">
        <button class="btn" data-qty="-1" aria-label="Kurangi">−</button>
        <input class="qinp" type="number" min="1" value="1" aria-label="Jumlah" />
        <button class="btn" data-qty="1" aria-label="Tambah">+</button>
      </div>
      <button class="btn primary addCart" data-id="${p.id}">Tambah</button>
    </div>
  </article>`;
}
function renderProducts(arr){ listEl.innerHTML = arr.map(cardTemplate).join(""); }

// ====== Qty hooks ======
function hookQty(){ $$(".card").forEach(card=>{ card.querySelectorAll("[data-qty]").forEach(btn=>{
  btn.addEventListener("click",()=>{ const inp = card.querySelector(".qinp"); const d = parseInt(btn.dataset.qty,10); inp.value = Math.max(1,(parseInt(inp.value||"1",10)+d)); });
}); }); }

// ====== Cart ======
const CART_KEY = "glowbyzsa_cart_v1";
let cart = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
const cartDrawer = $("#cartDrawer"); const cartItems = $("#cartItems");
const cartCount = $("#cartCount"); const subtotalEl = $("#subtotal"); const voucherInput = $("#voucherInput");
let discount = 0;
function saveCart(){ localStorage.setItem(CART_KEY, JSON.stringify(cart)); updateCartBadge(); }
function updateCartBadge(){ const c = cart.reduce((a,b)=>a+b.qty,0); cartCount.textContent = c; }
function openCart(){ cartDrawer.classList.add("open"); cartDrawer.setAttribute("aria-hidden","false"); renderCart(); }
function closeCart(){ cartDrawer.classList.remove("open"); cartDrawer.setAttribute("aria-hidden","true"); }
$("#openCart").addEventListener("click", openCart); $("#closeCart").addEventListener("click", closeCart);
function addToCart(id, qty=1){ const p = PRODUCTS.find(x=>x.id===id); if(!p) return;
  const it = cart.find(x=>x.id===id); if(it) it.qty+=qty; else cart.push({id, qty}); saveCart(); toast("Ditambahkan ke keranjang 🛍️"); }
function removeFromCart(id){ cart = cart.filter(x=>x.id!==id); saveCart(); renderCart(); }
function setQty(id, qty){ const it = cart.find(x=>x.id===id); if(!it) return; it.qty = Math.max(1, qty|0); saveCart(); renderCart(); }
function cartSubtotal(){ return cart.reduce((s,it)=>{ const p = PRODUCTS.find(x=>x.id===it.id); return s + (p.price * it.qty); },0); }
function renderCart(){
  if(cart.length===0){ cartItems.innerHTML = `<p class="tiny dim">Keranjang masih kosong. Yuk belanja dulu ✨</p>`; }
  else { cartItems.innerHTML = cart.map(it=>{ const p=PRODUCTS.find(x=>x.id===it.id);
    return `<div class="cart-item">
      <img src="${p.img}" alt="${p.name}"/>
      <div>
        <div class="title">${p.name}</div>
        <div class="tiny dim">${rupiah(p.price)} • ${p.cat}</div>
        <div class="row tiny">
          <button class="btn small" data-cmd="dec" data-id="${p.id}">−</button>
          <input class="qinp small" type="number" min="1" value="${it.qty}" data-id="${p.id}" />
          <button class="btn small" data-cmd="inc" data-id="${p.id}">+</button>
          <button class="btn small ghost" data-cmd="rm" data-id="${p.id}">Hapus</button>
        </div>
      </div>
      <b>${rupiah(p.price*it.qty)}</b>
    </div>`; }).join(""); }
  const sub = cartSubtotal(); subtotalEl.textContent = rupiah(sub - discount); updateCartBadge();
  cartItems.querySelectorAll("[data-cmd]").forEach(btn=>{
    btn.addEventListener("click",()=>{ const id=parseInt(btn.dataset.id,10); const cmd=btn.dataset.cmd;
      if(cmd==="dec") setQty(id,(cart.find(x=>x.id===id)?.qty||1)-1);
      if(cmd==="inc") setQty(id,(cart.find(x=>x.id===id)?.qty||1)+1);
      if(cmd==="rm"){ removeFromCart(id); toast("Item dihapus ❌"); }
    });
  });
  cartItems.querySelectorAll(".qinp.small").forEach(inp=>{
    inp.addEventListener("change",()=>setQty(parseInt(inp.dataset.id,10), parseInt(inp.value,10)));
  });
}
updateCartBadge();

function hookAddButtons(){ $$(".addCart").forEach(btn=>{
  btn.addEventListener("click",()=>{ const id=parseInt(btn.dataset.id,10); const qinp = btn.closest(".card").querySelector(".qinp");
    const qty = parseInt(qinp.value,10)||1; addToCart(id, qty); });
}); }

$("#applyVoucher").addEventListener("click",()=>{
  const code = voucherInput.value.trim().toUpperCase(); const sub = cartSubtotal();
  if(code==="GLOW10"){ discount = Math.floor(sub*0.10); toast("Voucher GLOW10 terpakai ✨"); }
  else if(code==="ZSAFREE"){ discount = 15000; toast("Voucher ZSAFREE terpakai ✨"); }
  else { discount = 0; toast("Kode tidak valid 🙈"); }
  renderCart();
});

// ====== Search / Filter / Sort ======
const searchInput = $("#searchInput"); const sortSelect = $("#sortSelect"); const chips = $$(".chip");
function applyFilters(){
  const q = (searchInput.value||"").toLowerCase();
  const activeCat = chips.find(c=>c.classList.contains("active")).dataset.category;
  let arr = PRODUCTS.filter(p => p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q));
  if(activeCat!=="all") arr = arr.filter(p => p.cat===activeCat);
  const s = sortSelect.value;
  if(s==="price-asc") arr.sort((a,b)=>a.price-b.price);
  if(s==="price-desc") arr.sort((a,b)=>b.price-a.price);
  if(s==="name-asc") arr.sort((a,b)=>a.name.localeCompare(b.name));
  if(s==="popularity") arr.sort((a,b)=>b.rating-a.rating);
  renderProducts(arr); hookQty(); hookAddButtons();
  requestAnimationFrame(()=>$$(".card").forEach(c=>c.classList.add("in")));
}
searchInput.addEventListener("input", applyFilters);
sortSelect.addEventListener("change", applyFilters);
chips.forEach(ch => ch.addEventListener("click",()=>{ chips.forEach(x=>x.classList.remove("active")); ch.classList.add("active"); applyFilters(); }));

// ====== Checkout ======
const checkoutBtn = $("#checkoutBtn"); const checkoutModal = $("#checkoutModal"); const closeCheckout = $("#closeCheckout");
const coSubtotal = $("#coSubtotal"); const coDiscount = $("#coDiscount"); const coShipping = $("#coShipping");
const coShippingCost = $("#coShippingCost"); const coTotal = $("#coTotal");
const coName = $("#coName"); const coEmail = $("#coEmail"); const coPhone = $("#coPhone"); const coAddress = $("#coAddress");
checkoutBtn.addEventListener("click",()=>{ if(cart.length===0){ toast("Keranjang kosong 😅"); return; }
  checkoutModal.showModal(); const sub = cartSubtotal(); coSubtotal.textContent = rupiah(sub);
  coDiscount.textContent = discount ? `- ${rupiah(discount)}` : "-"; updateShipping();
});
closeCheckout.addEventListener("click",()=>checkoutModal.close());
function updateShipping(){ const shipVal = coShipping.value; let cost = 10000; if(shipVal==="fast") cost=25000; if(shipVal==="pickup") cost=0;
  coShippingCost.textContent = rupiah(cost); const sub = cartSubtotal(); coTotal.textContent = rupiah(Math.max(0, sub - discount) + cost); }
coShipping.addEventListener("change", updateShipping);
$("#placeOrder").addEventListener("click",(e)=>{
  e.preventDefault();
  if(!coName.value || !coEmail.value || !coPhone.value || !coAddress.value){ toast("Lengkapi data kamu dulu ya ✍️"); return; }
  const orderId = "ZSA" + Math.floor(Math.random()*9e5 + 1e5);
  toast("Pesanan dibuat! #" + orderId); checkoutModal.close(); closeCart();
  cart = []; discount=0; localStorage.removeItem("glowbyzsa_cart_v1"); cart=[]; saveCart(); renderCart();
  localStorage.setItem("glowbyzsa_last_order", JSON.stringify({ id:orderId, total: coTotal.textContent, date:new Date().toISOString() }));
});

// ====== Newsletter ======
$("#newsletterForm").addEventListener("submit",(e)=>{ e.preventDefault(); toast("Thanks! Cek inbox kamu 🎉"); e.target.reset(); });

// ====== Quiz ======
const quizModal = $("#quizModal"); const quizOpen = $("#quizOpen"); const closeQuiz = $("#closeQuiz");
quizOpen.addEventListener("click",()=>quizModal.showModal());
closeQuiz.addEventListener("click",()=>quizModal.close());
$("#quizGo").addEventListener("click",(e)=>{
  e.preventDefault();
  const skin = $("#qSkin").value; const goal = $("#qGoal").value; quizModal.close();
  let rec = [1,2,4]; if(goal==="Hydration") rec=[2,8,9]; if(goal==="Acne-care") rec=[1,3,10]; if(goal==="Brightening") rec=[1,4,8]; if(goal==="Soothing") rec=[8,2,3];
  const names = rec.map(id=>PRODUCTS.find(p=>p.id===id).name).join(", "); toast(`Rekomendasi untuk ${skin} • ${goal}: ${names}`);
  renderProducts(PRODUCTS.map(p => ({...p, highlight: rec.includes(p.id)}))); hookQty(); hookAddButtons();
  $$(".card").forEach(card => { const id = parseInt(card.dataset.id,10); if(rec.includes(id)) card.style.outline="2px solid var(--brand)"; });
});

// ====== Year & On-load ======
$("#year").textContent = new Date().getFullYear();
const io = new IntersectionObserver((entries)=>{ entries.forEach(e=>{ if(e.isIntersecting) e.target.classList.add("in"); }); },{threshold:0.12});
function firstRender(){ renderProducts(PRODUCTS); hookQty(); hookAddButtons(); $$("[data-animate]").forEach(el=>io.observe(el)); applyFilters(); }
document.addEventListener("DOMContentLoaded", firstRender);
