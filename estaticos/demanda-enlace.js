/* =====================================================================
   Euporia · /se-busca/enlace/?s=ID&f=FIRMA
   Lo abre el botón «Crear su enlace» del correo de aviso de una solicitud. Pide al Apps Script que cree
   (una sola vez) la ficha de demanda de esa persona y enseña el enlace listo para enviar.
   ===================================================================== */
(() => {
  const C = window.EUPORIA || {};
  const API = window.EuporiaDemandasAPI;
  const raiz = document.getElementById("demanda-enlace");
  if (!raiz || !API) return;
  const estado = document.getElementById("enlace-estado");
  const el = (tag, attrs = {}, ...hijos) => {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    });
    hijos.flat().forEach((h) => h != null && n.append(h));
    return n;
  };
  const num = (window.EuporiaComun && window.EuporiaComun.num) || new Intl.NumberFormat("es-ES");
  const eur = (n) => num.format(n) + " €";
  const p = new URLSearchParams(location.search);
  const s = p.get("s"), f = p.get("f");

  const fallo = (texto) => { estado.textContent = texto; };
  if (!s || !f) { fallo("Esta página se abre desde el botón «Crear su enlace» del correo de aviso."); return; }

  // Si tarda (el servidor de Google a veces arranca despacio), se dice
  const lento = setTimeout(() => { estado.textContent = "Preparando la ficha… Tarda un poco más de lo normal, no cierres la página."; }, 6000);

  API.crearEnlace({ s, f }).then((r) => {
    clearTimeout(lento);
    if (!r.ok) {
      const textos = {
        firma: "Este botón no es válido. Ábrelo desde el correo de aviso, sin cambiar la dirección.",
        no_encontrada: "No encuentro la solicitud: puede que se haya borrado de la hoja.",
        red: "No hemos podido conectar. Revisa la conexión y vuelve a cargar la página."
      };
      fallo(r.sinConexion ? "La conexión con la hoja de demandas no está configurada."
        : textos[r.error] || (r.error ? "La hoja de demandas no ha podido crear el enlace (" + r.error + "). Comprueba que tiene la última versión del script." : textos.red));
      return;
    }
    pintar(r);
  });

  function pintar(r) {
    const so = r.solicitud || {};
    const nombre = String(so.nombre || "").trim().split(/\s+/)[0] || "esta persona";
    raiz.querySelector("h1").textContent = "Ficha de demanda para " + nombre;
    const datos = el("dl", { class: "datos" },
      el("div", {}, el("dt", { text: "Nombre" }), el("dd", { text: so.nombre || "—" })),
      el("div", {}, el("dt", { text: so.esCorreo ? "Correo" : "Teléfono" }), el("dd", { text: so.contacto || "—" })),
      so.mensaje ? el("div", { class: "ancho" }, el("dt", { text: "Dónde busca" }), el("dd", { text: so.mensaje })) : null,
      so.precioMaximo ? el("div", { class: "ancho" }, el("dt", { text: "Calculadora" }),
        el("dd", { text: "Precio máximo " + eur(so.precioMaximo) + (so.margen != null ? " · margen sobre la tasación " + eur(so.margen) : "") })) : null,
      so.fecha ? el("div", {}, el("dt", { text: "Pidió el enlace" }), el("dd", { text: so.fecha.split("-").reverse().join("/") })) : null);

    if (!r.enlace) {
      estado.textContent = r.estado === "borrada"
        ? `La demanda ${r.codigo} ya no está en la hoja.`
        : `${nombre} ya rellenó su demanda ${r.codigo} (estado: ${r.estado}). Revísala en la hoja «Euporia · demandas».`;
      raiz.append(datos);
      return;
    }
    estado.textContent = `Su ficha ${r.codigo} está creada, con su nombre y su contacto ya puestos. Elige cómo seguir.`;
    const mensaje = `Hola ${nombre}, te escribo de Euporia. Aquí tienes tu enlace para crear tu ficha de demanda: ${r.enlace}\n` +
      "Son unos diez minutos y se guarda al pasar de paso. Cuando la envíes, te llamamos para verificarla.";
    let tel = String(so.contacto || "").replace(/\D/g, "");
    if (tel.length === 9) tel = "34" + tel;
    const entrada = el("input", { type: "text", readonly: true, value: r.enlace, "aria-label": "Enlace de su ficha de demanda", onclick: (e) => e.target.select() });
    const copiar = el("button", { class: "btn ghost", type: "button", text: "Copiar enlace", onclick: async (e) => {
      try { await navigator.clipboard.writeText(r.enlace); } catch (err) { entrada.select(); document.execCommand("copy"); }
      e.target.textContent = "Copiado";
    } });
    raiz.append(
      datos,
      el("p", { class: "ref", style: "margin-top:1.6rem", text: r.codigo }),
      el("div", { class: "btn-row", style: "margin:1rem 0" },
        !so.esCorreo && tel.length >= 11 ? el("a", { class: "btn", target: "_blank", rel: "noopener",
          href: "https://wa.me/" + tel + "?text=" + encodeURIComponent(mensaje), text: "Enviar por WhatsApp" }) : null,
        so.esCorreo ? el("a", { class: "btn", href: "mailto:" + so.contacto + "?subject=" + encodeURIComponent("Tu ficha de demanda · Euporia") +
          "&body=" + encodeURIComponent(mensaje), text: "Enviar por correo" }) : null,
        el("a", { class: "btn ghost", href: r.enlace, target: "_blank", rel: "noopener", text: "Rellenarla ahora con ella" }),
        copiar),
      el("label", { class: "campo" }, el("span", { text: "Su enlace" }), entrada),
      el("p", { class: "note", style: "margin-top:1.4rem", text: "Solo ve su ficha quien tenga este enlace. Sirve para rellenarla una vez; al enviarla, le llega por correo su enlace privado para corregirla o retirarla." }));
  }
})();
