// vorschaubild: leichtes format, lädt erst kurz vor dem sichtbaren bereich
var vorschau = (function () {
  var waechter = "IntersectionObserver" in window && new IntersectionObserver(function (liste) {
    liste.forEach(function (e) {
      if (!e.isIntersecting) return;
      waechter.unobserve(e.target);
      if (!lebendig(e.target)) e.target.src = e.target.dataset.src;
    });
  }, { rootMargin: "250px" });
  // räumliche werke drehen sich; das standbild kommt nur, wenn 3d nicht geht
  function lebendig(img) {
    var ort = img.dataset.modell, da = ort && img.parentElement && modell(img.parentElement, ort, {
      fehler: function () { da.ende(); img.classList.remove("ruht"); img.src = img.dataset.src; }
    });
    if (da) img.classList.add("ruht");
    return da;
  }
  return function (serie, werk) {
    var img = document.createElement("img"), gif = serie.endung === "gif";
    var ort = "/gallery/serien/" + serie.id + "/";
    img.alt = werk.titel || serie.titel;
    img.decoding = "async";
    // ältere browser: zurück auf das ursprüngliche format
    img.onerror = function () { img.onerror = null; img.src = ort + (gif ? werk.id + ".gif" : "klein/" + werk.id + ".jpg"); };
    img.dataset.src = ort + "klein/" + werk.id + (gif ? ".webp" : ".avif");
    if (werk.modell) img.dataset.modell = ort + werk.id + ".bin";
    if (waechter) waechter.observe(img); else img.src = img.dataset.src;
    return img;
  };
})();
