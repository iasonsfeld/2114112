(function () {
  var MAX = 12, NAH = 3.5;
  function $(id) { return document.getElementById(id); }
  var betr = $("betrachter"), buehne = $("buehne"), bild = $("gross"), nameEl = $("name");
  var serie, werke = [], index = 0, endung = "jpg", vorher = null, lauf = 0, raum = null;

  function pfad(w, art) {
    return "/gallery/serien/" + serie.id + "/" + art + w.id + "." + (art === "gross/" ? "jpg" : endung);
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
    if (!bild.naturalWidth) return;
    var luft = buehne.clientWidth < 700 ? 24 : 48;
    basis = Math.min((buehne.clientWidth - luft) / bild.naturalWidth, (buehne.clientHeight - luft) / bild.naturalHeight);
    zielen(1, 0, 0); sofort();
  }

  // volle auflösung erst laden, wenn wirklich hineingezoomt wird
  var scharf = false;
  function schaerfen() {
    if (scharf || serie.gross === false) return;
    scharf = true;
    var dieser = lauf, g = new Image();
    g.src = pfad(werke[index], "gross/");
    g.decode().then(function () {
      if (dieser !== lauf) return;
      var faktor = bild.naturalWidth / g.naturalWidth;
      g.id = bild.id; g.alt = bild.alt; g.draggable = false;
      bild.replaceWith(g); bild = g;
      basis *= faktor; zeichnen();
    }).catch(function () {});
  }

  function zeigen(i) {
    index = (i + werke.length) % werke.length;
    var w = werke[index], dieser = ++lauf;
    scharf = false;
    if (raum) { raum.ende(); raum = null; }
    history.replaceState(history.state, "", "#" + encodeURIComponent(w.id));
    if (w.modell && (raum = modell(buehne, pfad(w, "").replace(/\w+$/, "bin"), { frei: true }))) {
      nameEl.textContent = w.titel || "";
      var leer = new Image();
      leer.id = bild.id; leer.alt = "";
      bild.replaceWith(leer); bild = leer;
      return;
    }
    var neu = new Image();
    neu.src = pfad(w, "");
    bild.style.opacity = 0;
    nameEl.textContent = w.titel || "";
    Promise.all([neu.decode(), new Promise(function (r) { setTimeout(r, bild.naturalWidth ? 180 : 0); })]).then(function () {
      if (dieser !== lauf) return;
      neu.id = bild.id; neu.alt = w.titel || serie.titel; neu.draggable = false;
      neu.style.opacity = 0;
      bild.replaceWith(neu); bild = neu;
      einpassen();
      bild.offsetWidth;
      bild.style.opacity = 1;
      // nachbarn vorladen
      if (werke.length > 1) [1, -1].forEach(function (n) { new Image().src = pfad(werke[(index + n + werke.length) % werke.length], ""); });
    }).catch(function () {});
  }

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
  $("weiter").onclick = function () { zeigen(index + 1); };
  $("zurueck").onclick = function () { zeigen(index - 1); };

  addEventListener("keydown", function (e) {
    if (!betr.classList.contains("offen") || e.altKey || e.ctrlKey || e.metaKey) return;
    var m = [buehne.clientWidth / 2, buehne.clientHeight / 2];
    if (e.key === "Escape") schliessen();
    else if (raum && /^[+=-]$/.test(e.key)) raum.zoom(e.key === "-" ? 1 / 1.4 : 1.4);
    else if (raum && /^Arrow(Up|Down)$/.test(e.key)) raum.dreh(0, e.key === "ArrowUp" ? -1 : 1);
    else if (raum && werke.length < 2 && /^Arrow/.test(e.key)) raum.dreh(e.key === "ArrowLeft" ? -1 : 1, 0);
    else if (e.key === "ArrowRight") zeigen(index + 1);
    else if (e.key === "ArrowLeft") zeigen(index - 1);
    else if (e.key === "+" || e.key === "=") { zoomen(zz * 1.6, m[0], m[1]); gleiten(); }
    else if (e.key === "-") { zoomen(zz / 1.6, m[0], m[1]); gleiten(); }
    else if (e.key === "Tab") {
      var k = [$("zurueck"), $("weiter"), $("zu")], n = k.indexOf(document.activeElement);
      k[(n + (e.shiftKey ? 2 : 1)) % 3].focus(); e.preventDefault();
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
  var zeiger = new Map(), start = null, bewegt = false, anfang = null;
  function neuStart() {
    var p = Array.from(zeiger.values());
    start = !p.length ? null : p.length === 1 ? { a: p[0], x: zx, y: zy } : {
      d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y),
      m: { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2 }, z: zz, x: zx, y: zy
    };
  }
  buehne.addEventListener("pointerdown", function (e) {
    if (e.button) return;
    if (!zeiger.size) { bewegt = false; anfang = { x: e.clientX, y: e.clientY }; }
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
      zielen(zz, start.x + dx, start.y + dy);
    } else {
      bewegt = true;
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
    if (e.type === "pointercancel" || !bild.naturalWidth) return;
    if (!maus && bewegt) {
      if (zz <= 1.01 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) zeigen(index + (dx < 0 ? 1 : -1));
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
    var nr = Math.max(0, alle.findIndex(function (s) { return s.id === id; }));
    serie = alle[nr]; werke = serie.werke; endung = serie.endung || "jpg";
    document.title = serie.titel + " · 2114112";
    $("titel").textContent = serie.titel;
    if (serie.link) { $("link").href = serie.link; $("link").setAttribute("aria-label", "sammlung ansehen"); $("link").hidden = false; }
    if (endung === "gif") { $("raster").classList.add("pixel"); buehne.classList.add("pixel"); }

    $("weiter").parentElement.style.visibility = werke.length > 1 ? "" : "hidden";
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

    var n = alle[(nr + 1) % alle.length];
    $("naechste").href = "/gallery/serie.html?s=" + n.id;
    $("naechste").textContent = n.titel + " >";
    $("naechste").hidden = false;

    var ziel = decodeURIComponent(location.hash.slice(1));
    var i = werke.findIndex(function (w) { return ziel && (w.id === ziel || w.titel === ziel); });
    if (i >= 0) oeffnen(i, true);
  });
})();
