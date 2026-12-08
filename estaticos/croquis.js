/* =====================================================================
   Euporia · «Croquis de tu casa por estancias»
   La persona escribe cada estancia con su largo y su ancho. La herramienta
   dibuja cada una a la misma escala (un rectángulo con sus medidas), calcula
   la superficie de cada estancia y la suma, y prepara una hoja para imprimir.
   NO es un plano: no coloca las estancias en su sitio ni dibuja puertas,
   ventanas o tabiques. Para eso está el paso «Pedir un plano a escala».
   Las medidas se guardan solo en el navegador (localStorage, clave
   euporia_croquis) y no se envían. Los botones de WhatsApp abren el texto
   escrito y la persona decide si lo manda.
   Si cambias cómo se calcula (LIMITE_CM, EXTERIOR), revisa el texto y las
   preguntas frecuentes de contenido/documentos-planos-croquis.html.

   Casos de prueba (consola: EuporiaCroquis.calcular([...]) y EuporiaCroquis.medida("3,45")):
   - medida("3,45") = 3.45 · medida("3.45") = 3.45 · medida("345") = 3.45 (más de 30 se toma como centímetros) · medida("") = 0
   - Salón 5 × 4 → 20,00 m². Baño 2,10 × 1,65 → 3,47 m² (3,465 redondeado).
   - Salón 5×4, Cocina 3×2,5 y Terraza 4×1,5 → interior 27,50 m², exterior 6,00 m², total 33,50 m².
   - Una fila sin largo o sin ancho no cuenta.

   Casos de prueba de la colocación (x e y: esquina superior izquierda, en metros; const C = EuporiaCroquis):
   - Migración: C.migrar([{ nombre: "Salón", largo: "5", ancho: "4,00" }]) →
     { v: 2, tabique: 0.1, vista: "estancias", estancias: [{ id: "e1", nombre: "Salón", largo: "5", ancho: "4,00", x: null, y: null, giro: 0 }] }
     C.migrar(null) → lo mismo, con estancias: []. Un formato 2 ya guardado sale igual, con los campos que no conozca.
   - Colocación inicial: C.colocarInicial([salón 5×4, cocina 3×2,5 y baño 2×2, sin posición]) → (0, 0), (5.5, 0) y (0, 4.5): en filas de 9 m, sin pisarse.
     Con el salón ya en (0, 0), la cocina sin posición va a su derecha: (5.5, 0). Sin medidas, se queda en null.
   - Encaje con tabique: salón 5×4 en (0, 0); C.encajar({ x: 5.17, y: 1.02, largo: 3, ancho: 2 }, [salón], { tabique: 0.10, umbral: 0.2 })
     → x 5.1 (separadas 0,10 m justos), y 1 (redondeo a 5 cm) y una guía vertical en 5.1.
   - Mismo lado: C.encajar({ x: 5.17, y: 0.12, largo: 3, ancho: 2 }, [salón], { tabique: 0.10, umbral: 0.2 }) → x 5.1, y 0 (arriba con arriba) y dos guías.
   - Lejos de todo: C.encajar({ x: 9.02, y: 7.48, largo: 3, ancho: 2 }, [salón], { tabique: 0.10, umbral: 0.2 }) → 9, 7.5 y ninguna guía.
   - Solape: salón 5×4 en (0, 0) y cocina 3×2,5 en (4.8, 0) → C.solapes da una pareja con metros 0.2.
     Con la cocina en (5, 0) se tocan justo y no se pisan: []. En (4.99, 0) tampoco (1 cm de tolerancia).
   - Giro: C.girar({ x: 0, y: 0, largo: 5, ancho: 4, giro: 0 }) → x 0.5, y -0.5, giro 90 (largo y ancho no cambian). Otra vez → x 0, y 0, giro 0.
   ===================================================================== */
