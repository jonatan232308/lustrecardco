// Cards live in cards.json, one line per card:
//   kind: "single", "slab" or "sealed"    spotlight: true puts it under the light    sold: true moves it to the sold shelf
//   photos: front first, then back and close-ups

//   note: anything a buyer should know about the condition

// The Facebook Page's username. Message buttons open Messenger to this Page.
const FACEBOOK = "Lustrecardco";

{
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[m]);
  const pic = (c, i = 0) => `<img src="${esc(c.photos[i])}" alt="${esc(c.name)} ${esc(c.number)}${i ? ", photo " + (i + 1) : ""}" loading="lazy">`;
  const small = c => pic({ ...c, photos: [c.photos[0].replace(/-front\.webp$/, "-front-small.webp")] });
  const cost = c => c.sold ? "Sold" : "$" + c.price;
  const KINDS = [["All", null], ["Singles", "single"], ["Slabs", "slab"], ["Sealed", "sealed"]];
  const PRICES = [["Any price", 0, Infinity], ["Under $25", 0, 25], ["$25 to $50", 25, 50], ["$50 to $100", 50, 100], ["$100 and up", 100, Infinity]];
  let cards = [], kind = 0, price = 0, lit = null;

  // Messenger link with the words already typed in
  const messenger = words => `https://m.me/${FACEBOOK}?text=${encodeURIComponent(words)}`;

  // ---- the lit card
  const light = c => {
    lit = c;
    $("tilt").innerHTML = pic(c);
    $("spot").setAttribute("aria-label", "See " + c.name);
    $("featured").innerHTML = `<h1>${esc(c.name)}</h1><p class="what">${esc(c.set)} ${esc(c.number)}<br>${esc(c.condition)}</p><p class="cost">${cost(c)}</p><button class="btn" data-card="${esc(c.id)}">See this card</button>`;
    document.querySelectorAll("[data-pick]").forEach(b => b.setAttribute("aria-pressed", b.dataset.pick === c.id));
  };
  $("spot").onclick = () => lit && open(lit.id);
  $("picks").onclick = e => {
    const b = e.target.closest("[data-pick]");
    if (b) light(cards.find(c => c.id === b.dataset.pick));
  };
  if (!matchMedia("(prefers-reduced-motion:reduce)").matches) {
    $("spot").addEventListener("pointermove", e => {
      const b = $("spot").getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      $("tilt").style.cssText = `--ry:${(x - .5) * 26}deg;--rx:${(.5 - y) * 18}deg;--px:${x * 100}%;--py:${y * 100}%`;
    });
    $("spot").addEventListener("pointerleave", () => $("tilt").removeAttribute("style"));
  }

  // ---- shop
  const press = (box, on) => [...$(box).children].forEach((b, i) => b.setAttribute("aria-pressed", i === on));
  const draw = () => {
    const words = $("q").value.toLowerCase().split(/\s+/).filter(Boolean), s = $("sort").value, k = KINDS[kind][1];
    const ofKind = cards.filter(c => !c.sold && (!k || c.kind === k));
    const list = ofKind.filter(c => c.price >= PRICES[price][1] && c.price < PRICES[price][2])
      .filter(c => words.every(w => `${c.name} ${c.set} ${c.number} ${c.condition}`.toLowerCase().includes(w)))
      .sort((a, b) => s === "az" ? a.name.localeCompare(b.name) : s === "hi" ? b.price - a.price : a.price - b.price);
    press("kinds", kind);
    press("prices", price);
    $("count").textContent = list.length ? `${list.length} ${list.length === 1 ? "card" : "cards"}` : "";
    $("grid").style.display = list.length ? "" : "block";
    $("grid").innerHTML = list.length
      ? list.map(c => `<button data-card="${esc(c.id)}"><span class="pic">${small(c)}</span><b>${cost(c)}</b><span class="t">${esc(c.name)}</span><span class="s">${esc(c.set)} ${esc(c.number)}<br>${esc(c.condition)}</span></button>`).join("")
      : `<p class="none">${ofKind.length ? "No cards match. Try another price or a shorter name." : `No ${KINDS[kind][0].toLowerCase()} in stock today. Message us with what you want and we'll look for it.`}</p>`;
  };
  $("kinds").innerHTML = KINDS.map(x => `<button>${x[0]}</button>`).join("");
  $("prices").innerHTML = PRICES.map(x => `<button>${x[0]}</button>`).join("");
  $("kinds").onclick = e => { const i = [...$("kinds").children].indexOf(e.target); if (i >= 0) { kind = i; draw(); } };
  $("prices").onclick = e => { const i = [...$("prices").children].indexOf(e.target); if (i >= 0) { price = i; draw(); } };
  $("q").oninput = $("sort").onchange = () => draw();

  // ---- one card up close. Each card has its own link: lustrecardco.com/#card-id
  const box = $("detail");
  const show = c => {
    const words = c.sold ? `Hi, I'm looking for a ${c.name} ${c.number}.` : `Hi, is the ${c.name} ${c.number} for $${c.price} still available?`;
    const sides = c.photos.length > 1 ? `<div class="sides">${c.photos.map((_, i) => `<button data-side="${i}">${["Front", "Back"][i] || "Photo " + (i + 1)}</button>`).join("")}</div>` : "";
    box.innerHTML = `<button class="x">Close</button><div><div class="photos">${c.photos.map((_, i) => pic(c, i)).join("")}</div>${sides}</div>
      <div><h2>${esc(c.name)}</h2><p>${esc(c.set)} ${esc(c.number)}<br>${esc(c.condition)}</p>${c.note ? `<p>${esc(c.note)}</p>` : ""}<p class="cost">${cost(c)}</p>
      <a class="btn" target="_blank" rel="noopener" href="${esc(messenger(words))}">${c.sold ? "Find me one like it" : "Message us to buy"}</a></div>`;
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
  $("photos").href = messenger("Hi, I have cards to sell. Here are my photos.");

  fetch("cards.json").then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(list => {
    cards = list;
    const sold = cards.filter(c => c.sold), stock = cards.filter(c => !c.sold);
    const stars = stock.filter(c => c.spotlight).slice(0, 4);
    if (!stars.length) stars.push(...stock.slice().sort((a, b) => b.price - a.price).slice(0, 4));
    $("picks").innerHTML = stars.length > 1 ? stars.map(c => `<button data-pick="${esc(c.id)}" aria-label="${esc(c.name)}">${small(c)}</button>`).join("") : "";
    if (stars.length) light(stars[0]); else $("home").hidden = true;
    $("sold").hidden = !sold.length;
    document.querySelectorAll('a[href="#sold"]').forEach(a => { a.hidden = !sold.length; });
    // only offer price ranges that have something in them
    [...$("prices").children].forEach((b, i) => { b.hidden = i > 0 && !stock.some(c => c.price >= PRICES[i][1] && c.price < PRICES[i][2]); });
    $("row").innerHTML = sold.map(c => `<button data-card="${esc(c.id)}"><span class="t">${esc(c.name)}</span><span class="s">${esc(c.condition)}</span>${small(c)}</button>`).join("");
    draw();
    route();
    // the page got taller once the cards arrived, so land on the right section again
    if (/^#(shop|sold|sell)$/.test(location.hash)) $(location.hash.slice(1)).scrollIntoView();
  }).catch(() => { $("count").textContent = "The cards didn't load. Refresh the page to try again."; });
}
