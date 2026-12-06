// ---- Ingredients: each has its own effect, a word for the potion name,
//      and a short description of what it does ----
const INGREDIENTS = [
  { id: "moondust",   name: "Moondust",        emoji: "🌙", color: "#c9d6ff", word: "Floaty",    effect: "float",   does: "floats up" },
  { id: "stardrop",   name: "Stardrop",        emoji: "⭐", color: "#ffe680", word: "Starry",    effect: "stars",   does: "sparkles with stars" },
  { id: "unicorn",    name: "Unicorn Horn",    emoji: "🦄", color: "#ffc6f0", word: "Rainbow",   effect: "rainbow", does: "turns rainbow" },
  { id: "dragonwing", name: "Dragon's Wing",   emoji: "🐉", color: "#7fd68c", word: "Winged",    effect: "wings",   does: "sprouts wings" },
  { id: "phoenix",    name: "Phoenix Feather", emoji: "🪶", color: "#ff9a5a", word: "Blazing",   effect: "fire",    does: "glows with little flames" },
  { id: "witchnails", name: "Witch's Nails",   emoji: "💅", color: "#b18cff", word: "Spooky",    effect: "witch",   does: "gets a witch hat" },
  { id: "spidereye",  name: "Spider Eye",      emoji: "🕷️", color: "#9a8cbf", word: "Many-Eyed", effect: "eyes",    does: "grows extra eyes" },
  { id: "cactus",     name: "Cactus Needle",   emoji: "🌵", color: "#9bd67f", word: "Spiky",     effect: "spikes",  does: "grows spikes" },
  { id: "honeycomb",  name: "Honeycomb",       emoji: "🍯", color: "#ffd166", word: "Sweet",     effect: "hearts",  does: "blushes with hearts" },
  { id: "sundrop",    name: "Sundrop Petal",   emoji: "🌼", color: "#fff27a", word: "Golden",    effect: "golden",  does: "glows golden" },
  { id: "mandrake",   name: "Mandrake Root",   emoji: "🌱", color: "#c2a47a", word: "Screaming", effect: "scream",  does: "SCREAMS" },
  { id: "toad",       name: "Toad Slime",      emoji: "🐸", color: "#8fd694", word: "Croaky",    effect: "croak",   does: "croaks" },
  { id: "tonic",      name: "Growth Tonic",    emoji: "🧴", color: "#a0e7ff", word: "Mighty",    effect: "giant",   does: "grows giant" }
];

// ---- Secret recipes: key = ingredient ids in ABC order, joined with "+" ----
const SECRETS = {
  "moondust+stardrop+unicorn":     { name: "Dream Elixir",     emoji: "🌌", color: "#9b8cff", effects: ["galaxy", "float"],         text: "Her whole body fills with a galaxy!", hint: "Two treasures from the night sky... and something magical with a horn." },
  "dragonwing+phoenix":            { name: "Firebird Draught", emoji: "🔥", color: "#ff7a45", effects: ["wings", "fire"],           text: "Fiery wings! She's a little firebird!", hint: "Two things that help creatures fly. One of them is on fire." },
  "honeycomb+sundrop":             { name: "Sunshine Honey",   emoji: "☀️", color: "#ffd84d", effects: ["golden", "hearts"],        text: "Golden, glowing and full of love.", hint: "Something sweet, and something sunny." },
  "mandrake+spidereye+witchnails": { name: "Spooky Surprise",  emoji: "🎃", color: "#7d5fff", effects: ["witch", "eyes", "scream"], text: "A screaming, many-eyed witch monster!", hint: "Three creepy things a witch keeps on her shelf." },
  "cactus+toad":                   { name: "Prickly Pickle",   emoji: "🥒", color: "#8bc34a", effects: ["spikes", "croak"],         text: "Ouch! A prickly, croaky pickle monster.", hint: "Something prickly, and something slimy." }
};

const MAX_IN_POT = 3;
let pot = [];               // ids of what's in the cauldron right now
let currentPotion = null;   // the potion you're holding, ready to feed (step 3)