(() => {
  "use strict";
  const form = document.getElementById("cq-form");
  const salida = document.getElementById("cq-resultado");
  const SITE = window.EUPORIA || {};

  const LIMITE_CM = 30;                                   // un número mayor se entiende como centímetros
  const EXTERIOR = /terraza|balc[oó]n|patio|jard[ií]n|porche|galer[ií]a/i;   // se suman aparte
  const SUGERIDAS = ["Salón", "Comedor", "Cocina", "Dormitorio 1", "Dormitorio 2", "Dormitorio 3", "Baño", "Aseo",
    "Recibidor", "Pasillo", "Despacho", "Lavadero", "Terraza", "Balcón", "Trastero"];
  const INICIALES = ["Salón", "Cocina", "Dormitorio 1", "Baño"];

  /* ---------- Cálculo (sin DOM) ---------- */
  function medida(v) {
    const n = parseFloat(String(v == null ? "" : v).replace(/\s/g, "").replace(",", "."));
    if (!isFinite(n) || n <= 0) return 0;
    return Math.round((n > LIMITE_CM ? n / 100 : n) * 100) / 100;
  }
  // filas = [{ nombre, largo, ancho }] con largo y ancho ya en metros
  function calcular(filas) {
    const est = filas.filter((f) => f.largo > 0 && f.ancho > 0).map((f, i) => ({
      nombre: (f.nombre || "").trim() || "Estancia " + (i + 1), largo: f.largo, ancho: f.ancho,
      area: Math.round(f.largo * f.ancho * 100) / 100, exterior: EXTERIOR.test(f.nombre || "")
    }));
    const suma = (a) => Math.round(a.reduce((s, x) => s + x.area, 0) * 100) / 100;
    return { est, interior: suma(est.filter((x) => !x.exterior)), exterior: suma(est.filter((x) => x.exterior)), total: suma(est) };
  }

  /* ---------- Colocación (sin DOM) ----------
     Estancia colocada = { id, nombre, largo, ancho, x, y, giro }. Largo y ancho pueden venir como texto o en metros;
     x e y son la esquina superior izquierda en metros (null si no está colocada) y giro es 0 o 90. */
  const TABIQUES = [0, 0.05, 0.10, 0.15], TABIQUE = 0.10; // separación entre estancias, en metros
  const PASO = 0.05;                                      // las posiciones se redondean a 5 cm
  const HUECO = 0.5;                                      // separación al colocar automáticamente
  const TOLERANCIA = 0.01;                                // hasta 1 cm no se considera que se pisan
  const mm = (n) => Math.round(n * 1000) / 1000 || 0;     // quita los restos de los decimales (y el -0)
  const alPaso = (n) => mm(Math.round(n / PASO) * PASO);
  const numero = (n) => typeof n === "number" && isFinite(n);
  const puesta = (e) => numero(e.x) && numero(e.y);
  // Lo que ocupa en el dibujo: w en horizontal y h en vertical, ya girada
  function ocupa(e) {
    const l = medida(e.largo), a = medida(e.ancho);
    return e.giro === 90 ? { w: a, h: l } : { w: l, h: a };
  }
  const visible = (e) => medida(e.largo) > 0 && medida(e.ancho) > 0;

  // Lo guardado → formato 2. Acepta el formato antiguo (un array) y conserva los campos que no conoce
  function migrar(guardado) {
    const g = Array.isArray(guardado) ? { estancias: guardado } : guardado && typeof guardado === "object" ? guardado : {};
    const lista = (Array.isArray(g.estancias) ? g.estancias : []).filter((e) => e && typeof e === "object");
    const usados = new Set(), ocupados = new Set(lista.map((e) => e.id));
    let n = 0;
    const nuevoId = () => { do { n++; } while (ocupados.has("e" + n) || usados.has("e" + n)); return "e" + n; };
    const txt = (v) => (v == null ? "" : String(v));
    const estancias = lista.map((e) => {
      const id = typeof e.id === "string" && e.id && !usados.has(e.id) ? e.id : nuevoId();
      usados.add(id);
      const p = puesta(e);
      return Object.assign({}, e, { id, nombre: txt(e.nombre), largo: txt(e.largo), ancho: txt(e.ancho),
        x: p ? e.x : null, y: p ? e.y : null, giro: e.giro === 90 ? 90 : 0 });
    });
    return Object.assign({}, g, { v: Math.max(2, numero(g.v) ? g.v : 2), tabique: TABIQUES.includes(g.tabique) ? g.tabique : TABIQUE,
      vista: g.vista === "colocar" ? "colocar" : "estancias", estancias });
  }

  // Da posición a las que no la tienen: en filas si no hay ninguna colocada; si las hay, a su derecha
  function colocarInicial(estancias) {
    const fijas = estancias.filter((e) => visible(e) && puesta(e));
    const alPasoArriba = (n) => mm(Math.ceil(n / PASO - 1e-6) * PASO);
    const derecha = fijas.length > 0;
    const anchoFila = Math.max(9, ...estancias.filter(visible).map((e) => ocupa(e).w));
    let x = derecha ? alPasoArriba(Math.max(...fijas.map((e) => e.x + ocupa(e).w)) + HUECO) : 0;
    let y = derecha ? alPaso(Math.min(...fijas.map((e) => e.y))) : 0, alto = 0;
    return estancias.map((e) => {
      if (!visible(e) || puesta(e)) return Object.assign({}, e);
      const o = ocupa(e);
      if (!derecha && x > 0 && x + o.w > anchoFila) { x = 0; y = alPasoArriba(y + alto + HUECO); alto = 0; }
      const r = Object.assign({}, e, { x, y });
      alto = Math.max(alto, o.h);
      x = alPasoArriba(x + o.w + HUECO);
      return r;
    });
  }

  // Posición final de una estancia que se arrastra. En cada eje gana la pared más cercana dentro del umbral (en metros);
  // si no hay ninguna, se redondea a 5 cm. guias = [{ eje, pos, desde, hasta }]: la línea donde encaja
  function encajar(movida, otras, opciones) {
    const { tabique = TABIQUE, umbral = 0.2 } = opciones || {};
    const m = ocupa(movida), cerca = tabique + umbral;
    const eje = (p, tam, q, tamQ, lados) => {             // p: posición en este eje; q: posición en el otro
      let mejor = null;
      const probar = (pos, pared, o) => {
        const d = Math.abs(pos - p);
        if (d <= umbral + 1e-9 && (!mejor || d < mejor.d - 1e-9)) mejor = { d, pos: mm(pos), pared: mm(pared), o };
      };
      const cajas = otras.filter((o) => visible(o) && puesta(o)).map(lados);
      // Paredes enfrentadas: solo si las dos estancias están una frente a otra. Van primero: ganan los empates
      cajas.filter((o) => q < o.q + o.tamQ + cerca && o.q < q + tamQ + cerca).forEach((o) => {
        probar(o.p + o.tam + tabique, o.p + o.tam + tabique, o);
        probar(o.p - tabique - tam, o.p - tabique, o);
      });
      cajas.forEach((o) => {                              // paredes del mismo lado: alineadas
        probar(o.p, o.p, o);
        probar(o.p + o.tam - tam, o.p + o.tam, o);
      });
      return mejor;
    };
    const enX = eje(movida.x, m.w, movida.y, m.h, (o) => { const t = ocupa(o); return { p: o.x, tam: t.w, q: o.y, tamQ: t.h }; });
    const enY = eje(movida.y, m.h, movida.x, m.w, (o) => { const t = ocupa(o); return { p: o.y, tam: t.h, q: o.x, tamQ: t.w }; });
    const x = enX ? enX.pos : alPaso(movida.x), y = enY ? enY.pos : alPaso(movida.y), guias = [];
    const guia = (nombre, g, q, tamQ) => guias.push({ eje: nombre, pos: g.pared,
      desde: mm(Math.min(q, g.o.q)), hasta: mm(Math.max(q + tamQ, g.o.q + g.o.tamQ)) });
    if (enX) guia("x", enX, y, m.h);
    if (enY) guia("y", enY, x, m.w);
    return { x, y, guias };
  }

  // Parejas que se pisan: [{ a, b, ancho, alto, metros }], con a y b = id de cada una y metros = el lado corto de la zona común
  function solapes(estancias) {
    const l = estancias.filter((e) => visible(e) && puesta(e)), r = [];
    l.forEach((a, i) => l.slice(i + 1).forEach((b) => {
      const p = ocupa(a), q = ocupa(b);
      const ancho = mm(Math.min(a.x + p.w, b.x + q.w) - Math.max(a.x, b.x));
      const alto = mm(Math.min(a.y + p.h, b.y + q.h) - Math.max(a.y, b.y));
      if (ancho > TOLERANCIA && alto > TOLERANCIA) r.push({ a: a.id, b: b.id, ancho, alto, metros: Math.min(ancho, alto) });
    }));
    return r;
  }

  // Gira 90° sobre el centro y vuelve a la cuadrícula de 5 cm. Los empates se redondean al revés a la vuelta,
  // para que girar dos veces deje la estancia donde estaba
  function girar(e) {
    const o = ocupa(e), giro = e.giro === 90 ? 0 : 90, sesgo = giro === 90 ? 1e-6 : -1e-6;
    const r = Object.assign({}, e, { giro });
    if (!puesta(e)) return r;
    const aj = (n) => mm(Math.round(n / PASO + sesgo) * PASO);
    r.x = aj(e.x + (o.w - o.h) / 2);
    r.y = aj(e.y + (o.h - o.w) / 2);
    return r;
  }
  window.EuporiaCroquis = { calcular, medida, migrar, colocarInicial, encajar, solapes, girar };
  if (!form || !salida) return;

  /* ---------- Utilidades ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dec = (n) => n.toFixed(2).replace(".", ",");
  const m2 = (n) => dec(n) + " m²";
  const CLAVE = "euporia_croquis";
  const store = {
    get() { try { return JSON.parse(localStorage.getItem(CLAVE) || "null"); } catch (e) { return null; } },
    set(v) { try { localStorage.setItem(CLAVE, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } },
    del() { try { localStorage.removeItem(CLAVE); } catch (e) { /* sin almacenamiento */ } }
  };

  /* ---------- Formulario ---------- */
  let serie = 0;
  function fila(d) {
    const i = ++serie, f = d || {};
    return `<fieldset class="cq-fila" data-fila>
      <legend class="sr-only">Estancia</legend>
      <label class="campo cq-nombre"><span>Estancia</span><input type="text" name="nombre" list="cq-sugeridas" autocomplete="off" value="${esc(f.nombre || "")}" placeholder="Salón" id="cq-n-${i}"></label>
      <label class="campo"><span>Largo <small>(m)</small></span><input type="text" inputmode="decimal" name="largo" autocomplete="off" value="${esc(f.largo || "")}" placeholder="4,20"></label>
      <label class="campo"><span>Ancho <small>(m)</small></span><input type="text" inputmode="decimal" name="ancho" autocomplete="off" value="${esc(f.ancho || "")}" placeholder="3,10"></label>
      <button class="cq-quitar" type="button" data-quitar aria-label="Quitar esta estancia" title="Quitar">×</button>
    </fieldset>`;
  }
  function montar(guardadas) {
    const filas = guardadas && guardadas.length ? guardadas : INICIALES.map((n) => ({ nombre: n }));
    form.innerHTML = `
      <h2>Tus estancias</h2>
      <p>Mide cada estancia de pared a pared y escribe su largo y su ancho en metros (por ejemplo, 3,45). Si te resulta más cómodo, escríbelo en centímetros (345).</p>
      <p class="vc-guardado">Las medidas se guardan solo en este dispositivo. No se envían a ningún sitio.</p>
      <datalist id="cq-sugeridas">${SUGERIDAS.map((s) => `<option value="${esc(s)}">`).join("")}</datalist>
      <div data-filas>${filas.map(fila).join("")}</div>
      <div class="cq-fin">
        <button class="btn ghost" type="button" data-anadir>Añadir estancia</button>
        <button class="btn" type="submit">Ver el croquis</button>
        <button class="link cq-enlace" type="button" data-borrar>Borrar medidas y empezar otro croquis</button>
      </div>`;
  }
  function leer() {
    return Array.from(form.querySelectorAll("[data-fila]")).map((el) => ({
      nombre: el.querySelector('[name="nombre"]').value, largoTxt: el.querySelector('[name="largo"]').value,
      anchoTxt: el.querySelector('[name="ancho"]').value
    }));
  }

  /* ---------- Dibujo: cada estancia a la misma escala, en filas (no es la distribución real) ---------- */
  function dibujo(est) {
    const maxL = Math.max.apply(null, est.map((e) => e.largo));
    const ANCHO = Math.max(9, maxL + 1);          // ancho del lienzo en metros
    const fs = ANCHO * 0.044, hueco = ANCHO * 0.04, pie = fs * 3.4;
    let x = 0, y = fs, altoFila = 0, piezas = "";
    est.forEach((e) => {
      const caja = Math.max(e.largo, fs * 10.5);     // sitio mínimo para que quepa el texto
      if (x > 0 && x + caja > ANCHO) { x = 0; y += altoFila + pie + hueco; altoFila = 0; }
      const cx = x + caja / 2;
      piezas += `<g><rect x="${(cx - e.largo / 2).toFixed(3)}" y="${y.toFixed(3)}" width="${e.largo}" height="${e.ancho}" class="cq-r${e.exterior ? " ext" : ""}"/>
        <text x="${cx.toFixed(3)}" y="${(y + e.ancho + fs * 1.3).toFixed(3)}" class="cq-tn">${esc(e.nombre)}</text>
        <text x="${cx.toFixed(3)}" y="${(y + e.ancho + fs * 2.5).toFixed(3)}" class="cq-tm">${dec(e.largo)} × ${dec(e.ancho)} m · ${m2(e.area)}</text></g>`;
      altoFila = Math.max(altoFila, e.ancho);
      x += caja + hueco;
    });
    const alto = y + altoFila + pie;
    // Barra de escala de 1 metro
    const escala = `<g class="cq-esc"><line x1="0" y1="${(alto + fs).toFixed(3)}" x2="1" y2="${(alto + fs).toFixed(3)}"/><text x="1.2" y="${(alto + fs * 1.35).toFixed(3)}" class="cq-tm" style="text-anchor:start">1 metro</text></g>`;
    return `<svg class="cq-svg" viewBox="${-fs} 0 ${(ANCHO + fs * 2).toFixed(3)} ${(alto + fs * 2.4).toFixed(3)}" role="img" aria-label="Croquis: cada estancia dibujada a la misma escala" style="font-size:${fs.toFixed(3)}px">${piezas}${escala}</svg>`;
  }
  const tabla = (c) => `<table class="calc-tabla cq-tabla"><thead><tr><th>Estancia</th><th>Largo</th><th>Ancho</th><th>Superficie</th></tr></thead><tbody>${
    c.est.map((e) => `<tr><th>${esc(e.nombre)}${e.exterior ? " <small>(exterior)</small>" : ""}</th><td>${dec(e.largo)} m</td><td>${dec(e.ancho)} m</td><td>${m2(e.area)}</td></tr>`).join("")}
    ${c.exterior ? `<tr><th>Interior</th><td></td><td></td><td>${m2(c.interior)}</td></tr><tr><th>Exterior</th><td></td><td></td><td>${m2(c.exterior)}</td></tr>` : ""}
    <tr class="cq-total"><th>Total medido</th><td></td><td></td><td>${m2(c.total)}</td></tr></tbody></table>`;
  const AVISO = "Es un croquis de medidas, no un plano: cada estancia está dibujada a la misma escala, pero no en su sitio, y no aparecen puertas, ventanas ni tabiques. La suma es la superficie que has medido: no coincide con los metros construidos de la escritura o del Catastro, que incluyen muros y, a veces, zonas comunes.";

  /* ---------- Resultado ---------- */
  let ultimo = null, completada = false;
  function pintar() {
    const crudo = leer();
    store.set(crudo.map((f) => ({ nombre: f.nombre, largo: f.largoTxt, ancho: f.anchoTxt })));
    const c = calcular(crudo.map((f) => ({ nombre: f.nombre, largo: medida(f.largoTxt), ancho: medida(f.anchoTxt) })));
    const acciones = document.getElementById("cq-acciones");
    if (!c.est.length) {
      salida.innerHTML = '<div class="calc-vacio"><p>Escribe el largo y el ancho de una estancia para ver su dibujo y su superficie.</p></div>';
      if (acciones) acciones.hidden = true;
      ultimo = null;
      return;
    }
    ultimo = c;
    salida.innerHTML = `
      <div class="calc-hero">
        <p class="calc-lbl">Superficie medida · ${c.est.length} ${c.est.length === 1 ? "estancia" : "estancias"}</p>
        <p class="calc-big">${dec(c.total)} <small>m²</small></p>
        ${c.exterior ? `<p class="calc-sub">${m2(c.interior)} de interior y ${m2(c.exterior)} de exterior (terrazas, balcones, patios).</p>` : ""}
      </div>
      <div class="cq-lienzo">${dibujo(c.est)}</div>
      <div class="calc-tabla-marco">${tabla(c)}</div>
      <div class="calc-claves"><p class="calc-nota">${AVISO}</p></div>`;
    if (acciones) acciones.hidden = false;
    if (!completada && c.est.length >= 3 && window.EuporiaMedir) {
      completada = true; window.EuporiaMedir("herramienta_completada", { herramienta: "croquis" });
    }
  }

  const texto = (c) => ["*Croquis de mi casa*", "Hecho con la herramienta de Euporia",
    c.est.map((e) => `- ${e.nombre}: ${dec(e.largo)} × ${dec(e.ancho)} m = ${m2(e.area)}`).join("\n"),
    (c.exterior ? `Interior: ${m2(c.interior)}\nExterior: ${m2(c.exterior)}\n` : "") + `*Total medido: ${m2(c.total)}*`,
    "Es un croquis de medidas, no un plano."].join("\n\n");

  function hoja(c) {
    const fecha = new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
    return `<header class="cq-h-cab"><p class="cq-h-marca">Euporia</p><h2>Croquis de la vivienda por estancias</h2><p>${esc(fecha)} · ${c.est.length} ${c.est.length === 1 ? "estancia" : "estancias"} · ${m2(c.total)} medidos</p></header>
      ${dibujo(c.est)}
      ${tabla(c)}
      <p class="cq-h-nota">${AVISO}</p>
      <p class="cq-h-nota">Hecho con la herramienta de croquis de Euporia: ${esc(location.origin + location.pathname)}</p>`;
  }

  montar(store.get());
  form.addEventListener("input", pintar);
  form.addEventListener("submit", (e) => { e.preventDefault(); pintar(); salida.focus(); salida.scrollIntoView({ behavior: "smooth", block: "start" }); });
  form.addEventListener("click", (e) => {
    const filas = form.querySelector("[data-filas]");
    if (e.target.closest("[data-anadir]")) {
      filas.insertAdjacentHTML("beforeend", fila());
      filas.lastElementChild.querySelector("input").focus();
    } else if (e.target.closest("[data-quitar]")) {
      e.target.closest("[data-fila]").remove();
      if (!filas.children.length) filas.insertAdjacentHTML("beforeend", fila());
      pintar();
    } else if (e.target.closest("[data-borrar]")) {
      if (!window.confirm("¿Borrar todas las medidas de este dispositivo?")) return;
      store.del(); montar(null); pintar();
    }
  });

  // Impresión: la hoja del croquis es hija directa de <body> y, al imprimir, es lo único que sale
  const papel = document.createElement("div");
  papel.id = "cq-hoja";
  document.body.appendChild(papel);
  const preparar = () => { if (ultimo) { papel.innerHTML = hoja(ultimo); document.documentElement.classList.add("cq-imprimir"); } };
  window.addEventListener("beforeprint", preparar);
  window.addEventListener("afterprint", () => document.documentElement.classList.remove("cq-imprimir"));

  const acciones = document.getElementById("cq-acciones");
  if (acciones) {
    const eu = acciones.querySelector("[data-euporia]");
    if (eu) eu.hidden = !SITE.whatsapp;
    acciones.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || !ultimo) return;
      const t = texto(ultimo);
      if (b.hasAttribute("data-imprimir")) { preparar(); window.print(); }
      if (b.hasAttribute("data-compartir")) window.open("https://wa.me/?text=" + encodeURIComponent(t), "_blank", "noopener");
      if (b.hasAttribute("data-euporia") && SITE.whatsapp) {
        window.open(`https://wa.me/${SITE.whatsapp}?text=` + encodeURIComponent("Hola, he hecho el croquis de mi casa con la herramienta de Euporia y necesito un plano a escala:\n\n" + t), "_blank", "noopener");
      }
    });
  }
  pintar();
})();
// FIN DE ARCHIVO · croquis.js
