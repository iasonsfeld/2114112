(function () {
  // feines fernsehrauschen, bei jedem laden neu: eine kachel statt einer ganzen fläche
  var G = 384, dpr = Math.min(window.devicePixelRatio || 1, 2);
  var c = document.createElement("canvas");
  c.width = c.height = G;
  var ctx = c.getContext("2d"), bild = ctx.createImageData(G, G), d = bild.data;
  var basis = 7 + Math.random() * 4;
  for (var i = 0; i < d.length; i += 4) {
    var r = Math.random();
    d[i] = d[i + 1] = d[i + 2] = basis + r * r * 34;
    d[i + 3] = 255;
  }
  ctx.putImageData(bild, 0, 0);
  var st = document.documentElement.style;
  st.setProperty("--rauschen", "url(" + c.toDataURL() + ")");
  st.setProperty("--korngroesse", G / dpr + "px");
})();
