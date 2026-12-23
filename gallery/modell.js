// 3d-ansicht ohne bibliothek: ein körper, ein licht, langsame drehung.
// modell(huelle, url, { frei: true }) – frei: ziehen dreht, rad oder zwei finger zoomen
// datei: punktzahl, indexzahl (uint32), punkte (4×int16), normalen + verschattung (4×int8), indizes (uint16)
var modell = (function () {
  var geladen = {};
  function laden(url) {
    return geladen[url] || (geladen[url] = fetch(url).then(function (r) {
      if (!r.ok) throw 0;
      return r.arrayBuffer();
    }).then(function (b) {
      var k = new Uint32Array(b, 0, 2), n = k[0];
      return { punkte: new Int16Array(b, 8, n * 4), normalen: new Int8Array(b, 8 + n * 8, n * 4), flaechen: new Uint16Array(b, 8 + n * 12, k[1]) };
    }).catch(function (e) { delete geladen[url]; throw e; }));
  }

  var ECKE = "attribute vec3 p;attribute vec4 n;uniform vec4 d;uniform vec3 s;varying vec3 N,P;varying float A;" +
    "vec3 dreh(vec3 v){v=vec3(d.x*v.x+d.y*v.z,v.y,d.x*v.z-d.y*v.x);return vec3(v.x,d.z*v.y-d.w*v.z,d.w*v.y+d.z*v.z);}" +
    "void main(){N=dreh(n.xyz);A=n.w;P=dreh(p);float z=5.-P.z;gl_Position=vec4(P.xy*s.xy*s.z*4.8,(z-3.5)/1.5*z-z,z);}";
  var FLAECHE = "precision highp float;varying vec3 N,P;varying float A;" +
    "void main(){vec3 n=normalize(N),b=normalize(vec3(0.,0.,5.)-P);" +
    "float l=max(0.,dot(n,normalize(vec3(-.45,.7,.6)))*.8+.2),k=pow(1.-max(0.,dot(n,b)),3.);" +
    "float h=(.05+.98*l*l+.16*k)*mix(.25,1.,A*A);" +
    "h+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.012;" +
    "gl_FragColor=vec4(vec3(pow(h,.72)),1.);}";

  return function (huelle, url, wahl) {
    var frei = wahl && wahl.frei, c = document.createElement("canvas");
    var gl = c.getContext("webgl", { antialias: true, alpha: true });
    if (!gl) return null;
    var ruhig = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var daten, ort, zahl = 0, dreh = 0.6, neig = 0.3, zoom = 1, zZoom = 1, vd = 0, vn = 0;
    var sichtbar = true, aus = false, laeuft = false, zuletzt = 0, neu = true;
    c.className = "modell";
    huelle.appendChild(c);

    function bauen() {
      var prog = gl.createProgram();
      [[gl.VERTEX_SHADER, ECKE], [gl.FRAGMENT_SHADER, FLAECHE]].forEach(function (t) {
        var s = gl.createShader(t[0]);
        gl.shaderSource(s, t[1]); gl.compileShader(s); gl.attachShader(prog, s);
      });
      gl.linkProgram(prog); gl.useProgram(prog);
      function puffer(name, werte, zahl, art) {
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, werte, gl.STATIC_DRAW);
        var a = gl.getAttribLocation(prog, name);
        gl.enableVertexAttribArray(a);
        gl.vertexAttribPointer(a, zahl, art, true, name === "p" ? 8 : 4, 0);
      }
      puffer("p", daten.punkte, 3, gl.SHORT);
      puffer("n", daten.normalen, 4, gl.BYTE);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, daten.flaechen, gl.STATIC_DRAW);
      ort = { d: gl.getUniformLocation(prog, "d"), s: gl.getUniformLocation(prog, "s") };
      zahl = daten.flaechen.length;
      gl.enable(gl.DEPTH_TEST);
    }
    function groesse() {
      var f = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.max(1, Math.round(c.clientWidth * f)); c.height = Math.max(1, Math.round(c.clientHeight * f));
      neu = true; los();
    }
    function zeichnen() {
      var b = c.width, h = c.height, m = Math.min(h * 0.94, b * 1.22);
      gl.viewport(0, 0, b, h);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform4f(ort.d, Math.cos(dreh), Math.sin(dreh), Math.cos(neig), Math.sin(neig));
      gl.uniform3f(ort.s, m / b, m / h, zoom);
      gl.drawElements(gl.TRIANGLES, zahl, gl.UNSIGNED_SHORT, 0);
    }
    function bild(t) {
      if (aus || !zahl || !sichtbar) { laeuft = false; zuletzt = 0; return; }
      // hinter einem offenen werk ruht die vorschau
      if (!frei && document.querySelector(".betrachter.offen")) return requestAnimationFrame(bild);
      var s = zuletzt ? Math.min(0.064, (t - zuletzt) / 1000) : 0.016;
      zuletzt = t;
      if (!finger.size) {
        // schwung läuft aus, danach wieder die eigene langsame drehung
        var k = 1 - Math.exp(-s * 2.2);
        vd += ((ruhig ? 0 : 0.28) - vd) * k; vn -= vn * k;
        dreh += vd * s; neigen(vn * s);
      }
      zoom += (zZoom - zoom) * (1 - Math.exp(-s * 11));
      zeichnen(); neu = false;
      if (ruhig && !finger.size && Math.abs(vd) + Math.abs(vn) + Math.abs(zZoom - zoom) < 0.002) { laeuft = false; zuletzt = 0; return; }
      requestAnimationFrame(bild);
    }
    function los() { if (!laeuft && zahl) { laeuft = true; requestAnimationFrame(bild); } }
    function neigen(w) { neig = Math.max(-1.5, Math.min(1.5, neig + w)); }
    function zoomen(f) { zZoom = Math.max(0.7, Math.min(4, zZoom * f)); los(); }

    var finger = new Map(), weite = 0, wann = 0;
    if (frei) {
      function abstand() { var p = Array.from(finger.values()); return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); }
      c.addEventListener("pointerdown", function (e) {
        e.stopPropagation();
        if (e.button) return;
        c.setPointerCapture(e.pointerId);
        finger.set(e.pointerId, { x: e.clientX, y: e.clientY });
        vd = vn = 0; wann = e.timeStamp;
        if (finger.size === 2) weite = abstand();
        los();
      });
      c.addEventListener("pointermove", function (e) {
        e.stopPropagation();
        var p = finger.get(e.pointerId);
        if (!p) return;
        var dx = e.clientX - p.x, dy = e.clientY - p.y;
        p.x = e.clientX; p.y = e.clientY;
        if (finger.size === 2) { var w = abstand(); zoomen(w / (weite || w)); weite = w; return; }
        if (finger.size > 2) return;
        var f = 4 / Math.min(c.clientWidth, c.clientHeight) / Math.max(1, zoom), s = Math.max(0.004, (e.timeStamp - wann) / 1000);
        wann = e.timeStamp;
        dreh += dx * f; neigen(dy * f);
        vd = Math.max(-6, Math.min(6, vd * 0.6 + dx * f / s * 0.4)); vn = Math.max(-6, Math.min(6, vn * 0.6 + dy * f / s * 0.4));
      });
      ["pointerup", "pointercancel"].forEach(function (n) {
        c.addEventListener(n, function (e) {
          e.stopPropagation();
          finger.delete(e.pointerId);
          // wer vor dem loslassen innehält, lässt den körper ruhig stehen
          if (e.timeStamp - wann > 80) vd = vn = 0;
          los();
        });
      });
      c.addEventListener("wheel", function (e) {
        e.preventDefault(); e.stopPropagation();
        zoomen(Math.exp(-(e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY) * (e.ctrlKey ? 0.01 : 0.0016)));
      }, { passive: false });
    }

    c.addEventListener("webglcontextlost", function (e) { e.preventDefault(); zahl = 0; });
    c.addEventListener("webglcontextrestored", function () { if (daten && !aus) { bauen(); los(); } });
    var masse = new ResizeObserver(groesse), sicht = new IntersectionObserver(function (l) {
      sichtbar = l[l.length - 1].isIntersecting; if (sichtbar) los();
    });
    masse.observe(c); sicht.observe(c);
    laden(url).then(function (d) {
      if (aus) return;
      daten = d; bauen(); groesse();
      requestAnimationFrame(function () { c.classList.add("da"); if (wahl && wahl.bereit) wahl.bereit(); });
    }).catch(function () {});

    return {
      dreh: function (x, y) { vd = x * 1.6; vn = y * 1.6; los(); },
      zoom: zoomen,
      ende: function () {
        aus = true; masse.disconnect(); sicht.disconnect(); c.remove();
        var e = gl.getExtension("WEBGL_lose_context"); if (e) e.loseContext();
      }
    };
  };
})();
