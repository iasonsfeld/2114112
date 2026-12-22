(function () {
  // jede serie ein band: titel, darunter die ersten arbeiten im echten format
  var ZAHL = 10;
  fetch("/gallery/serien.json").then(function (r) { return r.json(); }).then(function (serien) {
    var main = document.getElementById("serien");
    serien.forEach(function (s) {
      var ziel = "/gallery/serie.html?s=" + s.id;
      var band = document.createElement("section"), h = document.createElement("h2"), t = document.createElement("a");
      band.className = "band" + (s.endung === "gif" ? " pixel" : "");
      t.href = ziel; t.textContent = s.titel;
      h.appendChild(t); band.appendChild(h);
      var reihe = document.createElement("div");
      reihe.className = "reihe";
      s.werke.slice(0, ZAHL).forEach(function (w) {
        var a = document.createElement("a");
        a.href = ziel + "#" + w.id;
        a.style.aspectRatio = w.v || 1;
        a.appendChild(vorschau(s, w)); reihe.appendChild(a);
      });
      band.appendChild(reihe);
      main.appendChild(band);
    });
  });
})();
