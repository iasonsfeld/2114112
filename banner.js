// banner der startseite: ausschnitte der zeichnung, die gerade entsteht, hart aneinander geschnitten.
// jede einstellung hat eine eigene stelle, nähe und lage und dreht sich langsam;
// nie ist das ganze blatt zu sehen, darüber liegt ein leichtes rauschen.
// ohne webgl oder bei reduzierter bewegung bleibt das (langsam wandernde) bild.
(function () {
  var huelle = document.querySelector(".fenster"), img = document.getElementById("ausschnitt");
  function zufall(a, b) { return a + Math.random() * (b - a); }
  img.style.objectPosition = "50% " + zufall(10, 90) + "%";
  img.onerror = function () { img.onerror = null; img.src = "/aktuell.jpg?v=2"; };
  img.onload = function () { if (!drehung()) img.classList.add("da"); };
  img.src = "/aktuell.avif?v=2";

  var ECKE = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FLAECHE = "#version 300 es\nprecision highp float;uniform sampler2D bild;uniform vec2 mass,ort;uniform float winkel,korn,breite,da;out vec4 f;" +
    "float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}" +
    "void main(){vec2 c=(gl_FragCoord.xy-.5*mass)/breite;c.y=-c.y;float s=sin(winkel),k=cos(winkel);" +
    "float l=texture(bild,ort+mat2(k,s,-s,k)*c).r;" +
    "float u=breite/float(textureSize(bild,0).x),e=clamp(.7/u,.14,.5);" +
    // nah heran bleiben die linien scharf
    "l=mix(l,smoothstep(.5-e,.5+e,l),clamp(u-1.,0.,1.));" +
    "float r=h(floor(gl_FragCoord.xy/1.5)+korn);" +
    "f=vec4(vec3(l*(.9-.22*r)+.05*r*r)*da,1.);}";

  function drehung() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    var c = document.createElement("canvas"), gl = c.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) return false;
    var ort, sichtbar = true, laeuft = false, uhr = 0, zuletzt = 0, da = 0;
    var korn = 0, takt = 0, schnitt = 0, e = null;
    // neue einstellung: die nähe wechselt deutlich, damit der sprung als schnitt zu lesen ist
    function schneiden() {
      var nah = e ? (e.nah + zufall(0.3, 0.7)) % 1 : Math.random(), rein = Math.random() < 0.5 ? -1 : 1;
      e = {
        nah: nah, zoom: 0.92 * Math.pow(2.6, nah), fahrt: rein * zufall(0.006, 0.014),
        x: zufall(-1, 1), y: zufall(-1, 1), lage: zufall(0, 6.283),
        dreh: (e && e.dreh > 0 ? -1 : 1) * zufall(0.022, 0.045), seit: uhr
      };
      schnitt = uhr + zufall(4, 9);
    }
    function bauen() {
      var prog = gl.createProgram();
      [[gl.VERTEX_SHADER, ECKE], [gl.FRAGMENT_SHADER, FLAECHE]].forEach(function (t) {
        var s = gl.createShader(t[0]); gl.shaderSource(s, t[1]); gl.compileShader(s); gl.attachShader(prog, s);
      });
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      var p = gl.getAttribLocation(prog, "p"); gl.enableVertexAttribArray(p); gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
      ort = {}; ["mass", "ort", "winkel", "korn", "breite", "da"].forEach(function (n) { ort[n] = gl.getUniformLocation(prog, n); });
      return true;
    }
    function groesse() {
      var f = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.max(1, Math.round(huelle.clientWidth * f)); c.height = Math.max(1, Math.round(huelle.clientHeight * f));
      if (ort) zeichnen();
    }
    function zeichnen() {
      var f = c.width / huelle.clientWidth, breite = Math.max(760, huelle.clientWidth * 1.4) * f;
      if (!e || uhr >= schnitt) schneiden();
      var t = uhr - e.seit;
      breite *= Math.max(0.86, e.zoom * Math.exp(e.fahrt * t));
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform2f(ort.mass, c.width, c.height);
      // nur so weit wandern, dass der ausschnitt in jeder drehung auf dem blatt bleibt
      var weit = Math.max(0, Math.min(0.4, 0.495 - Math.hypot(c.width, c.height) / breite / 2));
      gl.uniform2f(ort.ort, 0.5 + weit * e.x, 0.5 + weit * e.y);
      gl.uniform1f(ort.winkel, e.lage + e.dreh * t); gl.uniform1f(ort.korn, korn); gl.uniform1f(ort.breite, breite); gl.uniform1f(ort.da, da * da * (3 - 2 * da));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function bild(t) {
      if (!sichtbar || !ort) { laeuft = false; zuletzt = 0; return; }
      requestAnimationFrame(bild);
      if (zuletzt && t - zuletzt < 30) return; // 30 bilder je sekunde genügen
      var s = zuletzt ? Math.min(0.1, (t - zuletzt) / 1000) : 0;
      zuletzt = t; uhr += s; da = Math.min(1, da + s / 1.6);
      if (t - takt > 80) { takt = t; korn = Math.floor(zufall(0, 900)); }
      zeichnen();
    }
    function los() { if (!laeuft) { laeuft = true; requestAnimationFrame(bild); } }
    if (!bauen()) return false;
    huelle.appendChild(c);
    c.addEventListener("webglcontextlost", function (e) { e.preventDefault(); ort = null; });
    c.addEventListener("webglcontextrestored", function () { if (bauen()) los(); });
    new ResizeObserver(groesse).observe(huelle);
    new IntersectionObserver(function (l) { sichtbar = l[l.length - 1].isIntersecting; if (sichtbar) los(); }).observe(huelle);
    groesse(); los();
    return true;
  }
})();
