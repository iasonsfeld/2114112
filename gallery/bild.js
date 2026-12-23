// vorschaubild: leichtes format, lädt erst kurz vor dem sichtbaren bereich
var vorschau = (function () {
  var waechter = "IntersectionObserver" in window && new IntersectionObserver(function (liste) {
    liste.forEach(function (e) {
      if (!e.isIntersecting) return;
      waechter.unobserve(e.target);
      e.target.src = e.target.dataset.src;
      if (e.target.dataset.modell) lebendig(e.target);
    });
  }, { rootMargin: "250px" });
  // räumliche werke: das standbild macht der drehenden ansicht platz
  function lebendig(img) {
    if (!img.parentElement || typeof modell === "undefined") return;
    modell(img.parentElement, img.dataset.modell, { bereit: function () { img.style.opacity = 0; } });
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