// ---- Elements ----
// The jars are split between the two wall cabinets
const shelfLeft = document.getElementById("shelfLeft");
const shelfRight = document.getElementById("shelfRight");
const liquid = document.getElementById("liquid");
const inPot = document.getElementById("inPot");
const mixBtn = document.getElementById("mixBtn");
const emptyBtn = document.getElementById("emptyBtn");
const resultBox = document.getElementById("result");
const potionBottle = document.getElementById("potionBottle");
const potionName = document.getElementById("potionName");
const potionText = document.getElementById("potionText");
const feedBtn = document.getElementById("feedBtn");
const monster = document.getElementById("monster");
const bubble = document.getElementById("bubble");
const fxLayer = document.getElementById("fxLayer");
const statusEl = document.getElementById("status");

// ---- How each effect shows on the monster ----
const EFFECT_SECONDS = 10; // how long a potion lasts

// Little emojis that float up around her while an effect is active
const PARTICLES = {
  stars:  ["⭐", "✨"],
  hearts: ["💖", "💕"],
  fire:   ["🔥"],
  golden: ["🌼", "✨"],
  galaxy: ["🌟", "✨", "💫"],
  scream: ["❗"],
  croak:  ["🫧"]
};

// What she says
const SAYS = {
  scream: "AAAAAAH!",
  croak: "Ribbit! 🐸",
  giant: "I'm HUGE!",
  witch: "Hehehe~ 🔮"
};

let effectTimer = null;
let particleTimer = null;

// ---- Helpers ----

// Restart a CSS animation: remove the class, make the browser notice, add it back
function replay(el, cls) {
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

function getIng(id) {
  return INGREDIENTS.find(i => i.id === id);
}

// Same ingredients in any order give the same key:
// ["stardrop", "moondust"] and ["moondust", "stardrop"] both become "moondust+stardrop"
function recipeKey(ids) {
  return [...ids].sort().join("+");
}

// Mix colours by averaging their red, green and blue parts
function blendColors(hexes) {
  let r = 0, g = 0, b = 0;
  for (const h of hexes) {
    r += parseInt(h.slice(1, 3), 16);
    g += parseInt(h.slice(3, 5), 16);
    b += parseInt(h.slice(5, 7), 16);
  }
  const n = hexes.length;
  const hex = v => Math.round(v / n).toString(16).padStart(2, "0");
  return "#" + hex(r) + hex(g) + hex(b);
}

// Join a list like a sentence: "a, b and c"
function sentence(parts) {
  if (parts.length === 1) return parts[0];
  return parts.slice(0, -1).join(", ") + " and " + parts[parts.length - 1];
}

// ---- Turn what's in the pot into a potion ----
function makePotion(ids) {
  // 1. A secret recipe?
  const secret = SECRETS[recipeKey(ids)];
  if (secret) return { ...secret, secret: true };

  // 2. Otherwise build one from the ingredients' own effects
  const unique = [...new Set(ids)];          // Set removes duplicates
  // keep the shelf's order, so the same mix always gets the same name
  const ings = INGREDIENTS.filter(i => unique.includes(i.id));
  const strong = unique.length < ids.length; // same ingredient added twice

  const noun = ings.length === 1 ? "Brew" : ings.length === 2 ? "Potion" : "Elixir";
  const name = (strong ? "Extra-Strong " : "") + ings.map(i => i.word).join(" ") + " " + noun;

  return {
    name,
    emoji: "🧪",
    color: blendColors(ings.map(i => i.color)),
    effects: ings.map(i => i.effect),
    strong,
    text: "She " + sentence(ings.map(i => i.does)) + "!"
  };
}

// ---- Put the jars in the cabinets: the first 7 on the left, the rest on the right ----
INGREDIENTS.forEach((ing, index) => {
  const btn = document.createElement("button");
  btn.className = "bottle";

  const emoji = document.createElement("span");
  emoji.className = "emoji";
  emoji.textContent = ing.emoji;

  const label = document.createElement("span");
  label.textContent = ing.name;

  btn.append(emoji, label);
  btn.style.setProperty("--c", ing.color); // CSS uses this colour
  btn.addEventListener("click", () => addToPot(ing.id, btn));

  // each jar stands in its own "slot", which draws its piece of shelf
  const slot = document.createElement("div");
  slot.className = "jar-slot";
  slot.appendChild(btn);
  (index < 7 ? shelfLeft : shelfRight).appendChild(slot);
});

// Fill the last row of each cabinet with empty slots, so every shelf is a whole shelf
const JARS_PER_ROW = 4;
for (const shelf of [shelfLeft, shelfRight]) {
  while (shelf.children.length % JARS_PER_ROW !== 0) {
    const empty = document.createElement("div");
    empty.className = "jar-slot";
    shelf.appendChild(empty);
  }
}

// ---- Drop an ingredient in (with a pouring animation) ----
let pouring = 0;                     // jars waiting for, or doing, their pour
let pourQueue = Promise.resolve();   // pours happen one after another, never on top of each other

function addToPot(id, jar) {
  if (pot.length + pouring >= MAX_IN_POT) return;

  // people who turn off animations: just add it straight away
  const noMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!jar || noMotion) {
    pot.push(id);
    updatePot();
    return;
  }

  pouring++;
  jar.classList.add("queued");       // a little glow: "I'm next!"
  updatePot();                       // locks Mix and Empty while jars are pouring

  // wait for the jar in front of it, then pour
  pourQueue = pourQueue
    .then(() => jar.homeAgain)      // if this jar is still flying home, wait for it to land
    .then(() => {
    jar.classList.remove("queued");
    return showCauldron().then(() => pourAnimation(getIng(id), jar)).then(() => {
      pouring--;
      pot.push(id);
      updatePot();
    });
  });
}

