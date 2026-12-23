(function () {
  // kenogramme: trito-normalformen der länge 8 (4140 formen), in kanonischer folge
  var LAENGE = 8, ZEICHEN = "○△□◇⬠⬡▽☆", kenogramme = [];
  (function erzeuge(p, m) {
    if (p.length === LAENGE) { kenogramme.push(p.map(function (v) { return ZEICHEN[v]; }).join("")); return; }
    for (var v = 0; v <= m + 1; v++) erzeuge(p.concat(v), Math.max(m, v));
  })([0], 0);
  // weite schritte durch die folge (1253 ist teilerfremd zu 4140): benachbarte texte sehen
  // verschieden aus, und keine form kommt zweimal vor
  function kenogramm(nr) { return kenogramme[parseInt(nr, 10) * 1253 % kenogramme.length]; }

  var ziel = document.getElementById("zufall"), spur = document.getElementById("spur");
  var texte = [], weg = [], pos = -1, lauf = 0;

  // ein weg: alle zettel in zufälliger folge, ohne wiederholung;
  // ist er gegangen, beginnt ein neuer, der nicht mit dem letzten zettel anfängt
  function neuerWeg(anfang) {
    var rest = texte.slice();
    for (var i = rest.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = rest[i]; rest[i] = rest[j]; rest[j] = t;
    }
    if (anfang) { rest.splice(rest.indexOf(anfang), 1); rest.unshift(anfang); }
    else if (rest.length > 1 && rest[0] === weg[weg.length - 1]) rest.push(rest.shift());
    return rest;
  }

  function knopf(text, name, tun) {
    var b = document.createElement("button");
    b.type = "button"; b.textContent = text;
    if (name) b.setAttribute("aria-label", name);
    b.addEventListener("click", tun);
    return b;
  }

  function zeigen() {
    var nr = weg[pos], dieser = ++lauf, aktiv = document.activeElement;
    var fokus = ziel.contains(aktiv) ? aktiv.textContent : "";
    ziel.style.opacity = 0;
    history.replaceState(null, "", "#" + nr);
    Promise.all([
      fetch("/texts/" + nr + ".html").then(function (r) { return r.text(); }),
      new Promise(function (r) { setTimeout(r, 220); })
    ]).then(function (e) {
      if (dieser !== lauf) return;
      var kopf = document.createElement("div"), zk = document.createElement("span");
      kopf.className = "kenogramm mitte";
      zk.textContent = kenogramm(nr);
      var z = knopf("<", "zurück", zurueck), w = knopf(">", "weiter", weiter);
      z.disabled = pos === 0;
      kopf.append(z, zk, w);
      ziel.replaceChildren(kopf);
      new DOMParser().parseFromString(e[0], "text/html").querySelectorAll("main p").forEach(function (p) {
        ziel.appendChild(document.importNode(p, true));
      });
      if (fokus) (fokus === "<" && !z.disabled ? z : w).focus({ preventScroll: true });
      ziel.style.opacity = 1;
      spur.replaceChildren.apply(spur, weg.slice(0, pos + 1).map(function (nr, i) {
        var b = knopf(kenogramm(nr), "", function () { pos = i; zeigen(); scrollTo(0, 0); });
        if (i === pos) b.className = "hier";
        return b;
      }));
    });
  }

  function weiter() {
    if (pos === weg.length - 1) weg = weg.concat(neuerWeg());
    pos += 1; zeigen();
  }
  function zurueck() { if (pos > 0) { pos -= 1; zeigen(); } }

  addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") weiter();
    if (e.key === "ArrowLeft") zurueck();
  });

  fetch("/texts/index.json").then(function (r) { return r.json(); }).then(function (liste) {
    texte = liste;
    var wunsch = location.hash.slice(1);
    if (texte.indexOf(wunsch) >= 0) weg = neuerWeg(wunsch);
    weiter();
  });
})();
