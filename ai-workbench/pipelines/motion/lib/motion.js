/* Motion kit runtime. The renderer calls M.init(TIMELINE) once, then M.seek(t) for every frame.
   TIMELINE = {total, scenes:[{id,start,dur}], words:[{t,d,w}] (absolute seconds), captions:true|false}
   Markup conventions (all times in seconds, relative to the scene start):
     <section class="scene" data-scene="id">            scene; gets --s/--e from the timeline
     <h1 data-split="0.2" data-step="0.06">              split into words, word k enters at 0.2 + k*0.06
     <div class="in up" style="--o:1.2">                 CSS entrance at 1.2 s into the scene
     <div data-track='[{"at":0,"x":0,"y":0,"s":1},{"at":2,"x":-300,"y":-120,"s":1.6}]'>
                                                         eased keyframes for x, y, s (scale), o (opacity), r (rotate)
     <div class="cursor" data-track='[...{"at":3.1,"x":820,"y":440,"click":true}]'>   clicks emit ripples + sfx events
     <span data-count="12" data-from="0" data-at="1" data-dur="1.2" data-decimals="0" data-prefix="" data-suffix=" days">
   Scene-relative "at" values may also be written as "w:<word>" to land on a narrated word of that scene. */
(() => {
  const ease = (x) => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  const lerp = (a, b, k) => a + (b - a) * k;
  const M = { tl: null, tracks: [], counts: [], events: [], sceneOf: {} };

  function wordTime(sc, token) {               // "w:shortlist" -> absolute time of that word in the scene
    const word = token.slice(2).toLowerCase();
    const hit = (M.tl.words || []).find((w) => w.t >= sc.start && w.t < sc.start + sc.dur && w.w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "") === word);
    return hit ? hit.t - sc.start : 0;
  }
  const at = (sc, v) => (typeof v === "string" && v.startsWith("w:") ? wordTime(sc, v) : Number(v || 0));

  M.init = function (tl) {
    M.tl = tl;
    tl.scenes.forEach((s, i) => {
      const el = document.querySelector(`[data-scene="${s.id}"]`);
      if (!el) return;
      el.style.setProperty("--s", s.start); el.style.setProperty("--e", s.start + s.dur); el.style.setProperty("--d", s.dur);
      if (i === tl.scenes.length - 1) el.classList.add("last");
      M.sceneOf[s.id] = s;
      // resolve "w:" offsets written in --o / --m custom properties via data-o / data-m
      el.querySelectorAll("[data-o]").forEach((n) => n.style.setProperty("--o", at(s, n.dataset.o)));
      el.querySelectorAll("[data-m]").forEach((n) => n.style.setProperty("--m", at(s, n.dataset.m)));
      el.querySelectorAll("[data-split]").forEach((n) => {
        const base = at(s, n.dataset.split), step = Number(n.dataset.step || 0.06), cls = n.dataset.anim || "up";
        const walk = (node) => [...node.childNodes].forEach((c) => {
          if (c.nodeType === 3) {
            const frag = document.createDocumentFragment();
            c.textContent.split(/(\s+)/).forEach((tok) => {
              if (!tok) return;
              if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(tok)); return; }
              const sp = document.createElement("span"); sp.className = `w in ${cls}`; sp.textContent = tok;
              sp.style.setProperty("--o", base + step * (M._k = (M._k || 0) + 1) - step); frag.appendChild(sp);
            });
            c.replaceWith(frag);
          } else if (c.nodeType === 1 && !c.classList.contains("w")) walk(c);
        });
        M._k = 0; walk(n);
      });
      el.querySelectorAll("[data-track]").forEach((n) => {
        const keys = JSON.parse(n.dataset.track).map((k) => ({ ...k, at: s.start + at(s, k.at) }));
        M.tracks.push({ n, keys, ripple: null });
        keys.filter((k) => k.click).forEach((k) => M.events.push({ type: "click", t: k.at + (k.dur || 0) }));
      });
      el.querySelectorAll("[data-count]").forEach((n) => M.counts.push({ n, s,
        to: Number(n.dataset.count), from: Number(n.dataset.from || 0), at: s.start + at(s, n.dataset.at), dur: Number(n.dataset.dur || 1.2),
        dec: Number(n.dataset.decimals || 0), pre: n.dataset.prefix || "", suf: n.dataset.suffix || "" }));
      if (i > 0) M.events.push({ type: "transition", t: s.start });
    });
    if (tl.captions !== false) { M.cap = document.createElement("div"); M.cap.className = "captions"; document.body.appendChild(M.cap); }
    if (tl.progress) { M.bar = document.createElement("div"); M.bar.className = "progress"; document.body.appendChild(M.bar); }
    M.phrases = phrases(tl.words || []);
    document.getAnimations().forEach((a) => a.pause());
  };

  function phrases(words) {                    // caption chunks: break on pauses, punctuation or 7 words
    const out = []; let cur = [];
    words.forEach((w, k) => {
      cur.push(w); const nx = words[k + 1];
      if (!nx || cur.length >= 7 || nx.t - (w.t + w.d) > 0.18 || /[.,!?;:،؟]$/.test(w.w)) {
        out.push({ a: cur[0].t, b: Math.min(nx ? nx.t : 1e9, cur[cur.length - 1].t + cur[cur.length - 1].d + 0.35), words: cur }); cur = [];
      }
    });
    return out;
  }

  function sample(keys, t, prop, dflt) {
    const ks = keys.filter((k) => k[prop] !== undefined);
    if (!ks.length) return dflt;
    if (t <= ks[0].at) return ks[0][prop];
    for (let i = 1; i < ks.length; i++) {
      const a = ks[i - 1], b = ks[i], start = b.at - (b.dur !== undefined ? b.dur : b.at - a.at);
      if (t < b.at) return t <= start ? a[prop] : lerp(a[prop], b[prop], ease((t - start) / Math.max(1e-6, b.at - start)));
    }
    return ks[ks.length - 1][prop];
  }

  M.seek = function (t) {
    document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t * 1000; });
    M.tracks.forEach((tr) => {
      const { n, keys } = tr;
      const x = sample(keys, t, "x", 0), y = sample(keys, t, "y", 0), s = sample(keys, t, "s", 1), r = sample(keys, t, "r", 0);
      n.style.transform = `translate(${x}px, ${y}px) scale(${s}) rotate(${r}deg)`;
      const o = sample(keys, t, "o", null); if (o !== null) n.style.opacity = o;
      ["w", "h"].forEach((p) => { const v = sample(keys, t, p, null); if (v !== null) n.style[p === "w" ? "width" : "height"] = v + "px"; });
      keys.filter((k) => k.click).forEach((k) => {           // ripple
        const dt = t - k.at;
        if (!tr.ripple) { tr.ripple = document.createElement("div"); tr.ripple.className = "ripple"; n.parentNode.appendChild(tr.ripple); }
        if (dt >= 0 && dt < 0.6) {
          tr.ripple.style.left = (k.x + 6) + "px"; tr.ripple.style.top = (k.y + 6) + "px";
          tr.ripple.style.opacity = 1 - dt / 0.6; tr.ripple.style.transform = `scale(${0.4 + dt * 2})`; tr.active = k;
        } else if (tr.active === k) { tr.ripple.style.opacity = 0; }
      });
    });
    M.counts.forEach((c) => {
      const k = ease(Math.min(1, Math.max(0, (t - c.at) / c.dur)));
      c.n.textContent = t < c.at && c.from === 0 ? "–" : c.pre + lerp(c.from, c.to, k).toFixed(c.dec) + c.suf;
    });
    if (M.cap) {
      const p = M.phrases.find((ph) => t >= ph.a && t < ph.b);
      if (p) { M.cap.style.opacity = 1; M.cap.innerHTML = p.words.map((w) => (t >= w.t ? `<b>${w.w}</b>` : w.w)).join(" "); }
      else M.cap.style.opacity = 0;
    }
    if (M.bar) M.bar.style.transform = `scaleX(${Math.min(1, t / M.tl.total)})`;
  };
  window.M = M;
})();