// On phones the cauldron is far below the jars: scroll it into view first,
// otherwise the jar would fly off the bottom of the screen
function showCauldron() {
  const box = document.getElementById("cauldron").getBoundingClientRect();
  const visible = box.top >= 120 && box.bottom <= window.innerHeight;
  if (visible) return Promise.resolve();
  document.getElementById("cauldron").scrollIntoView({ behavior: "smooth", block: "center" });
  return new Promise(done => setTimeout(done, 600));  // give the scroll time to finish
}

// The jar itself leaves the cabinet, flies to the cauldron, tips over and pours,
// then flies back to its spot on the shelf.
// It returns a Promise, so addToPot can wait until the pour lands.
function pourAnimation(ing, jar) {
  const from = jar.getBoundingClientRect();
  const potBox = document.getElementById("cauldron").getBoundingClientRect();

  // a copy of the jar does the flying; the real one is hidden while it's "away"
  const flyer = jar.cloneNode(true);
  flyer.classList.remove("queued", "away");
  flyer.classList.add("pour-jar");
  flyer.setAttribute("aria-hidden", "true");
  flyer.tabIndex = -1;
  document.body.appendChild(flyer);
  jar.classList.add("away");

  // the room is zoomed, the copy on <body> isn't, so shrink the copy to match
  const scale = from.width / jar.offsetWidth;
  const W = from.width, H = from.height;           // size on screen
  const startX = from.left + W / 2, startY = from.top + H / 2;
  // where it hovers while pouring: just past the pot's right rim (away from the sleeping cat),
  // tipped to the LEFT so it pours into the pot
  const endX = potBox.right + 6, endY = potBox.top - 4 - H / 2;

  // move the copy's middle to (x, y), tilt it, and shrink it to match the room
  const w0 = jar.offsetWidth, h0 = jar.offsetHeight;
  const at = (x, y, turn) =>
    `translate(${x - w0 / 2}px, ${y - h0 / 2}px) rotate(${turn}deg) scale(${scale})`;

  // every step gets its own easing, so each move starts and stops smoothly
  const TOTAL = 2300;
  const fly = flyer.animate([
    { transform: at(startX, startY, 0),        offset: 0,    easing: "ease-out" },     // lift it off the shelf
    { transform: at(startX, startY - 22, 0),   offset: 0.07, easing: "ease-in-out" },  // fly over to the pot
    { transform: at(endX, endY, 8),            offset: 0.3,  easing: "ease-out" },     // tip it over
    { transform: at(endX, endY, -115),         offset: 0.4,  easing: "linear" },       // pour...
    { transform: at(endX, endY, -115),         offset: 0.62, easing: "ease-in-out" },  // stand it back up
    { transform: at(endX, endY - 10, 0),       offset: 0.7,  easing: "ease-in-out" },  // fly home
    { transform: at(startX, startY - 22, 0),   offset: 0.93, easing: "ease-in" },      // set it down
    { transform: at(startX, startY, 0),        offset: 1 }
  ], { duration: TOTAL });

  // the stream of liquid from the jar's mouth into the pot
  // (tipped 115° to the left, the mouth is about 0.45×height LEFT of the jar's middle)
  const mouthX = endX - H * 0.45, mouthY = endY + H * 0.21;
  const stream = document.createElement("div");
  stream.className = "pour-stream";
  stream.style.background = ing.color;
  stream.style.left = mouthX + "px";
  stream.style.top = mouthY + "px";
  stream.style.height = potBox.top + 14 - mouthY + "px";
  document.body.appendChild(stream);
  stream.animate([
    { transform: "scaleY(0)", opacity: 1 },
    { transform: "scaleY(1)", opacity: 1, offset: 0.25 },
    { transform: "scaleY(1)", opacity: 1, offset: 0.85 },
    { transform: "scaleY(1)", opacity: 0 }
  ], { duration: TOTAL * 0.24, delay: TOTAL * 0.38, fill: "both" });

  // a few splashes where it lands
  setTimeout(() => {
    for (let i = 0; i < 6; i++) {
      const drop = document.createElement("div");
      drop.className = "pour-drop";
      drop.style.background = ing.color;
      drop.style.left = mouthX + "px";
      drop.style.top = potBox.top + 8 + "px";
      document.body.appendChild(drop);
      const dx = (Math.random() - 0.5) * 70;
      drop.animate([
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
        { transform: `translate(${dx}px, ${-25 - Math.random() * 25}px) scale(0.8)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx * 1.4}px, 6px) scale(0.4)`, opacity: 0 }
      ], { duration: 500, easing: "ease-out" }).onfinish = () => drop.remove();
    }
  }, TOTAL * 0.45);

  // when the jar is home again, show the real one and remove the copy
  // (jar.homeAgain lets a second pour of the same jar wait for this one to land)
  jar.homeAgain = new Promise(landed => {
    fly.onfinish = () => {
      jar.classList.remove("away");
      flyer.remove();
      stream.remove();
      landed();
    };
  });

  // the liquid rises as the pour lands; the next jar can start once this one heads home
  return new Promise(resolve => setTimeout(resolve, TOTAL * 0.66));
}

