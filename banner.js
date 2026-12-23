// banner der startseite: ein langsamer weg durch die zeichnung, die gerade entsteht.
// stellenweise wird sie flüssig, die linien fließen auseinander und prägen sich wieder zur form.
// ohne webgl oder bei reduzierter bewegung bleibt das (langsam wandernde) bild.
(function () {
  var huelle = document.querySelector(".fenster"), img = document.getElementById("ausschnitt");
  function zufall(a, b) { return a + Math.random() * (b - a); }
  img.style.objectPosition = "50% " + zufall(10, 90) + "%";
  img.onerror = function () { img.onerror = null; img.src = "/aktuell.jpg"; };
  img.onload = function () { if (!fluss()) img.classList.add("da"); };
  img.src = "/aktuell.avif";

  var ECKE = "#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  var FLAECHE = "#version 300 es\nprecision highp float;uniform sampler2D bild;uniform vec2 mass,ort;uniform float zeit,breite,da;out vec4 f;" +
    "float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}" +
    "float n(vec2 p){vec2 i=floor(p),u=p-i;u=u*u*u*(u*(u*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1,0)),u.x),mix(h(i+vec2(0,1)),h(i+1.),u.x),u.y);}" +
    // strömung ohne quellen: die linien werden verschoben, nie zerrissen
    "float s(vec2 p){return n(p+vec2(zeit*.05,-zeit*.03))+.5*n(p*2.1+vec2(-zeit*.07,zeit*.04)+7.);}" +
    "vec2 v(vec2 p){float e=.02,a=s(p);return vec2(s(p+vec2(0,e))-a,a-s(p+vec2(e,0)))/e;}" +
    "void main(){vec2 c=(gl_FragCoord.xy-.5*mass)/breite;c.y=-c.y;vec2 q=c*4.;" +
    "float w=smoothstep(.42,.78,n(q*.55+vec2(zeit*.06,zeit*.017)+ort*9.));" +
    "vec2 p=c;for(int i=0;i<7;i++)p+=v(p*9.+ort*5.)*w*.0052;" +
    "float l=texture(bild,ort+p).r;" +
    "f=vec4(vec3(l*(.9-.2*w))*da,1.);}";

  function fluss() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
    var c = document.createElement("canvas"), gl = c.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) return false;
    var ort, sichtbar = true, laeuft = false, uhr = 0, zuletzt = 0, da = 0;
    // jeder besuch: anderer ausgangspunkt, anderer weg
    var a = zufall(0, 6.283), b = zufall(0, 6.283), z0 = zufall(0, 400);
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
      ort = {}; ["mass", "ort", "zeit", "breite", "da"].forEach(function (n) { ort[n] = gl.getUniformLocation(prog, n); });
      return true;
    }
    function groesse() {
      var f = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.max(1, Math.round(huelle.clientWidth * f)); c.height = Math.max(1, Math.round(huelle.clientHeight * f));
      if (ort) zeichnen();
    }
    function zeichnen() {
      var f = c.width / huelle.clientWidth, breite = Math.max(760, huelle.clientWidth * 1.4) * f;
      var rx = Math.max(0, 0.48 - c.width / breite / 2), ry = Math.max(0, 0.48 - c.height / breite / 2);
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform2f(ort.mass, c.width, c.height);
      gl.uniform2f(ort.ort, 0.5 + rx * Math.sin(a + uhr * 0.02), 0.5 + ry * Math.sin(b + uhr * 0.014));
      gl.uniform1f(ort.zeit, z0 + uhr); gl.uniform1f(ort.breite, breite); gl.uniform1f(ort.da, da * da * (3 - 2 * da));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    function bild(t) {
      if (!sichtbar || !ort) { laeuft = false; zuletzt = 0; return; }
      requestAnimationFrame(bild);
      if (zuletzt && t - zuletzt < 30) return; // 30 bilder je sekunde genügen
      var s = zuletzt ? Math.min(0.1, (t - zuletzt) / 1000) : 0;
      zuletzt = t; uhr += s; da = Math.min(1, da + s / 1.6);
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
