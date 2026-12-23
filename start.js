(function () {
  function zufall(a, b) { return a + Math.random() * (b - a); }

  // immer das zuletzt abgelegte fragment
  var p = document.getElementById("neuestes"), zeichen = document.getElementById("zeichen");
  fetch("/texts/index.json").then(function (r) { return r.json(); }).then(function (liste) {
    var nr = liste[liste.length - 1];
    if (zeichen.hash === "#" + nr) return;
    return fetch("/texts/" + nr + ".html").then(function (r) { return r.text(); }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      p.innerHTML = doc.querySelector("main p").innerHTML;
      zeichen.textContent = doc.querySelector("h1").textContent;
      zeichen.href = "/archive.html#" + nr;
    });
  }).catch(function () {});

  // fenster: ein langsam wandernder ausschnitt einer zufälligen zeichnung
  var img = document.getElementById("ausschnitt"), fenster = document.getElementById("fenster");
  fetch("/gallery/serien.json").then(function (r) { return r.json(); }).then(function (serien) {
    var alle = [];
    serien.forEach(function (s) {
      if (s.endung !== "gif") s.werke.forEach(function (w) { if (!w.modell) alle.push([s, w]); });
    });
    var wahl = alle[Math.floor(Math.random() * alle.length)], s = wahl[0], w = wahl[1];
    var x = Math.random() < 0.5 ? 1 : -1, y = Math.random() < 0.5 ? 1 : -1;
    img.style.setProperty("--ax", zufall(10, 21) * x + "%");
    img.style.setProperty("--ay", zufall(6, 21) * y + "%");
    img.style.setProperty("--bx", -zufall(10, 21) * x + "%");
    img.style.setProperty("--by", -zufall(6, 21) * y + "%");
    fenster.href = "/gallery/serie.html?s=" + s.id + "#" + w.id;
    img.alt = w.titel || s.titel;
    img.onload = function () { img.classList.add("da"); };
    var ort = "/gallery/serien/" + s.id + "/", gross = ort + w.id + ".jpg";
    // kleine flächen bekommen die leichte fassung
    var leicht = fenster.clientWidth < 600;
    img.onerror = function () { img.onerror = null; img.src = gross; };
    img.src = leicht ? ort + "fenster/" + w.id + ".avif" : gross;
  }).catch(function () {});

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var gesicht = document.querySelector(".face"), figur = document.querySelector(".figur");
  function kurz(el, klasse, dauer) {
    el.classList.add(klasse);
    setTimeout(function () { el.classList.remove(klasse); }, dauer);
  }
  (function blinzeln() {
    setTimeout(function () {
      kurz(gesicht, "blinzeln", 130);
      if (Math.random() < 0.2) setTimeout(function () { kurz(gesicht, "blinzeln", 120); }, 310);
      blinzeln();
    }, zufall(2500, 7000));
  })();

  // gabel weitet sich: das ganze bild wird zeilenweise gebogen, nach oben immer stärker,
  // am kreis gar nicht. so gibt es keine naht und keine schnittkante.
  var bild = figur.querySelector("img"), B = 273, H = 844, MITTE = 136, ANSATZ = 236, WEITE = 46;
  var blatt = document.createElement("canvas"), stift = blatt.getContext("2d"), stand = 0;
  function zeichne(t) {
    stift.setTransform(1, 0, 0, 1, 0, 0);
    stift.clearRect(0, 0, blatt.width, blatt.height);
    stift.translate(B * 0.5, H * 0.1);
    stift.drawImage(bild, 0, ANSATZ, B, H - ANSATZ, 0, ANSATZ, B, H - ANSATZ);
    for (var y = 0; y < ANSATZ; y++) {
      var h = 1 - y / ANSATZ, d = WEITE * t * Math.pow(h, 1.6);
      if (d) stift.drawImage(bild, MITTE - 1, y, 2, 1, MITTE - d - 1, y, 2 * d + 2, 1);
      stift.drawImage(bild, 0, y, MITTE, 1, -d, y, MITTE, 1);
      stift.drawImage(bild, MITTE, y, B - MITTE, 1, MITTE + d, y, B - MITTE, 1);
    }
  }
  function biege(ziel, dauer) {
    var von = stand, start = performance.now();
    requestAnimationFrame(function schritt(jetzt) {
      var k = Math.min(1, Math.max(0, (jetzt - start) / dauer));
      stand = von + (ziel - von) * (0.5 - Math.cos(Math.PI * k) / 2);
      zeichne(stand);
      if (k < 1) requestAnimationFrame(schritt);
    });
  }
  bild.decode().then(function () {
    blatt.width = B * 2; blatt.height = Math.round(H * 1.2);
    zeichne(0);
    figur.appendChild(blatt);
    bild.style.visibility = "hidden";
    (function weiten() {
      setTimeout(function () {
        biege(1, 1600);
        setTimeout(function () { biege(0, 1600); }, zufall(2000, 3400));
        weiten();
      }, zufall(6500, 14000));
    })();
  }).catch(function () {});
})();
