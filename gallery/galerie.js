(function () {
  // jede serie ein band: titel, darunter die ersten arbeiten im echten format
  var ZAHL = 10;
  fetch("/gallery/serien.json").then(function (r) { return r.json(); }).then(function (serien) {
    var main = document.getElementById("serien");
    serien.forEach(function (s, nr) {
      var ziel = "/gallery/serie.html?s=" + s.id, endung = s.endung || "jpg";
      var band = document.createElement("section"), h = document.createElement("h2"), t = document.createElement("a");
      band.className = "band" + (endung === "gif" ? " pixel" : "");
      t.href = ziel; t.textContent = s.titel;
      h.appendChild(t); band.appendChild(h);
      var reihe = document.createElement("div");
      reihe.className = "reihe";
      s.werke.slice(0, ZAHL).forEach(function (w, i) {
        var a = document.createElement("a"), img = document.createElement("img");
        a.href = ziel + "#" + w.id;
        a.style.aspectRatio = w.v || 1;
        img.alt = w.titel || s.titel;
        if (nr > 1 || i > 5) img.loading = "lazy";
        img.src = "/gallery/serien/" + s.id + (s.klein === false ? "/" : "/klein/") + w.id + "." + endung;
        a.appendChild(img); reihe.appendChild(a);
      });
      band.appendChild(reihe);
      main.appendChild(band);
    });
  });
})();
