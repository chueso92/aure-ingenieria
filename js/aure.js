/* AURE Ingeniería · comportamiento de la web
   - Menú del cartel de dirección y vía activa
   - Scroll suave (Lenis) y profundidad (GSAP + ScrollTrigger)
   - Panel de salidas con letras de paletas
   - Formulario: validación y envío al servidor de The Codt Labs (data-envio), que lo reenvía a info@aureingenieria.com;
     sin data-envio o sin JS, se prepara el correo en el programa del visitante (mailto)
   Este archivo carga antes que GSAP y Lenis: el menú y el formulario funcionan aunque
   las librerías de movimiento tarden o no lleguen (obra con poca cobertura). */
(function () {
  "use strict";
  // Marca de «con JavaScript» por si la línea del head no llegó (p. ej. en la vista previa de un solo archivo)
  document.documentElement.classList.add("js");

  // Alto de pantalla fijo (--vh en aure.css): se mide al cargar y solo se vuelve a medir si cambia el ancho
  // (girar el móvil). La barra de Safari que aparece y se esconde al subir y bajar no lo cambia, así que
  // el plano y el inicio no crecen ni encogen a medio gesto y la página no salta.
  (function () {
    var raiz = document.documentElement, anchoMedido = -1;
    function fijarAlto() {
      if (window.innerWidth === anchoMedido) return;
      anchoMedido = window.innerWidth;
      raiz.style.setProperty("--vh", (window.innerHeight / 100).toFixed(2) + "px");
    }
    fijarAlto();
    window.addEventListener("resize", fijarAlto);
  })();

  var quieto = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finoPuntero = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var g = null;
  var cab = document.querySelector(".direccion");
  var lenis = null;

  var ano = document.getElementById("ano");
  if (ano) ano.textContent = new Date().getFullYear();

  /* ---------- Menú ---------- */
  var boton = document.getElementById("abrirMenu");
  var menu = document.getElementById("menu");
  function cerrarMenu() {
    menu.classList.remove("abierto");
    boton.setAttribute("aria-expanded", "false");
  }
  boton.addEventListener("click", function () {
    var abierto = menu.classList.toggle("abierto");
    boton.setAttribute("aria-expanded", String(abierto));
  });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) cerrarMenu(); });
  // Tocar fuera del menú también lo cierra
  document.addEventListener("click", function (e) {
    if (menu.classList.contains("abierto") && !e.target.closest("#menu, #abrirMenu")) cerrarMenu();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && menu.classList.contains("abierto")) { cerrarMenu(); boton.focus(); }
  });

  // En cuanto se empieza a bajar, la cabecera se pliega y los enlaces pasan al botón de menú
  var cabecera = document.querySelector(".direccion");
  var compacta = false;
  function plegar() {
    var ahora = window.scrollY > 80;
    if (ahora === compacta) return;
    compacta = ahora;
    cabecera.classList.toggle("compacta", compacta);
    if (!compacta) cerrarMenu();
  }
  window.addEventListener("scroll", plegar, { passive: true });
  plegar();

  // Mientras se ve el cartel de la portada, la marca de la cabecera se esconde para no repetir el logo;
  // al dejar atrás el cartel, la marca sube a la cabecera
  var cartelInicio = document.querySelector(".inicio .cartel");
  if (cartelInicio && "IntersectionObserver" in window) {
    cabecera.classList.add("sin-marca");
    new IntersectionObserver(function (e) {
      cabecera.classList.toggle("sin-marca", e[0].isIntersecting);
    }, { rootMargin: "-64px 0px 0px 0px" }).observe(cartelInicio);
  }

  // La barra fija de contacto se aparta mientras se ve otra llamada igual (la fila dorada del panel)
  // o el propio formulario (y sobre el plano, para no tapar el terreno y las cotas), para no tener dos botones dorados juntos ni sacar a nadie del formulario
  var llamada = document.querySelector(".llamada");
  var tapan = [document.querySelector(".salidas__fila--oro"), document.getElementById("contacto"), document.getElementById("plano")].filter(Boolean);
  if (llamada && tapan.length && "IntersectionObserver" in window) {
    var vistos = new Set();
    var vigia = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) vistos.add(e.target); else vistos.delete(e.target); });
      llamada.classList.toggle("llamada--oculta", vistos.size > 0);
    });
    tapan.forEach(function (t) { vigia.observe(t); });
  }

  /* ---------- Saltos a las secciones ---------- */
  function alturaCab() { return cab ? cab.offsetHeight : 0; }
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id.length < 2) return;
    var destino = document.querySelector(id);
    if (!destino) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(destino, { offset: -alturaCab() - 12, duration: 1.2 });
    else destino.scrollIntoView({ behavior: quieto ? "auto" : "smooth" });
    history.replaceState(null, "", id);
    destino.setAttribute("tabindex", "-1");
    destino.focus({ preventScroll: true });
  });

  /* ---------- Vía activa en el menú ---------- */
  var enlaces = Array.prototype.slice.call(document.querySelectorAll(".menu a[data-seccion]"));
  if ("IntersectionObserver" in window) {
    var vigiaSecciones = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (!en.isIntersecting) return;
        enlaces.forEach(function (a) {
          if (a.dataset.seccion === en.target.id) a.setAttribute("aria-current", "true");
          else a.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    enlaces.forEach(function (a) {
      var s = document.getElementById(a.dataset.seccion);
      if (s) vigiaSecciones.observe(s);
    });
    var inicio = document.getElementById("inicio");
    new IntersectionObserver(function (ent) {
      if (ent[0].isIntersecting) enlaces.forEach(function (a) { a.removeAttribute("aria-current"); });
    }, { rootMargin: "-45% 0px -50% 0px" }).observe(inicio);
  }


  function refrescar() { if (window.ScrollTrigger) window.ScrollTrigger.refresh(); }

  /* ---------- Letras de paletas ---------- */
  // El texto real queda para lectores de pantalla; las paletas son decorado.
  var alfabeto = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789·.";
  var grupos = [];
  document.querySelectorAll("[data-paletas]").forEach(function (el) {
    var texto = el.textContent;
    var oculto = document.createElement("span");
    oculto.className = "solo-lector";
    oculto.textContent = texto;
    var vista = document.createElement("span");
    vista.setAttribute("aria-hidden", "true");
    var celdas = [];
    texto.split(/(\s+)/).forEach(function (trozo) {
      if (!trozo) return;
      if (/^\s+$/.test(trozo)) {
        var h = document.createElement("span");
        h.className = "paleta paleta--hueco"; h.textContent = " ";
        vista.appendChild(h); return;
      }
      var pal = document.createElement("span");
      pal.className = "palabra";
      Array.prototype.forEach.call(trozo, function (c) {
        var p = document.createElement("span");
        p.className = "paleta"; p.textContent = c;
        p.dataset.final = c;
        pal.appendChild(p); celdas.push(p);
      });
      vista.appendChild(pal);
    });
    el.textContent = "";
    el.appendChild(oculto); el.appendChild(vista);
    grupos.push({ el: el, celdas: celdas });
  });

  function barajar(celdas, retraso) {
    celdas.forEach(function (p, i) {
      var vueltas = 6 + Math.floor(Math.random() * 6);
      var n = 0;
      setTimeout(function paso() {
        if (n++ < vueltas) {
          p.textContent = alfabeto.charAt(Math.floor(Math.random() * alfabeto.length));
          p.classList.add("cae");
          setTimeout(function () { p.classList.remove("cae"); }, 40);
          setTimeout(paso, 42 + n * 6);
        } else p.textContent = p.dataset.final;
      }, retraso + i * 22);
    });
  }

  if (!quieto && "IntersectionObserver" in window) {
    var tableros = document.querySelectorAll(".salidas, .tablero, .datos-linea");
    var vistoTablero = new IntersectionObserver(function (ent) {
      ent.forEach(function (en) {
        if (!en.isIntersecting) return;
        vistoTablero.unobserve(en.target);
        var r = 0;
        grupos.forEach(function (gr) {
          if (en.target.contains(gr.el)) { barajar(gr.celdas, r); r += 120; }
        });
      });
    }, { threshold: .35 });
    tableros.forEach(function (t) { vistoTablero.observe(t); });
  }

  /* ---------- Formulario ---------- */
  var form = document.getElementById("formulario");
  var estado = document.getElementById("estado");
  var reglas = {
    nombre: function (v) { return v.trim().length > 1; },
    // Mismas reglas que el servidor que reenvía el mensaje (formularios-web.js de The Codt Labs)
    email: function (v) { v = v.trim(); return v.length <= 254 && /^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9.-]{1,253}\.[A-Za-z]{2,24}$/.test(v); },
    telefono: function (v) { v = v.trim(); return !v || ((v.match(/\d/g) || []).length >= 7 && !/[^\d\s+().-]/.test(v)); },
    mensaje: function (v) { return v.trim().length > 5; }
  };
  function marcar(campo, ok) {
    var err = document.getElementById("e-" + campo.id);
    if (ok) { campo.removeAttribute("aria-invalid"); campo.removeAttribute("aria-describedby"); if (err) err.hidden = true; }
    else { campo.setAttribute("aria-invalid", "true"); if (err) { err.hidden = false; campo.setAttribute("aria-describedby", err.id); } }
  }
  function revisar(campo) {
    if (campo.type === "checkbox") { marcar(campo, campo.checked); return campo.checked; }
    var ok = reglas[campo.id] ? reglas[campo.id](campo.value) : true;
    // El email vacío y el email mal escrito tienen mensajes distintos
    if (campo.id === "email" && !ok) {
      document.getElementById("e-email").textContent = campo.value.trim()
        ? "Revisa el email: le falta la @ o el dominio."
        : "Escribe tu email para poder responderte.";
    }
    marcar(campo, ok); return ok;
  }
  ["nombre", "email", "telefono", "mensaje"].forEach(function (id) {
    var c = document.getElementById(id);
    c.addEventListener("blur", function () { if (c.value) revisar(c); });
    c.addEventListener("input", function () { if (c.getAttribute("aria-invalid")) revisar(c); });
  });
  var casilla = document.getElementById("privacidad");
  casilla.addEventListener("change", function () { revisar(casilla); });

  // Con data-envio (la dirección del servidor que reenvía el mensaje a info@aureingenieria.com) se envía desde la web;
  // sin él, se prepara el correo en el programa del visitante
  var urlEnvio = (form.dataset.envio || "").trim();
  var envio = form.querySelector('button[type="submit"]');
  var textoEnvio = envio.querySelector(".boton__texto");
  if (urlEnvio) {
    textoEnvio.textContent = "Enviar mensaje";
    document.getElementById("nota-envio").hidden = true;
  }

  function avisar(texto, clase) {
    estado.textContent = texto;
    estado.className = "formulario__estado" + (clase ? " " + clase : "");
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var campos = ["nombre", "email", "telefono", "mensaje", "privacidad"].map(function (id) { return document.getElementById(id); });
    var malos = campos.filter(function (c) { return !revisar(c); });
    if (malos.length) {
      avisar("Faltan " + malos.length + (malos.length === 1 ? " dato" : " datos") + " por completar. Están marcados en rojo.", "mal");
      malos[0].focus();
      return;
    }
    if (form.elements._gotcha.value) return;

    var datos = new FormData(form);
    var texto = textoEnvio;

    if (!urlEnvio) {
      var cuerpo = [
        "Nombre: " + datos.get("nombre"),
        datos.get("empresa") ? "Empresa: " + datos.get("empresa") : "",
        "Email: " + datos.get("email"),
        datos.get("telefono") ? "Teléfono: " + datos.get("telefono") : "",
        datos.get("servicio") ? "Servicio: " + datos.get("servicio") : "",
        "",
        datos.get("mensaje")
      ].filter(function (l, i) { return l !== "" || i === 5; }).join("\n");
      window.location.href = "mailto:info@aureingenieria.com?subject=" +
        encodeURIComponent("Consulta desde la web" + (datos.get("servicio") ? " · " + datos.get("servicio") : "")) +
        "&body=" + encodeURIComponent(cuerpo);
      avisar("Hemos abierto tu programa de correo con el mensaje preparado: solo falta pulsar enviar. Si no se ha abierto, copia la dirección info@aureingenieria.com.", "ok");
      return;
    }

    envio.setAttribute("aria-busy", "true"); envio.disabled = true;
    texto.textContent = "Enviando…";
    avisar("");
    fetch(urlEnvio, { method: "POST", body: new URLSearchParams(datos), headers: { Accept: "application/json" } })
      .then(function (r) {
        if (r.ok) {
          form.reset();
          avisar("Mensaje enviado. Te respondemos lo antes posible.", "ok");
          return;
        }
        // El servidor explica qué pasa (un dato mal escrito, demasiados envíos seguidos)
        return r.json().catch(function () { return {}; }).then(function (j) {
          var campo = j && j.error && document.getElementById(j.error);
          if (campo && r.status === 400) { marcar(campo, false); campo.focus(); }
          var motivo = j && typeof j.message === "string" ? j.message : (j && typeof j.error === "string" && r.status === 429 ? j.error : "");
          avisar((motivo ? motivo + " " : "No se ha podido enviar. ") + "Tus datos siguen en el formulario; también puedes escribirnos a info@aureingenieria.com.", "mal");
        });
      })
      .catch(function () {
        avisar("No se ha podido enviar. Tus datos siguen en el formulario: vuelve a intentarlo o escríbenos a info@aureingenieria.com.", "mal");
      })
      .then(function () {
        envio.removeAttribute("aria-busy"); envio.disabled = false;
        texto.textContent = "Enviar mensaje";
      });
  });

  /* ---------- Movimiento: scroll suave y profundidad ---------- */
  // Las librerías cargan después de este archivo; los scripts diferidos terminan antes de DOMContentLoaded
  document.addEventListener("DOMContentLoaded", iniciarMovimiento);
  function iniciarMovimiento() {
  g = window.gsap;
  if (quieto || !g || !window.ScrollTrigger) return;
  g.registerPlugin(window.ScrollTrigger);
  // En el móvil, Safari enseña y esconde la barra de la dirección al cambiar de sentido:
  // eso cambia el alto de la pantalla y no debe recalcular toda la página a medio gesto.
  window.ScrollTrigger.config({ ignoreMobileResize: true });

  // Scroll suave solo con ratón o trackpad: con el dedo manda el scroll nativo del teléfono
  // (con Lenis, subir y bajar rápido en el iPhone se atrancaba).
  if (window.Lenis && finoPuntero) {
    lenis = new window.Lenis({ duration: 1.1, easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); } });
    lenis.on("scroll", window.ScrollTrigger.update);
    g.ticker.add(function (t) { lenis.raf(t * 1000); });
    g.ticker.lagSmoothing(0);
  }

  // El fondo del inicio baja más despacio que la página.
  document.querySelectorAll(".inicio__panel").forEach(function (panel) {
    var prof = parseFloat(panel.dataset.prof) || .15;
    g.to(panel.querySelector("img"), {
      yPercent: prof * 40, ease: "none",
      scrollTrigger: { trigger: ".inicio", start: "top top", end: "bottom top", scrub: true }
    });
  });
  // El cartel y el panel de salidas no se mueven: la llamada a la acción siempre queda
  // entera, nítida y por encima de la línea del andén.

  // Fotos solapadas: cada capa a su velocidad
  document.querySelectorAll("[data-paralaje]").forEach(function (f) {
    var v = parseFloat(f.dataset.paralaje) || 0;
    g.fromTo(f, { yPercent: -v * 60 }, {
      yPercent: v * 60, ease: "none",
      scrollTrigger: { trigger: f.parentElement, start: "top bottom", end: "bottom top", scrub: true }
    });
  });

  g.utils.toArray(".solape figure, .parada__fotos").forEach(function (el) {
    g.from(el, {
      clipPath: "inset(12% 0% 12% 0%)", duration: 1.2, ease: "expo.out",
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
      clearProps: "clipPath"
    });
  });

  // Esquema de línea: avance y parada activa
  var esquema = document.querySelector(".esquema");
  var paradas = g.utils.toArray(".parada");
  var enlacesEsq = g.utils.toArray(".esquema a");
  if (esquema && window.innerWidth > 900) {
    window.ScrollTrigger.create({
      trigger: ".paradas", start: "top 60%", end: "bottom 60%",
      onUpdate: function (s) { esquema.style.setProperty("--avance", s.progress.toFixed(3)); }
    });
  }
  paradas.forEach(function (p, i) {
    window.ScrollTrigger.create({
      trigger: p, start: "top 60%", end: "bottom 60%",
      onToggle: function (s) {
        if (!s.isActive) return;
        enlacesEsq.forEach(function (a, j) {
          a.classList.toggle("pasada", j < i);
          if (j === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
        });
        // En el móvil la fila de pastillas se desliza para que la activa quede a la vista
        var activa = enlacesEsq[i], fila = activa && activa.closest(".esquema");
        if (fila && fila.scrollWidth > fila.clientWidth + 1) {
          var ra = activa.getBoundingClientRect(), rf = fila.getBoundingClientRect();
          fila.scrollTo({ left: fila.scrollLeft + ra.left - rf.left - (fila.clientWidth - ra.width) / 2, behavior: quieto ? "auto" : "smooth" });
        }
      }
    });
  });

  // Carteles que cuelgan: giran un poco con el puntero y se iluminan donde está
  if (finoPuntero) {
    var colgado = document.querySelector("[data-balanceo]");
    var cartel = colgado && colgado.querySelector(".cartel");
    var paneles = g.utils.toArray(".inicio__panel");
    if (cartel) {
      var rx = g.quickTo(cartel, "rotationX", { duration: .9, ease: "power3.out" });
      var ry = g.quickTo(cartel, "rotationY", { duration: .9, ease: "power3.out" });
      var movs = paneles.map(function (p) {
        return { x: g.quickTo(p, "x", { duration: 1.2, ease: "power3.out" }), f: parseFloat(p.dataset.prof) || .15 };
      });
      document.querySelector(".inicio").addEventListener("pointermove", function (e) {
        var nx = e.clientX / window.innerWidth - .5;
        var ny = e.clientY / window.innerHeight - .5;
        rx(-ny * 5); ry(nx * 7);
        movs.forEach(function (m) { m.x(-nx * m.f * 60); });
        var r = cartel.getBoundingClientRect();
        cartel.style.setProperty("--luz-x", ((e.clientX - r.left) / r.width * 100).toFixed(1) + "%");
      });
      document.querySelector(".inicio").addEventListener("pointerleave", function () {
        rx(0); ry(0); movs.forEach(function (m) { m.x(0); });
      });
    }
    // Fotos solapadas: la de delante gira más que la de detrás, como dos paneles a distinta distancia
    g.utils.toArray(".parada__fotos, .solape, .fundadora__cartel").forEach(function (caja) {
      var capas = Array.prototype.map.call(caja.querySelectorAll("figure"), function (c, i) {
        g.set(c, { transformPerspective: 1200 });
        return {
          ry: g.quickTo(c, "rotationY", { duration: .8, ease: "power3.out" }),
          rx: g.quickTo(c, "rotationX", { duration: .8, ease: "power3.out" }),
          k: (i || caja.classList.contains("fundadora__cartel")) ? 1 : .5
        };
      });
      caja.addEventListener("pointermove", function (e) {
        var r = caja.getBoundingClientRect();
        var nx = (e.clientX - r.left) / r.width - .5, ny = (e.clientY - r.top) / r.height - .5;
        capas.forEach(function (c) { c.ry(nx * 8 * c.k); c.rx(-ny * 6 * c.k); });
      });
      caja.addEventListener("pointerleave", function () {
        capas.forEach(function (c) { c.ry(0); c.rx(0); });
      });
    });
  }

  window.addEventListener("load", refrescar);
  }
})();
