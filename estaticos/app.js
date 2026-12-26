/* =====================================================================
   Euporia · comportamiento común a todas las páginas
   La configuración (endpoint, fichas, términos vetados…) llega desde
   build.py en window.EUPORIA. No edites aquí esos valores: cámbialos en
   build.py y vuelve a generar el sitio.
   ===================================================================== */
(() => {
  const C = window.EUPORIA || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  // En español, Intl no pone el punto en números de 4 cifras (1200): «always» lo fuerza (1.200)
  let num;
  try { num = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0, useGrouping: "always" }); num.format(1200); }
  catch (e) { num = new Intl.NumberFormat("es-ES", { maximumFractionDigits: 0 }); }
  const mayuscula = (s) => { s = String(s || "").trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
  const eur = (n) => num.format(n) + " €";
  const norm = (s) => String(s ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const slug = (s) => norm(s).replace(/[^a-z0-9]+/g, "-");

  function el(tag, attrs = {}, ...hijos) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    hijos.flat().forEach((h) => h != null && n.append(h));
    return n;
  }

  /* ---------- Buscador de las guías ----------
     Busca en el navegador sobre /buscador.json, que se descarga al empezar a escribir.
     Si hay registro configurado (C.buscadorLog) manda SOLO el término, cuántos resultados dio
     y desde qué página: ni identificadores, ni hora, ni nada de la persona. Una vez por término
     y visita, y 1,4 s después de dejar de escribir, para guardar lo que se buscó y no cada letra. */
  const buscador = $(".buscador");
  if (buscador) {
    buscador.hidden = false;
    const q = $("#buscador-q", buscador), lista = $("#buscador-resultados", buscador), estado = $("#buscador-estado", buscador);
    const VACIAS = new Set("a al ante con de del el en es la las lo los me mi mis o para por que se si su sus te tu un una uno y como cuando donde tengo tenemos quiero queremos puedo podemos hay hacer sobre mas muy ya no".split(" "));
    // Palabras que la gente usa y que en las guías aparecen de otra forma
    const SINONIMOS = {
      divorcio: "separacion", divorciarse: "separacion", separarse: "separacion", ex: "separacion",
      herencia: "hered", heredar: "hered", herederos: "hered", testamento: "hered",
      desahucio: "subasta ejecucion", desahuciar: "subasta", lanzamiento: "subasta", ejecucion: "subasta",
      impago: "pagar", impagos: "pagar", moroso: "pagar", morosidad: "pagar", cuota: "pagar",
      muerte: "fallec", fallecido: "fallec", fallecida: "fallec", murio: "fallec", viudo: "fallec", viuda: "fallec",
      jubilacion: "inversa nuda", jubilado: "inversa nuda", pension: "inversa nuda", mayores: "inversa nuda",
      tasacion: "valor", tasar: "tasacion valor", tasador: "tasacion", perito: "tasacion pericial", peritaje: "tasacion pericial", precio: "valor", vale: "valor", catastral: "catastro referencia",
      renting: "leasing", registro: "nota simple", cargas: "nota simple", embargada: "embarg",
      mudanza: "cambiar", mudarnos: "cambiar", alquilada: "alquil", inquilino: "alquil", banco: "banco hipoteca",
      papeles: "document", papeleo: "document", notaria: "notario",
      itp: "impuesto referencia", transmisiones: "impuesto referencia", impuestos: "impuesto",
      plusvalia: "impuesto vender", irpf: "impuesto vender"
    };
    const raiz = (t) => (t.length > 6 ? t.slice(0, t.length - 2) : t);
    const terminos = (texto) => {
      const out = [];
      norm(texto).replace(/[^a-z0-9ñ ]+/g, " ").split(/\s+/).forEach((t) => {
        if (!t || VACIAS.has(t) || t.length < 2) return;
        out.push(raiz(t));
        if (SINONIMOS[t]) SINONIMOS[t].split(" ").forEach((s) => out.push(s));
      });
      return [...new Set(out)];
    };
    let indice = null, cargando = null;
    const cargar = () => cargando || (cargando = fetch((C.base || "") + "/buscador.json")
      .then((r) => r.json()).then((d) => { indice = d.map((x) => Object.assign(x, { tn: norm(x.t) })); })
      .catch(() => { indice = []; }));
    const ya = new Set();
    let tLog, tPinta;
    // Lo que parezca un dato personal no sale del navegador (el script de la hoja lo filtra otra vez)
    const PERSONALES = [/[\w.+-]+@[\w-]+\.[\w.]+/, /\b(?:\+?\d[ .-]?){9,}\b/, /\b\d{8}[ -]?[a-z]\b/i, /\b[xyz][ -]?\d{7}[ -]?[a-z]\b/i, /\bes\d{2}[ ]?\d{4}/i];
    const registrar = (texto, n) => {
      if (!C.buscadorLog || texto.length < 2 || texto.length > 80 || ya.has(texto)) return;
      if (PERSONALES.some((re) => re.test(texto))) return;
      ya.add(texto);
      try {
        const cuerpo = JSON.stringify({ q: texto, n, o: buscador.dataset.origen || "inicio" });
        if (navigator.sendBeacon) navigator.sendBeacon(C.buscadorLog, new Blob([cuerpo], { type: "text/plain" }));
        else fetch(C.buscadorLog, { method: "POST", body: cuerpo, keepalive: true, mode: "no-cors" });
      } catch (e) { /* buscar no debe fallar nunca por el registro */ }
    };
    const pintar = () => {
      const texto = q.value.trim();
      const tks = terminos(texto);
      lista.textContent = "";
      if (!tks.length) { estado.textContent = ""; return; }
      const res = indice.map((x) => {
        let puntos = 0, aciertos = 0;
        tks.forEach((t) => { const enT = x.tn.includes(t), enK = x.k.includes(t); if (enT || enK) aciertos++; puntos += (enT ? 4 : 0) + (enK ? 1 : 0); });
        return { x, puntos, aciertos };
      }).filter((r) => r.aciertos > 0)
        .sort((a, b) => b.aciertos - a.aciertos || b.puntos - a.puntos).slice(0, 6);
      res.forEach(({ x }) => lista.append(el("li", {}, el("a", { href: (C.base || "") + x.u },
        el("span", { class: "buscador-seccion", text: x.s }), el("strong", { text: x.t }), el("small", { text: x.d })))));
      if (res.length) {
        estado.textContent = res.length === 1 ? "Una guía encaja con tu búsqueda" : `${res.length} guías encajan con tu búsqueda`;
      } else {
        estado.textContent = "";
        lista.append(el("li", { class: "buscador-nada" }, el("p", { text: `No hemos encontrado nada con «${texto}».` }),
          el("a", { class: "link", href: (C.base || "") + "/familias/#contacto", text: "Cuéntanos qué te pasa y te orientamos" })));
      }
      clearTimeout(tLog);
      tLog = setTimeout(() => registrar(norm(texto).replace(/\s+/g, " "), res.length), 1400);
    };
    q.addEventListener("input", () => {
      clearTimeout(tPinta);
      tPinta = setTimeout(() => { if (indice) pintar(); else cargar().then(pintar); }, 140);
    });
    q.addEventListener("focus", cargar, { once: true });
    q.addEventListener("keydown", (e) => {
      if (e.key === "Enter") { e.preventDefault(); const primero = $("a", lista); if (primero && !primero.closest(".buscador-nada")) primero.focus(); }
    });
    // La lupa de la cabecera lleva a /#buscar. Si el buscador está en esta misma página, va directo a él.
    const irAlBuscador = () => {
      // En el móvil, si el menú está desplegado taparía el buscador: se cierra antes
      const m = $("#menu"), mb = $(".menu-btn");
      if (m && m.classList.contains("open")) { m.classList.remove("open"); if (mb) mb.setAttribute("aria-expanded", "false"); }
      (buscador.closest(".band") || buscador).scrollIntoView({ block: "start" });
      q.focus({ preventScroll: true });
    };
    if (location.hash === "#buscar") setTimeout(irAlBuscador, 60);
    const lupa = $(".buscar-btn");
    if (lupa) lupa.addEventListener("click", (e) => { e.preventDefault(); irAlBuscador(); });
  }

  /* ---------- Menú móvil ---------- */
  const menu = $("#menu"), menuBtn = $(".menu-btn");
  if (menu && menuBtn) {
    menuBtn.addEventListener("click", () => {
      const abierto = menu.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", abierto);
    });
  }

  /* ---------- Formulario de familias: situación elegida ---------- */
  // Tasaciones: los enlaces «Pedir…» y ?servicio=… dejan elegido el servicio en el formulario
  const selServicio = $("#sel-servicio");
  if (selServicio) {
    const elegir = (v) => { if ([...selServicio.options].some((o) => o.value === v)) selServicio.value = v; };
    elegir(new URLSearchParams(location.search).get("servicio") || "");
    $$("[data-servicio]").forEach((a) => a.addEventListener("click", () => elegir(a.dataset.servicio)));
  }

  const selSituacion = $("#sel-situacion");
  if (selSituacion) {
    const pedida = new URLSearchParams(location.search).get("situacion");
    if (pedida && [...selSituacion.options].some((o) => o.value === pedida)) selSituacion.value = pedida;
    $$("[data-situacion]").forEach((a) => a.addEventListener("click", (e) => {
      e.preventDefault();
      selSituacion.value = a.dataset.situacion;
      $("#contacto").scrollIntoView();
      selSituacion.focus({ preventScroll: true });
    }));
  }

  /* ---------- Off-market: fichas ciegas ---------- */
  const FICHAS_EJEMPLO = [
    { ref: "EU-001", tipo: "Vivienda", titulo: "Piso de 3 dormitorios con terraza", zona: "Huerta Norte (Valencia)",
      entorno: "Municipio con metro a Valencia", superficie: 105, dormitorios: 3, banos: 2,
      precioDesde: 235000, precioHasta: 255000, estado: "Disponible",
      certificado: "E", nda: false, destacados: ["Terraza de 18 m²", "Plaza de garaje", "Para entrar a vivir"], ejemplo: true },
    { ref: "EU-002", tipo: "Vivienda", titulo: "Ático con terraza perimetral", zona: "Madrid",
      entorno: "Zona este, junto a un gran parque", superficie: 140, dormitorios: 4, banos: 2,
      precioDesde: 560000, precioHasta: 610000, estado: "Disponible",
      certificado: "D", nda: false, destacados: ["Terraza de 60 m²", "Orientación sur", "Dos plazas de garaje"], ejemplo: true },
    { ref: "EU-003", tipo: "Local", titulo: "Local comercial alquilado", zona: "Valencia ciudad",
      entorno: "Calle comercial de barrio", superficie: 180,
      precioDesde: 380000, precioHasta: 410000, rentabilidad: "6,1 % bruta con el alquiler actual", estado: "Disponible",
      certificado: "F", nda: true, cualificacion: "dossier", destacados: ["Inquilino con contrato en vigor", "Fachada a dos calles"], ejemplo: true },
    { ref: "EU-004", tipo: "Suelo", titulo: "Parcela urbana residencial", zona: "Campo de Turia (Valencia)",
      entorno: "Zona de chalets consolidada", parcela: 2400,
      precioDesde: 420000, precioHasta: 460000, estado: "En negociación",
      nda: true, destacados: ["Servicios a pie de parcela", "Proyecto básico disponible"], ejemplo: true },
    { ref: "EU-005", tipo: "Edificio", titulo: "Edificio de 6 viviendas para rehabilitar", zona: "Valencia ciudad",
      entorno: "Barrio céntrico con mucha demanda de alquiler", superficie: 520,
      precioDesde: 980000, precioHasta: 1050000, estado: "Disponible",
      certificado: "G", nda: true, cualificacion: "dossier", destacados: ["Un solo propietario", "Sin inquilinos"], ejemplo: true },
    { ref: "EU-006", tipo: "Vivienda", titulo: "Chalet de 4 dormitorios con piscina", zona: "Costa Blanca (Alicante)",
      entorno: "Urbanización a 20 minutos de Valencia", superficie: 220, parcela: 800, dormitorios: 4, banos: 3,
      precioDesde: 590000, precioHasta: 640000, estado: "Reservada",
      certificado: "E", nda: false, destacados: ["Piscina y jardín", "Todo en una planta"], ejemplo: true }
  ];

  const contenedorFichas = $("#fichas");
  let FICHAS = [];

  const terminoVetado = (f) => {
    const texto = norm([f.titulo, f.entorno, f.zona, f.rentabilidad, ...(f.destacados || [])].join(" "));
    return (C.terminosVetados || []).find((t) => texto.includes(norm(t)));
  };

  const precioTexto = (f) => {
    if (f.precioDesde && f.precioHasta) return `${num.format(f.precioDesde)}–${eur(f.precioHasta)}`;
    if (f.precioDesde) return "Desde " + eur(f.precioDesde);
    return "A consultar";
  };

  function tarjeta(f, opciones = {}) {
    const e = slug(f.estado || "Disponible");
    const reservada = e === "reservada";
    const datos = [
      f.superficie && ["Superficie", (f.superficieAprox ? "≈ " : "") + num.format(f.superficie) + " m²"],
      f.parcela && ["Parcela", (f.superficieAprox ? "≈ " : "") + num.format(f.parcela) + " m²"],
      f.dormitorios && ["Dormitorios", f.dormitorios],
      f.banos && ["Baños", f.banos],
      f.certificado && ["Certificado energético", f.certificado],
      f.rentabilidad && ["Rentabilidad orientativa", f.rentabilidad]
    ].filter(Boolean);
    const idTitulo = "t-" + f.ref;
    return el("article", { class: "ficha", "aria-labelledby": idTitulo },
      el("div", { class: "ficha-top" },
        el("span", { class: "ref", text: f.ref }),
        f.ejemplo ? el("span", { class: "ejemplo-tag", text: "Ejemplo" }) : null,
        el("span", { class: "estado", "data-e": e, text: f.estado || "Disponible" })),
      el("h3", { id: idTitulo, text: f.titulo }),
      el("p", { class: "entorno", text: [f.zona, f.entorno].filter(Boolean).join(". ") }),
      el("dl", { class: "datos" },
        el("div", { class: "precio" }, el("dt", { text: "Precio orientativo" }), el("dd", { text: precioTexto(f) })),
        datos.map(([k, v]) => el("div", k.startsWith("Rentabilidad") ? { class: "ancho" } : {},
          el("dt", { text: k }), el("dd", { text: String(v) })))),
      f.destacados?.length ? el("ul", { class: "destacados" }, f.destacados.map((d) => el("li", { text: mayuscula(d) }))) : null,
      opciones.vista
        ? el("button", { class: "btn", type: "button", disabled: true, title: "Vista previa", text: "Pedir dossier" })
        : el("button", { class: reservada ? "btn ghost" : "btn", type: "button",
            text: reservada ? "Avisarme si queda libre" : "Pedir dossier",
            onclick: () => abrirDialogo(reservada ? "aviso" : "dossier", f) }));
  }

  function rellenarFiltro(sel, valores) {
    [...new Set(valores.filter(Boolean))].sort((a, b) => a.localeCompare(b, "es"))
      .forEach((v) => sel.append(el("option", { value: v, text: v })));
  }

  function pintar() {
    const tipo = $("#f-tipo").value, zona = $("#f-zona").value, max = Number($("#f-precio").value) || Infinity;
    const lista = FICHAS.filter((f) => (!tipo || f.tipo === tipo) && (!zona || f.zona === zona) && (!f.precioDesde || f.precioDesde <= max));
    contenedorFichas.replaceChildren(...lista.map(tarjeta));
    $("#cuenta").textContent = lista.length === 1 ? "1 propiedad" : `${lista.length} propiedades`;
    $("#vacio").hidden = lista.length > 0;
    $("#vacio p").textContent = FICHAS.length
      ? "Ninguna propiedad coincide con estos filtros. Quita alguno o déjanos lo que buscas y te avisamos cuando entre algo así."
      : "Ahora mismo no hay propiedades publicadas. Déjanos lo que buscas y te avisamos cuando entre algo que encaje.";
  }

  async function cargarFichas() {
    let lista = FICHAS_EJEMPLO;
    const notaEjemplos = $("#nota-ejemplos");
    if (C.fichasUrl) {
      try {
        const r = await fetch(C.fichasUrl);
        const j = await r.json();
        if (!Array.isArray(j.fichas)) throw new Error("Respuesta sin fichas");
        lista = j.fichas;
      } catch (err) {
        console.warn("No se han podido cargar las fichas:", err);
        $("#error-fichas").hidden = false;
        return;
      }
    }
    if (notaEjemplos) notaEjemplos.hidden = lista !== FICHAS_EJEMPLO;
    FICHAS = lista.filter((f) => {
      const t = terminoVetado(f);
      if (t) console.warn(`Ficha ${f.ref} oculta: contiene «${t}». Revisa la regla de publicación.`);
      return !t;
    });
    rellenarFiltro($("#f-tipo"), FICHAS.map((f) => f.tipo));
    rellenarFiltro($("#f-zona"), FICHAS.map((f) => f.zona));
    pintar();
  }

  if (contenedorFichas) {
    ["#f-tipo", "#f-zona", "#f-precio"].forEach((s) => $(s).addEventListener("change", pintar));
    cargarFichas();
  }

  /* ---------- Diálogo: dossier, búsqueda o aviso ---------- */
  const dlg = $("#dlg");
  const dlgForm = dlg ? $("form", dlg) : null;
  const TEXTOS_DLG = {
    dossier: (f) => ({ titulo: `Pedir el dossier de ${f.ref}`, boton: "Pedir dossier",
      sub: `${f.titulo}. ${f.zona}. ` +
        (f.cualificacion === "dossier" ? "El propietario pide acreditar cómo vas a pagar (preaprobación hipotecaria o prueba de fondos) antes del dossier. " : "") +
        (f.nda !== false ? "Te enviaremos el acuerdo de confidencialidad y, cuando lo firmes, el dossier con tu nombre en cada página." : "Te enviaremos el dossier con tu nombre en cada página.") }),
    // Quien busca casa sin propiedad concreta va a la ficha de demanda (/se-busca/#pedir-enlace): un solo canal de demandas
    aviso: (f) => ({ titulo: `Avisarme si ${f.ref} queda libre`, sub: `${f.titulo}. ${f.zona}. Está reservada; si la operación no sigue adelante, te escribimos.`, boton: "Avisarme" })
  };

  function abrirDialogo(modo, f = {}) {
    if (!dlg) return;
    dlgForm.reset();
    $(".estado-envio", dlgForm).textContent = "";
    const t = TEXTOS_DLG[modo](f);
    $("#dlg-titulo").textContent = t.titulo;
    $("#dlg-sub").textContent = t.sub;
    $("#dlg-enviar").textContent = t.boton;
    dlgForm.elements.ref.value = f.ref || "";
    dlgForm.elements.tipo.value = modo;
    $$("fieldset[data-modo]", dlgForm).forEach((fs) => {
      const activo = fs.dataset.modo.split(" ").includes(modo) && (!fs.hasAttribute("data-nda") || f.nda !== false);
      fs.hidden = !activo; fs.disabled = !activo;
    });
    dlg.showModal();
  }

  if (dlg) {
    $$("[data-abrir]").forEach((b) => b.addEventListener("click", () => abrirDialogo(b.dataset.abrir)));
    $$("[data-cerrar]", dlg).forEach((b) => b.addEventListener("click", () => dlg.close()));
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
  }

  /* ---------- Envío de formularios → Apps Script → Google Sheets ---------- */
  const MENSAJES = {
    familia: "Recibido. Te contactaremos como nos has indicado.",
    propietario: "Recibido. Te llamaremos o escribiremos para hablar de tu propiedad. Nada se publica sin tu autorización por escrito.",
    dossier: "Solicitud enviada. Te escribiremos con el acuerdo de confidencialidad; en cuanto lo firmes, te enviamos el dossier.",
    aviso: "Hecho. Te escribiremos si la propiedad vuelve a estar disponible.",
    valoracion: "Recibido. Te contactaremos para concretar la valoración.",
    tasacion: "Recibido. Te contactaremos para decirte qué informe te sirve, cuánto cuesta y quién lo firma. No te compromete a nada.",
    hipoteca: "Recibido. Te escribiremos para presentarte al intermediario. No te comprometes a nada.",
    documento: "Recibido. Te contactaremos para decirte qué necesitamos de ti y, si tiene algún coste, cuánto es antes de empezar."
  };

  // Envía un objeto al Apps Script y comprueba su respuesta. Devuelve "prototipo", "ok" o "error".
  // Solo se confirma «Recibido» si la hoja ha guardado el envío de verdad.
  async function enviar(datos) {
    if (!C.endpoint) return "prototipo";
    try {
      const r = await fetch(C.endpoint, { method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(datos) });
      const j = await r.json();
      if (!j || !j.ok) return "error";
      // Un problema con el croquis no es un contacto: tiene su propio evento (croquis_problema)
      if (window.EuporiaMedir && datos.tipo !== "croquis_problema") window.EuporiaMedir("generate_lead", { formulario: datos.tipo || "" });
      return "ok";
    } catch {
      return "error";
    }
  }
  const AVISO_ERROR = `No se ha podido enviar. Vuelve a intentarlo o escríbenos por WhatsApp al +${C.whatsapp}.`;
  const AVISO_PROTOTIPO = C.prototipo
    ? "Prototipo: no se ha guardado nada. Cuando conectemos la hoja de cálculo, este envío llegará allí."
    : AVISO_ERROR;

  // Envío no guardado (fallo o sin conexión configurada): nunca «Recibido», y WhatsApp como enlace que se pueda pulsar
  function avisoNoEnviado(estado, resultado) {
    if (resultado === "prototipo" && C.prototipo) { estado.textContent = AVISO_PROTOTIPO; return; }
    if (!C.whatsapp) { estado.textContent = "No se ha podido enviar. Vuelve a intentarlo en unos minutos."; return; }
    const wa = el("a", { class: "link", href: `https://wa.me/${C.whatsapp}`, target: "_blank", rel: "noopener",
      text: "escríbenos por WhatsApp" });
    estado.replaceChildren("No se ha podido enviar. Vuelve a intentarlo o ", wa, ". Lo que has escrito sigue en el formulario.");
  }

  // Piezas que usan otros scripts (p. ej. ficha.js)
  window.EuporiaComun = { tarjeta, terminoVetado, enviar, norm, num, AVISO_PROTOTIPO, AVISO_ERROR, avisoNoEnviado };

  $$("form[data-form]").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const estado = $(".estado-envio", form), boton = $('button[type="submit"]', form);
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const datos = {};
      new FormData(form).forEach((v, k) => { datos[k] = datos[k] ? datos[k] + ", " + v : v; });
      if (datos.web) return;                       // trampa para bots
      delete datos.web;
      datos.tipo = form.dataset.form === "dlg" ? datos.tipo : form.dataset.form;
      datos.pagina = location.href;

      const textoBoton = boton.textContent;
      boton.disabled = true; boton.textContent = "Enviando…";
      const resultado = await enviar(datos);
      boton.disabled = false; boton.textContent = textoBoton;
      if (resultado === "ok") { form.reset(); estado.textContent = MENSAJES[datos.tipo] || "Recibido."; }
      else avisoNoEnviado(estado, resultado);
    });
  });
})();
