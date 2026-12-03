import { createClient } from "@supabase/supabase-js";

    const CLIENT_KEY = "muro-campus-client";
    const MINE_KEY = "muro-campus-my-reactions";
    const COLORS = ["sun", "rose", "mint", "sky", "lilac", "peach"];
    const REACTIONS = [
      { key: "heart", emoji: "❤️", label: "Me encanta" },
      { key: "clap", emoji: "👏", label: "Aplausos" },
      { key: "smile", emoji: "😊", label: "Me alegró el día" },
      { key: "hug", emoji: "🤗", label: "Abrazo" }
    ];
    const GAP = 14;           // separación mínima entre post-its
    const PAD = 14;           // margen con el borde del corcho
    const SPREAD = 30;        // aire que se deja al acomodar post-its nuevos (para que se puedan mover)
    const EXTRA_ROOM = 170;   // espacio libre bajo el último post-it
    const MIN_BOARD_H_FALLBACK = 520;
    const MOVE_STEP = 6;      // paso máximo al arrastrar (evita "saltar" sobre otro post-it)
    const KEY_STEP = 16;      // píxeles por flecha del teclado

    const board = document.getElementById("board");
    const form = document.getElementById("form");
    const messageInput = document.getElementById("message");
    const counter = document.getElementById("counter");
    const error = document.getElementById("error");
    const stat = document.getElementById("stat");
    const scroll = document.getElementById("scroll");
    const sheet = document.getElementById("sheet");
    const openBtn = document.getElementById("openForm");
    const closeBtn = document.getElementById("closeForm");
    const submitBtn = form.querySelector('button[type="submit"]');
    function minH() { return scroll.clientHeight || MIN_BOARD_H_FALLBACK; }

    // ---- filtro ----
    // Para agregar o quitar palabras, edita estas listas. Todo se compara
    // sin acentos, en minúsculas y entendiendo "p.u.t.a", "pu7a", "puuuta", etc.
    const PROFANITY = [
      /^(re)?put(o|a|os|as|ad[ao]s?|az[oa]s?|isim[ao]s?)$/,
      /^pendej\w*$/, /^cabron\w*$/, /^ching\w*$/, /^mierd\w*$/,
      /^verg(a|as|on|ona|ones|azo|azos|ota)$/,
      /^cul(o|os|er[oa]s?)$/,
      /^jod(er|ete|ido|ida|idos|idas|e|ienda)$/,
      /^carajo\w*$/, /^gilipoll\w*$/, /^hijueput\w*$/, /^(hdp|ptm)$/,
      /^pinch(e|es)$/,
      /^mamad(a|as)$/, /^mames$/,
      /^maric(a|as|on|ones|ona|onas)$/, /^jotos?$/,
      /^cojon\w*$/, /^cojud\w*$/, /^cagad\w*$/, /^cagon\w*$/, /^punet\w*$/,
      /^idiot\w*$/, /^imbecil\w*$/, /^estupid\w*$/,
      /^sidos[oa]s?$/,
      /^fuck\w*$/, /^fuk$/, /^fck\w*$/, /^shit(s|ty|head)?$/, /^bitch\w*$/,
      /^asshole\w*$/, /^dicks?$/, /^bastard\w*$/, /^cunt\w*$/, /^whore\w*$/,
      /^slut\w*$/, /^nigg(a|er)\w*$/, /^fag(got)?s?$/, /^retard\w*$/, /^(wtf|stfu)$/
    ];

    // Insultos que solo cuentan cuando van dirigidos a alguien ("eres ...", "te ves ...").
    const INSULTS = new Set([
      "tonto", "tonta", "tontos", "tontas", "menso", "mensa", "mensos", "baboso", "babosa", "babosos",
      "inutil", "inutiles", "fracaso", "fracasado", "fracasada", "fracasados",
      "perdedor", "perdedora", "perdedores", "loser",
      "feo", "fea", "feos", "feas", "gordo", "gorda", "gordos", "gordas",
      "asqueroso", "asquerosa", "asquerosos", "asco", "naco", "naca", "nacos", "nacas",
      "zorra", "perra", "zorras", "perras", "basura", "lacra", "estorbo",
      "ridiculo", "ridicula", "patetico", "patetica", "retrasado", "retrasada", "subnormal",
      "mediocre", "insoportable", "odioso", "odiosa", "rata", "cerdo", "cerda", "puerco",
      "bestia", "torpe", "ignorante", "payaso", "payasa", "desastre", "mugroso", "mugrosa"
    ]);
    const TRIGGERS = new Set(["eres", "eras", "sos", "son", "estas", "pareces", "ves", "ustedes", "tu", "tus"]);
    const NEGATORS = new Set(["no", "nunca", "jamas", "ni", "nadie"]);

    // Frases hostiles (ya sin acentos).
    const HOSTILE = [
      /\b(te|los|las|lo|la) odio\b/,
      /\bodio (a )?(todos|todas|a la gente|esta gente)\b/,
      /\b(ojala )?(que )?te (mueras|muera)\b/,
      /\bojala (que )?te (vaya mal|pase algo|atropelle|expulsen|corran|reprueben)\b/,
      /\b(matate|muerete|suicidate|largate|callate)\b/,
      /\bdate de baja\b/, /\bcierra la boca\b/, /\bno te soporto\b/,
      /\bte voy a (matar|golpear|partir|romper|reventar|acabar)\b/,
      /\bnadie te (quiere|necesita|soporta|aguanta|extrana|va a querer|hace caso)\b/,
      /\bno le importas a nadie\b/,
      /\bno (sirves|vales)\b/,
      /\bno (eres|vas a ser) nadie\b/,
      /\bno tienes (amigos|futuro|remedio)\b/,
      /\bnadie (quiere )?\w+ contigo\b/,
      /\bdas (asco|pena|lastima|verguenza|coraje)\b/,
      /\beres (el|la|lo) peor\b/
    ];

    const MSG_PROFANITY = "Este muro es para mensajes buenos. Quita las groserías e inténtalo de nuevo.";
    const MSG_HOSTILE = "Ese mensaje podría lastimar a alguien. Intenta decirlo de forma amable.";

    function stripText(s) {
      return String(s).toLowerCase()
        .normalize("NFD").replace(/[̀-ͯ]/g, "")
        .replace(/[​-‍⁠﻿]/g, "")
        .replace(/@/g, "a").replace(/\$/g, "s")
        .replace(/0/g, "o").replace(/1/g, "i").replace(/3/g, "e")
        .replace(/4/g, "a").replace(/5/g, "s").replace(/7/g, "t");
    }

    // Parte el texto en palabras. Con joinSymbols=true quita los símbolos sin separar
    // ("mi*erda" -> "mierda"). Une letras sueltas ("p u t a" -> "puta").
    function tokenize(text, joinSymbols) {
      const base = joinSymbols ? text.replace(/[^a-z\s]/g, "") : text.replace(/[^a-z]+/g, " ");
      const raw = base.split(/\s+/).filter(Boolean);
      const out = [];
      let run = [];
      function flush() {
        if (run.length >= 3) out.push(run.join(""));
        else run.forEach(function (r) { out.push(r); });
        run = [];
      }
      raw.forEach(function (t) {
        if (t.length === 1) run.push(t);
        else { flush(); out.push(t); }
      });
      flush();
      return out;
    }

    function variants(tok) {
      return [
        tok,
        tok.replace(/(.)\1{2,}/g, "$1$1"),
        tok.replace(/(.)\1{2,}/g, "$1")
      ];
    }

    function inSet(set, tok) {
      return variants(tok).some(function (v) { return set.has(v); });
    }

    function isProfane(tok) {
      const vs = variants(tok);
      vs.push(tok.replace(/(.)\1+/g, "$1"));
      return vs.some(function (v) {
        return PROFANITY.some(function (re) { return re.test(v); });
      });
    }

    function targetedInsult(tokens) {
      for (let i = 0; i < tokens.length; i++) {
        if (!inSet(INSULTS, tokens[i])) continue;
        const windowTokens = tokens.slice(Math.max(0, i - 4), i);
        const aimed = windowTokens.some(function (t) { return inSet(TRIGGERS, t); });
        if (!aimed) continue;
        const negated = windowTokens.some(function (t) { return NEGATORS.has(t); });
        if (!negated) return true;
      }
      return false;
    }

    function checkMessage(raw) {
      const text = stripText(raw);
      const split = tokenize(text, false);
      const joined = tokenize(text, true);
      if (split.some(isProfane) || joined.some(isProfane)) {
        return { ok: false, message: MSG_PROFANITY };
      }
      const phrase = split.map(function (t) { return t.replace(/(.)\1{2,}/g, "$1"); }).join(" ");
      if (HOSTILE.some(function (re) { return re.test(phrase); }) || targetedInsult(split)) {
        return { ok: false, message: MSG_HOSTILE };
      }
      return { ok: true };
    }
    // ---- fin filtro ----

    function normalizeReactions(note) {
      const clean = {};
      const source = note.reactions && typeof note.reactions === "object" ? note.reactions : {};
      REACTIONS.forEach(function (r) {
        const n = Number(source[r.key]);
        clean[r.key] = Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      });
      note.reactions = clean;
      return note;
    }

    function isNote(note) {
      return note && typeof note.id === "string" && typeof note.text === "string" && COLORS.indexOf(note.color) !== -1;
    }

    function getClientId() {
      try {
        let v = localStorage.getItem(CLIENT_KEY);
        if (!v) { v = newId(); localStorage.setItem(CLIENT_KEY, v); }
        return v;
      } catch (err) {
        return newId();
      }
    }

    function loadMine() {
      try {
        const raw = localStorage.getItem(MINE_KEY);
        const parsed = raw ? JSON.parse(raw) : {};
        return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
      } catch (err) {
        return {};
      }
    }

    let notes = [];
    let mine = loadMine();
    let items = [];   // { note, el, x, y, w, h } de cada post-it dibujado
    let drag = null;
    let pendingRender = false;
    let freshId = null;
    let db = null;
    let canWrite = false;
    const clientId = getClientId();

    function savePos(note) {
      if (!db || !canWrite) return;
      note.z = Date.now();
      db.from("notes").update({ x: note.x, y: note.y, z: note.z }).eq("id", note.id).then(function () {});
    }

    function writeReaction(note, key, delta) {
      if (!db || !canWrite) return;
      db.rpc("bump_reaction", { p_id: note.id, p_key: key, p_delta: delta }).then(function () {});
    }

    function saveMine() {
      try {
        localStorage.setItem(MINE_KEY, JSON.stringify(mine));
      } catch (err) {}
    }

    function newId() {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
      return "note-" + Date.now() + "-" + Math.floor(Math.random() * 1000);
    }

    function formatWhen(ts) {
      const date = new Date(ts);
      if (Number.isNaN(date.getTime())) return "";
      const today = new Date();
      const time = date.toLocaleTimeString("es-MX", { hour: "2-digit", minute: "2-digit" });
      if (date.toDateString() === today.toDateString()) return "hoy · " + time;
      return date.toLocaleDateString("es-MX", { day: "numeric", month: "short" });
    }

    function hasReacted(noteId, key) {
      return !!mine[noteId + "|" + key];
    }

    function toggleReaction(note, key, button, countEl) {
      if (!canWrite) return;
      const id = note.id + "|" + key;
      let delta = 0;
      if (mine[id]) {
        delete mine[id];
        delta = -1;
        note.reactions[key] = Math.max(0, (note.reactions[key] || 0) - 1);
      } else {
        mine[id] = true;
        delta = 1;
        note.reactions[key] = (note.reactions[key] || 0) + 1;
      }
      saveMine();
      writeReaction(note, key, delta);
      button.setAttribute("aria-pressed", mine[id] ? "true" : "false");
      countEl.textContent = countLabel(note.reactions[key]);
    }

    function countLabel(n) {
      if (!(n > 0)) return "";
      return n > 99 ? "99+" : String(n);
    }

    function buildReactions(note) {
      const row = document.createElement("div");
      row.className = "reactions";
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", "Reacciones");

      REACTIONS.forEach(function (r) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "react";
        button.disabled = !canWrite;
        button.title = r.label;
        button.setAttribute("aria-label", r.label);
        button.setAttribute("aria-pressed", hasReacted(note.id, r.key) ? "true" : "false");

        const emoji = document.createElement("span");
        emoji.setAttribute("aria-hidden", "true");
        emoji.textContent = r.emoji;

        const count = document.createElement("span");
        count.className = "count";
        count.textContent = countLabel(note.reactions[r.key]);

        button.append(emoji, count);
        button.addEventListener("click", function () {
          toggleReaction(note, r.key, button, count);
        });
        row.appendChild(button);
      });

      return row;
    }

    // ---- posiciones y colisiones ----
    function clamp(v, min, max) {
      return Math.min(Math.max(v, min), max);
    }

    function round1(v) {
      return Math.round(v * 10) / 10;
    }

    function overlaps(x, y, it, list) {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (p === it) continue;
        if (x < p.x + p.w + GAP && x + it.w + GAP > p.x &&
            y < p.y + p.h + GAP && y + it.h + GAP > p.y) return true;
      }
      return false;
    }

    function findSpot(it, placed, boardW) {
      const maxX = Math.max(PAD, boardW - it.w - PAD);
      const ys = [PAD];
      const xs = [PAD];
      let bottom = PAD;
      placed.forEach(function (p) {
        ys.push(p.y + p.h + SPREAD);
        xs.push(p.x + p.w + SPREAD);
        bottom = Math.max(bottom, p.y + p.h + SPREAD);
      });
      ys.sort(function (a, b) { return a - b; });
      xs.sort(function (a, b) { return a - b; });
      for (let i = 0; i < ys.length; i++) {
        for (let j = 0; j < xs.length; j++) {
          if (xs[j] > maxX) continue;
          if (!overlaps(xs[j], ys[i], it, placed)) return { x: xs[j], y: ys[i] };
        }
      }
      return { x: PAD, y: bottom };
    }

    function applyPosition(it) {
      it.el.style.left = it.x + "px";
      it.el.style.top = it.y + "px";
    }

    function fitBoard(onlyGrow) {
      let bottom = 0;
      items.forEach(function (it) { bottom = Math.max(bottom, it.y + it.h); });
      let height = Math.max(minH(), Math.ceil(bottom + EXTRA_ROOM));
      if (onlyGrow) height = Math.max(height, board.offsetHeight);
      board.style.height = height + "px";
    }

    function layout() {
      const boardW = board.clientWidth;
      items.forEach(function (it) {
        it.w = it.el.offsetWidth;
        it.h = it.el.offsetHeight;
      });

      const hasPos = function (it) {
        return Number.isFinite(it.note.x) && Number.isFinite(it.note.y);
      };
      const fixed = items.filter(hasPos).sort(function (a, b) {
        return a.note.createdAt - b.note.createdAt;
      });
      const loose = items.filter(function (it) { return !hasPos(it); });
      const placed = [];
      let dirty = false;

      fixed.forEach(function (it) {
        const x = clamp(it.note.x, PAD, Math.max(PAD, boardW - it.w - PAD));
        const y = Math.max(PAD, it.note.y);
        if (true) {
          it.x = x;
          it.y = y;
          placed.push(it);
        } else {
          loose.push(it);   // se acomoda en otro lugar solo en pantalla
        }
      });

      loose.forEach(function (it) {
        const spot = findSpot(it, placed, boardW);
        it.x = spot.x;
        it.y = spot.y;
        placed.push(it);
        if (!hasPos(it)) {
          it.note.x = round1(spot.x);
          it.note.y = round1(spot.y);
          if (it.note.cid === clientId) savePos(it.note);
        }
      });

      items.forEach(applyPosition);
      fitBoard(false);
    }

    // Mueve un post-it hacia (tx, ty) en pasos cortos: si algo lo bloquea, se desliza
    // por el borde del otro post-it, pero nunca lo atraviesa ni lo tapa.
    function moveItem(it, tx, ty) {
      const maxX = Math.max(PAD, board.clientWidth - it.w - PAD);
      tx = clamp(tx, PAD, maxX);
      ty = Math.max(PAD, ty);
      const dx = tx - it.x;
      const dy = ty - it.y;
      const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / MOVE_STEP));
      const sx = dx / steps;
      const sy = dy / steps;
      for (let i = 0; i < steps; i++) {
        if (sx) it.x += sx;
        if (sy) it.y += sy;
      }
      applyPosition(it);
      fitBoard(true);
    }

    function commitPosition(it) {
      it.note.x = round1(it.x);
      it.note.y = round1(it.y);
      savePos(it.note);
      fitBoard(false);
    }

    function startDrag(e, it) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (e.target.closest("button")) return;
      const rect = board.getBoundingClientRect();
      drag = {
        it: it,
        pointerId: e.pointerId,
        dx: e.clientX - rect.left - it.x,
        dy: e.clientY - rect.top - it.y
      };
      try { it.el.setPointerCapture(e.pointerId); } catch (err) {}
      it.el.classList.add("dragging");
      e.preventDefault();
    }

    function moveDrag(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const rect = board.getBoundingClientRect();
      moveItem(drag.it, e.clientX - rect.left - drag.dx, e.clientY - rect.top - drag.dy);
    }

    function endDrag(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const it = drag.it;
      drag = null;
      it.el.classList.remove("dragging");
      try { it.el.releasePointerCapture(e.pointerId); } catch (err) {}
      commitPosition(it);
      if (pendingRender) { pendingRender = false; render(); }
    }

    function onKey(e, it) {
      if (e.target !== it.el) return;
      const dirs = {
        ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]
      };
      const d = dirs[e.key];
      if (!d) return;
      e.preventDefault();
      moveItem(it, it.x + d[0] * KEY_STEP, it.y + d[1] * KEY_STEP);
      commitPosition(it);
    }

    function makeMovable(it) {
      const el = it.el;
      el.classList.add("movable");
      el.tabIndex = 0;
      el.title = "Arrástralo para moverlo (o usa las flechas del teclado)";
      el.addEventListener("pointerdown", function (e) { startDrag(e, it); });
      el.addEventListener("pointermove", moveDrag);
      el.addEventListener("pointerup", endDrag);
      el.addEventListener("pointercancel", endDrag);
      el.addEventListener("keydown", function (e) { onKey(e, it); });
    }

    function render(freshId) {
      board.replaceChildren();
      items = [];
      const sorted = notes.slice().sort(function (a, b) {
        return b.createdAt - a.createdAt;
      });

      stat.textContent = sorted.length === 1
        ? "1 post-it en el muro"
        : sorted.length + " post-its en el muro";

      if (!sorted.length) {
        const empty = document.createElement("p");
        empty.className = "empty";
        empty.textContent = "El corcho está libre. Sé el primero en dejar algo bueno.";
        board.appendChild(empty);
        board.style.height = minH() + "px";
        return;
      }

      const zRank = {};
      notes.slice().sort(function (a, b) {
        return (a.z || a.createdAt || 0) - (b.z || b.createdAt || 0);
      }).forEach(function (n, i) { zRank[n.id] = i + 1; });

      sorted.forEach(function (note) {
        const article = document.createElement("article");
        article.style.setProperty("--z", String(zRank[note.id] || 1));
        article.className = "note " + note.color + (note.id === freshId ? " fresh" : "");
        const tilt = clamp(note.rotation || 0, -2, 2);
        article.style.setProperty("--rot", tilt + "deg");

        const pin = document.createElement("span");
        pin.className = "pin";
        pin.setAttribute("aria-hidden", "true");

        const text = document.createElement("p");
        text.textContent = String(note.text).slice(0, 180);

        const meta = document.createElement("div");
        meta.className = "meta";

        const who = document.createElement("span");
        const author = document.createElement("span");
        author.className = "author";
        author.textContent = String(note.author || "Alguien del campus").slice(0, 40);
        who.appendChild(author);
        who.appendChild(document.createTextNode(" · " + formatWhen(note.createdAt)));

        meta.append(who);
        article.append(pin, text, buildDoodle(note), buildReactions(note));
        if (canWrite) article.appendChild(buildRemove(note));

        const it = { note: note, el: article, x: 0, y: 0, w: 0, h: 0 };
        items.push(it);
        // Solo puedes mover los post-its que pegaste tú desde este navegador.
        if (canWrite) makeMovable(it);
        board.appendChild(article);
      });

      layout();
    }

    let color = "sun";

    document.querySelectorAll(".swatch").forEach(function (button) {
      button.addEventListener("click", function () {
        color = button.dataset.color;
        form.className = "slip " + color;
        document.querySelectorAll(".swatch").forEach(function (swatch) {
          swatch.setAttribute("aria-pressed", swatch === button ? "true" : "false");
        });
      });
    });

    messageInput.addEventListener("input", function () {
      counter.textContent = messageInput.value.length + "/180";
      error.textContent = "";
    });

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      const text = messageInput.value.trim();
      if (text.length < 2 && !hasDrawing) {
        error.textContent = "Escribe un mensaje de al menos un par de letras.";
        messageInput.focus();
        return;
      }
      const verdict = text ? checkMessage(text) : { ok: true };
      if (!verdict.ok) {
        error.textContent = verdict.message;
        messageInput.focus();
        return;
      }
      if (!db || !canWrite) {
        error.textContent = "Tu acceso es de solo lectura: no puedes pegar post-its.";
        return;
      }
      const drawing = hasDrawing ? pad.toDataURL("image/png") : "";
      if (drawing.length > 200000) {
        error.textContent = "El dibujo es demasiado grande. Bórralo y hazlo más sencillo.";
        return;
      }
      const note = normalizeReactions({
        author: "",
        text: text.slice(0, 180),
        drawing: drawing,
        color: color,
        rotation: Math.round((Math.random() * 4 - 2) * 10) / 10,
        createdAt: Date.now(),
        cid: clientId,
        seed: false
      });
      const newNoteId = crypto.randomUUID();
      const row = {
        id: newNoteId,
        text: note.text,
        color: note.color,
        rotation: note.rotation,
        drawing: note.drawing || null,
        cid: note.cid,
        reactions: {}
      };
      submitBtn.disabled = true;
      freshId = newNoteId;
      db.from("notes").insert(row).then(function (res) {
        if (res.error) { freshId = null; throw res.error; }
        messageInput.value = "";
        counter.textContent = "0/180";
        error.textContent = "";
        clearPad();
        closeSheet();
      }).catch(function () {
        error.textContent = "No se pudo pegar el post-it. Inténtalo de nuevo.";
      }).then(function () {
        submitBtn.disabled = false;
      });
    });

    function openSheet() { sheet.hidden = false; messageInput.focus(); }
    function closeSheet() { sheet.hidden = true; }
    openBtn.addEventListener("click", function () { if (sheet.hidden) openSheet(); else closeSheet(); });
    closeBtn.addEventListener("click", closeSheet);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !sheet.hidden) closeSheet();
    });

    let resizeTimer = null;
    window.addEventListener("resize", function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        if (items.length && !drag) layout();
        else if (!items.length) board.style.height = minH() + "px";
      }, 120);
    });

    // ---- dibujo ----
    const pad = document.getElementById("pad");
    const pctx = pad.getContext("2d");
    let hasDrawing = false;
    let ink = "#2b2118";
    let stroke = null;
    pctx.lineCap = "round";
    pctx.lineJoin = "round";
    pctx.lineWidth = 5;

    function padPoint(e) {
      const r = pad.getBoundingClientRect();
      return { x: (e.clientX - r.left) * pad.width / r.width, y: (e.clientY - r.top) * pad.height / r.height };
    }

    function clearPad() {
      pctx.clearRect(0, 0, pad.width, pad.height);
      hasDrawing = false;
    }

    function endStroke() { stroke = null; }

    pad.addEventListener("pointerdown", function (e) {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      stroke = padPoint(e);
      try { pad.setPointerCapture(e.pointerId); } catch (err) {}
      pctx.strokeStyle = ink;
      pctx.beginPath();
      pctx.moveTo(stroke.x, stroke.y);
      pctx.lineTo(stroke.x + 0.01, stroke.y);
      pctx.stroke();
      hasDrawing = true;
      error.textContent = "";
      e.preventDefault();
    });
    pad.addEventListener("pointermove", function (e) {
      if (!stroke) return;
      const p = padPoint(e);
      pctx.strokeStyle = ink;
      pctx.beginPath();
      pctx.moveTo(stroke.x, stroke.y);
      pctx.lineTo(p.x, p.y);
      pctx.stroke();
      stroke = p;
      e.preventDefault();
    });
    pad.addEventListener("pointerup", endStroke);
    pad.addEventListener("pointercancel", endStroke);
    document.getElementById("clearDraw").addEventListener("click", clearPad);
    document.querySelectorAll(".ink").forEach(function (b) {
      b.addEventListener("click", function () {
        ink = b.dataset.ink;
        document.querySelectorAll(".ink").forEach(function (x) {
          x.setAttribute("aria-pressed", x === b ? "true" : "false");
        });
      });
    });

    function buildRemove(note) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "remove";
      btn.setAttribute("aria-label", "Quitar este post-it");
      btn.textContent = "×";
      let armed = null;
      btn.addEventListener("click", function () {
        if (!armed) {
          btn.classList.add("confirm");
          btn.textContent = "¿Quitar?";
          armed = setTimeout(function () {
            armed = null;
            btn.classList.remove("confirm");
            btn.textContent = "×";
          }, 3000);
          return;
        }
        clearTimeout(armed);
        btn.disabled = true;
        db.from("notes").delete().eq("id", note.id).then(function (res) {
          if (!res.error) return;
          btn.disabled = false;
          btn.classList.remove("confirm");
          btn.textContent = "×";
          armed = null;
        });
      });
      return btn;
    }

    function buildDoodle(note) {
      const frag = document.createDocumentFragment();
      const d = note.drawing;
      if (typeof d === "string" && d.indexOf("data:image/png;base64,") === 0 && d.length < 250000) {
        const img = document.createElement("img");
        img.className = "doodle";
        img.alt = "Dibujo del post-it";
        img.draggable = false;
        img.src = d;
        frag.appendChild(img);
      }
      return frag;
    }

    (async function init() {
      const url = import.meta.env.VITE_SUPABASE_URL;
      const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
      if (!url || !key) {
        stat.textContent = "Falta configurar el archivo .env (VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY).";
        openBtn.disabled = true;
        return;
      }
      db = createClient(url, key);
      canWrite = true;

      const rows = new Map();

      function toNote(r) {
        const n = {
          id: r.id,
          text: r.text || "",
          color: r.color,
          rotation: Number(r.rotation) || 0,
          drawing: r.drawing || "",
          reactions: r.reactions || {},
          cid: r.cid || "",
          createdAt: Date.parse(r.created_at) || 0,
          seed: false,
          author: ""
        };
        if (r.x != null) n.x = Number(r.x);
        if (r.y != null) n.y = Number(r.y);
        if (r.z != null) n.z = Number(r.z);
        return n;
      }

      function refresh() {
        notes = Array.from(rows.values()).map(toNote).filter(isNote).map(normalizeReactions);
        if (drag) { pendingRender = true; return; }
        const fid = freshId;
        freshId = null;
        render(fid);
        if (fid) {
          const fresh = board.querySelector(".fresh");
          if (fresh) fresh.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }

      async function loadAll() {
        const res = await db.from("notes").select("*").order("created_at", { ascending: true });
        if (res.error) {
          stat.textContent = "No se pudo leer el muro.";
          return;
        }
        rows.clear();
        res.data.forEach(function (r) { rows.set(r.id, r); });
        refresh();
      }

      db.channel("muro-notes")
        .on("postgres_changes", { event: "*", schema: "public", table: "notes" }, function (payload) {
          if (payload.eventType === "DELETE") rows.delete(payload.old.id);
          else rows.set(payload.new.id, payload.new);
          refresh();
        })
        .subscribe();

      await loadAll();

      // En el celular la conexión en vivo puede dormirse: al volver a la pestaña se vuelve a cargar.
      document.addEventListener("visibilitychange", function () {
        if (document.visibilityState === "visible" && !drag) loadAll();
      });
    })();
  