// ---- Show what's in the pot ----
function updatePot() {
  if (pot.length === 0) {
    inPot.textContent = "Add 2 or 3 ingredients";
    liquid.style.background = "transparent";
  } else {
    inPot.textContent = pot.map(id => getIng(id).emoji + " " + getIng(id).name).join("  +  ");
    // the liquid is a blend of everything in the pot
    liquid.style.background = blendColors(pot.map(id => getIng(id).color));
  }
  liquid.style.height = (pot.length / MAX_IN_POT) * 80 + "%";
  // only bubble when there's something in the pot
  document.getElementById("cauldron").classList.toggle("bubbling", pot.length > 0);
  mixBtn.disabled = pot.length < 2 || pouring > 0;
  emptyBtn.disabled = pouring > 0;   // no emptying the pot while something is being poured in
}

// ---- Mix! ----
mixBtn.addEventListener("click", () => {
  const ids = [...pot];
  currentPotion = makePotion(ids);

  const isNew = recordPotion(ids, currentPotion);
  if (isNew && currentPotion.secret) toast("✨ Secret recipe found!", true);
  else if (isNew) toast("New potion discovered! 📖");

  showPotion(currentPotion);

  pot = [];
  updatePot();
});

// ---- Show the potion you're holding ----
function showPotion(potion) {
  potionBottle.textContent = potion.emoji;
  potionBottle.style.background = potion.color;
  potionName.textContent = (potion.secret ? "✨ Secret recipe! " : "") + potion.name;
  potionText.textContent = potion.text;

  // replay the bottle's pop animation for every new potion
  resultBox.hidden = true;
  void resultBox.offsetWidth;
  resultBox.hidden = false;
}

