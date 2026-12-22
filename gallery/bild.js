// vorschaubild: leichtes format, lädt erst kurz vor dem sichtbaren bereich
var vorschau = (function () {
  var waechter = "IntersectionObserver" in window && new IntersectionObserver(function (liste) {
    liste.forEach(function (e) {
      if (!e.isIntersecting) return;
      waechter.unobserve(e.target);
      e.target.src = e.target.dataset.src;
    });
  }, { rootMargin: "250px" });
  return function (serie, werk) {
    var img = document.createElement("img"), gif = serie.endung === "gif";
    var ort = "/gallery/serien/" + serie.id + "/";
    img.alt = werk.titel || serie.titel;
    img.decoding = "async";
    // ältere browser: zurück auf das ursprüngliche format
    img.onerror = function () { img.onerror = null; img.src = ort + (gif ? werk.id + ".gif" : "klein/" + werk.id + ".jpg"); };
    img.dataset.src = ort + "klein/" + werk.id + (gif ? ".webp" : ".avif");
    if (waechter) waechter.observe(img); else img.src = img.dataset.src;
    return img;
  };
})();
