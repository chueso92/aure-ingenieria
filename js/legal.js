/* Páginas legales: solo el menú del cartel de dirección y el año */
(function () {
  "use strict";
  var b = document.getElementById("abrirMenu"), m = document.getElementById("menu");
  b.addEventListener("click", function () {
    var a = m.classList.toggle("abierto");
    b.setAttribute("aria-expanded", String(a));
  });
  // Tocar fuera del menú, pulsar Escape o elegir un enlace también lo cierra
  function cerrar() { m.classList.remove("abierto"); b.setAttribute("aria-expanded", "false"); }
  m.addEventListener("click", function (e) { if (e.target.closest("a")) cerrar(); });
  document.addEventListener("click", function (e) {
    if (m.classList.contains("abierto") && !e.target.closest("#menu, #abrirMenu")) cerrar();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && m.classList.contains("abierto")) { cerrar(); b.focus(); }
  });
  var ano = document.getElementById("ano");
  if (ano) ano.textContent = new Date().getFullYear();
})();