// ---- Feeding the monster ----
function clearEffects() {
  clearTimeout(effectTimer);
  clearInterval(particleTimer);
  monster.className = "";    // removes every fx-... class at once
  bubble.hidden = true;
  statusEl.textContent = "Mix a potion and feed it to her!";
}

function spawnParticle(list) {
  const p = document.createElement("span");
  p.className = "particle";
  p.textContent = list[Math.floor(Math.random() * list.length)];
  p.style.left = 15 + Math.random() * 70 + "%";
  p.style.top = 35 + Math.random() * 45 + "%";
  fxLayer.appendChild(p);
  setTimeout(() => p.remove(), 1600);
}

feedBtn.addEventListener("click", () => {
  if (!currentPotion) return;
  const potion = currentPotion;
  clearEffects();
  replay(monster, "gulp");

  // After the gulp, switch on every effect in the potion
  setTimeout(() => {
    monster.classList.remove("gulp");
    for (const e of potion.effects) monster.classList.add("fx-" + e);
    if (potion.strong) monster.classList.add("fx-strong");

    // Speech bubble: join everything she has to say
    const lines = potion.effects.map(e => SAYS[e]).filter(Boolean);
    if (lines.length) {
      bubble.textContent = lines.join("  ");
      bubble.hidden = false;
    }

    // Particles: mix the emojis of all active effects
    const emojis = potion.effects.flatMap(e => PARTICLES[e] || []);
    if (emojis.length) {
      const every = potion.strong ? 120 : 250; // extra-strong = more particles
      particleTimer = setInterval(() => spawnParticle(emojis), every);
    }

    statusEl.textContent = potion.text;
    effectTimer = setTimeout(clearEffects, EFFECT_SECONDS * 1000);
  }, 400);

  // The potion is used up
  currentPotion = null;
  resultBox.hidden = true;
});

// ---- Empty the cauldron ----
emptyBtn.addEventListener("click", () => {
  pot = [];
  resultBox.hidden = true;
  currentPotion = null;
  updatePot();
});

updatePot(); // set the starting text and button state

// ======================================================
// ---- The Potion Book ----
// ======================================================
const BOOK_KEY = "dr-lina-potion-book";

const bookBtn = document.getElementById("bookBtn");
const bookCount = document.getElementById("bookCount");
const bookModal = document.getElementById("bookModal");
const bookStats = document.getElementById("bookStats");
const secretList = document.getElementById("secretList");
const foundList = document.getElementById("foundList");
const resetBtn = document.getElementById("resetBook");
const toastEl = document.getElementById("toast");

// Every possible mix: pairs and trios, where the same ingredient may repeat
const N = INGREDIENTS.length;
const TOTAL_POTIONS = (N * (N + 1)) / 2 + (N * (N + 1) * (N + 2)) / 6;

// The book is an object: { "moondust+stardrop": { ids, name, emoji, color, secret, found }, ... }
// localStorage only stores text, so we save it as JSON text and read it back.
// (try/catch: some browsers block storage, e.g. in private mode; the game still works)
function loadBook() {
  try {
    return JSON.parse(localStorage.getItem(BOOK_KEY)) || {};
  } catch {
    return {};
  }
}
function saveBook() {
  try {
    localStorage.setItem(BOOK_KEY, JSON.stringify(book));
  } catch {}
}
let book = loadBook();

// Write a potion in the book. Returns true if it's a new discovery.
function recordPotion(ids, potion) {
  const key = recipeKey(ids);
  if (book[key]) return false;
  book[key] = {
    ids: [...ids].sort(),
    name: potion.name,
    emoji: potion.emoji,
    color: potion.color,
    secret: !!potion.secret,
    found: Date.now()
  };
  saveBook();
  updateBookCount();
  return true;
}

