(function () {
  var MAX = 12, NAH = 3.5;
  function $(id) { return document.getElementById(id); }
  var betr = $("betrachter"), buehne = $("buehne"), bild = $("gross"), nameEl = $("name");
  var serie, werke = [], index = 0, endung = "jpg", vorher = null, lauf = 0, raum = null;
  var links = $("zurueck"), rechts = $("weiter");

  function pfad(w, art) {
    return "/gallery/serien/" + serie.id + "/" + art + w.id + "." + (art === "gross/" ? "jpg" : endung);
  }

  function nr(i) { return (i + werke.length) % werke.length; }

  /* reihe: das werk in der mitte, die nachbarn angeschnitten daneben */
  function masse() {
    var eng = buehne.clientWidth < 700, ab = eng ? 16 : 56, rand = werke.length > 1 ? ab + (eng ? 22 : 72) : (eng ? 12 : 24);
    return { ab: ab, rand: rand, b: buehne.clientWidth - 2 * rand, h: buehne.clientHeight - (eng ? 24 : 48) };
  }
  function breite(w, m) { return Math.min(m.b, m.h * (w.v || 1)); }
  // abstand von mitte zu mitte
  function weg(n) {
    var m = masse(), w = werke[nr(index + n)], b = breite(w, m);
    // freigestellte körper: leeren rand des standbilds abziehen, damit am rand etwas zu sehen ist
    var leer = w.luft ? b * w.luft[n > 0 ? 0 : 1] + m.ab : 0;
    return breite(werke[index], m) / 2 + m.ab + b / 2 - leer;
  }
  function klein(img, w) {
    var ort = "/gallery/serien/" + serie.id + "/";
    img.onerror = function () { img.onerror = null; img.src = endung === "gif" ? pfad(w, "") : ort + "klein/" + w.id + ".jpg"; };
    img.src = ort + "klein/" + w.id + (endung === "gif" ? ".webp" : ".avif");
    return img;
  }
  function legen() {
    if (werke.length < 2) return;
    var m = masse();
    [[links, -1], [rechts, 1]].forEach(function (p) {
      var w = werke[nr(index + p[1])], b = breite(w, m), h = b / (w.v || 1), k = p[0], i = k.firstElementChild;
      k.style.width = b + "px"; k.style.height = h + "px";
      k.style.left = buehne.clientWidth / 2 + p[1] * weg(p[1]) - b / 2 + "px";
      k.style.top = (buehne.clientHeight - h) / 2 + "px";
      if (i.dataset.id !== w.id) { i.dataset.id = w.id; klein(i, w); }
    });
  }
  function reihe() { return [links, rechts, raum ? raum.flaeche : bild]; }
  function ziehen(dx) { reihe().forEach(function (e) { e.style.translate = dx ? dx + "px" : ""; }); }
  // alles gleitet von der verschiebung dx an seinen platz
  function rollen(dx, dunkel) {
    ziehen(0);
    if (ruhig.matches || !dx || !bild.animate) return;
    reihe().forEach(function (e, i) {
      e.animate([{ translate: dx + "px" }, { translate: "0px" }], { duration: 520, easing: "cubic-bezier(.22,.8,.26,1)" });
      if (i === 2 && dunkel && !raum) e.animate([{ opacity: 0.28 }, { opacity: 1 }], { duration: 420, easing: "ease-out" });
    });
  }

  /* zoom: basis = maß, bei dem das bild auf die bühne passt.
     aktuell (z, x, y) gleitet zum ziel (zz, zx, zy); x, y ab bühnenmitte */
  var basis = 1, z = 1, x = 0, y = 0, zz = 1, zx = 0, zy = 0, laeuft = false, zuletzt = 0;
  var ruhig = matchMedia("(prefers-reduced-motion: reduce)");

  function klemmen(v, groesse, feld) {
    if (groesse <= feld) return -groesse / 2;
    return Math.min(-feld / 2, Math.max(feld / 2 - groesse, v));
  }
  function zielen(nz, nx, ny) {
    zz = Math.max(1, Math.min(MAX, nz));
    betr.classList.toggle("nah", zz > 1.01);
    zx = klemmen(nx, bild.naturalWidth * basis * zz, buehne.clientWidth);
    zy = klemmen(ny, bild.naturalHeight * basis * zz, buehne.clientHeight);
    if (zz > 1.4) schaerfen();
  }
  function zeichnen() {
    bild.style.transform = "translate(" + x + "px," + y + "px) scale(" + basis * z + ")";
  }
  function sofort() { z = zz; x = zx; y = zy; zeichnen(); }
  function schritt(t) {
    var k = 1 - Math.exp(-(zuletzt ? Math.min(64, t - zuletzt) : 16) / 90);
    zuletzt = t;
    z += (zz - z) * k; x += (zx - x) * k; y += (zy - y) * k;
    if (Math.abs(zz - z) < 0.0005 && Math.abs(zx - x) < 0.1 && Math.abs(zy - y) < 0.1) {
      sofort(); laeuft = false; zuletzt = 0; return;
    }
    zeichnen();
    requestAnimationFrame(schritt);
  }
  function gleiten() {
    if (ruhig.matches) return sofort();
    if (!laeuft) { laeuft = true; requestAnimationFrame(schritt); }
  }
  function zoomen(neu, px, py) {
    neu = Math.max(1, Math.min(MAX, neu));
    var mx = px - buehne.clientWidth / 2, my = py - buehne.clientHeight / 2;
    zielen(neu, mx - (mx - zx) * neu / zz, my - (my - zy) * neu / zz);
  }
  // maus führt durchs bild: ecke der bühne = ecke des werks
  function folgen(px, py) {
    function ort(p, feld, groesse) {
      var f = Math.min(1, Math.max(0, (p / feld - 0.08) / 0.84));
      return -(groesse - feld) * f - feld / 2;
    }
    zielen(zz, ort(px, buehne.clientWidth, bild.naturalWidth * basis * zz),
      ort(py, buehne.clientHeight, bild.naturalHeight * basis * zz));
  }
  function einpassen() {
    legen();
    if (!bild.naturalWidth) return;
    var m = masse();
    basis = Math.min(m.b / bild.naturalWidth, m.h / bild.naturalHeight);
    zielen(1, 0, 0); sofort();
  }

  // schärfere fassung unter das stehende bild schieben, ohne dass sich etwas bewegt
  function tauschen(url) {
    var dieser = lauf, g = new Image();
    g.src = url;
    return g.decode().then(function () {
      if (dieser !== lauf || g.naturalWidth <= bild.naturalWidth && endung !== "gif") return;
      basis *= bild.naturalWidth / g.naturalWidth;
      g.id = bild.id; g.alt = bild.alt; g.draggable = false;
      g.style.translate = bild.style.translate;
      var laufend = bild.getAnimations ? bild.getAnimations() : [];
      bild.replaceWith(g); bild = g; zeichnen();
      laufend.forEach(function (n) {
        if (!n.effect || !n.effect.getKeyframes || n.transitionProperty) return;
        var neu = g.animate(n.effect.getKeyframes(), n.effect.getTiming());
        neu.currentTime = n.currentTime;
      });
    }).catch(function () {});
  }
  // volle auflösung erst laden, wenn wirklich hineingezoomt wird
  var scharf = false;
  function schaerfen() {
    if (scharf || serie.gross === false) return;
    scharf = true;
    tauschen(pfad(werke[index], "gross/"));
  }

  // n: schritt in der reihe (±1), dx: wie weit der finger sie schon gezogen hat
  function zeigen(i, n, dx) {
    var von = n ? n * weg(n) + (dx || 0) : 0;
    index = nr(i);
    var w = werke[index], dieser = ++lauf;
    history.replaceState(history.state, "", "#" + encodeURIComponent(w.id));
    var neu = new Image(), fertig = w.modell ? Promise.resolve() : new Promise(function (r) {
      neu.onload = r; klein(neu, w);
    });
    fertig.then(function () {
      if (dieser !== lauf) return;
      scharf = false;
      if (raum) { raum.ende(); raum = null; }
      betr.classList.remove("nah");
      nameEl.textContent = w.titel || "";
      if (w.modell) raum = modell(buehne, pfad(w, "").replace(/\w+$/, "bin"), {
        frei: true, rand: masse().rand, zoomt: function (nah) { betr.classList.toggle("nah", nah); }
      });
      // ohne 3d bleibt das standbild
      if (w.modell && !raum) neu.src = pfad(w, "");
      neu.id = bild.id; neu.alt = raum ? "" : w.titel || serie.titel; neu.draggable = false;
      bild.replaceWith(neu); bild = neu;
      if (w.modell && !raum) neu.onload = einpassen;
      einpassen();
      rollen(von, true);
      if (!w.modell) tauschen(pfad(w, ""));
      // übernächste vorladen, damit die reihe nie leer nachrückt
      if (werke.length > 3) [2, -2].forEach(function (k) { klein(new Image(), werke[nr(index + k)]); });
    });
  }
  function blaettern(n, dx) { if (werke.length > 1) zeigen(index + n, n, dx); }

  function oeffnen(i, direkt) {
    vorher = document.activeElement;
    if (!direkt) history.pushState({ werk: true }, "");
    betr.classList.add("offen");
    document.documentElement.style.overflow = "hidden";
    zeigen(i);
    betr.focus({ preventScroll: true });
  }
  function zu() {
    if (!betr.classList.contains("offen")) return;
    lauf++;
    if (raum) { var alt = raum; raum = null; setTimeout(alt.ende, 400); }
    betr.classList.remove("offen");
    document.documentElement.style.overflow = "";
    var kachel = $("raster").children[index];
    if (kachel) { kachel.focus({ preventScroll: true }); kachel.scrollIntoView({ block: "nearest" }); }
  }
  // zurück im browser schließt das werk
  function schliessen() {
    if (history.state && history.state.werk) history.back();
    else { history.replaceState(null, "", location.pathname + location.search); zu(); }
  }
  addEventListener("popstate", function () { if (!(history.state && history.state.werk)) zu(); });

  $("zu").onclick = schliessen;
  // maus und finger laufen über die bühne, hier nur die tastatur
  rechts.onclick = function (e) { if (!e.detail) blaettern(1); };
  links.onclick = function (e) { if (!e.detail) blaettern(-1); };

  addEventListener("keydown", function (e) {
    if (!betr.classList.contains("offen") || e.altKey || e.ctrlKey || e.metaKey) return;
    var m = [buehne.clientWidth / 2, buehne.clientHeight / 2];
    if (e.key === "Escape") schliessen();
    else if (raum && /^[+=-]$/.test(e.key)) raum.zoom(e.key === "-" ? 1 / 1.4 : 1.4);
    else if (raum && /^Arrow(Up|Down)$/.test(e.key)) raum.dreh(0, e.key === "ArrowUp" ? -1 : 1);
    else if (raum && werke.length < 2 && /^Arrow/.test(e.key)) raum.dreh(e.key === "ArrowLeft" ? -1 : 1, 0);
    else if (e.key === "ArrowRight") blaettern(1);
    else if (e.key === "ArrowLeft") blaettern(-1);
    else if (e.key === "+" || e.key === "=") { zoomen(zz * 1.6, m[0], m[1]); gleiten(); }
    else if (e.key === "-") { zoomen(zz / 1.6, m[0], m[1]); gleiten(); }
    else if (e.key === "Tab") {
      var k = werke.length > 1 ? [links, rechts, $("zu")] : [$("zu")], n = k.indexOf(document.activeElement);
      if (n < 0) n = e.shiftKey ? 0 : -1;
      k[(n + (e.shiftKey ? k.length - 1 : 1)) % k.length].focus({ preventScroll: true }); e.preventDefault();
    }
  });

  buehne.addEventListener("wheel", function (e) {
    e.preventDefault();
    if (!bild.naturalWidth) return;
    var d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomen(zz * Math.exp(-d * (e.ctrlKey ? 0.01 : 0.0022)), e.clientX, e.clientY);
    folgen(e.clientX, e.clientY);
    gleiten();
  }, { passive: false });

  // maus bewegt, finger zieht, zwei finger zoomen, wischen blättert, tippen zoomt
  var zeiger = new Map(), start = null, bewegt = false, anfang = null, knopf = null, zug = 0;
  function neuStart() {
    var p = Array.from(zeiger.values());
    start = !p.length ? null : p.length === 1 ? { a: p[0], x: zx, y: zy } : {
      d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
      m: { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }, z: zz, x: zx, y: zy
    };
  }
  buehne.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    if (!zeiger.size) { bewegt = false; zug = 0; anfang = { x: e.clientX, y: e.clientY }; knopf = e.target.closest("button"); }
    if (e.pointerType === "mouse") return;
    buehne.setPointerCapture(e.pointerId);
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    neuStart();
  });
  buehne.addEventListener("pointermove", function (e) {
    if (!bild.naturalWidth) return;
    if (e.pointerType === "mouse") {
      if (zz > 1.01) { folgen(e.clientX, e.clientY); gleiten(); }
      return;
    }
    if (!zeiger.has(e.pointerId) || !start) return;
    zeiger.set(e.pointerId, { x: e.clientX, y: e.clientY });
    var p = Array.from(zeiger.values());
    if (p.length === 1) {
      var dx = p[0].x - start.a.x, dy = p[0].y - start.a.y;
      if (Math.abs(dx) + Math.abs(dy) > 8) bewegt = true;
      if (!bewegt) return;
      // eingepasst: die ganze reihe hängt am finger
      if (zz <= 1.01) { if (werke.length > 1) ziehen(zug = dx); return; }
      zielen(zz, start.x + dx, start.y + dy);
    } else {
      bewegt = true;
      if (zug) ziehen(zug = 0);
      var nz = Math.max(1, Math.min(MAX, start.z * Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) / start.d));
      var W = buehne.clientWidth / 2, H = buehne.clientHeight / 2;
      var mx = (p[0].x + p[1].x) / 2 - W, my = (p[0].y + p[1].y) / 2 - H;
      zielen(nz, mx - (start.m.x - W - start.x) * nz / start.z, my - (start.m.y - H - start.y) * nz / start.z);
    }
    if (!laeuft) sofort();
  });
  function los(e) {
    var maus = e.pointerType === "mouse";
    zeiger.delete(e.pointerId);
    if (!anfang || zeiger.size) return neuStart();
    var dx = e.clientX - anfang.x, dy = e.clientY - anfang.y;
    anfang = null; start = null;
    if (e.type === "pointercancel") { if (zug) rollen(zug); return; }
    if (knopf && !bewegt) {
      if (Math.abs(dx) + Math.abs(dy) < 12) blaettern(knopf === rechts ? 1 : -1);
      return;
    }
    if (!bild.naturalWidth) return;
    if (!maus && bewegt) {
      if (zug && Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) blaettern(dx < 0 ? 1 : -1, zug);
      else if (zug) rollen(zug);
      return;
    }
    var r = bild.getBoundingClientRect();
    var drin = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
    if (zz > 1.01) { zielen(1, 0, 0); gleiten(); }
    else if (drin) {
      zoomen(NAH, e.clientX, e.clientY);
      if (maus) folgen(e.clientX, e.clientY);
      gleiten();
    } else schliessen();
  }
  buehne.addEventListener("pointerup", los);
  buehne.addEventListener("pointercancel", los);
  addEventListener("resize", function () { if (betr.classList.contains("offen")) einpassen(); });

  fetch("/gallery/serien.json").then(function (r) { return r.json(); }).then(function (alle) {
    var id = new URLSearchParams(location.search).get("s");
    var platz = Math.max(0, alle.findIndex(function (s) { return s.id === id; }));
    serie = alle[platz]; werke = serie.werke; endung = serie.endung || "jpg";
    document.title = serie.titel + " · 2114112";
    $("titel").textContent = serie.titel;
    if (serie.link) { $("link").href = serie.link; $("link").setAttribute("aria-label", "sammlung ansehen"); $("link").hidden = false; }
    if (endung === "gif") { $("raster").classList.add("pixel"); buehne.classList.add("pixel"); }

    links.hidden = rechts.hidden = werke.length < 2;
    werke.forEach(function (w, i) {
      var a = document.createElement("a");
      a.href = "#" + w.id;
      a.style.setProperty("--v", w.v || 1);
      a.appendChild(vorschau(serie, w));
      a.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault(); oeffnen(i);
      });
      $("raster").appendChild(a);
    });

    var n = alle[(platz + 1) % alle.length];
    $("naechste").href = "/gallery/serie.html?s=" + n.id;
    $("naechste").textContent = n.titel;
    $("naechste").hidden = false;

    var ziel = decodeURIComponent(location.hash.slice(1));
    var i = werke.findIndex(function (w) { return ziel && (w.id === ziel || w.titel === ziel); });
    if (i >= 0) oeffnen(i, true);
  });
})();
