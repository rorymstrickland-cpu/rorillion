/* Rorillion game logic. Questions live in questions.js, answer matching in matcher.js. */
(function () {
  "use strict";

  const SECONDS = 25;          // time per question
  const CLARIFY_SECONDS = 8;   // minimum time left after "be more specific" (once per question)
  const GAME_LINK = "";        // leave blank to use the address the game is hosted at
  const SAVE_KEY = "rorillion.game.v1", BEST_KEY = "rorillion.best";

  // First title whose minimum the score reaches.
  const TITLES = [
    [700, "Actually Rory"], [600, "Suspiciously well informed"], [500, "Basically family"], [400, "Inner circle"],
    [300, "Solid friend"], [200, "Group chat member"], [100, "Casual acquaintance"], [1, "Surface skimmer"], [0, "Have you met Rory?"]
  ];

  const { RARITIES, match } = RorillionMatcher;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
  const color = r => `var(--${r || "wrong"})`;
  const calm = matchMedia("(prefers-reduced-motion:reduce)").matches;

  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } }
  };

  // phase: home, question, reveal, results. results[i] is written once, when question i ends.
  const fresh = () => ({ phase: "home", index: 0, deadline: 0, extended: false, draft: "", lastMiss: "", results: [] });
  let game = fresh();
  let ticker = 0, lockedUntil = 0, lastSaid = 0;

  const save = () => store.set(SAVE_KEY, game);
  const total = () => game.results.reduce((s, r) => s + r.points, 0);
  const question = () => QUESTIONS[game.index];

  function isUsable(g) {
    if (!g || !Array.isArray(g.results) || !["question", "reveal", "results"].includes(g.phase)) return false;
    if (!g.results.every((r, i) => QUESTIONS[i] && r.q === QUESTIONS[i].id)) return false;
    if (g.phase === "question") return g.index < QUESTIONS.length && g.results.length === g.index && g.deadline > 0;
    if (g.phase === "reveal") return g.results.length === g.index + 1;
    return g.results.length === QUESTIONS.length;
  }

  /* ---------- scene ---------- */
  function sink() {
    const phase = game.phase, s = total() / 700;
    const d = phase === "home" ? 0 : 0.62 + s * 3.85;
    const mix = (a, b, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, "0")).join("");
    const root = document.documentElement.style, t = Math.min(1, s * 1.35);
    root.setProperty("--d", d);
    root.setProperty("--top", mix("#0f4f7c", "#071630", t));
    root.setProperty("--low", mix("#081c3c", "#030a18", t));
    document.body.dataset.phase = phase;
  }

  function decorate() {
    const at = [[20, 30], [70, 14], [66, 52], [118, 34], [120, 74], [168, 20], [170, 58], [214, 42], [84, 90]];
    $("fishes").innerHTML = at.map(([x, y]) => `<path transform="translate(${x} ${y})" d="M0 8Q14-4 28 8L38 0V16L28 8Q14 20 0 8Z"/>`).join("");
    $("bubbles").innerHTML = calm ? "" : Array.from({ length: 14 }, (_, i) => {
      const s = 6 + (i * 7) % 20;
      return `<b style="left:${(i * 37 + 5) % 100}%;width:${s}px;height:${s}px;--x:${(i % 5 - 2) * 14}px;animation-duration:${9 + (i * 5) % 11}s;animation-delay:-${(i * 3.7) % 18}s"></b>`;
    }).join("");
    $("tiers").replaceChildren(...["krillion", "deep", "rare", "schooler", "clever", "plankton"].map(r => {
      const li = el("li"); li.style.setProperty("--c", color(r));
      li.append(el("span", "", RARITIES[r].name), el("span", "", RARITIES[r].points)); return li;
    }));
  }

  const FISH = '<svg viewBox="0 0 40 20" fill="FILL"><path d="M0 10Q14-3 28 10L39 1V19L28 10Q14 23 0 10Z"/></svg>';
  const KRILL = '<svg viewBox="0 0 56 46"><g fill="none" stroke="FILL" stroke-width="2" stroke-linecap="round"><path d="M9 15Q2 12 1 3M11 13Q8 6 12 1M18 21l-3 8M23 22l-1 9M29 24l1 8M33 27l3 7"/></g><path fill="FILL" d="M5 17C9 6 27 4 39 13c10 8 11 18 5 25l7 5-12 2-3-9c3-5 1-9-5-12-9-4-19 1-26-7Z"/><g stroke="#8a5a00" stroke-width="1.6" stroke-linecap="round"><path d="M23 8q3 6 0 13M31 10q1 6-3 13M39 16q-2 5-8 8M44 25q-4 2-8 3"/></g><circle cx="12" cy="14.500" r="2.200" fill="#3a2400"/></svg>';
  function celebrate(rarity) {
    const fx = $("fx"); fx.replaceChildren();
    if (calm || !rarity) return;
    fx.style.setProperty("--c", color(rarity));
    const hex = getComputedStyle(document.documentElement).getPropertyValue("--" + rarity).trim();
    const plan = {
      plankton: [["dot", 8, 7, .35]], clever: [["dot", 14, 9, .45]], schooler: [["fish", 14, 30, .6]],
      rare: [["ring", 1, 90], ["fish", 16, 34, .75], ["dot", 16, 10, .7]],
      deep: [["ring", 3, 90], ["fish", 22, 38, .9], ["dot", 34, 11, .9]],
      krillion: [["flash", 1, 0], ["ring", 4, 110], ["krill", 46, 46, 1.15], ["dot", 60, 11, 1.1]]
    }[rarity];
    const reach = Math.max(innerWidth, innerHeight) * .7;
    plan.forEach(([kind, count, size, spread]) => {
      for (let i = 0; i < count; i++) {
        const n = el("div", kind), a = Math.random() * 6.283, far = reach * (spread || 1) * (.35 + Math.random() * .65);
        if (kind === "fish" || kind === "krill") n.innerHTML = (kind === "fish" ? FISH : KRILL).replaceAll("FILL", hex);
        const put = (k, v) => n.style.setProperty(k, v);
        put("--s", size * (kind === "ring" ? 1 : .6 + Math.random() * .7) + "px");
        put("--x", Math.cos(a) * far + "px"); put("--y", Math.sin(a) * far + "px");
        put("--r", (kind === "krill" ? Math.random() * 540 - 270 : kind === "fish" ? a * 57.3 + 180 : 0) + "deg");
        put("--t", (rarity === "krillion" ? 1.8 + Math.random() * 1.6 : 1.1 + Math.random() * .9) + "s");
        put("--w", .5 + (kind === "ring" ? i * .22 : Math.random() * (rarity === "krillion" ? .8 : .2)) + "s");
        fx.append(n);
      }
    });
    setTimeout(() => { if (fx.firstChild) fx.replaceChildren(); }, 5200);
  }

  /* ---------- screens ---------- */
  function show(id) { ["home", "play", "results"].forEach(s => { $(s).hidden = s !== id; }); }

  function paintTop() {
    $("dots").replaceChildren(...QUESTIONS.map((q, i) => {
      const r = game.results[i], now = game.phase === "question" && i === game.index;
      const li = el("li", r ? (r.rarity ? "done" : "miss") : now ? "now" : "");
      if (r && r.rarity) li.style.setProperty("--c", color(r.rarity));
      li.append(el("span", "sr", `Question ${i + 1}: ${r ? (r.rarity ? RARITIES[r.rarity].name : "incorrect") : now ? "current" : "not played"}`));
      return li;
    }));
    $("score").textContent = total();
  }

  function goHome() {
    game.phase = "home"; show("home"); sink();
    const best = store.get(BEST_KEY);
    $("best").hidden = typeof best !== "number";
    $("best").textContent = `Your best dive so far is ${best} points`;
  }

  function startGame() {
    game = fresh();
    openQuestion(0);
  }

  function openQuestion(i) {
    game.phase = "question"; game.index = i; game.draft = ""; game.lastMiss = ""; game.extended = false;
    game.deadline = Date.now() + SECONDS * 1000;
    lastSaid = 0;
    save(); paintQuestion();
  }

  function paintQuestion() {
    const q = question();
    show("play"); $("reveal").hidden = true; $("ask").hidden = false;
    $("beam").className = "beam"; $("fx").replaceChildren();
    $("prompt").textContent = q.prompt;
    $("hint").textContent = q.hint || ""; $("hint").className = "";
    $("answer").value = game.draft;
    $("ask").classList.remove("enter"); void $("ask").offsetWidth; $("ask").classList.add("enter");
    paintTop(); sink(); scrollTo(0, 0);
    // Focus right inside the tap so the iPhone keyboard opens.
    $("answer").focus({ preventScroll: true });
    $("live").textContent = `Question ${game.index + 1} of 7. ${q.prompt} ${SECONDS} seconds.`;
    clearInterval(ticker); ticker = setInterval(tick, 100); tick();
  }

  function tick() {
    if (game.phase !== "question") { clearInterval(ticker); return; }
    const left = Math.min(SECONDS * 1000, game.deadline - Date.now());
    const secs = Math.max(0, Math.ceil(left / 1000));
    if ($("secs").textContent !== String(secs)) $("secs").textContent = secs;
    $("ring").style.strokeDasharray = `${Math.max(0, left / (SECONDS * 10))} 100`;
    $("timer").classList.toggle("low", secs <= 5);
    if ((secs === 10 || secs === 5) && lastSaid !== secs) { lastSaid = secs; $("live").textContent = `${secs} seconds left`; }
    if (left <= 0) timeUp();
  }

  // When time runs out, whatever is already typed still counts as the answer.
  function timeUp() {
    const typed = $("answer").value.trim();
    if (!typed) return finishQuestion({ typed: game.lastMiss || "", reason: "time" });
    const r = match(question(), typed, ARTIST_ALIASES);
    if (r.status === "clarify") return finishQuestion({ typed, reason: "vague" });
    finishQuestion({ typed, found: r.answer, reason: r.reason });
  }

  function submit() {
    if (game.phase !== "question") return;
    if (Date.now() >= game.deadline) return timeUp();
    const typed = $("answer").value.trim();
    if (!typed) return nudge("Type an answer first.");
    const r = match(question(), typed, ARTIST_ALIASES);
    if (r.status === "clarify") {
      if (!game.extended) { game.extended = true; game.deadline = Math.max(game.deadline, Date.now() + CLARIFY_SECONDS * 1000); save(); }
      return nudge("That could mean more than one thing. Be more specific.");
    }
    if (r.reason === "empty") return nudge("Type an answer first.");
    if (r.status !== "correct") {
      // Wrong guesses never end the question. Clear the box and keep the clock running.
      game.lastMiss = typed; game.draft = ""; $("answer").value = ""; save();
      return nudge(`No echo for “${typed}”. ` + (r.reason === "artist" ? "That’s an artist, so try a song title." : "Try again."));
    }
    finishQuestion({ typed, found: r.answer });
  }

  function nudge(text) {
    $("hint").textContent = text; $("hint").className = "ask";
    $("form").classList.remove("shake"); void $("form").offsetWidth; $("form").classList.add("shake");
    $("answer").focus({ preventScroll: true });
  }

  // The only place points are awarded. A question that already has a result is never scored again.
  function finishQuestion({ typed, found, reason }) {
    if (game.phase !== "question" || game.results.length !== game.index) return;
    clearInterval(ticker);
    game.results.push({
      q: question().id, typed,
      answer: found ? found.answer : "", artist: found && found.artist || "",
      explanation: found && found.explanation || "",
      rarity: found ? found.rarity : "", points: found ? RARITIES[found.rarity].points : 0,
      reason: found ? "" : reason || "none"
    });
    game.phase = "reveal";
    save(); paintReveal(true);
  }

  function paintReveal(live) {
    const r = game.results[game.index];
    $("answer").blur();
    show("play"); $("ask").hidden = true;
    const c = color(r.rarity);
    $("reveal").style.setProperty("--c", c); $("beam").style.setProperty("--c", c);
    $("reveal").className = "r-" + (r.rarity || "wrong");
    $("rTier").textContent = r.rarity ? RARITIES[r.rarity].name : "Time’s up";
    $("rAnswer").textContent = r.rarity ? r.answer : r.typed ? `“${r.typed}”` : "";
    $("rArtist").textContent = r.artist;
    $("rPoints").textContent = r.points ? `+${r.points}` : "0";
    $("rWhy").textContent = r.explanation ||
      (r.reason === "artist" ? "That’s an artist. This one needed a song title." :
       r.reason === "vague" ? "Too vague to count, and time ran out." :
       r.reason === "time" ? "No points this time." : "");
    $("next").textContent = game.index === QUESTIONS.length - 1 ? "See my results" : "Next question";
    $("reveal").hidden = false;
    $("beam").className = "beam"; void $("beam").offsetWidth;
    if (r.rarity) $("beam").classList.add("on");
    paintTop(); sink(); scrollTo(0, 0);
    // The Enter press that submitted the answer must not also skip the reveal.
    lockedUntil = Date.now() + (live ? 900 : 0);
    setTimeout(() => { if (game.phase === "reveal") $("next").focus({ preventScroll: true }); }, live ? 900 : 0);
    if (live) celebrate(r.rarity);
  }

  function next() {
    if (game.phase !== "reveal" || Date.now() < lockedUntil) return;
    lockedUntil = Date.now() + 400;
    if (game.index + 1 < QUESTIONS.length) return openQuestion(game.index + 1);
    game.phase = "results"; save();
    const best = store.get(BEST_KEY);
    if (typeof best !== "number" || total() > best) store.set(BEST_KEY, total());
    paintResults(true);
  }

  /* ---------- results ---------- */
  function paintResults(live) {
    const score = total(), right = game.results.filter(r => r.rarity).length;
    show("results"); sink(); scrollTo(0, 0);
    $("beam").className = "beam"; $("fx").replaceChildren();
    $("title").textContent = TITLES.find(t => score >= t[0])[1];
    $("sum").textContent = `${right} of 7 correct. You sank ${(score * 10).toLocaleString("en-US")} meters.`;
    countUp($("total"), score, live);
    $("strip").replaceChildren(...game.results.map((r, i) => {
      const n = el("i", r.rarity ? "" : "miss"); n.style.setProperty("--n", i);
      if (r.rarity) n.style.setProperty("--c", color(r.rarity)); return n;
    }));
    $("strip").setAttribute("aria-label", game.results.map(r => r.rarity ? RARITIES[r.rarity].name : "Incorrect").join(", "));
    $("rows").replaceChildren(...game.results.map((r, i) => {
      const li = el("li"); li.style.setProperty("--c", color(r.rarity));
      const main = el("strong", "", r.rarity ? r.answer : r.typed || "No answer"); main.dir = "auto";
      li.append(el("small", "", QUESTIONS[i].label), main, el("em", "", r.points));
      li.append(el("span", "t", r.rarity ? RARITIES[r.rarity].name : "Incorrect"), el("span"));
      const extra = [r.artist, r.rarity && r.typed.toLowerCase() !== r.answer.toLowerCase() ? `You typed “${r.typed}”` : ""].filter(Boolean).join(". ");
      if (extra) li.append(el("span", "typed", extra));
      if (r.explanation) li.append(el("span", "typed", r.explanation));
      return li;
    }));
    $("shareNote").textContent = ""; $("shareText").hidden = true;
    $("all").hidden = true; $("all").replaceChildren();
    $("showAll").setAttribute("aria-expanded", "false"); $("showAll").textContent = "Reveal all possible answers";
    if (live) $("title").focus({ preventScroll: true });
  }

  function countUp(node, to, live) {
    if (!live || calm || !to) { node.textContent = to; return; }
    const from = performance.now();
    (function step(now) {
      const t = Math.min(1, Math.max(0, (now - from) / 1100));
      node.textContent = Math.round(to * (1 - Math.pow(1 - t, 3)));
      if (t < 1) requestAnimationFrame(step);
    })(from);
  }

  function toggleAll() {
    const box = $("all"), open = box.hidden;
    if (open && !box.firstChild) box.append(...QUESTIONS.map((q, i) => {
      const d = el("details"); d.append(el("summary", "", q.prompt));
      ["krillion", "deep", "rare", "schooler", "plankton", "clever"].forEach(r => {
        const list = q.answers.filter(a => a.rarity === r); if (!list.length) return;
        const group = el("div"); group.style.setProperty("--c", color(r));
        const ul = el("ul");
        list.forEach(a => {
          const mine = game.results[i].answer === a.answer;
          const li = el("li", mine ? "yours" : "", a.answer);
          if (a.artist) li.append(el("span", "", " by " + a.artist));
          if (mine) li.append(el("span", "sr", " (your answer)"));
          ul.append(li);
        });
        group.append(el("h4", "", `${RARITIES[r].name}, ${RARITIES[r].points} points`), ul);
        list.filter(a => a.explanation).forEach(a => group.append(el("p", "why", a.explanation)));
        d.append(group);
      });
      return d;
    }));
    box.hidden = !open;
    $("showAll").setAttribute("aria-expanded", String(open));
    $("showAll").textContent = open ? "Hide all answers" : "Reveal all possible answers";
  }

  function gameLink() {
    if (GAME_LINK) return GAME_LINK;
    let framed = true; try { framed = window.top !== window; } catch (e) { /* other site */ }
    const l = location;
    if (framed || !/^https?:$/.test(l.protocol) || /^(localhost|127\.)/.test(l.hostname)) return "";
    return l.origin + l.pathname.replace(/index\.html$/, "");
  }

  function shareMessage() {
    const right = game.results.filter(r => r.rarity).length, link = gameLink();
    return `Rorillion\n${total()}/700\n\n${game.results.map(r => r.rarity ? RARITIES[r.rarity].emoji : "❌").join(" ")}\n\n${right}/7 correct` + (link ? `\n\n${link}` : "");
  }

  async function share() {
    const text = shareMessage(), touch = matchMedia("(pointer:coarse)").matches;
    if (touch && navigator.share) {
      try { await navigator.share({ text }); return; }
      catch (e) { if (e && e.name === "AbortError") return; }
    }
    try { await navigator.clipboard.writeText(text); $("shareNote").textContent = "Copied. Paste it in the group chat."; return; }
    catch (e) { /* fall through to manual copy */ }
    const box = $("shareText"); box.value = text; box.hidden = false; box.focus(); box.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch (e) { /* not supported */ }
    $("shareNote").textContent = ok ? "Copied. Paste it in the group chat." : "Select the text below and copy it.";
  }

  /* ---------- wiring ---------- */
  $("start").addEventListener("click", startGame);
  $("again").addEventListener("click", startGame);
  $("form").addEventListener("submit", e => { e.preventDefault(); submit(); });
  $("answer").addEventListener("input", e => {
    if (game.phase !== "question") return;
    game.draft = e.target.value; save();
  });
  $("answer").addEventListener("keydown", e => { if (e.key === "Enter" && e.repeat) e.preventDefault(); });
  $("submit").addEventListener("pointerdown", e => e.preventDefault()); // keep the keyboard open
  $("next").addEventListener("click", next);
  $("share").addEventListener("click", share);
  $("showAll").addEventListener("click", toggleAll);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) tick(); });

  // Shrink the question layout when the phone keyboard is open.
  const vv = window.visualViewport;
  const fit = () => {
    document.body.classList.toggle("short", (vv ? vv.height * vv.scale : innerHeight) < 520);
    if (game.phase === "question" && scrollY) scrollTo(0, 0);
  };
  if (vv) vv.addEventListener("resize", fit); else addEventListener("resize", fit);

  decorate(); fit();
  const saved = store.get(SAVE_KEY);
  // Opening the link starts fresh after a finished or abandoned game. A refresh always keeps your place.
  const nav = performance.getEntriesByType("navigation")[0];
  const refreshed = !!nav && nav.type === "reload";
  const over = saved && (saved.phase === "results" || Date.now() - saved.deadline > 10 * 60 * 1000);
  if (isUsable(saved) && (refreshed || !over)) {
    game = saved;
    if (game.phase === "question") paintQuestion();
    else if (game.phase === "reveal") paintReveal(false);
    else paintResults(false);
  } else goHome();
})();