function updateBookCount() {
  bookCount.textContent = Object.keys(book).length;
}

// ---- Toast ----
let toastTimer = null;
function toast(message, secret = false) {
  clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.classList.toggle("secret", secret);
  toastEl.hidden = true;
  void toastEl.offsetWidth;  // replay the slide-in
  toastEl.hidden = false;
  toastTimer = setTimeout(() => (toastEl.hidden = true), 2500);
}

// ---- Build one row of the book ----
function makeEntry({ emoji, color, name, sub, locked = false, onClick = null }) {
  const row = document.createElement(onClick ? "button" : "div");
  row.className = "entry" + (locked ? " locked" : "");

  const swatch = document.createElement("span");
  swatch.className = "swatch";
  swatch.textContent = emoji;
  if (color) swatch.style.background = color;

  const info = document.createElement("span");
  info.className = "info";
  const n = document.createElement("span");
  n.className = "name";
  n.textContent = name;
  const s = document.createElement("span");
  s.className = "ings";
  s.textContent = sub;
  info.append(n, s);

  row.append(swatch, info);
  if (onClick) row.addEventListener("click", onClick);
  return row;
}

// "🌙 + ⭐ + 🦄"
function ingredientEmojis(ids) {
  return ids.map(id => getIng(id).emoji).join(" + ");
}

// ---- Fill the book ----
function renderBook() {
  const found = Object.values(book);
  const secretsFound = Object.keys(SECRETS).filter(key => book[key]).length;
  bookStats.textContent =
    `${found.length} / ${TOTAL_POTIONS} potions discovered · ✨ ${secretsFound} / ${Object.keys(SECRETS).length} secret recipes`;

  // Secret recipes: found ones show their ingredients, the rest show a hint
  secretList.innerHTML = "";
  for (const [key, secret] of Object.entries(SECRETS)) {
    if (book[key]) {
      secretList.appendChild(makeEntry({
        emoji: secret.emoji,
        color: secret.color,
        name: secret.name,
        sub: ingredientEmojis(key.split("+")),
        onClick: () => brewAgain(key.split("+"))
      }));
    } else {
      secretList.appendChild(makeEntry({
        emoji: "❔",
        name: "???",
        sub: "Hint: " + secret.hint,
        locked: true
      }));
    }
  }

  // Every potion found, newest first
  foundList.innerHTML = "";
  if (found.length === 0) {
    const p = document.createElement("p");
    p.className = "empty";
    p.textContent = "Nothing yet. Mix something!";
    foundList.appendChild(p);
  }
  found.sort((a, b) => b.found - a.found).forEach(entry => {
    foundList.appendChild(makeEntry({
      emoji: entry.emoji,
      color: entry.color,
      name: entry.name,
      sub: ingredientEmojis(entry.ids),
      onClick: () => brewAgain(entry.ids)
    }));
  });
}

// ---- Brew a potion from the book without mixing ----
function brewAgain(ids) {
  currentPotion = makePotion(ids);
  showPotion(currentPotion);
  closeBook();
}

// ---- Open / close ----
function openBook() {
  renderBook();
  resetBtn.textContent = "Start over";
  resetBtn.dataset.armed = "";
  bookModal.hidden = false;
}
function closeBook() {
  bookModal.hidden = true;
}

bookBtn.addEventListener("click", openBook);
document.getElementById("closeBook").addEventListener("click", closeBook);
// clicking the dark area outside the book closes it too
bookModal.addEventListener("click", (e) => {
  if (e.target === bookModal) closeBook();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeBook();
});

// ---- Start over: needs two clicks, so it can't happen by accident ----
resetBtn.addEventListener("click", () => {
  if (!resetBtn.dataset.armed) {
    resetBtn.dataset.armed = "yes";
    resetBtn.textContent = "Sure? Click again to erase the book";
    return;
  }
  book = {};
  saveBook();
  updateBookCount();
  renderBook();
  resetBtn.textContent = "Start over";
  resetBtn.dataset.armed = "";
});

updateBookCount();