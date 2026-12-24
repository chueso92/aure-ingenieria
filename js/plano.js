/* AURE Ingeniería · Plano de la vía (entre Proyectos y Cómo trabajamos), a pantalla completa
   La sección tipo se dibuja capa a capa al bajar, se aleja para enseñar la catenaria y el frente del tren,
   y termina en un alzado por el que pasa un tren de alta velocidad con las medidas del Velaro E (S-103). */
(function () {
  var NS = "http://www.w3.org/2000/svg";
  var S = document.getElementById("plano-seccion"), A = document.getElementById("plano-alzado");
  if (!S || !A) return;
  var M = 100; // unidades del dibujo por metro
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var LINEA = "#ece4d2", CUERPO = "#1c3658", CRISTAL = "#0b1624", HONDO = "#13253d";

  var CAPAS = {
    1: ["Carril UIC 60", "Ancho de vía 1,435 m"],
    2: ["Traviesa monobloque", "Hormigón, 2,60 m, una cada 0,60 m"],
    3: ["Balasto", "0,35 m bajo traviesa, talud 3:2"],
    4: ["Subbalasto", "0,30 m, con bombeo para desaguar"],
    5: ["Capa de forma", "0,60 m sobre el núcleo"],
    6: ["Núcleo de terraplén", "Movimiento de tierras"],
    7: ["Catenaria", "Hilo de contacto a 5,30 m del carril"],
    8: ["Tren de alta velocidad", "Gálibo y pantógrafo bajo el hilo"],
    9: ["Paso del tren", "Coche cabeza de 25,675 m y 3,89 m de alto"]
  };
  // Lista para lectores de pantalla (en pantalla se ve el rótulo de cada paso)
  var lista = document.getElementById("plano-capas");
  [1, 2, 3, 4, 5, 6, 7, 8].forEach(function (n) { var li = document.createElement("li"); li.textContent = CAPAS[n][0] + ": " + CAPAS[n][1]; lista.appendChild(li); });

  function el(tipo, attrs, padre) {
    var e = document.createElementNS(NS, tipo);
    // Un trazo sin relleno indicado va hueco; el relleno se da como atributo para que la clase no lo pise
    if (tipo === "path" && !("fill" in attrs)) attrs.fill = "none";
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    padre.appendChild(e);
    return e;
  }
  function X(x) { return +(x * M).toFixed(1); }
  function Y(y) { return +(-y * M).toFixed(1); }
  function P(x, y) { return X(x) + " " + Y(y); }
  function linea(pts) { return pts.map(function (p, i) { return (i ? "L" : "M") + X(p[0]) + " " + Y(p[1]); }).join(" "); }
  function camino(pts) { return linea(pts) + " Z"; }
  function rect(x, y, w, h) { return camino([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]); }

  // Tramas de cada material, cuadrícula de la hoja y degradado de la caja del tren
  function tramas(svg, sufijo) {
    var defs = el("defs", {}, svg);
    function trama(id, w, h, fondo, dentro) {
      var p = el("pattern", { id: id + sufijo, width: w, height: h, patternUnits: "userSpaceOnUse" }, defs);
      if (fondo) el("rect", { width: w, height: h, fill: fondo }, p);
      p.insertAdjacentHTML("beforeend", dentro);
    }
    var c = 'stroke="' + LINEA + '"';
    trama("tr-balasto", 38, 38, "#1d3a60", '<g fill="none" ' + c + ' stroke-width="1" stroke-opacity=".5"><path d="M3 7 L12 3 L17 10 L10 16 Z"/><path d="M21 4 L31 6 L29 14 L22 13 Z"/><path d="M5 22 L14 20 L16 29 L7 32 Z"/><path d="M21 21 L31 19 L35 28 L25 33 Z"/></g>');
    trama("tr-subbalasto", 12, 12, "#1a3456", '<g fill="' + LINEA + '" fill-opacity=".42"><circle cx="3" cy="3" r="1.1"/><circle cx="9" cy="9" r="1.1"/></g>');
    trama("tr-forma", 18, 18, "#172f4e", '<path d="M0 18 L18 0" ' + c + ' stroke-width="1" stroke-opacity=".34"/>');
    trama("tr-nucleo", 26, 26, "#142a46", '<path d="M0 0 L26 26" ' + c + ' stroke-width="1" stroke-opacity=".26"/>');
    trama("tr-terreno", 22, 22, "#11243c", '<path d="M3 2 L9 14 M13 6 L19 18" ' + c + ' stroke-width="1" stroke-opacity=".4"/>');
    trama("tr-hormigon", 16, 16, "#2a4a72", '<g fill="' + LINEA + '" fill-opacity=".42"><circle cx="4" cy="5" r="1"/><circle cx="11" cy="12" r="1"/><path d="M10 3 L13 3 L11.5 5.6 Z"/></g>');
    trama("cuadricula", 100, 100, "", '<path d="M0 0 H100 M0 0 V100" ' + c + ' stroke-width="1" stroke-opacity=".06"/>');
    var g = el("linearGradient", { id: "g-cuerpo" + sufijo, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el("stop", { offset: 0, "stop-color": "#28497a" }, g);
    el("stop", { offset: 0.55, "stop-color": "#1f3b62" }, g);
    el("stop", { offset: 1, "stop-color": "#162c4a" }, g);
    el("rect", { x: -9000, y: -9000, width: 18000, height: 18000, fill: "url(#cuadricula" + sufijo + ")" }, svg);
  }
  tramas(S, ""); tramas(A, "-a");

  var piezas = []; // { el, t0, t1, tipo: trazo | relleno | aparece | desaparece, n }
  function trazo(padre, d, clase, t0, t1, n) {
    var p = el("path", { d: d, class: clase, pathLength: 1 }, padre);
    piezas.push({ el: p, t0: t0, t1: t1, tipo: "trazo", n: n });
    return p;
  }

  /* ================= Sección ================= */
  var B = 0.05, RT = 1.017; // bombeo y cota de la cabeza del carril
  var nucleo = [[0, -0.60], [5.5, -0.60 - 5.5 * B], [6.59, -1.6], [-6.59, -1.6], [-5.5, -0.60 - 5.5 * B]];
  var forma = [[-4.6, -4.6 * B], [0, 0], [4.6, -4.6 * B], [5.5, -0.60 - 5.5 * B], [0, -0.60], [-5.5, -0.60 - 5.5 * B]];
  var sub = [[-4.0, 0.30 - 4.0 * B], [0, 0.30], [4.0, 0.30 - 4.0 * B], [4.45, -4.45 * B], [0, 0], [-4.45, -4.45 * B]];
  var balasto = [[-2.4, 0.80], [2.4, 0.80], [3.405, 0.1297], [0, 0.30], [-3.405, 0.1297]];
  var traviesa = [[-1.30, 0.62], [1.30, 0.62], [1.30, 0.80], [1.0, 0.84], [0.45, 0.84], [0.30, 0.79], [-0.30, 0.79], [-0.45, 0.84], [-1.0, 0.84], [-1.30, 0.80]];
  function carril(xc) {
    return [[-0.075, 0], [0.075, 0], [0.075, 0.012], [0.0085, 0.04], [0.0085, 0.12], [0.036, 0.125], [0.036, 0.172], [-0.036, 0.172], [-0.036, 0.125], [-0.0085, 0.12], [-0.0085, 0.04], [-0.075, 0.012]]
      .map(function (p) { return [xc + p[0], 0.845 + p[1]]; });
  }
  var xc = 0.7175 + 0.036;

  function capa(padre, pts, trama, t0, t1, n) {
    var relleno = el("path", { d: camino(pts), fill: "url(#" + trama + ")" }, padre);
    trazo(padre, camino(pts), "pl-l", t0, t1, n);
    piezas.push({ el: relleno, t0: t1 - 0.01, t1: t1 + 0.025, tipo: "relleno" });
  }

  var gS = el("g", {}, S);
  var suelo = el("path", { d: rect(-40, -30, 80, 28.4), fill: "url(#tr-terreno)" }, gS);
  piezas.push({ el: suelo, t0: 0.012, t1: 0.03, tipo: "relleno" });
  trazo(gS, linea([[-40, -1.6], [40, -1.6]]), "pl-l", 0, 0.025);
  capa(gS, nucleo, "tr-nucleo", 0.02, 0.06, 6);
  capa(gS, forma, "tr-forma", 0.06, 0.10, 5);
  capa(gS, sub, "tr-subbalasto", 0.10, 0.14, 4);
  capa(gS, balasto, "tr-balasto", 0.14, 0.18, 3);
  capa(gS, traviesa, "tr-hormigon", 0.19, 0.22, 2);
  [xc, -xc].forEach(function (x) {
    var c = el("path", { d: camino(carril(x)), fill: LINEA, class: "pl-lf", pathLength: 1 }, gS);
    piezas.push({ el: c, t0: 0.22, t1: 0.245, tipo: "trazo", n: 1 }, { el: c, t0: 0.235, t1: 0.25, tipo: "relleno" });
  });

  // Eje de vía
  var ejeG = el("g", {}, gS);
  el("path", { d: "M0 " + Y(RT + 0.25) + " V" + Y(-1.72), class: "pl-lg" }, ejeG);
  el("text", { x: 8, y: Y(-1.22), class: "pl-t pl-t--halo" }, ejeG).textContent = "EJE DE VÍA";
  piezas.push({ el: ejeG, t0: 0.25, t1: 0.27, tipo: "aparece" });

  // Cotas
  function tick(g, x, y) { el("path", { d: "M" + (X(x) - 6) + " " + (Y(y) + 6) + " L" + (X(x) + 6) + " " + (Y(y) - 6), class: "pl-l" }, g); }
  function cotaH(g, x1, x2, y, desde, texto) {
    el("path", { d: "M" + X(x1) + " " + Y(desde) + " V" + (Y(y) - 6) + " M" + X(x2) + " " + Y(desde) + " V" + (Y(y) - 6), class: "pl-lf" }, g);
    el("path", { d: "M" + (X(x1) - 8) + " " + Y(y) + " H" + (X(x2) + 8), class: "pl-lf" }, g);
    tick(g, x1, y); tick(g, x2, y);
    el("text", { x: (X(x1) + X(x2)) / 2, y: Y(y) - 8, "text-anchor": "middle", class: "pl-t pl-t--halo" }, g).textContent = texto;
  }
  function cotaV(g, x, y1, y2, texto) {
    el("path", { d: "M" + X(x) + " " + (Y(y1) - 8) + " V" + (Y(y2) + 8), class: "pl-lf" }, g);
    tick(g, x, y1); tick(g, x, y2);
    el("text", { x: X(x) - 9, y: (Y(y1) + Y(y2)) / 2 + 6, "text-anchor": "end", class: "pl-t pl-t--halo" }, g).textContent = texto;
  }
  var cotaVia = el("g", {}, gS), cotaCapas = el("g", {}, gS);
  cotaH(cotaVia, -0.7175, 0.7175, 1.14, 1.02, "1,435");
  cotaH(cotaVia, -1.30, 1.30, 1.5, 0.86, "2,60");
  var xv = -1.12;
  cotaV(cotaCapas, xv, 0.62, 0.30 - 1.12 * B, "0,35");
  cotaV(cotaCapas, xv, 0.30 - 1.12 * B, -1.12 * B, "0,30");
  cotaV(cotaCapas, xv, -1.12 * B, -0.60 - 1.12 * B, "0,60");
  var tx = 2.95, ty = 0.52, ang = Math.atan(2 / 3) * 180 / Math.PI;
  el("text", { x: X(tx) + 10, y: Y(ty) - 8, class: "pl-t pl-t--halo", transform: "rotate(" + ang.toFixed(1) + " " + (X(tx) + 10) + " " + (Y(ty) - 8) + ")" }, cotaCapas).textContent = "3:2";
  piezas.push({ el: cotaVia, t0: 0.27, t1: 0.30, tipo: "aparece" }, { el: cotaCapas, t0: 0.27, t1: 0.30, tipo: "aparece" });
  // Las cotas de la vía se retiran cuando llega el tren, que las taparía
  piezas.push({ el: cotaVia, t0: 0.545, t1: 0.56, tipo: "desaparece" });

  // Catenaria: macizo, poste, ménsula, sustentador e hilo de contacto
  var HILO = RT + 5.30, SUST = RT + 6.70, PX = 4.3;
  var cat = el("g", {}, gS);
  var macizo = el("path", { d: rect(PX - 0.45, -1.15, 0.9, 1.15 - 0.215), fill: "url(#tr-hormigon)" }, cat);
  piezas.push({ el: macizo, t0: 0.46, t1: 0.48, tipo: "relleno" });
  trazo(cat, rect(PX - 0.45, -1.15, 0.9, 1.15 - 0.215), "pl-l", 0.455, 0.47);
  trazo(cat, linea([[PX - 0.15, -0.215], [PX - 0.15, SUST + 0.55], [PX + 0.15, SUST + 0.55], [PX + 0.15, -0.215]]), "pl-l", 0.47, 0.49, 7);
  trazo(cat, linea([[PX - 0.15, SUST + 0.1], [0.05, SUST + 0.1]]), "pl-l", 0.49, 0.5);
  trazo(cat, linea([[PX - 0.15, HILO + 0.35], [0.25, SUST + 0.1]]), "pl-l", 0.495, 0.505);
  trazo(cat, linea([[0.2, HILO + 0.04], [1.35, HILO + 0.33], [1.35, HILO + 0.62]]), "pl-lf", 0.5, 0.51);
  trazo(cat, linea([[0.2, SUST], [0.2, HILO]]), "pl-lg", 0.505, 0.515);
  var hilos = el("g", {}, cat);
  el("circle", { cx: X(0.2), cy: Y(SUST), r: 7, fill: LINEA }, hilos);
  el("circle", { cx: X(0.2), cy: Y(HILO), r: 7, fill: LINEA }, hilos);
  piezas.push({ el: hilos, t0: 0.505, t1: 0.515, tipo: "aparece" });
  var cotaHilo = el("g", {}, cat);
  el("path", { d: linea([[-0.85, RT], [-2.45, RT]]) + " " + linea([[-0.9, HILO], [-2.45, HILO]]), class: "pl-lf" }, cotaHilo);
  cotaV(cotaHilo, -2.3, HILO, RT, "5,30");
  piezas.push({ el: cotaHilo, t0: 0.515, t1: 0.53, tipo: "aparece" });

  // Frente del tren (Velaro E: 2,95 m de ancho y 3,89 m de alto) con su gálibo y el pantógrafo en el hilo
  var tren = el("g", {}, gS);
  function F(x, y) { return P(x, RT + y); }
  var dFrente = "M" + F(-1.36, 0.42) + " L" + F(1.36, 0.42) + " C" + F(1.43, 0.6) + " " + F(1.47, 1.0) + " " + F(1.475, 1.55) +
    " L" + F(1.46, 2.6) + " C" + F(1.44, 3.0) + " " + F(1.4, 3.15) + " " + F(1.34, 3.3) + " C" + F(1.15, 3.72) + " " + F(0.75, 3.89) + " " + F(0, 3.89) +
    " C" + F(-0.75, 3.89) + " " + F(-1.15, 3.72) + " " + F(-1.34, 3.3) + " C" + F(-1.4, 3.15) + " " + F(-1.44, 3.0) + " " + F(-1.46, 2.6) +
    " L" + F(-1.475, 1.55) + " C" + F(-1.47, 1.0) + " " + F(-1.43, 0.6) + " " + F(-1.36, 0.42) + " Z";
  var frente = el("path", { d: dFrente, fill: "url(#g-cuerpo)" }, tren);
  piezas.push({ el: frente, t0: 0.56, t1: 0.575, tipo: "relleno" });
  trazo(tren, dFrente, "pl-l", 0.55, 0.57, 8);
  [xc, -xc].forEach(function (x) { trazo(tren, rect(x - 0.07, RT, 0.14, 0.16), "pl-lf", 0.565, 0.575); });
  var detalles = el("g", {}, tren);
  // Quitanieves, tapa del enganche, faros, banda bajo ventanas, parabrisas panorámico con limpiaparabrisas y borde del techo
  el("path", { d: "M" + F(-1.28, 0.42) + " L" + F(1.28, 0.42) + " L" + F(1.02, 0.16) + " L" + F(-1.02, 0.16) + " Z", fill: "#162c4a", class: "pl-lf" }, detalles);
  el("path", { d: linea([[-0.9, RT + 0.3], [0.9, RT + 0.3]]), class: "pl-lx" }, detalles);
  el("ellipse", { cx: X(0), cy: Y(RT + 0.98), rx: 52, ry: 40, fill: "#1a3456", class: "pl-lf" }, detalles);
  el("path", { d: linea([[-0.52, RT + 0.98], [0.52, RT + 0.98]]), class: "pl-lx" }, detalles);
  [-1, 1].forEach(function (sg) {
    el("path", { d: rect(sg * 0.9 - 0.2, RT + 1.2, 0.4, 0.15), fill: "#0f1f35", class: "pl-lf" }, detalles);
    [-0.09, 0.09].forEach(function (d) { el("circle", { cx: X(sg * 0.9 + d), cy: Y(RT + 1.275), r: 4.5, fill: LINEA }, detalles); });
  });
  el("path", { d: linea([[-1.47, RT + 1.66], [1.47, RT + 1.66]]) + " " + linea([[-1.465, RT + 1.86], [1.465, RT + 1.86]]), class: "pl-lf" }, detalles);
  el("path", { d: "M" + F(-0.98, 2.36) + " L" + F(0.98, 2.36) + " C" + F(1.04, 2.7) + " " + F(0.98, 3.08) + " " + F(0.8, 3.3) + " L" + F(-0.8, 3.3) +
    " C" + F(-0.98, 3.08) + " " + F(-1.04, 2.7) + " " + F(-0.98, 2.36) + " Z", fill: CRISTAL, class: "pl-lf" }, detalles);
  el("path", { d: linea([[0.12, RT + 2.42], [0.66, RT + 2.68]]) + " " + linea([[-0.5, RT + 2.42], [-0.08, RT + 2.66]]), class: "pl-lx" }, detalles);
  el("path", { d: linea([[0.35, RT + 3.22], [0.72, RT + 2.55]]), class: "pl-lr" }, detalles);
  el("path", { d: "M" + F(-1.12, 3.58) + " C" + F(-0.7, 3.76) + " " + F(0.7, 3.76) + " " + F(1.12, 3.58), class: "pl-lx" }, detalles);
  piezas.push({ el: detalles, t0: 0.57, t1: 0.585, tipo: "aparece" });
  trazo(tren, camino([[-1.72, RT + 0.12], [1.72, RT + 0.12], [1.72, RT + 3.3], [1.15, RT + 4.05], [-1.15, RT + 4.05], [-1.72, RT + 3.3]]), "pl-lg", 0.58, 0.595);
  // Pantógrafo de un brazo visto de frente: bastidor sobre aisladores, brazo y mesilla con frotadores y trompas
  trazo(tren, rect(-0.58, RT + 3.89, 1.16, 0.08), "pl-lf", 0.59, 0.597);
  trazo(tren, rect(-0.5, RT + 3.97, 0.12, 0.2) + " " + rect(0.38, RT + 3.97, 0.12, 0.2), "pl-lf", 0.59, 0.597);
  trazo(tren, linea([[-0.36, RT + 4.17], [-0.07, HILO - 0.3]]) + " " + linea([[0.36, RT + 4.17], [0.07, HILO - 0.3]]) + " " + linea([[-0.24, RT + 4.75], [0.24, RT + 4.75]]), "pl-l", 0.597, 0.61);
  trazo(tren, linea([[-0.12, HILO - 0.3], [0.12, HILO - 0.3], [0, HILO - 0.12]]) + " " + linea([[-0.76, HILO - 0.03], [0.76, HILO - 0.03]]) + " " + linea([[-0.72, HILO - 0.11], [0.72, HILO - 0.11]]) +
    " M" + F(-0.76, HILO - RT - 0.03) + " C" + F(-0.9, HILO - RT - 0.03) + " " + F(-1.0, HILO - RT - 0.1) + " " + F(-1.05, HILO - RT - 0.24) +
    " M" + F(0.76, HILO - RT - 0.03) + " C" + F(0.9, HILO - RT - 0.03) + " " + F(1.0, HILO - RT - 0.1) + " " + F(1.05, HILO - RT - 0.24), "pl-l", 0.606, 0.62);

  /* ================= Alzado ================= */
  var gA = el("g", {}, A);
  var IZQ = -40, DER = 80;
  function banda(y1, y2, trama) {
    el("path", { d: rect(IZQ, y2, DER - IZQ, y1 - y2), fill: "url(#" + trama + "-a)" }, gA);
    el("path", { d: linea([[IZQ, y1], [DER, y1]]), class: "pl-l" }, gA);
  }
  banda(-2.4, -30, "tr-terreno");
  banda(-1.642, -2.4, "tr-nucleo");
  banda(-1.042, -1.642, "tr-forma");
  banda(-0.742, -1.042, "tr-subbalasto");
  banda(-0.21, -0.742, "tr-balasto");
  for (var s = IZQ + 0.15; s < DER; s += 0.6) el("path", { d: rect(s, -0.392, 0.3, 0.22), fill: "url(#tr-hormigon-a)", class: "pl-lf" }, gA);
  el("path", { d: rect(IZQ, -0.172, DER - IZQ, 0.172), fill: CUERPO, class: "pl-l" }, gA);
  // Poste (cada 50 m) y catenaria con sus péndolas
  var POSTE = 4.2;
  el("path", { d: rect(POSTE - 0.15, -0.21, 0.3, 7.6), fill: CUERPO, class: "pl-l" }, gA);
  el("path", { d: linea([[POSTE, 6.95], [POSTE + 0.9, 6.95]]) + " " + linea([[POSTE, 5.65], [POSTE + 0.6, 5.30]]), class: "pl-l" }, gA);
  function sust(x) { var t = ((x - POSTE) % 50 + 50) % 50 / 50; return 6.70 - 1.15 * 4 * t * (1 - t); }
  var dS = [];
  for (var xs = IZQ; xs <= DER; xs += 0.5) dS.push([xs, sust(xs)]);
  el("path", { d: linea(dS), class: "pl-l" }, gA);
  for (var xp = POSTE + 2.5 - 4.5 * 9; xp < DER; xp += 4.5) if (Math.abs(xp - POSTE) > 1) el("path", { d: linea([[xp, sust(xp)], [xp, 5.30]]), class: "pl-lf" }, gA);
  el("path", { d: linea([[IZQ, 5.30], [DER, 5.30]]), class: "pl-l" }, gA);
  var cotaA = el("g", {}, gA);
  el("path", { d: linea([[POSTE + 0.3, 0], [POSTE + 1.6, 0]]), class: "pl-lf" }, cotaA);
  cotaV(cotaA, POSTE + 1.45, 5.30, 0, "5,30");

  // El tren (Velaro E): coche cabeza 25,675 m, dos intermedios de 24,775 m y cola; la punta está en x = 0
  var gTren = el("g", {}, gA), cota25 = null;
  var BAJO = 0.42, CORTE = 0.98, TECHO = 3.89;
  function ventanas(g, x1, x2) {
    for (var x = x2 - 1.55; x >= x1; x -= 1.95) {
      el("rect", { x: X(x), y: Y(2.72), width: 155, height: 74, rx: 10, fill: CRISTAL, class: "pl-lf" }, g);
      el("path", { d: linea([[x + 0.3, 2.02], [x + 0.62, 2.66]]), class: "pl-lr" }, g);
    }
  }
  function puerta(g, x) {
    el("path", { d: "M" + P(x, 1.05) + " L" + P(x, 3.1) + " Q" + P(x, 3.25) + " " + P(x + 0.15, 3.25) + " L" + P(x + 0.75, 3.25) + " Q" + P(x + 0.9, 3.25) + " " + P(x + 0.9, 3.1) + " L" + P(x + 0.9, 1.05) + " Z", class: "pl-lf" }, g);
    el("rect", { x: X(x + 0.2), y: Y(2.85), width: 50, height: 80, rx: 8, fill: CRISTAL, class: "pl-lx" }, g);
    el("path", { d: linea([[x + 0.78, 1.95], [x + 0.78, 2.25]]) + " " + linea([[x - 0.05, 1.0], [x + 0.95, 1.0]]), class: "pl-lx" }, g);
  }
  // Borde inferior de la caja con el hueco de cada bogie (de izquierda a derecha)
  function bordeInferior(bogies) {
    var d = "";
    bogies.slice().sort(function (a, b) { return a - b; }).forEach(function (bc) {
      d += " L" + P(bc - 1.75, BAJO) + " L" + P(bc - 1.62, CORTE - 0.08) + " Q" + P(bc - 1.58, CORTE) + " " + P(bc - 1.48, CORTE) +
           " L" + P(bc + 1.48, CORTE) + " Q" + P(bc + 1.58, CORTE) + " " + P(bc + 1.62, CORTE - 0.08) + " L" + P(bc + 1.75, BAJO);
    });
    return d;
  }
  function bogie(g, bc) {
    var b = el("g", {}, g);
    [-1.25, 1.25].forEach(function (d) {
      el("circle", { cx: X(bc + d), cy: Y(0.46), r: 46, fill: HONDO, class: "pl-l" }, b);
      el("circle", { cx: X(bc + d), cy: Y(0.46), r: 39, fill: "none", class: "pl-lx" }, b);
    });
    el("path", { d: camino([[bc - 1.78, 0.6], [bc - 1.58, 0.86], [bc - 0.62, 0.86], [bc - 0.46, 0.7], [bc + 0.46, 0.7], [bc + 0.62, 0.86], [bc + 1.58, 0.86], [bc + 1.78, 0.6],
      [bc + 1.58, 0.5], [bc + 0.62, 0.5], [bc + 0.46, 0.4], [bc - 0.46, 0.4], [bc - 0.62, 0.5], [bc - 1.58, 0.5]]), fill: "#1a3254", class: "pl-lf" }, b);
    [-1.25, 1.25].forEach(function (d) {
      el("rect", { x: X(bc + d - 0.18), y: Y(0.62), width: 36, height: 28, rx: 4, fill: "#24426a", class: "pl-lf" }, b);
      el("circle", { cx: X(bc + d), cy: Y(0.48), r: 7, fill: LINEA }, b);
      el("path", { d: linea([[bc + d - 0.1, 0.63], [bc + d + 0.1, 0.68], [bc + d - 0.1, 0.73], [bc + d + 0.1, 0.78], [bc + d - 0.1, 0.83]]), class: "pl-lx" }, b);
    });
    el("rect", { x: X(bc - 0.34), y: Y(0.97), width: 68, height: 25, rx: 11, fill: "#0f1f35", class: "pl-lf" }, b);
    el("path", { d: linea([[bc - 1.05, 0.66], [bc - 0.5, 0.8]]) + " " + linea([[bc + 1.05, 0.66], [bc + 0.5, 0.8]]), class: "pl-lx" }, b);
  }
  function cotaAlz(g, x1, x2, y, texto) {
    el("path", { d: linea([[x1, TECHO + 0.06], [x1, y + 0.08]]) + " " + linea([[x2, TECHO + 0.06], [x2, y + 0.08]]) + " " + linea([[x1 - 0.1, y], [x2 + 0.1, y]]), class: "pl-lf" }, g);
    tick(g, x1, y); tick(g, x2, y);
    el("text", { x: (X(x1) + X(x2)) / 2, y: Y(y) - 9, "text-anchor": "middle", class: "pl-t pl-t--halo" }, g).textContent = texto;
  }
  // Coche cabeza: morro largo, parabrisas tendido y bogie delantero a 5 m de la punta
  function cabeza(g, conCotas) {
    var fin = -25.52, b1 = -5.0, b2 = -22.375;
    var d = "M" + P(fin, 3.74) + " L" + P(fin, BAJO + 0.08) + " Q" + P(fin, BAJO) + " " + P(fin + 0.08, BAJO) + bordeInferior([b2, b1]) +
      " L" + P(-3.15, 0.38) + " L" + P(-1.45, 0.2) + " C" + P(-0.75, 0.2) + " " + P(-0.2, 0.32) + " " + P(-0.05, 0.55) +
      " C" + P(0.04, 0.68) + " " + P(0.03, 0.95) + " " + P(-0.12, 1.2) + " C" + P(-0.35, 1.5) + " " + P(-0.85, 1.72) + " " + P(-1.55, 1.92) +
      " C" + P(-2.35, 2.12) + " " + P(-2.95, 2.27) + " " + P(-3.45, 2.45) + " C" + P(-4.35, 2.95) + " " + P(-5.35, 3.52) + " " + P(-6.45, 3.78) +
      " C" + P(-7.05, 3.88) + " " + P(-7.7, TECHO) + " " + P(-8.3, TECHO) + " L" + P(fin + 0.15, TECHO) + " Q" + P(fin, TECHO) + " " + P(fin, 3.74) + " Z";
    el("path", { d: d, fill: "url(#g-cuerpo-a)", class: "pl-l" }, g);
    el("path", { d: "M" + P(-3.62, 2.5) + " C" + P(-4.45, 2.98) + " " + P(-5.35, 3.45) + " " + P(-6.3, 3.66) + " L" + P(-6.42, 3.3) + " C" + P(-5.55, 3.12) + " " + P(-4.62, 2.78) + " " + P(-4.0, 2.44) + " Z", fill: CRISTAL, class: "pl-lf" }, g);
    el("path", { d: linea([[-4.6, 2.62], [-5.6, 3.42]]), class: "pl-lr" }, g);
    el("path", { d: "M" + P(-0.42, 1.32) + " L" + P(-1.25, 1.62) + " L" + P(-1.18, 1.5) + " L" + P(-0.5, 1.24) + " Z", fill: "#0f1f35", class: "pl-lx" }, g);
    el("path", { d: linea([[fin, 1.66], [-1.05, 1.66]]) + " " + linea([[fin, 1.86], [-1.62, 1.86]]), class: "pl-lf" }, g);
    el("path", { d: "M" + P(fin + 0.1, 3.62) + " L" + P(-8.0, 3.62) + " C" + P(-7.2, 3.6) + " " + P(-6.7, 3.52) + " " + P(-6.45, 3.45), class: "pl-lx" }, g);
    [-8.75, -14.2, -19.6].forEach(function (x) { el("path", { d: linea([[x, CORTE + 0.02], [x, 1.62]]), class: "pl-lx" }, g); });
    el("path", { d: linea([[-20.6, CORTE], [-6.8, CORTE]]), class: "pl-lx" }, g);
    el("path", { d: "M" + P(-17.2, TECHO) + " L" + P(-16.9, 4.0) + " L" + P(-12.4, 4.0) + " L" + P(-12.1, TECHO), fill: "#1f3b62", class: "pl-lf" }, g);
    ventanas(g, -22.7, -9.4);
    puerta(g, -24.75);
    bogie(g, b1); bogie(g, b2);
    if (conCotas) {
      var c = el("g", {}, g);
      cota25 = el("g", {}, c);
      cotaAlz(cota25, -25.675, 0, 4.42, "25,675");
      el("path", { d: linea([[0.1, 0], [0.75, 0]]) + " " + linea([[-8.2, TECHO], [0.75, TECHO]]), class: "pl-lx" }, c);
      el("path", { d: linea([[0.6, -0.08], [0.6, TECHO + 0.08]]), class: "pl-lf" }, c);
      tick(c, 0.6, 0); tick(c, 0.6, TECHO);
      el("text", { x: X(0.6) + 10, y: (Y(0) + Y(TECHO)) / 2 + 6, class: "pl-t pl-t--halo" }, c).textContent = "3,89";
    }
  }
  // Coche intermedio: puerta en un extremo y bogies a 3,70 m de cada testero
  function intermedio(g, xd, panto) {
    var xi = xd - 24.775, a = xi + 0.15, b = xd - 0.15, b1 = xd - 3.7, b2 = xi + 3.7;
    var d = "M" + P(a, 3.74) + " L" + P(a, BAJO + 0.08) + " Q" + P(a, BAJO) + " " + P(a + 0.08, BAJO) + bordeInferior([b1, b2]) +
      " L" + P(b - 0.08, BAJO) + " Q" + P(b, BAJO) + " " + P(b, BAJO + 0.08) + " L" + P(b, 3.74) + " Q" + P(b, TECHO) + " " + P(b - 0.15, TECHO) + " L" + P(a + 0.15, TECHO) + " Q" + P(a, TECHO) + " " + P(a, 3.74) + " Z";
    el("path", { d: d, fill: "url(#g-cuerpo-a)", class: "pl-l" }, g);
    el("path", { d: linea([[a, 1.66], [b, 1.66]]) + " " + linea([[a, 1.86], [b, 1.86]]), class: "pl-lf" }, g);
    el("path", { d: linea([[a + 0.1, 3.62], [b - 0.1, 3.62]]) + " " + linea([[b2 + 1.8, CORTE], [b1 - 1.8, CORTE]]), class: "pl-lx" }, g);
    [xi + 6.6, xi + 12.4, xi + 18.2].forEach(function (x) { el("path", { d: linea([[x, CORTE + 0.02], [x, 1.62]]), class: "pl-lx" }, g); });
    puerta(g, xd - 1.25);
    ventanas(g, a + 0.55, xd - 1.75);
    bogie(g, b1); bogie(g, b2);
    if (panto) {
      // Carenado del techo y pantógrafo de un brazo: bastidor sobre aisladores, brazo inferior, rodilla y mesilla en el hilo
      var p = xd - 8.2;
      el("path", { d: "M" + P(p - 1.9, TECHO) + " L" + P(p - 1.2, 4.03) + " L" + P(p + 2.6, 4.03) + " L" + P(p + 3.2, TECHO), fill: "#1f3b62", class: "pl-lf" }, g);
      [p - 0.55, p + 0.75].forEach(function (x) {
        el("path", { d: linea([[x - 0.08, 4.03], [x + 0.08, 4.07], [x - 0.08, 4.11], [x + 0.08, 4.15], [x - 0.08, 4.19], [x + 0.08, 4.23]]), class: "pl-lx" }, g);
      });
      el("path", { d: rect(p - 0.75, 4.23, 1.7, 0.08), fill: "#24426a", class: "pl-lf" }, g);
      el("path", { d: linea([[p - 0.4, 4.31], [p + 1.55, 4.95]]), class: "pl-l" }, g);
      el("path", { d: linea([[p + 1.55, 4.95], [p + 0.05, 5.2]]), class: "pl-l" }, g);
      el("path", { d: linea([[p - 0.1, 4.31], [p + 0.9, 4.66]]), class: "pl-lx" }, g);
      el("circle", { cx: X(p + 1.55), cy: Y(4.95), r: 5, fill: LINEA }, g);
      el("path", { d: rect(p - 0.2, 5.2, 0.5, 0.06) + " " + linea([[p - 0.2, 5.26], [p - 0.32, 5.18]]) + " " + linea([[p + 0.3, 5.26], [p + 0.42, 5.18]]), fill: "#24426a", class: "pl-lf" }, g);
    }
  }
  function fuelle(g, x) {
    el("path", { d: rect(x - 0.15, 1.1, 0.3, 2.5), fill: "#0f1f35", class: "pl-lf" }, g);
    [-0.07, 0, 0.07].forEach(function (d) { el("path", { d: linea([[x + d, 1.15], [x + d, 3.55]]), class: "pl-lx" }, g); });
  }
  var LARGO = 25.675 * 2 + 24.775 * 2;
  cabeza(el("g", {}, gTren), true);
  intermedio(gTren, -25.675, false);
  intermedio(gTren, -50.45, true);
  [-25.675, -50.45, -75.225].forEach(function (x) { fuelle(gTren, x); });
  cabeza(el("g", { transform: "translate(" + X(-LARGO) + " 0) scale(-1 1)" }, gTren), false);

  /* ================= Logo de entrada ================= */
  // Símbolo de AURE calcado del logo original (lienzo de 100 x 100): m = piezas marinas, o = plomada
  var LOGO = [["m",[[27.69,82.03],[19.18,81.86],[14.58,89.93],[23.18,90.02]]],["m",[[15.36,82.03],[7.81,81.94],[3.21,90.02],[10.68,90.1]]],["m",[[33.07,72.22],[24.48,72.31],[20.4,79.6],[28.91,79.69]]],["m",[[21.09,72.4],[13.45,72.22],[9.2,79.6],[16.93,79.6]]],["m",[[37.93,63.45],[29.51,63.54],[25.95,70.14],[34.29,70.14]]],["m",[[26.13,63.54],[18.4,63.63],[14.76,69.97],[22.48,70.05]]],["m",[[45.31,17.8],[44.62,17.8],[20.23,60.24],[20.14,61.28],[27.26,61.37],[28.04,60.68],[49.05,24.48]]],["m",[[55.3,17.71],[30.9,61.2],[39.06,61.37],[40.02,60.5],[54.95,33.85],[55.56,33.68],[57.2,36.55],[52.26,45.49],[52.08,46.7],[75.09,89.84],[83.42,89.93],[63.37,51.22],[63.72,50.61],[65.45,50.87],[86.98,89.84],[96.79,90.1],[56.08,17.88]]],["o",[[53.56,7.03],[46.96,7.03],[46.27,7.29],[46.01,8.07],[46.27,11.28],[47.4,12.76],[49.57,14.06],[49.57,21.88],[50.09,22.48],[50.43,22.05],[50.52,14.24],[51.04,13.63],[53.04,12.59],[53.65,11.89],[54.43,9.9],[54.25,8.16]]]];
  var gl = document.getElementById("plano-logo");
  var trazosLogo = [];
  function lineaLogo(d, clase, t0, t1) { var e = el("path", { d: d, class: clase, pathLength: 1 }, gl); trazosLogo.push({ el: e, t0: t0, t1: t1 }); }
  // Líneas de construcción: ejes, círculo, base y marcas de esquina
  lineaLogo("M50 -12 V112", "pl-logo-e", 0, 0.35);
  lineaLogo("M-20 57 H120", "pl-logo-e", 0.05, 0.4);
  lineaLogo("M50 -6 A63 63 0 1 1 49.9 -6", "pl-logo-g", 0.1, 0.55);
  lineaLogo("M-4 96 H104 M-4 92 V100 M104 92 V100", "pl-logo-g", 0.15, 0.5);
  [[-18, -10, 1, 1], [118, -10, -1, 1], [-18, 110, 1, -1], [118, 110, -1, -1]].forEach(function (q) {
    lineaLogo("M" + q[0] + " " + (q[1] + q[3] * 8) + " V" + q[1] + " H" + (q[0] + q[2] * 8), "pl-logo-g", 0.2, 0.45);
  });
  LOGO.forEach(function (pz, i) {
    var d = pz[1].map(function (q, j) { return (j ? "L" : "M") + q[0] + " " + q[1]; }).join(" ") + " Z";
    var t0 = 0.3 + i * 0.05;
    lineaLogo(d, "pl-logo", t0, Math.min(1, t0 + 0.32));
  });
  function pintarLogo(entrada, p) {
    trazosLogo.forEach(function (o) {
      var t = tramo(entrada, o.t0, o.t1);
      o.el.style.strokeDasharray = "1"; o.el.style.strokeDashoffset = String(1 - t);
    });
    var f = tramo(p, 0.012, 0.045);
    gl.style.opacity = String(1 - f);
    gl.style.transform = "translate(-50%, -50%) scale(" + (1 - 0.06 * f).toFixed(3) + ")";
  }

  /* ================= Encuadre a pantalla completa ================= */
  // Lo que tiene que verse en cada momento (x, y de abajo, ancho, alto, en metros); el resto de la pantalla
  // se rellena con más hoja alrededor. El quinto valor reparte el sobrante vertical: 0 todo arriba, 1 todo abajo
  var FOCO = {
    ancho: { s1: [-7.0, -1.95, 14.0, 3.7, 0.35], s2: [-4.9, -2.3, 9.8, 11.2, 0.4], a: [-1.0, -1.3, 22.0, 8.9, 0.55] },
    alto: { s1: [-1.9, -1.9, 6.2, 3.6, 0.42], s2: [-3.1, -1.95, 9.3, 10.45, 0.5], a: [-0.5, -1.3, 8.5, 8.9, 0.55] }
  };
  function encajar(f, asp) {
    var x = f[0], y = f[1], w = f[2], h = f[3];
    if (w / h < asp) { var w2 = h * asp; x -= (w2 - w) / 2; w = w2; }
    else { var h2 = w / asp; y -= (h2 - h) * f[4]; h = h2; }
    return [x * M, -(y + h) * M, w * M, h * M];
  }
  var ancho = 1, vista = null;
  function medir() {
    var r = S.getBoundingClientRect();
    ancho = Math.max(1, r.width);
    var alto = Math.max(1, r.height), asp = ancho / alto;
    var f = asp > 1.15 ? FOCO.ancho : FOCO.alto;
    vista = { s1: encajar(f.s1, asp), s2: encajar(f.s2, asp), a: encajar(f.a, asp) };
  }

  function suave(t) { return t * t * (3 - 2 * t); }
  function tramo(p, a, b) { return Math.min(1, Math.max(0, (p - a) / (b - a))); }

  function pintar(p) {
    if (!vista) medir();
    // De la sección de cerca a la sección con catenaria y tren
    var z = suave(tramo(p, 0.40, 0.46));
    var cur = vista.s1.map(function (a, i) { return a + (vista.s2[i] - a) * z; });
    S.setAttribute("viewBox", cur.join(" "));
    var k = 0.62 * cur[2] / ancho;
    S.style.setProperty("--k", k.toFixed(3));
    A.setAttribute("viewBox", vista.a.join(" "));
    A.style.setProperty("--k", (0.62 * vista.a[2] / ancho).toFixed(3));

    piezas.forEach(function (o) {
      var t = tramo(p, o.t0, o.t1);
      if (o.tipo === "trazo") { o.el.style.strokeDasharray = "1"; o.el.style.strokeDashoffset = String(1 - t); }
      else if (o.tipo === "relleno") o.el.style.fillOpacity = String(t);
      else if (o.tipo === "aparece") o.el.style.opacity = String(t);
    });
    piezas.forEach(function (o) { if (o.tipo === "desaparece") { var t = tramo(p, o.t0, o.t1); if (t > 0) o.el.style.opacity = String(1 - t); } });

    // Cambio de hoja: de la sección al alzado, y el tren cruzándolo de izquierda a derecha
    var c = suave(tramo(p, 0.64, 0.70));
    S.style.opacity = String(1 - c);
    A.style.opacity = String(c);
    var izq = vista.a[0] / M, der = (vista.a[0] + vista.a[2]) / M;
    // El tren entra por la izquierda, frena y se queda parado con el morro cerca del borde derecho
    var tt = tramo(p, 0.70, 0.98), frena = 1 - Math.pow(1 - tt, 3);
    var parada = der - (der - izq) * 0.2;
    var xT = izq - 1 + frena * (parada - izq + 1);
    gTren.setAttribute("transform", "translate(" + X(xT) + " 0)");
    // La cota del poste se retira cuando el morro llega a ella
    cotaA.style.opacity = String(1 - tramo(xT, POSTE + 0.4, POSTE + 1.3));
    // La cota del largo solo se enseña si su número cabe en pantalla (en el móvil no cabe)
    var x25 = xT - 25.675 / 2;
    if (cota25) cota25.style.opacity = (x25 > izq + 0.6 && x25 < der - 0.6) ? "1" : "0";

  }

  // Ritmo del recorrido: la mitad para dibujar la vía y la catenaria, algo más de un cuarto para que llegue el tren
  // y el último tramo con el tren parado. Cada par es [recorrido real, momento del guion]; el guion de pintar() no cambia
  var RITMO = [[0, 0], [0.22, 0.40], [0.28, 0.46], [0.40, 0.53], [0.50, 0.62], [0.53, 0.64], [0.60, 0.70], [0.88, 0.98], [1, 0.98]];
  function ritmo(p) {
    for (var i = 1; i < RITMO.length; i++) {
      var a = RITMO[i - 1], b = RITMO[i];
      if (p <= b[0]) return a[1] + (p - a[0]) / (b[0] - a[0]) * (b[1] - a[1]);
    }
    return 1;
  }

  var seccion = document.getElementById("plano");
  var raiz = document.documentElement;
  var barra = seccion.querySelector(".plano__avance");
  raiz.classList.add("plano-listo");
  if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  if (quieto) { gl.style.display = "none"; pintar(0.63); return; }
  var pedido = false, yaFuera = false;
  function avance() {
    pedido = false;
    var r = seccion.getBoundingClientRect();
    // Fuera de pantalla no se vuelve a pintar: con el dedo arrastrando, el scroll avisa en cada
    // fotograma y repintar todas las piezas del plano daba tirones en el iPhone. Se pinta una
    // última vez al salir, para que quede en su estado final o inicial.
    var fuera = r.bottom < -window.innerHeight || r.top > window.innerHeight * 2;
    if (fuera && yaFuera) return;
    yaFuera = fuera;
    var recorrido = r.height - window.innerHeight;
    var p = recorrido > 0 ? Math.min(1, Math.max(0, -r.top / recorrido)) : 1;
    pintar(ritmo(p));
    barra.style.transform = "scaleX(" + p.toFixed(4) + ")";
    // El logo se traza mientras el plano entra en pantalla y se va al empezar la sección
    pintarLogo(Math.min(1, Math.max(0, (window.innerHeight - r.top) / window.innerHeight)), p);
    // Mientras el plano llena la pantalla, la cabecera se aparta
    raiz.classList.toggle("plano-activo", r.top <= 1 && r.bottom >= window.innerHeight - 1);
  }
  function pedir() { if (!pedido) { pedido = true; requestAnimationFrame(avance); } }
  window.addEventListener("scroll", pedir, { passive: true });
  // Solo se vuelve a medir si cambia el ancho o el alto de verdad (girar el móvil); la barra
  // de la dirección de Safari, que aparece y se va al subir y bajar, no cuenta.
  var anchoVisto = window.innerWidth, altoVisto = window.innerHeight;
  window.addEventListener("resize", function () {
    var w = window.innerWidth, h = window.innerHeight;
    if (w === anchoVisto && Math.abs(h - altoVisto) < 160) { pedir(); return; }
    anchoVisto = w; altoVisto = h; medir(); pedir();
  });
  medir();
  avance();
})();
