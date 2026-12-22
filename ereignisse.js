(function () {
  // gemeinsame quelle: ereignisse.json
  // startseite: kommende & laufende; chronik: vergangene
  var jetzt = Date.now();
  function zwei(n) { return (n < 10 ? "0" : "") + n; }
  function kurz(z) { return z.replace(/\.\d{4}/, "."); }

  // chronik: datum immer gleich, aus start & ende: 02.12. / 18.–20.12. / 28.11.–03.12.
  function datum(e) {
    var a = e.start.slice(0, 10).split("-"), b = (e.ende || e.start).slice(0, 10).split("-");
    var ende = b[2] + "." + b[1] + ".";
    if (a.join() === b.join()) return ende;
    return a[2] + "." + (a[1] === b[1] ? "" : a[1] + ".") + "–" + ende;
  }

  function zustand(e) {
    var s = Date.parse(e.start);
    if (e.ende) return jetzt > Date.parse(e.ende) ? "vorbei" : (jetzt >= s ? "laeuft" : "kommt");
    if (e.laeuft) return jetzt >= s ? "laeuft" : "kommt";
    return jetzt > s + (e.dauer_std || 3) * 3600e3 ? "vorbei" : (jetzt >= s ? "laeuft" : "kommt");
  }

  fetch("/ereignisse.json").then(function (r) { return r.json(); }).then(function (alle) {
    alle.sort(function (a, b) { return Date.parse(b.start) - Date.parse(a.start); });

    var start = document.getElementById("ereignisse");
    if (start) {
      alle.filter(function (e) { return zustand(e) !== "vorbei"; }).reverse().forEach(function (e) {
        var box = document.createElement("div");
        box.className = "ereignis";
        var z = zustand(e);
        box.innerHTML = '<span class="was">' + (z === "laeuft" && e.laeuft ? "seit " : "") + kurz(e.zeit) + " · " + e.was + " · " + e.ort + '</span><span class="uhr"></span>';
        var uhr = box.querySelector(".uhr"), s = Date.parse(e.start);
        (function ticken() {
          var d = s - Date.now();
          if (d <= 0) { uhr.textContent = "jetzt"; return; }
          var sek = Math.floor(d / 1000), t = Math.floor(sek / 86400);
          uhr.textContent = (t ? t + "t " : "") + zwei(Math.floor(sek % 86400 / 3600)) + ":" + zwei(Math.floor(sek % 3600 / 60)) + ":" + zwei(sek % 60);
          setTimeout(ticken, 1000 - Date.now() % 1000);
        })();
        start.appendChild(box);
      });
    }

    var chronik = document.getElementById("chronik");
    if (chronik) {
      var vorbei = alle.filter(function (e) { return zustand(e) === "vorbei"; });
      if (!vorbei.length) { chronik.innerHTML = '<p class="leer">∅</p>'; return; }
      var jahr = null;
      vorbei.forEach(function (e) {
        var j = new Date(Date.parse(e.start)).getFullYear();
        if (j !== jahr) { jahr = j; var h = document.createElement("h2"); h.textContent = j; chronik.appendChild(h); }
        var z = document.createElement("div");
        z.className = "eintrag";
        z.innerHTML = '<span class="wann"></span><span class="was">' + e.was + '</span><span class="wo"></span>';
        z.querySelector(".wann").textContent = datum(e);
        z.querySelector(".wo").textContent = e.ort;
        chronik.appendChild(z);
      });
    }
  });
})();
