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
      if (s.endung !== "gif") s.werke.forEach(function (w) { alle.push([s, w]); });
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
  (function weiten() {
    setTimeout(function () { kurz(figur, "weiten", zufall(1800, 3200)); weiten(); }, zufall(6000, 14000));
  })();
})();
