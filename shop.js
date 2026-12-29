// Cards live in cards.json, one line per card:
//   kind: "single", "slab" or "sealed"    added: the day it went up, newest shows first
//   sold: true moves it to the sold shelf    note: anything a buyer should know about the condition
//   spotlight: true pins it in the fan at the top. Open spots go to the most expensive cards.
//   photos: front first, then back and close-ups

// The Facebook Page's username. Message buttons open Messenger to this Page.
const FACEBOOK = "Lustrecardco";
// The business text number (Google Voice). Text buttons open the phone's texting app to it.
const PHONE = "+19364631065";
const PER_PAGE = 24;

{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m]);
  const pic = (c, i = 0) => `<img src="${esc(c.photos[i])}" alt="${esc(c.name)} ${esc(c.number)}${i ? ", photo " + (i + 1) : ""}" loading="lazy">`;
  const small = c => pic({ ...c, photos: [c.photos[0].replace(/-front\.webp$/, "-front-small.webp")] });
  const cost = c => c.sold ? "Sold" : "$" + c.price;
  const KINDS = [["All", null], ["Singles", "single"], ["Slabs", "slab"], ["Sealed", "sealed"]];
  const PRICES = [["Any price", 0, Infinity], ["Under $25", 0, 25], ["$25 to $50", 25, 50], ["$50 to $100", 50, 100], ["$100 and up", 100, Infinity]];
  const SORTS = {
    new: (a, b) => (b.added || "").localeCompare(a.added || "") || b.price - a.price,
    hi: (a, b) => b.price - a.price,
    lo: (a, b) => a.price - b.price,
    az: (a, b) => a.name.localeCompare(b.name),
  };
  let cards = [], kind = 0, price = 0, room = PER_PAGE;

  // Messenger link with the words already typed in
  const messenger = words => `https://m.me/${FACEBOOK}?text=${encodeURIComponent(words)}`;
  // Text link with the words already typed in ("?&body=" works on iPhone and Android)
  const text = words => `sms:${PHONE}?&body=${encodeURIComponent(words)}`;

  // ---- the four cards behind the logo, best one in front
  const fan = stock => {
    const four = stock.slice().sort((a, b) => !!b.spotlight - !!a.spotlight || b.price - a.price).slice(0, 4).reverse();
    $("fan").innerHTML = four.map((c, i) => `<button data-card="${esc(c.id)}" style="--i:${i - (four.length - 1) / 2}">${small(c)}</button>`).join("");
  };

  // ---- shop
  const press = (box, on) => [...$(box).children].forEach((b, i) => b.setAttribute("aria-pressed", i === on));
  const draw = () => {
    const words = $("q").value.toLowerCase().split(/\s+/).filter(Boolean), k = KINDS[kind][1], set = $("set").value;
    const ofKind = cards.filter(c => !c.sold && (!k || c.kind === k));
    const list = ofKind.filter(c => c.price >= PRICES[price][1] && c.price < PRICES[price][2] && (!set || c.set === set))
      .filter(c => words.every(w => `${c.name} ${c.set} ${c.number} ${c.condition}`.toLowerCase().includes(w)))
      .sort(SORTS[$("sort").value]);
    press("kinds", kind);
    press("prices", price);
    $("count").textContent = !list.length ? "" : list.length > room ? `Showing ${room} of ${list.length} cards` : `${list.length} ${list.length === 1 ? "card" : "cards"}`;
    $("next").hidden = list.length <= room;
    $("grid").style.display = list.length ? "" : "block";
    $("grid").innerHTML = list.length
      ? list.slice(0, room).map(c => `<button data-card="${esc(c.id)}"><span class="pic">${small(c)}</span><b>${cost(c)}</b><span class="t">${esc(c.name)}</span><span class="s">${esc(c.set)} ${esc(c.number)}<br>${esc(c.condition)}</span></button>`).join("")
      : `<p class="none">${ofKind.length ? "No cards match. Try another price, set or a shorter name." : `No ${KINDS[kind][0].toLowerCase()} in stock today. Message us with what you want and we'll look for it.`}</p>`;
  };
  const fresh = () => { room = PER_PAGE; draw(); }; // a new search starts from the first 24 again
  $("kinds").innerHTML = KINDS.map(x => `<button>${x[0]}</button>`).join("");
  $("prices").innerHTML = PRICES.map(x => `<button>${x[0]}</button>`).join("");
  $("kinds").onclick = e => { const i = [...$("kinds").children].indexOf(e.target); if (i >= 0) { kind = i; fresh(); } };
  $("prices").onclick = e => { const i = [...$("prices").children].indexOf(e.target); if (i >= 0) { price = i; fresh(); } };
  $("q").oninput = $("sort").onchange = $("set").onchange = fresh;
  $("next").onclick = () => {
    const first = room;
    room += PER_PAGE;
    draw();
    $("grid").children[first]?.focus({ preventScroll: true });
  };

  // ---- one card up close. Each card has its own link: lustrecardco.com/#card-id
  const box = $("detail");
  const show = c => {
    const words = c.sold ? `Hi, I'm looking for a ${c.name} ${c.number}.` : `Hi, is the ${c.name} ${c.number} for $${c.price} still available?`;
    const sides = c.photos.length > 1 ? `<div class="sides">${c.photos.map((_, i) => `<button data-side="${i}">${["Front", "Back"][i] || "Photo " + (i + 1)}</button>`).join("")}</div>` : "";
    box.innerHTML = `<button class="x">Close</button><div><div class="photos">${c.photos.map((_, i) => pic(c, i)).join("")}</div>${sides}</div>
      <div><h2>${esc(c.name)}</h2><p>${esc(c.set)} ${esc(c.number)}<br>${esc(c.condition)}</p>${c.note ? `<p>${esc(c.note)}</p>` : ""}<p class="cost">${cost(c)}</p>
      <div class="ask"><a class="btn" href="${esc(text(words))}">${c.sold ? "Text us to find one" : "Text us to buy"}</a><a class="btn line-btn" target="_blank" rel="noopener" href="${esc(messenger(words))}">Facebook Messenger</a></div>
      <p class="num">Or text (936) 463-1065</p></div>`;
    const strip = box.querySelector(".photos");
    const mark = () => box.querySelectorAll("[data-side]").forEach((b, i) => b.setAttribute("aria-pressed", i === Math.round(strip.scrollLeft / (strip.clientWidth + 12))));
    strip.onscroll = mark;
    box.querySelectorAll("[data-side]").forEach((b, i) => { b.onclick = () => strip.scrollTo({ left: i * (strip.clientWidth + 12), behavior: "smooth" }); });
    box.querySelector(".x").onclick = () => box.close();
    if (!box.open) box.showModal();
    mark();
  };
  const open = id => {
    try { if (location.hash !== "#" + id) history.pushState(null, "", "#" + id); } catch { /* the link is a bonus, still open the card */ }
    show(cards.find(c => c.id === id));
  };
  const route = () => {
    const c = cards.find(x => "#" + x.id === location.hash);
    if (c) show(c); else if (box.open) box.close();
  };
  addEventListener("popstate", route);
  box.addEventListener("click", e => { if (e.target === box) box.close(); });
  box.addEventListener("close", () => {
    if (cards.some(x => "#" + x.id === location.hash)) history.replaceState(null, "", location.pathname + location.search);
  });
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-card]");
    if (b) open(b.dataset.card);
  });

  // ---- sold shelf and selling to us
  $("back").onclick = () => $("row").scrollBy({ left: -$("row").clientWidth * .7, behavior: "smooth" });
  $("more").onclick = () => $("row").scrollBy({ left: $("row").clientWidth * .7, behavior: "smooth" });
  $("photos").href = text("Hi, I have cards to sell. Here are my photos.");
  $("photos-fb").href = messenger("Hi, I have cards to sell. Here are my photos.");

  // always ask for the newest list, so a sold card never looks for sale
  fetch("cards.json", { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(list => {
    cards = list;
    const sold = cards.filter(c => c.sold), stock = cards.filter(c => !c.sold);
    fan(stock);
    $("sold").hidden = !sold.length;
    document.querySelectorAll('a[href="#sold"]').forEach(a => { a.hidden = !sold.length; });
    // only offer price ranges and sets that have something in them
    [...$("prices").children].forEach((b, i) => { b.hidden = i > 0 && !stock.some(c => c.price >= PRICES[i][1] && c.price < PRICES[i][2]); });
    const sets = [...new Set(stock.map(c => c.set))].sort((a, b) => a.localeCompare(b));
    $("set").insertAdjacentHTML("beforeend", sets.map(s => `<option value="${esc(s)}">${esc(s)} (${stock.filter(c => c.set === s).length})</option>`).join(""));
    $("set").hidden = sets.length < 2;
    $("row").innerHTML = sold.map(c => `<button data-card="${esc(c.id)}"><span class="t">${esc(c.name)}</span><span class="s">${esc(c.condition)}</span>${small(c)}</button>`).join("");
    draw();
    route();
    // the page got taller once the cards arrived, so land on the right section again
    if (/^#(shop|sold|sell)$/.test(location.hash)) $(location.hash.slice(1)).scrollIntoView();
  }).catch(() => { $("count").textContent = "The cards didn't load. Refresh the page to try again."; });
}
