/* =====================================================================
   Euporia · tablón «Se busca en Valencia»
   - /se-busca/                listado con filtros (y «demandas que encajan con tu casa»)
   - /se-busca/ficha/?d=D-001  ficha pública + formulario del propietario
   Solo se ven demandas verificadas y no caducadas, con los campos públicos que da el servidor.
   ===================================================================== */
(() => {
  const C = window.EUPORIA || {};
  const API = window.EuporiaDemandasAPI;
  const LG = window.EuporiaLogica;
  const M = window.EuporiaMapa;
  if (!API) return;
  const base = C.base || "";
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
  const fecha = (iso) => { if (!iso) return ""; const [a, m, d] = iso.split("-").map(Number); return `${d} de ${LG.textoMes(`${a}-${String(m).padStart(2, "0")}`)}`; };
  const estrellas = (n) => "★".repeat(n) + "☆".repeat(3 - n);
  const nombreAtr = (a) => (a.detalle ? a.nombre.replace(/\bX\b/, a.detalle) : a.nombre.replace(" X ", " pocos "));
  const presupuesto = (d) => d.presupuestoDesde && d.presupuestoHasta ? `${num.format(d.presupuestoDesde)}–${eur(d.presupuestoHasta)}`
    : d.presupuestoHasta ? `Hasta ${eur(d.presupuestoHasta)}` : "A consultar";
  const vivienda = (d) => [d.tipo && d.tipo !== "Me da igual" ? d.tipo : "Vivienda", d.dormitorios && `${d.dormitorios}+ dorm.`,
    d.banos && `${d.banos}+ ${d.banos === 1 ? "baño" : "baños"}`, d.m2 && `desde ${num.format(d.m2)} m² útiles`].filter(Boolean).join(" · ");
  // «Valencia · Benimaclet», «Valencia · Ciudad Jardín», «Burjassot» → «Valencia (Benimaclet, Ciudad Jardín) · Burjassot»
  const lugaresZona = (z) => {
    if (!z.lugares || !z.lugares.length) return "Zona dibujada en el mapa";
    const por = new Map();
    z.lugares.forEach((l) => { const [m, b] = String(l).split(" · "); if (!por.has(m)) por.set(m, []); if (b && !por.get(m).includes(b)) por.get(m).push(b); });
    return [...por].map(([m, bs]) => (bs.length ? `${m} (${bs.join(", ")})` : m)).join(" · ");
  };
  const RESPUESTAS = "euporia_casa_propietario";
  const leerCasa = () => { try { return JSON.parse(sessionStorage.getItem(RESPUESTAS) || "null"); } catch (e) { return null; } };
  const guardarCasa = (c) => { try { sessionStorage.setItem(RESPUESTAS, JSON.stringify(c)); } catch (e) { /* sin almacenamiento */ } };

  function botonVendo(alPulsar) {
    return el("button", { class: "btn demanda-vendo", type: "button", onclick: alPulsar },
      el("span", { class: "vendo-1", text: "Vendo algo muy parecido" }), el("span", { class: "vendo-2", text: "que podría encajar en esta demanda" }));
  }

  /* ---------- Tarjeta del listado ---------- */
  function tarjeta(d, encaje) {
    const imp = d.atributos.filter((a) => a.cat === "imprescindible");
    const url = `${base}/se-busca/ficha/?d=${encodeURIComponent(d.codigo)}`;
    return el("article", { class: "ficha demanda-tarjeta", "aria-labelledby": "t-" + d.codigo },
      el("div", { class: "ficha-top" }, el("span", { class: "ref", text: d.codigo }),
        encaje ? el("span", { class: "demanda-pct", text: `${encaje.pct} % de encaje` }) : el("span", { class: "estado", "data-e": "disponible", text: "Verificada" })),
      el("h3", { id: "t-" + d.codigo, text: vivienda(d) }),
      el("p", { class: "entorno", text: (d.zonas || []).map((z) => `${z.n}. ${lugaresZona(z)}`).join(" · ") }),
      el("dl", { class: "datos" },
        el("div", { class: "precio" }, el("dt", { text: "Presupuesto" }), el("dd", { text: presupuesto(d) })),
        el("div", {}, el("dt", { text: "Quiere entrar" }), el("dd", { text: d.mesEntrada ? "Antes de " + LG.textoMes(d.mesEntrada) : "—" })),
        el("div", {}, el("dt", { text: "Pago" }), el("dd", { text: d.formaPago || "—" }))),
      imp.length ? el("ul", { class: "destacados" }, imp.slice(0, 5).map((a) => el("li", { text: nombreAtr(a) }))) : null,
      encaje ? el("p", { class: "demanda-cumple", text: `Tu casa cumple ${encaje.cumple} de las ${encaje.total} cosas que has contestado.` }) : null,
      el("a", { class: "btn", href: url, text: "Ver la demanda" }));
  }

  /* ---------- Listado /se-busca/ ---------- */
  async function listado(raiz) {
    const fMun = document.getElementById("f-municipio"), fTipo = document.getElementById("f-tipo-d");
    const cuenta = document.getElementById("cuenta-d"), vacio = document.getElementById("vacio-d"), nota = document.getElementById("nota-prueba");
    const r = await API.demandas();
    if (!r.ok) {
      vacio.hidden = false;
      vacio.querySelector("p").textContent = r.sinConexion ? "Todavía no hay demandas publicadas. Si buscas casa, pídenos tu enlace desde la calculadora."
        : "No hemos podido cargar las demandas. Vuelve a intentarlo en unos minutos.";
      return;
    }
    if (nota) nota.hidden = !API.modoPrueba;
    const lista = r.demandas || [];
    const municipios = [...new Set(lista.flatMap((d) => String(d.municipios || "").split(",").map((s) => s.trim()).filter(Boolean)))].sort((a, b) => a.localeCompare(b, "es"));
    municipios.forEach((m) => fMun.append(el("option", { value: m, text: m })));
    [...new Set(lista.map((d) => d.tipo).filter(Boolean))].sort().forEach((t) => fTipo.append(el("option", { value: t, text: t })));
    const pintar = () => {
      const m = fMun.value, t = fTipo.value;
      const vis = lista.filter((d) => (!m || String(d.municipios).split(",").map((s) => s.trim()).includes(m)) && (!t || d.tipo === t));
      raiz.replaceChildren(...vis.map((d) => tarjeta(d)));
      cuenta.textContent = vis.length === 1 ? "1 demanda" : `${vis.length} demandas`;
      vacio.hidden = vis.length > 0;
      vacio.querySelector("p").textContent = lista.length ? "Ninguna demanda coincide con estos filtros." : "Todavía no hay demandas publicadas.";
    };
    fMun.addEventListener("change", pintar); fTipo.addEventListener("change", pintar);
    pintar();

    // «Ver otras demandas que encajan con tu casa»: reutiliza las respuestas del propietario (solo en esta pestaña del navegador)
    const params = new URLSearchParams(location.search), casa = leerCasa(), sitio = document.getElementById("encajan");
    if (params.get("encaje") === "1" && casa && sitio) {
      sitio.hidden = false;
      const cont = sitio.querySelector(".fichas"), estado = sitio.querySelector(".cuenta");
      estado.textContent = "Calculando…";
      const e = await API.encajeVarias({ punto: casa.punto, respuestas: casa.respuestas, excluir: casa.desde });
      if (!e.ok) { estado.textContent = "No hemos podido calcularlo ahora."; return; }
      cont.replaceChildren(...e.demandas.map((x) => tarjeta(x.demanda, x)));
      estado.textContent = e.demandas.length
        ? `Tu casa encaja con ${e.demandas.length === 1 ? "1 demanda verificada" : e.demandas.length + " demandas verificadas"} más, con lo que has contestado.`
        : "Con lo que has contestado, no encaja con otras demandas publicadas ahora mismo.";
      sitio.scrollIntoView({ block: "start" });
    }
  }

  /* ---------- Ficha /se-busca/ficha/?d= ---------- */
  async function ficha(raiz) {
    const codigo = (new URLSearchParams(location.search).get("d") || "").toUpperCase();
    if (!/^D-\d{3,}$/.test(codigo)) { raiz.replaceChildren(el("p", { class: "vacio", text: "Falta el código de la demanda. Vuelve al tablón y elige una." })); return; }
    const r = await API.demanda(codigo);
    if (!r.ok) {
      raiz.replaceChildren(el("div", { class: "vacio" }, el("p", { text: r.error === "no_publicada" ? `La demanda ${codigo} no está publicada: puede que haya caducado o que se haya retirado.` : "No hemos podido cargar la demanda. Vuelve a intentarlo en unos minutos." }),
        el("a", { class: "btn ghost", href: base + "/se-busca/", text: "Ver otras demandas" })));
      return;
    }
    const d = r.demanda;
    document.title = `${d.codigo} · ${vivienda(d)} · Euporia`;
    const grupo = (cat) => d.atributos.filter((a) => a.cat === cat);
    const mapa = el("div", { class: "demanda-mapa-ficha" });
    const formulario = el("section", { class: "form-card demanda-propietario", id: "propietario", hidden: true, "aria-labelledby": "prop-t" });
    const abrir = () => { formulario.hidden = false; montarPropietario(formulario, d); formulario.scrollIntoView({ block: "start" }); };
    const sellos = el("ul", { class: "demanda-sellos" },
      el("li", { text: `Verificada el ${fecha(d.verificada)}` }), el("li", { text: `Caduca el ${fecha(d.caduca)}` }),
      d.sabeCuanto ? el("li", { class: "sello", text: "Sabe cuánto puede pagar" }) : null);
    raiz.replaceChildren(
      el("div", { class: "page-head guia-head" },
        el("p", { class: "ref", text: d.codigo }),
        el("h1", { text: `Se busca ${d.tipo && d.tipo !== "Me da igual" ? d.tipo.toLowerCase() : "vivienda"}` }),
        el("p", { class: "lead", text: `${vivienda(d)}. ${presupuesto(d)}. ${d.mesEntrada ? "Quiere entrar antes de " + LG.textoMes(d.mesEntrada) + ". " : ""}${d.formaPago ? d.formaPago + "." : ""}` }),
        sellos, botonVendo(abrir)),
      el("div", { class: "demanda-ficha" },
        el("section", { class: "demanda-zonas", "aria-labelledby": "z-t" },
          el("h2", { id: "z-t", class: "demanda-h", text: "Dónde busca" }),
          el("ol", { class: "demanda-zonas-lista" }, (d.zonas || []).map((z) => el("li", { style: `--zona:${M.COLORES[z.n - 1]}` },
            el("span", { class: "zona-num", text: String(z.n) }),
            el("span", {}, el("strong", { text: z.n === 1 ? "Preferida" : "Aceptable" }), " · ", lugaresZona(z))))),
          mapa,
          el("p", { class: "mapa-fuente", text: "Zonas aproximadas: los círculos están agrandados y desplazados para que no se pueda saber el punto exacto." })),
        el("section", { class: "demanda-atributos", "aria-labelledby": "a-t" },
          el("h2", { id: "a-t", class: "demanda-h", text: "Lo que importa" }),
          bloque("Imprescindible", "Sin esto no compra.", grupo("imprescindible").map((a) => el("li", { text: nombreAtr(a) }))),
          bloque("Necesario, con alternativa", "Lo necesita, pero acepta la alternativa.", grupo("necesario").map((a) =>
            el("li", {}, el("strong", { text: nombreAtr(a) }), a.alternativa ? el("span", { class: "alt", text: ` o bien: ${a.alternativa}` }) : null))),
          bloque("Valorable", "Suma, y pagaría algo más por ello.", grupo("valorable").sort((x, y) => y.intensidad - x.intensidad).map((a) =>
            el("li", {}, el("span", { class: "estrellas", "aria-label": `${a.intensidad} de 3`, text: estrellas(a.intensidad) }), " ", nombreAtr(a)))),
          d.importa ? el("div", { class: "demanda-importa" }, el("h3", { text: "Lo que no sale en los portales" }), el("p", { text: d.importa })) : null)),
      el("div", { class: "aside-band" },
        el("div", {}, el("h2", { text: "¿Tu casa se parece?" }),
          el("p", { text: "Cuéntanos cómo es, sin la dirección. Te decimos cuánto encaja y, si a las dos partes os interesa, os ponemos en contacto. El demandante no recibe nada tuyo sin tu permiso." })),
        botonVendo(abrir)),
      formulario,
      el("p", { class: "note demanda-nota" }, "Euporia no representa a ninguna de las partes. Si hay interés por las dos, se firma una hoja de intermediación antes de compartir datos. ",
        el("a", { class: "link", href: base + "/se-busca/", text: "Ver todas las demandas" })));
    M.vistaZonas(mapa, d.zonas);
    if (location.hash === "#propietario") abrir();
  }

  function bloque(titulo, ayuda, items) {
    if (!items.length) return null;
    return el("div", { class: "demanda-bloque" }, el("h3", { text: titulo }), el("p", { class: "paso-intro", text: ayuda }), el("ul", { class: "nunca" }, items));
  }

  /* ---------- Formulario del propietario ---------- */
  function montarPropietario(raiz, d) {
    if (raiz.dataset.montado) return;
    raiz.dataset.montado = "1";
    const previa = leerCasa() || {};
    const casa = { punto: previa.punto || null, respuestas: Object.assign({}, previa.respuestas || {}) };
    const preguntas = d.atributos.filter((a) => ["imprescindible", "necesario", "valorable"].includes(a.cat));
    const mapa = el("div", { class: "demanda-mapa" });
    const resultado = el("div", { class: "demanda-resultado", "aria-live": "polite", tabindex: "-1" });
    const form = el("form", { novalidate: true });
    const estado = el("p", { class: "estado-envio", role: "status" });

    const pregunta = (a) => {
      const id = "p-" + LG.normalizar(a.nombre).replace(/[^a-z0-9]+/g, "-");
      const ops = [["si", "Sí"], ["no", "No"], ["obra", "Con obra"]];
      if (a.cat === "necesario" && a.alternativa) ops.splice(1, 0, ["alternativa", `Tiene la alternativa: ${a.alternativa}`]);
      return el("fieldset", { class: "atributo" },
        el("legend", {}, nombreAtr(a), el("small", { text: a.cat === "imprescindible" ? " · imprescindible" : a.cat === "necesario" ? " · necesario" : ` · valorable ${estrellas(a.intensidad)}` })),
        el("div", { class: "atributo-cats atributo-cats-3", role: "radiogroup" }, ops.map(([v, t]) => el("label", { class: "atributo-cat" },
          el("input", { type: "radio", name: id, value: v, checked: casa.respuestas[a.nombre] === v, onchange: () => { casa.respuestas[a.nombre] = v; guardarCasa(Object.assign({ desde: d.codigo }, casa)); } }),
          el("span", { text: t })))));
    };

    form.append(
      el("label", { class: "campo full" }, el("span", { text: "Nombre" }), el("input", { type: "text", name: "nombre", autocomplete: "name", required: true, maxlength: "80" })),
      el("div", { class: "form-grid" },
        el("label", { class: "campo" }, el("span", { text: "Teléfono" }), el("input", { type: "tel", name: "telefono", autocomplete: "tel", maxlength: "30" })),
        el("label", { class: "campo" }, el("span", { text: "Correo" }), el("input", { type: "email", name: "correo", autocomplete: "email", maxlength: "120" })),
        el("label", { class: "campo full" }, el("span", {}, "Precio orientativo", el("small", { text: " (opcional)" })),
          el("input", { type: "text", name: "precio", inputmode: "numeric", placeholder: "€", maxlength: "12" })),
        el("label", { class: "campo full" }, el("span", {}, "Algo más que debamos saber", el("small", { text: " (opcional, solo para Euporia)" })),
          el("textarea", { name: "mensaje", maxlength: "1000", style: "min-height:5rem" })),
        el("label", { class: "check full" }, el("input", { type: "checkbox", name: "acepta_condiciones", value: "sí", required: true }),
          el("span", { text: "Euporia no representa a ninguna de las partes; si hay interés por las dos, se firma una hoja de intermediación antes de compartir datos." })),
        el("label", { class: "check full" }, el("input", { type: "checkbox", name: "acepta_privacidad", value: "sí", required: true }),
          el("span", {}, "Acepto que Euporia use estos datos para contactarme sobre esta demanda. ", el("a", { class: "link", href: base + "/aviso-legal/#demandas", text: "Privacidad" }))),
        el("div", { class: "hp", "aria-hidden": "true" }, el("label", {}, "Web ", el("input", { type: "text", name: "web", tabindex: "-1", autocomplete: "off" }))),
        el("div", { class: "full" }, el("button", { class: "btn", type: "submit", text: "Enviar a Euporia" }), estado)));

    raiz.replaceChildren(
      el("h2", { id: "prop-t", text: "Cuéntanos cómo es tu casa" }),
      el("p", { text: "Solo lo ve Euporia: no se publica nada de tu casa y nada llega al demandante." }),
      el("h3", { class: "demanda-grupo", text: "1. Dónde está, más o menos" }), mapa,
      el("h3", { class: "demanda-grupo", text: "2. Lo que esta búsqueda pide" }),
      ...(preguntas.length ? preguntas.map(pregunta) : [el("p", { class: "paso-intro", text: "Esta demanda no tiene requisitos marcados." })]),
      el("button", { class: "btn ghost", type: "button", text: "Ver cómo encaja", onclick: () => calcular(false) }),
      resultado,
      el("h3", { class: "demanda-grupo", text: "3. Tu contacto" }), form);
    const selector = M.selectorPunto(mapa, { zonas: d.zonas, punto: casa.punto, alCambiar: (p) => { casa.punto = p; guardarCasa(Object.assign({ desde: d.codigo }, casa)); } });

    function pintarResultado(e) {
      const otras = el("a", { class: "link", href: base + "/se-busca/?encaje=1", text: "Ver otras demandas que encajan con tu casa" });
      resultado.replaceChildren(...[el("div", { class: "calc-hero" },
        el("p", { class: "calc-lbl", text: "Encaje con esta búsqueda" }),
        el("p", { class: "calc-big", text: `${e.pct} %` }),
        el("p", { class: "calc-sub", text: `Tu casa cumple ${e.cumple} de las ${e.total} cosas que esta búsqueda más valora.` })),
        e.fallos.length ? el("p", { class: "note", text: `No tiene ${e.fallos.length === 1 ? "este imprescindible" : "estos imprescindibles"}: ${e.fallos.join(", ")}. Puedes escribirnos igualmente: a veces hay una alternativa que sirve.` }) : null,
        e.conObra.length ? el("p", { class: "note", text: `Con obra: ${e.conObra.join(", ")}.` }) : null,
        e.fueraDeZona ? el("p", { class: "note", text: "El punto que has marcado queda fuera de las zonas que busca. Puedes escribirnos igualmente." }) : null,
        el("p", {}, otras)].filter(Boolean));
    }

    async function calcular(enfocar = true) {
      casa.punto = selector.valor();
      guardarCasa(Object.assign({ desde: d.codigo }, casa));
      const e = await API.encaje({ d: d.codigo, punto: casa.punto, respuestas: casa.respuestas });
      if (!e.ok) { resultado.replaceChildren(el("p", { class: "note", text: "No hemos podido calcular el encaje ahora. Puedes enviarnos tus datos igualmente." })); return; }
      pintarResultado(e.encaje);
      if (enfocar !== false) resultado.focus();
    }

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      estado.textContent = "";
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const fd = Object.fromEntries(new FormData(form));
      if (fd.web) return;
      if (!fd.telefono && !fd.correo) { estado.textContent = "Déjanos un teléfono o un correo para poder contestarte."; return; }
      casa.punto = selector.valor();
      if (!casa.punto) { estado.textContent = "Marca en el mapa un punto aproximado de tu casa."; mapa.scrollIntoView({ block: "center" }); return; }
      const boton = form.querySelector("button[type=submit]");
      boton.disabled = true; boton.textContent = "Enviando…";
      const r = await API.contacto(Object.assign({ d: d.codigo, punto: casa.punto, respuestas: casa.respuestas, pagina: location.href }, fd, { web: undefined }));
      boton.disabled = false; boton.textContent = "Enviar a Euporia";
      if (!r.ok) {
        if (window.EuporiaComun && window.EuporiaComun.avisoNoEnviado) window.EuporiaComun.avisoNoEnviado(estado, "error");
        else estado.textContent = "No se ha podido enviar. Vuelve a intentarlo.";
        return;
      }
      form.reset();
      estado.textContent = r.prueba ? "Modo prueba: no se ha enviado nada. Con la hoja conectada, este aviso te llegaría a ti con la puntuación."
        : "Recibido. Te llamaremos para hablar de tu casa. No hemos enviado nada al demandante.";
      if (r.encaje) pintarResultado(r.encaje);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const l = document.getElementById("demandas-lista"), f = document.getElementById("demanda-ficha");
    if (l) listado(l);
    if (f) ficha(f);
  });
})();
