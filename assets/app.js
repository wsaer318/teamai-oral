/* TeamAI · préparation de la soutenance.
   Lit script_presentation.md et questions_reponses.md, puis construit les deux onglets.
   Modifier un fichier Markdown suffit : la page se met à jour au prochain chargement. */
(() => {
  "use strict";

  const PEOPLE = {
    linda:  { name: "Linda",  full: "Linda Boukhit" },
    bachar: { name: "Bachar", full: "Bachar Ben Slama" },
    alain:  { name: "Alain",  full: "Alain Evina" },
    nassim: { name: "Nassim", full: "Nassim Mezzai" },
  };
  const ORDER = ["linda", "bachar", "alain", "nassim"];
  const STORE = "teamai-oral";
  const $ = (sel, root = document) => root.querySelector(sel);
  const el = (tag, attrs = {}, html = "") => {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v === false || v == null) continue;
      if (k === "dataset") Object.assign(node.dataset, v);
      else node.setAttribute(k, v === true ? "" : v);
    }
    if (html) node.innerHTML = html;
    return node;
  };
  const saved = (() => { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } })();
  const save = () => { try { localStorage.setItem(STORE, JSON.stringify(saved)); } catch { /* navigation privée */ } };

  const state = { tab: "script", person: saved.person || "tous", slides: [], groups: [], allQ: [] };

  /* ---------- Markdown minimal ---------- */
  const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const inline = (s) => esc(s)
    .replace(/`([^`]+)`/g, "<code>$1</code>")
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/(\d) (?=\d{3}(?!\d))/g, "$1&nbsp;")
    .replace(/ ([:;?!»])/g, "&nbsp;$1").replace(/« /g, "«&nbsp;");
  const keyOf = (name) => name.trim().split(/\s+/)[0].normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
  const words = (s) => (s.match(/[\p{L}\p{N}][\p{L}\p{N}'’,.-]*/gu) || []).length;
  const fmt = (sec) => { sec = Math.max(0, Math.round(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`; };
  const fmtLong = (sec) => { const m = Math.floor(sec / 60), s = sec % 60; return m ? (s ? `${m} min ${String(s).padStart(2, "0")}` : `${m} min`) : `${s} s`; };

  /** Paragraphes et listes ; les tableaux Markdown sont ignorés (le déroulé les remplace). */
  function blocks(lines) {
    let html = "", para = [], list = null;
    const flushP = () => { if (para.length) { html += `<p>${inline(para.join(" "))}</p>`; para = []; } };
    const flushL = () => { if (list) { html += `<ul>${list.map((i) => `<li>${inline(i)}</li>`).join("")}</ul>`; list = null; } };
    for (const raw of lines) {
      const l = raw.trim();
      if (!l || l === "---") { flushP(); flushL(); continue; }
      if (l.startsWith("|")) { flushP(); flushL(); continue; }
      if (/^[-*] /.test(l)) { flushP(); (list ||= []).push(l.slice(2)); continue; }
      flushL(); para.push(l);
    }
    flushP(); flushL();
    return html;
  }
  const paragraphs = (lines) => lines.join("\n").split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean);
  const items = (lines) => lines.map((l) => l.trim()).filter((l) => /^[-*] /.test(l)).map((l) => l.slice(2));

  /* ---------- Lecture du script ---------- */
  function parseScript(md) {
    const intro = [], slides = [];
    let mode = "intro", speaker = null, cur = null;
    for (const line of md.split(/\r?\n/)) {
      let m;
      if (line.startsWith("# ")) continue;
      if ((m = line.match(/^## (.+?)\s*\(/))) { mode = "body"; speaker = keyOf(m[1]); cur = null; continue; }
      if ((m = line.match(/^### Diapositive (\d+)\s*:\s*(.+?)\s*\((\d+)\s*s\)\s*$/))) {
        cur = { n: +m[1], title: cap(m[2]), dur: +m[3], speaker, spoken: [], notes: [], inNotes: false };
        slides.push(cur); continue;
      }
      if (line.trim() === "---") { if (mode === "intro") mode = "body"; cur = null; continue; }
      if (mode === "intro") { intro.push(line); continue; }
      if (!cur) continue;
      if (/^\*\*À savoir\*\*\s*$/.test(line.trim())) { cur.inNotes = true; continue; }
      (cur.inNotes ? cur.notes : cur.spoken).push(line);
    }
    slides.sort((a, b) => a.n - b.n);
    for (const s of slides) { s.paras = paragraphs(s.spoken); s.items = items(s.notes); s.words = words(s.paras.join(" ")); }
    return { intro, slides };
  }

  /* ---------- Lecture des questions ---------- */
  function parseQA(md) {
    const intro = [], groups = [];
    let mode = "intro", g = null, q = null;
    for (const line of md.split(/\r?\n/)) {
      let m;
      if (line.startsWith("# ")) continue;
      if ((m = line.match(/^## (.+)$/))) {
        mode = "body";
        const h = m[1].trim();
        if (/transverse/i.test(h)) g = { key: "tous", name: "Questions transverses", domain: "pour toute l'équipe", items: [] };
        else { const [name, domain = ""] = h.split(/\s+:\s+/); g = { key: keyOf(name), name: name.trim(), domain, items: [] }; }
        groups.push(g); q = null; continue;
      }
      if (line.trim() === "---") { if (mode === "intro") mode = "body"; q = null; continue; }
      if (mode === "intro") { intro.push(line); continue; }
      if (!g) continue;
      if ((m = line.match(/^\*\*([A-Z]\d+)\.\s+(.+?)\*\*\s*$/))) { q = { id: m[1], q: m[2], a: [], group: g }; g.items.push(q); continue; }
      if (q) q.a.push(line);
    }
    for (const gr of groups) for (const it of gr.items) {
      let text = it.a.join("\n").trim(), src = "";
      const sm = text.match(/\s*\(((?:ch\.|annexe)[^()]*)\)\.?\s*$/);
      if (sm) { src = sm[1]; text = text.slice(0, sm.index).trim() + "."; }
      it.answer = paragraphs(text.split("\n")); it.src = src;
    }
    return { intro, groups };
  }

  /* ---------- Filtre par personne ---------- */
  function renderPeople() {
    const box = $("#people");
    box.innerHTML = "";
    for (const key of ["tous", ...ORDER]) {
      const b = el("button", { type: "button", class: "chip", "data-p": key, "aria-pressed": String(state.person === key) },
        `<span class="dot"></span>${key === "tous" ? "Toute l'équipe" : PEOPLE[key].name}`);
      b.addEventListener("click", () => { state.person = key; saved.person = key; save(); renderPeople(); applyFilter(); });
      box.append(b);
    }
  }
  function applyFilter() {
    const p = state.person;
    document.querySelectorAll(".slide").forEach((n) => { n.hidden = p !== "tous" && n.dataset.p !== p; });
    document.querySelectorAll(".seg").forEach((n) => n.classList.toggle("dim", p !== "tous" && n.dataset.p !== p));
    document.querySelectorAll(".qa-group").forEach((n) => { n.hidden = p !== "tous" && n.dataset.p !== p && n.dataset.p !== "tous"; });
    renderStats();
    if (state.slides.length) chrono.reset();
  }

  /* ---------- Onglet script ---------- */
  const relayIcon = '<svg width="26" height="14" viewBox="0 0 26 14" aria-hidden="true"><path d="M1 7.5c6-1.5 13-1.2 22-.5M17 2l6 5-6 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function renderScript(data) {
    state.slides = data.slides;
    $("#script-intro").innerHTML = blocks(data.intro);

    const tl = $("#timeline"), lg = $("#legend"), list = $("#slides");
    tl.innerHTML = ""; lg.innerHTML = ""; list.innerHTML = "";
    const totals = {};
    data.slides.forEach((s, i) => {
      totals[s.speaker] = (totals[s.speaker] || 0) + s.dur;
      const seg = el("button", { type: "button", class: "seg", "data-p": s.speaker, "data-n": s.n, style: `--d:${s.dur}`, title: `Diapositive ${s.n} · ${s.title} · ${PEOPLE[s.speaker]?.name} · ${s.dur} s` },
        `<b>${s.n}</b><small>${esc(PEOPLE[s.speaker]?.name || "")} · ${s.dur} s</small>`);
      seg.addEventListener("click", () => $(`#diapo-${s.n}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
      tl.append(seg);

      const card = el("article", { class: "slide", id: `diapo-${s.n}`, "data-p": s.speaker });
      const spoken = s.paras.map((p, j) => {
        const isRelay = j === s.paras.length - 1 && p.length < 70 && ORDER.some((k) => new RegExp(`\\b${PEOPLE[k].name}\\b`).test(p)) && /\.$/.test(p);
        if (isRelay) {
          const who = ORDER.find((k) => new RegExp(`\\b${PEOPLE[k].name}\\b`).test(p));
          return `<p class="relay" data-p="${who}" style="color:var(--c)">${relayIcon}<span>${inline(p)}</span></p>`;
        }
        const html = inline(p).replace(/\[([^\]]+)\]/g, '<span class="optional">$1</span>');
        return `<p>${html}</p>`;
      }).join("");
      card.innerHTML = `
        <div class="slide-main">
          <div class="slide-head">
            <div class="slide-num">${String(s.n).padStart(2, "0")}</div>
            <div class="slide-title">
              <h2>${inline(s.title)}</h2>
              <div class="meta"><span class="pill">${esc(PEOPLE[s.speaker]?.full || s.speaker)}</span><span class="tag">${s.dur} s</span><span class="tag">${s.words} mots</span></div>
            </div>
          </div>
          <div class="spoken">${spoken}</div>
        </div>
        ${s.items.length ? `<aside class="notes"><h3>À savoir <small>ne pas lire</small></h3><ul>${s.items.map((t) => `<li>${inline(t)}</li>`).join("")}</ul></aside>` : ""}`;
      list.append(card);
    });
    for (const k of ORDER) if (totals[k]) {
      lg.append(el("span", { "data-p": k }, `<i></i><b>${PEOPLE[k].name}</b> ${fmtLong(totals[k])}`));
    }
  }

  function renderStats() {
    if (!state.slides.length) return;
    const p = state.person;
    const mine = p === "tous" ? state.slides : state.slides.filter((s) => s.speaker === p);
    const dur = mine.reduce((a, s) => a + s.dur, 0), w = mine.reduce((a, s) => a + s.words, 0);
    $("#script-stats").innerHTML = `
      <div><dt>${p === "tous" ? "durée cible" : "ton temps de parole"}</dt><dd>${fmtLong(dur)}</dd></div>
      <div><dt>diapositives</dt><dd>${mine.length}</dd></div>
      <div><dt>mots à dire</dt><dd>${w.toLocaleString("fr-FR")}</dd></div>
      <div><dt>${p === "tous" ? "orateurs" : "diapos"}</dt><dd>${p === "tous" ? "4" : mine.map((s) => s.n).join(", ")}</dd></div>`;
  }

  /* ---------- Chronomètre ---------- */
  const chrono = {
    running: false, startedAt: 0, acc: 0, idx: 0, laps: [], timer: null, list: [], target: 0,
    elapsed() { return this.acc + (this.running ? (performance.now() - this.startedAt) / 1000 : 0); },
    current() { return this.elapsed() - this.laps.reduce((a, b) => a + b, 0); },
    toggle() {
      if (this.idx >= this.list.length) this.reset();
      if (this.running) { this.acc = this.elapsed(); this.running = false; clearInterval(this.timer); }
      else { this.startedAt = performance.now(); this.running = true; this.timer = setInterval(() => this.paint(), 200); this.focus(); }
      this.paint();
    },
    next() {
      if (!this.running && !this.acc) return;
      this.laps.push(this.current()); this.idx++;
      if (this.idx >= this.list.length) { this.acc = this.elapsed(); this.running = false; clearInterval(this.timer); this.recap(); }
      else this.focus();
      this.paint();
    },
    /* Toute l'équipe : les 13 diapositives. Une personne : seulement les siennes, avec son temps cible. */
    reset() {
      clearInterval(this.timer); Object.assign(this, { running: false, acc: 0, idx: 0, laps: [] });
      const p = state.person;
      this.list = p === "tous" ? state.slides : state.slides.filter((s) => s.speaker === p);
      this.target = this.list.reduce((a, s) => a + s.dur, 0);
      $("#ch-target").textContent = fmt(this.target);
      $("#ch-label").textContent = p === "tous" ? "répétition de toute l'équipe" : `répétition solo · ${PEOPLE[p].name}`;
      $("#ch-recap").hidden = true; this.paint();
      document.querySelectorAll(".slide.live, .seg.live").forEach((n) => n.classList.remove("live"));
    },
    focus() {
      document.querySelectorAll(".slide.live, .seg.live").forEach((n) => n.classList.remove("live"));
      const s = this.list[this.idx]; if (!s) return;
      const card = $(`#diapo-${s.n}`); card?.classList.add("live");
      $(`.seg[data-n="${s.n}"]`)?.classList.add("live");
      if (card && !card.hidden && state.tab === "script") card.scrollIntoView({ behavior: "smooth", block: "start" });
    },
    paint() {
      const total = this.elapsed(), target = this.target || 480;
      $("#ch-total").textContent = fmt(total);
      const tb = $("#ch-total-bar"); tb.style.width = `${Math.min(100, (total / target) * 100)}%`; tb.classList.toggle("over", total > target);
      const s = this.list[this.idx], cur = $("#ch-current"), sb = $("#ch-slide-bar");
      if (s) {
        const c = this.current(), over = c > s.dur;
        cur.innerHTML = `<span class="t${over ? " over" : ""}">${fmt(c)} / ${fmt(s.dur)}</span>Diapo <b>${s.n}</b> · ${esc(PEOPLE[s.speaker]?.name || "")}<span class="sep"></span>${esc(s.title)}`;
        sb.style.width = `${Math.min(100, (c / s.dur) * 100)}%`; sb.classList.toggle("over", over);
      } else {
        cur.innerHTML = `<b>Répétition terminée.</b> ${total > target ? `Dépassement de ${fmt(total - target)}.` : `Marge de ${fmt(target - total)}.`}`;
        sb.style.width = "100%"; sb.classList.toggle("over", total > target);
      }
      $("#ch-toggle").textContent = this.running ? "Pause" : (this.acc && this.idx < this.list.length ? "Reprendre" : "Démarrer");
      $("#ch-next").disabled = !this.running;
    },
    recap() {
      const box = $("#ch-recap"); box.hidden = false;
      box.innerHTML = this.list.map((s, i) => {
        const t = this.laps[i] || 0, d = Math.round(t - s.dur);
        return `<li><b>${s.n}</b><span>${esc(PEOPLE[s.speaker]?.name || "")}</span><span>${fmt(t)}</span><span class="d ${d > 3 ? "over" : d < -3 ? "under" : ""}">${d > 0 ? "+" : d < 0 ? "−" : "±"}${Math.abs(d)} s</span></li>`;
      }).join("");
    },
  };
  $("#ch-toggle").addEventListener("click", () => chrono.toggle());
  $("#ch-next").addEventListener("click", () => chrono.next());
  $("#ch-reset").addEventListener("click", () => chrono.reset());

  /* ---------- Onglet questions ---------- */
  const chevron = '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  saved.ok ||= [];

  function renderQA(data) {
    state.groups = data.groups; state.allQ = data.groups.flatMap((g) => g.items);
    $("#qa-intro").innerHTML = blocks(data.intro);
    const box = $("#qa-groups"); box.innerHTML = "";
    for (const g of data.groups) {
      const sec = el("section", { class: "qa-group", "data-p": g.key });
      sec.innerHTML = `<div class="qa-group-head"><h2>${esc(g.key === "tous" ? g.name : PEOPLE[g.key]?.full || g.name)}</h2><span class="domain">${esc(g.domain)}</span><span class="count">${g.items.length} questions</span></div>`;
      const grid = el("div", { class: "qa-grid" });
      for (const it of g.items) {
        const card = el("article", { class: "qa", id: `q-${it.id}`, "data-p": g.key });
        card.innerHTML = `
          <div class="qa-top"><span class="qa-id">${it.id}</span><p class="qa-q">${inline(it.q)}</p></div>
          <div class="qa-a" hidden>${it.answer.map((p) => `<p>${inline(p)}</p>`).join("")}${it.src ? `<span class="src">Rapport · ${esc(it.src)}</span>` : ""}</div>
          <div class="qa-foot">
            <button class="link-btn" type="button" aria-expanded="false">${chevron}<span>Voir la réponse</span></button>
            <label class="check"><input type="checkbox" ${saved.ok.includes(it.id) ? "checked" : ""}> je sais répondre</label>
          </div>`;
        const btn = $(".link-btn", card), ans = $(".qa-a", card), chk = $("input", card);
        btn.addEventListener("click", () => toggleAnswer(btn, ans));
        chk.addEventListener("change", () => {
          saved.ok = chk.checked ? [...new Set([...saved.ok, it.id])] : saved.ok.filter((x) => x !== it.id);
          save(); card.classList.toggle("ok", chk.checked); renderProgress();
        });
        card.classList.toggle("ok", chk.checked);
        grid.append(card);
      }
      sec.append(grid); box.append(sec);
    }
    renderProgress();
  }
  function toggleAnswer(btn, ans, force) {
    const open = force ?? ans.hidden;
    ans.hidden = !open; btn.setAttribute("aria-expanded", String(open));
    $("span", btn).textContent = open ? "Masquer la réponse" : "Voir la réponse";
  }
  function renderProgress() {
    const total = state.allQ.length, done = state.allQ.filter((q) => saved.ok.includes(q.id)).length;
    $("#qa-done").textContent = done; $("#qa-total").textContent = total;
    $("#qa-bar").style.width = total ? `${(done / total) * 100}%` : "0";
  }
  let allOpen = false;
  $("#qa-expand").addEventListener("click", () => {
    allOpen = !allOpen;
    document.querySelectorAll(".qa").forEach((c) => toggleAnswer($(".link-btn", c), $(".qa-a", c), allOpen));
    $("#qa-expand").textContent = allOpen ? "Masquer toutes les réponses" : "Afficher toutes les réponses";
  });

  /* Question au hasard, prise dans le filtre en cours, en évitant de retomber sur la précédente. */
  let lastQ = null;
  function randomQuestion() {
    const p = state.person;
    let pool = state.allQ.filter((q) => p === "tous" || q.group.key === p || q.group.key === "tous");
    if (pool.length > 1) pool = pool.filter((q) => q !== lastQ);
    const q = pool[Math.floor(Math.random() * pool.length)]; if (!q) return;
    lastQ = q;
    const who = $("#modal-who");
    who.dataset.p = q.group.key;
    who.textContent = `${q.id} · ${q.group.key === "tous" ? "question transverse" : PEOPLE[q.group.key]?.full}`;
    $("#modal-q").innerHTML = inline(q.q);
    $("#modal-a").innerHTML = q.answer.map((x) => `<p>${inline(x)}</p>`).join("") + (q.src ? `<span class="src">Rapport · ${esc(q.src)}</span>` : "");
    $("#modal-a").hidden = true; $("#modal-reveal").hidden = false;
    $("#modal").hidden = false; $("#modal-reveal").focus();
  }
  $("#qa-random").addEventListener("click", randomQuestion);
  $("#modal-next").addEventListener("click", randomQuestion);
  $("#modal-reveal").addEventListener("click", () => { $("#modal-a").hidden = false; $("#modal-reveal").hidden = true; });
  $("#modal-close").addEventListener("click", () => { $("#modal").hidden = true; });
  $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") $("#modal").hidden = true; });

  /* ---------- Onglets et clavier ---------- */
  function route() {
    state.tab = location.hash === "#questions" ? "questions" : "script";
    $("#tab-script").hidden = state.tab !== "script";
    $("#tab-questions").hidden = state.tab !== "questions";
    document.querySelectorAll(".tabs a").forEach((a) => a.classList.toggle("active", a.dataset.tab === state.tab));
  }
  window.addEventListener("hashchange", () => { $("#modal").hidden = true; route(); window.scrollTo({ top: 0 }); });
  document.addEventListener("keydown", (e) => {
    if (e.target.closest("input, textarea, button") && e.key === " ") return;
    if (!$("#modal").hidden) { if (e.key === "Escape") $("#modal").hidden = true; return; }
    if (state.tab !== "script" || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === " ") { e.preventDefault(); chrono.toggle(); }
    else if (e.key === "ArrowRight") { e.preventDefault(); chrono.next(); }
    else if (e.key.toLowerCase() === "r") chrono.reset();
  });

  /* ---------- Chargement ---------- */
  async function load(path) {
    const r = await fetch(path, { cache: "no-cache" });
    if (!r.ok) throw new Error(`${path} : ${r.status}`);
    return r.text();
  }
  renderPeople(); route();
  Promise.all([load("script_presentation.md"), load("questions_reponses.md")])
    .then(([script, qa]) => {
      renderScript(parseScript(script)); renderQA(parseQA(qa));
      $("#loading").hidden = true; applyFilter(); route();
    })
    .catch((err) => {
      $("#loading").innerHTML = `Impossible de lire les fichiers Markdown (${esc(err.message)}).<br>Ouvrez la page depuis un serveur web, pas en double-cliquant sur le fichier.`;
    });
})();
