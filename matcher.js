/* Rorillion answer matcher. Runs fully in the browser (and in Node for tests).
   Order: normalize, exact, alias, vague check, word order, fuzzy (typos). */
(function (root, factory) {
  const api = factory();
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.RorillionMatcher = api;
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  const RARITIES = {
    plankton: { name: "Plankton", points: 10, emoji: "⚪" },
    clever:   { name: "Too Clever", points: 15, emoji: "🟠" },
    schooler: { name: "Schooler", points: 30, emoji: "🔵" },
    rare:     { name: "Rare", points: 60, emoji: "🟣" },
    deep:     { name: "Deep Cut", points: 85, emoji: "🩷" },
    krillion: { name: "One in a Krillion", points: 100, emoji: "🟡" }
  };

  const LETTERS = { "ø": "o", "æ": "ae", "œ": "oe", "ß": "ss", "ł": "l", "đ": "d", "ð": "d" };
  const ROMAN = { ii: "2", iii: "3", iv: "4" };
  const LAST_WORD_NUMBERS = { i: "1", one: "1", two: "2", three: "3", four: "4", five: "5" };

  function normalize(text) {
    const s = String(text == null ? "" : text).toLowerCase()
      .replace(/[øæœßłđð]/g, c => LETTERS[c])
      .normalize("NFKD").replace(/\p{M}/gu, "").normalize("NFC")
      .replace(/['’‘`´ʼ"“”]/g, "")
      .replace(/&/g, " and ")
      .replace(/\+/g, " plus ")
      .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    if (!s) return "";
    const words = s.split(" ");
    return words.map((w, i) => {
      if (ROMAN[w]) return ROMAN[w];
      if (w === "versus") return "vs";
      if (w === "part") return "pt";
      if (i > 0 && i === words.length - 1 && LAST_WORD_NUMBERS[w]) return LAST_WORD_NUMBERS[w];
      return w;
    }).join(" ");
  }

  const squash = s => s.replace(/ /g, "");
  const numbersIn = s => (s.match(/\d+/g) || []).join("");
  const dropArticle = s => s.replace(/^(the|a|an) (?=\S)/, "");
  const sortWords = s => s.split(" ").sort().join(" ");

  // Damerau-Levenshtein (optimal string alignment): swapped letters cost 1.
  function distance(a, b) {
    if (a === b) return 0;
    let before = [], prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const row = [i];
      for (let j = 1; j <= b.length; j++) {
        const cost = a[i - 1] === b[j - 1] ? 0 : 1;
        row[j] = Math.min(row[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          row[j] = Math.min(row[j], before[j - 2] + 1);
      }
      before = prev; prev = row;
    }
    return prev[b.length];
  }

  // Typos allowed for the whole answer. Four letters or fewer must be exact.
  function allowedTypos(length) {
    if (length <= 4) return 0;
    if (length <= 7) return 1;
    if (length <= 12) return 2;
    if (length <= 20) return 3;
    return 4;
  }
  // Typos allowed inside one word, so "Google Maps" can never become "Google Chat".
  const allowedInWord = n => n <= 5 ? 1 : n <= 8 ? 2 : 3;

  // Distance if the guess is close enough to the form, otherwise Infinity.
  function closeness(guess, form) {
    if (guess.numbers !== form.numbers) return Infinity;       // 2 is never 3
    const shorter = Math.min(guess.squashed.length, form.squashed.length);
    let limit = allowedTypos(shorter);
    if (!limit) return Infinity;
    const a = guess.text.split(" "), b = form.text.split(" ");
    if (a.length !== b.length) limit = Math.max(1, limit - 1);
    if (Math.abs(guess.squashed.length - form.squashed.length) > limit) return Infinity;
    if (shorter <= 6 && guess.squashed[0] !== form.squashed[0]) return Infinity;
    const d = distance(guess.squashed, form.squashed);
    if (d > limit) return Infinity;
    if (a.length === b.length && a.length > 1) {
      for (let i = 0; i < a.length; i++)
        if (distance(a[i], b[i]) > allowedInWord(Math.min(a[i].length, b[i].length))) return Infinity;
    }
    return d;
  }

  const makeForm = (text, target) => {
    const t = normalize(text);
    return { text: t, squashed: squash(t), numbers: numbersIn(t), target };
  };

  const cache = new WeakMap();
  function indexFor(question, artistAliases) {
    if (cache.has(question)) return cache.get(question);
    const forms = [], exact = new Map(), sorted = new Map(), conflicts = [];
    const add = (text, target, soft) => {
      const f = makeForm(text, target);
      if (!f.squashed) return;
      const holder = exact.get(f.squashed);
      if (holder !== undefined) {
        if (holder !== target && !soft) conflicts.push({ form: f.text, a: holder, b: target });
        return;
      }
      exact.set(f.squashed, target);
      forms.push(f);
      const key = sortWords(f.text);
      if (f.text.includes(" ")) sorted.set(key, sorted.has(key) && sorted.get(key) !== target ? null : target);
    };
    question.answers.forEach((x, i) => add(x.answer, i));
    question.answers.forEach((x, i) => (x.aliases || []).forEach(a => add(a, i)));
    (question.vague || []).forEach(v => add(v, "vague"));
    // Softer forms never override anything above.
    question.answers.forEach((x, i) => {
      [x.answer, ...(x.aliases || [])].forEach(a => {
        const bare = dropArticle(normalize(a));
        if (bare !== normalize(a) && bare.length >= 5) add(bare, i, true);
      });
      if (question.songs && x.artist) {
        const names = x.artist.split(/, (?=Shing02)/).flatMap(n => [n, ...((artistAliases || {})[n] || [])]);
        names.push(x.artist);
        [x.answer, ...(x.aliases || [])].forEach(t => names.forEach(n => {
          add(`${t} ${n}`, i, true); add(`${t} by ${n}`, i, true); add(`${n} ${t}`, i, true);
        }));
      }
    });
    if (question.songs) question.answers.forEach(x => {
      if (x.artist) [x.artist, ...((artistAliases || {})[x.artist] || [])].forEach(n => add(n, "artist", true));
    });
    const built = { forms, exact, sorted, conflicts };
    cache.set(question, built);
    return built;
  }

  // The guess itself plus tidied versions ("the X", "X app", "X (Live)", "X season 2").
  function guessVariants(question, raw) {
    const list = [];
    const push = t => { const n = normalize(t); if (n && !list.includes(n)) list.push(n); };
    push(raw);
    let r = String(raw);
    if (question.songs) {
      const tag = "live|remaster(?:ed)?|version|edit|acoustic|demo|feat|ft|featuring|with|from|deluxe|bonus";
      push(r.replace(new RegExp(`[([][^)\\]]*\\b(?:${tag})\\b[^)\\]]*[)\\]]`, "gi"), " "));
      push(r.replace(new RegExp(`\\s[-–—]\\s.*\\b(?:${tag})\\b.*$`, "i"), " "));
      push(r.replace(/\s(?:feat|ft|featuring)\b.*$/i, " "));
      push(r.replace(/\s(?:live(?: at .*)?|acoustic|(?:\d{4} )?remaster(?:ed)?(?: \d{4})?)$/i, " "));
    }
    if (question.seasons) push(r.replace(/[\s:,(-]+(?:season|series|s)\s*\d+.*$/i, " "));
    (question.ignoreEndings || []).forEach(e => {
      list.slice().forEach(n => { if (n.endsWith(" " + e)) push(n.slice(0, -e.length - 1)); });
    });
    list.slice().forEach(n => push(dropArticle(n)));
    return list;
  }

  /* Returns one of:
     { status: "correct", answer, index, how }
     { status: "clarify" }            too vague, or two answers equally close
     { status: "incorrect", reason }  reason: "none" | "artist" | "empty" */
  function match(question, raw, artistAliases) {
    const idx = indexFor(question, artistAliases);
    const guesses = guessVariants(question, raw);
    if (!guesses.length) return { status: "incorrect", reason: "empty" };
    const finish = (target, how) =>
      target === "vague" ? { status: "clarify" } :
      target === "artist" ? { status: "incorrect", reason: "artist" } :
      { status: "correct", index: target, answer: question.answers[target], how };

    for (const g of guesses) {
      const hit = idx.exact.get(squash(g));
      if (hit !== undefined) return finish(hit, "exact");
    }
    for (const g of guesses) {
      const hit = g.includes(" ") ? idx.sorted.get(sortWords(g)) : undefined;
      if (hit !== undefined && hit !== null) return finish(hit, "word order");
    }
    const best = new Map();
    for (const g of guesses) {
      const guess = makeForm(g);
      for (const f of idx.forms) {
        const d = closeness(guess, f);
        if (d < (best.has(f.target) ? best.get(f.target) : Infinity)) best.set(f.target, d);
      }
    }
    const ranked = [...best].sort((a, b) => a[1] - b[1]);
    if (!ranked.length) return { status: "incorrect", reason: "none" };
    if (ranked.length > 1 && ranked[1][1] === ranked[0][1]) return { status: "clarify" };
    return finish(ranked[0][0], "typo");
  }

  // Checks the whole question database. Returns a list of problems (empty = good).
  function validate(questions, artistAliases) {
    const problems = [];
    if (questions.length !== 7) problems.push(`Expected 7 questions, found ${questions.length}`);
    questions.forEach((q, n) => {
      const at = `Q${n + 1} (${q.label})`, seen = new Map(), counts = {};
      q.answers.forEach(x => {
        if (!RARITIES[x.rarity]) problems.push(`${at}: unknown rarity "${x.rarity}" on ${x.answer}`);
        counts[x.rarity] = (counts[x.rarity] || 0) + 1;
        const key = squash(normalize(x.answer));
        if (seen.has(key)) problems.push(`${at}: duplicate answer ${x.answer}`);
        seen.set(key, x);
      });
      if (counts.krillion !== 1) problems.push(`${at}: needs exactly one krillion answer, has ${counts.krillion || 0}`);
      if (q.expected) for (const r in RARITIES)
        if ((q.expected[r] || 0) !== (counts[r] || 0))
          problems.push(`${at}: expected ${q.expected[r] || 0} ${r}, found ${counts[r] || 0}`);
      const name = t => typeof t === "number" ? q.answers[t].answer : t;
      indexFor(q, artistAliases).conflicts.forEach(c =>
        problems.push(`${at}: "${c.form}" is claimed by both ${name(c.a)} and ${name(c.b)}`));
    });
    return problems;
  }

  return { RARITIES, normalize, distance, match, validate };
});
