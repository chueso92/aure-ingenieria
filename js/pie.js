/* Cuadrícula del pie: papel milimetrado pintado en un lienzo, cada línea ajustada al píxel
   real de la pantalla para que todas queden a la misma distancia y con el mismo grosor.
   El origen es la esquina del contenido, y el menú se encaja en ella para que sus filas
   las separen líneas de la propia cuadrícula. Al llegar al pie se traza una vez. */
(function () {
  var pie = document.querySelector(".final");
  var caja = pie && pie.querySelector(".final__rejilla");
  var ref = pie && pie.querySelector(".final__rep");
  var menu = pie && pie.querySelector(".final__menu");
  if (!caja || !ref || !menu) return;
  var CELDA = 24, MAYOR = 4;                       // cuadro de 24 px y línea marcada cada 96 px
  var FINA = "rgba(236,228,210,.05)", MARCADA = "rgba(236,228,210,.13)";
  var lienzo = document.createElement("canvas");
  caja.appendChild(lienzo);
  var cx = lienzo.getContext("2d");
  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var avance = 1;

  function encajar() {
    menu.style.marginLeft = menu.style.marginTop = "0px";
    var r = ref.getBoundingClientRect(), m = menu.getBoundingClientRect();
    var dx = m.left - r.left, dy = m.top - r.top;
    menu.style.marginLeft = (Math.ceil(dx / CELDA - .01) * CELDA - dx) + "px";
    menu.style.marginTop = (Math.ceil(dy / (CELDA * 2) - .01) * CELDA * 2 - dy) + "px";
  }
  function suave(t) { t = Math.max(0, Math.min(1, t)); return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function pintar(p) {
    avance = p;
    var c = caja.getBoundingClientRect(), r = ref.getBoundingClientRect();
    var dpr = window.devicePixelRatio || 1, W = Math.round(c.width * dpr), H = Math.round(c.height * dpr);
    if (lienzo.width !== W || lienzo.height !== H) { lienzo.width = W; lienzo.height = H; }
    cx.clearRect(0, 0, W, H);
    var g = Math.max(1, Math.round(dpr));         // 1 px de CSS, en píxeles enteros de pantalla
    var x0 = r.left - c.left, y0 = r.top - c.top;
    var ph = suave(p / .6), pv = suave((p - .3) / .7);
    function linea(pos, mayor, horizontal) {
      cx.fillStyle = mayor ? MARCADA : FINA;
      var q = Math.round(pos * dpr);
      if (horizontal) cx.fillRect(0, q, Math.round(W * ph), g); else cx.fillRect(q, 0, g, Math.round(H * pv));
    }
    var k;
    for (k = Math.ceil(-y0 / CELDA); y0 + k * CELDA < c.height; k++) linea(y0 + k * CELDA, ((k % MAYOR) + MAYOR) % MAYOR === 0, true);
    for (k = Math.ceil(-x0 / CELDA); x0 + k * CELDA < c.width; k++) linea(x0 + k * CELDA, ((k % MAYOR) + MAYOR) % MAYOR === 0, false);
  }
  function rehacer() { encajar(); pintar(avance); }
  function trazar() {
    var t0 = null;
    pie.classList.add("dibuja");
    function paso(t) { if (t0 === null) t0 = t; var k = Math.min(1, (t - t0) / 1600); pintar(k); if (k < 1) requestAnimationFrame(paso); }
    requestAnimationFrame(paso);
  }

  rehacer();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(rehacer);
  if ("ResizeObserver" in window) new ResizeObserver(rehacer).observe(pie); else window.addEventListener("resize", rehacer);
  if (quieto || !("IntersectionObserver" in window)) return;
  var vigia = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    vigia.disconnect();
    trazar();
  }, { threshold: .2 });
  vigia.observe(pie);
})();
