/* =====================================================================
   Euporia · «Croquis de tu casa por estancias»
   La persona escribe cada estancia con su largo y su ancho. La herramienta
   dibuja cada una a la misma escala (un rectángulo con sus medidas), calcula
   la superficie de cada estancia y la suma, y prepara una hoja para imprimir.
   El dibujo tiene dos vistas: «Por estancias» (cada una suelta, en filas) y
   «Colocar en su sitio» (la persona las arrastra, las gira y ve la
   distribución aproximada; las paredes encajan solas y avisa si se pisan).
   NO es un plano: no dibuja puertas, ventanas ni el grosor real de los muros
   (el tabique es solo la separación que se deja al encajar). Para eso está
   el paso «Pedir un plano a escala».
   Las medidas y las posiciones se guardan solo en el navegador (localStorage,
   clave euporia_croquis) y no se envían. Los botones de WhatsApp abren el texto
   escrito y la persona decide si lo manda.
   Formato guardado: { v: 2, tabique, vista, estancias: [{ id, nombre, largo,
   ancho, x, y, giro }] }. Largo y ancho, como se escribieron. x e y valen null
   hasta que la persona mueve o gira alguna estancia: la colocación automática
   no se guarda. Los campos que no se conocen se conservan; para añadir datos,
   basta con sumarlos a la estancia y tratarlos en migrar().
   Si cambias cómo se calcula o se coloca (LIMITE_CM, EXTERIOR, TABIQUES), revisa
   el texto y las preguntas frecuentes de contenido/documentos-planos-croquis.html.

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
  let estado = migrar(store.get());
  let serie = 0;
  // Identificador que no use ninguna estancia, ni siquiera las quitadas en esta visita
  const usados = new Set(estado.estancias.map((e) => e.id));
  function idNuevo() {
    let n = 1;
    while (usados.has("e" + n)) n++;
    usados.add("e" + n);
    return "e" + n;
  }
  function fila(d) {
    const i = ++serie, f = d || {};
    return `<fieldset class="cq-fila" data-fila data-id="${esc(f.id || idNuevo())}">
      <legend class="sr-only">Estancia</legend>
      <label class="campo cq-nombre"><span>Estancia</span><input type="text" name="nombre" list="cq-sugeridas" autocomplete="off" value="${esc(f.nombre || "")}" placeholder="Salón" id="cq-n-${i}"></label>
      <label class="campo"><span>Largo <small>(m)</small></span><input type="text" inputmode="decimal" name="largo" autocomplete="off" value="${esc(f.largo || "")}" placeholder="4,20"></label>
      <label class="campo"><span>Ancho <small>(m)</small></span><input type="text" inputmode="decimal" name="ancho" autocomplete="off" value="${esc(f.ancho || "")}" placeholder="3,10"></label>
      <button class="cq-quitar" type="button" data-quitar aria-label="Quitar esta estancia" title="Quitar">×</button>
    </fieldset>`;
  }
  function montar() {
    const filas = estado.estancias.length ? estado.estancias : INICIALES.map((n) => ({ nombre: n }));
    form.innerHTML = `
      <h2>Tus estancias</h2>
      <p>Mide cada estancia de pared a pared y escribe su largo y su ancho en metros (por ejemplo, 3,45). Si te resulta más cómodo, escríbelo en centímetros (345).</p>
      <p class="vc-guardado">Las medidas se guardan solo en este dispositivo. No se envían a ningún sitio.</p>
      <datalist id="cq-sugeridas">${SUGERIDAS.map((s) => `<option value="${esc(s)}">`).join("")}</datalist>
      <div data-filas>${filas.map((f) => fila(f)).join("")}</div>
      <div class="cq-fin">
        <button class="btn ghost" type="button" data-anadir>Añadir estancia</button>
        <button class="btn" type="submit">Ver el croquis</button>
        <button class="link cq-enlace" type="button" data-borrar>Borrar medidas y empezar otro croquis</button>
      </div>`;
  }
  // Las filas mandan en el nombre y las medidas; la posición sigue a cada estancia por su identificador
  function leer() {
    const antes = new Map(estado.estancias.map((e) => [e.id, e]));
    return Array.from(form.querySelectorAll("[data-fila]")).map((el) => {
      const v = (n) => el.querySelector(`[name="${n}"]`).value, id = el.dataset.id;
      return Object.assign({ id, x: null, y: null, giro: 0 }, antes.get(id), { nombre: v("nombre"), largo: v("largo"), ancho: v("ancho") });
    });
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
  const AVISO_COLOCADO = "Es un croquis de medidas, no un plano: la distribución es aproximada, según has colocado las estancias, y no aparecen puertas, ventanas ni el grosor real de los muros. La suma es la superficie que has medido: no coincide con los metros construidos de la escritura o del Catastro, que incluyen muros y, a veces, zonas comunes.";

  /* ---------- Dibujo colocado: piezas comunes del editor y de la hoja impresa ----------
     Pieza = estancia calculada (nombre, largo, ancho, area, exterior) + { id, n, x, y, giro }, siempre con posición.
     n es su número en la lista, para la leyenda. «escala» son los píxeles que mide un metro. */
  const MARGEN = 2;                                       // metros libres alrededor de lo colocado
  const medidas = (e) => dec(e.largo) + " × " + dec(e.ancho);
  function limites(piezas) {
    const x = Math.min(...piezas.map((e) => e.x)), y = Math.min(...piezas.map((e) => e.y));
    return { x, y, w: Math.max(...piezas.map((e) => e.x + ocupa(e).w)) - x, h: Math.max(...piezas.map((e) => e.y + ocupa(e).h)) - y };
  }
  const regla = document.createElement("canvas").getContext("2d");
  function anchoTexto(t, px, peso) {
    if (!regla) return t.length * px * 0.55;
    regla.font = `${peso} 100px ${getComputedStyle(document.body).fontFamily}`;
    return regla.measureText(t).width * px / 100;
  }
  // Nombre y medidas si caben (de 15 a 11 px en pantalla); si no, el número de la estancia, que va a la leyenda
  function rotulo(e, escala) {
    const o = ocupa(e), w = o.w * escala - 10, h = o.h * escala - 6;
    const ancho100 = Math.max(anchoTexto(e.nombre, 100, 500), anchoTexto(medidas(e), 100, 400));
    const px = Math.min(15, Math.floor(Math.min(w * 100 / ancho100, h / 2.5))), cabe = px >= 11;
    const t = cabe ? `<text y="${-px * 0.25}" font-size="${px}" class="cq-tn">${esc(e.nombre)}</text><text y="${px}" font-size="${px}" class="cq-tl">${medidas(e)}</text>`
      : `<text y="4.5" font-size="13" class="cq-tn">${e.n}</text>`;
    return { cabe, svg: `<g transform="translate(${mm(e.x + o.w / 2)} ${mm(e.y + o.h / 2)}) scale(${1 / escala})">${t}</g>` };
  }
  const barraEscala = (x, y, escala) => `<g class="cq-metro" transform="translate(${x} ${y}) scale(${1 / escala})"><path d="M0 -4V4M0 0H${escala}M${escala} -4V4"/><text x="${escala + 8}" y="4" font-size="12">1 metro</text></g>`;
  const leyenda = (piezas) => piezas.map((e) => `<li><b>${e.n}</b> ${esc(e.nombre)} · ${medidas(e)}</li>`).join("");

  // Para la hoja impresa: sin cuadrícula ni selección
  function dibujoColocado(piezas) {
    const l = limites(piezas), borde = 0.2, escala = Math.min(680 / (l.w + borde * 2), 500 / (l.h + borde * 2), 110);
    const pie = 30 / escala, sinSitio = [];
    const dentro = piezas.map((e) => {
      const o = ocupa(e), r = rotulo(e, escala);
      if (!r.cabe) sinSitio.push(e);
      return `<rect x="${e.x}" y="${e.y}" width="${o.w}" height="${o.h}" class="cq-p${e.exterior ? " ext" : ""}"/>${r.svg}`;
    }).join("");
    const w = Math.max(l.w + borde * 2, 1 + 80 / escala), h = l.h + borde * 2 + pie;
    return `<svg class="cq-mapa" viewBox="${mm(l.x - borde)} ${mm(l.y - borde)} ${mm(w)} ${mm(h)}" style="width:${Math.round(w * escala)}px" role="img" aria-label="Croquis con las estancias colocadas">${dentro}${
      barraEscala(l.x, mm(l.y + l.h + borde + pie / 2), escala)}</svg>${sinSitio.length ? `<ul class="cq-leyenda">${leyenda(sinSitio)}</ul>` : ""}`;
  }

  /* ---------- Resultado: se monta una vez y después solo se actualizan sus partes ---------- */
  salida.innerHTML = `
    <div class="calc-vacio" data-vacio><p>Escribe el largo y el ancho de una estancia para ver su dibujo y su superficie.</p></div>
    <div data-lleno hidden>
      <div class="calc-hero" data-total aria-live="polite"></div>
      <fieldset class="cq-vistas"><legend class="sr-only">Cómo ver el dibujo</legend>
        <label><input type="radio" name="cq-vista" value="estancias"><span>Por estancias</span></label>
        <label><input type="radio" name="cq-vista" value="colocar"><span>Colocar en su sitio</span></label>
      </fieldset>
      <div class="cq-lienzo" data-sueltas></div>
      <div data-hueco><div class="cq-editor" data-editor hidden>
        <div class="cq-cab"><p>Coloca las estancias</p><button class="btn" type="button" data-listo>Listo</button></div>
        <div class="cq-barra"><p data-elegida></p>
          <div data-botones hidden><button class="btn ghost" type="button" data-girar>Girar</button><button class="btn ghost" type="button" data-medidas>Cambiar medidas</button></div></div>
        <div class="cq-plano" data-plano><svg class="cq-mapa" role="application" aria-label="Distribución de la vivienda. Pasa de una estancia a otra con el tabulador">
          <defs><pattern id="cq-rayas" patternUnits="userSpaceOnUse" width="8" height="8"><path d="M-2 2L2 -2M0 8L8 0M6 10L10 6"/></pattern></defs>
          <path class="cq-c05"/><path class="cq-c1"/><g data-piezas></g><g data-guias></g><g data-escala></g></svg></div>
        <div class="cq-zoom"><button class="btn ghost" type="button" data-zoom="0.8" aria-label="Alejar">−</button><button class="btn ghost" type="button" data-zoom="1.25" aria-label="Acercar">+</button><button class="btn ghost" type="button" data-ajustar>Ajustar</button><button class="btn ghost" type="button" data-ampliar>Ampliar</button></div>
        <ul class="cq-leyenda" data-leyenda hidden></ul>
        <div class="cq-solapes" data-solapes aria-live="polite"></div>
        <div class="cq-ajustes">
          <label class="campo"><span>Separación entre estancias (tabique)</span><select data-tabique>${
            TABIQUES.map((t) => `<option value="${t}">${Math.round(t * 100)} cm</option>`).join("")}</select><small>Puedes medir el grosor del tabique en el marco de una puerta.</small></label>
          <button class="link cq-enlace" type="button" data-ordenar>Volver a ordenar</button>
        </div>
      </div></div>
      <div class="calc-tabla-marco" data-tabla></div>
      <div class="calc-claves"><p class="calc-nota" data-aviso></p></div>
    </div>`;
  const $ = (n) => salida.querySelector(`[data-${n}]`);
  const escrito = new WeakMap();                          // si no cambia, no se reescribe: el lector de pantalla no lo repite
  const poner = (el, html) => { if (escrito.get(el) !== html) { escrito.set(el, html); el.innerHTML = html; } };

  let ultimo = null, completada = false;
  let piezas = [];                                        // lo que se dibuja en el editor
  // «Colocado» es que la persona ha movido o girado algo; la colocación automática no cuenta y no se guarda
  const colocado = () => estado.estancias.some((e) => e.x !== null);
  const guardar = () => store.set(estado);

  function pintar() {
    estado.estancias = leer();
    const c = calcular(estado.estancias.map((f) => ({ nombre: f.nombre, largo: medida(f.largo), ancho: medida(f.ancho) })));
    const puestas = colocarInicial(estado.estancias);
    if (colocado()) estado.estancias = puestas;
    guardar();
    // calcular() deja fuera las mismas estancias que visible() y en el mismo orden
    piezas = puestas.filter(visible).map((e, i) => Object.assign({}, c.est[i], { id: e.id, n: i + 1, x: e.x, y: e.y, giro: e.giro }));
    if (piezas.some((e) => !nodos.has(e.id))) cam.auto = true; // una estancia nueva tiene que verse
    const acciones = document.getElementById("cq-acciones"), hay = c.est.length > 0;
    $("vacio").hidden = hay;
    $("lleno").hidden = !hay;
    if (acciones) acciones.hidden = !hay;
    ultimo = hay ? c : null;
    if (!hay) return;
    poner($("total"), `<p class="calc-lbl">Superficie medida · ${c.est.length} ${c.est.length === 1 ? "estancia" : "estancias"}</p>
        <p class="calc-big">${dec(c.total)} <small>m²</small></p>
        ${c.exterior ? `<p class="calc-sub">${m2(c.interior)} de interior y ${m2(c.exterior)} de exterior (terrazas, balcones, patios).</p>` : ""}`);
    poner($("sueltas"), dibujo(c.est));
    poner($("tabla"), tabla(c));
    verVista();
    if (!completada && c.est.length >= 3 && window.EuporiaMedir) {
      completada = true; window.EuporiaMedir("herramienta_completada", { herramienta: "croquis" });
    }
  }
  function verVista() {
    const colocar = estado.vista === "colocar";
    salida.querySelectorAll('[name="cq-vista"]').forEach((r) => { r.checked = r.value === estado.vista; });
    $("sueltas").hidden = colocar;
    $("editor").hidden = !colocar;
    $("aviso").textContent = colocar ? AVISO_COLOCADO : AVISO;
    $("tabique").value = String(estado.tabique);
    if (colocar) { medirPlano(); if (cam.auto) ajustar(); pintarEditor(); }
  }

  /* ---------- Editor «Colocar en su sitio» ---------- */
  const editor = $("editor"), plano = $("plano"), svg = plano.querySelector("svg"), capa = $("piezas");
  const UMBRAL = 12, ARRASTRE = 4;                        // en píxeles: encaje y mínimo para empezar a arrastrar
  // Cámara: x e y, esquina del lienzo en metros; e, píxeles por metro. auto: nadie ha tocado el zoom ni lo ha desplazado
  const cam = { x: 0, y: 0, e: 40, w: 0, h: 0, auto: true };
  const nodos = new Map();                                // id → <g>. Se reutilizan para no perder el foco
  let elegida = null, gesto = null, ampliado = false;
  const pieza = (id) => piezas.find((e) => e.id === id);

  function medirPlano() {
    const w = plano.clientWidth, h = plano.clientHeight;
    if (!w || !h || (w === cam.w && h === cam.h)) return false;
    cam.x += (cam.w - w) / 2 / cam.e; cam.y += (cam.h - h) / 2 / cam.e;   // el centro no se mueve
    cam.w = w; cam.h = h;
    return true;
  }
  function ajustar() {
    if (!piezas.length || !cam.w) return;
    const l = limites(piezas);
    cam.auto = true;
    cam.e = Math.min(cam.w / (l.w + MARGEN * 2), cam.h / (l.h + MARGEN * 2), 110);
    cam.x = l.x + l.w / 2 - cam.w / cam.e / 2;
    cam.y = l.y + l.h / 2 - cam.h / cam.e / 2;
  }
  // El lienzo no se puede alejar tanto de lo colocado que se pierda de vista
  function sujetar() {
    const l = limites(piezas), w = cam.w / cam.e, h = cam.h / cam.e;
    cam.x = Math.min(Math.max(cam.x, l.x - w + 0.5), l.x + l.w - 0.5);
    cam.y = Math.min(Math.max(cam.y, l.y - h + 0.5), l.y + l.h - 0.5);
  }
  function acercar(f) {
    const e = Math.min(Math.max(cam.e * f, 8), 220);
    cam.x += (cam.w / cam.e - cam.w / e) / 2; cam.y += (cam.h / cam.e - cam.h / e) / 2;
    cam.e = e; cam.auto = false;
    sujetar(); pintarEditor();
  }
  // Después de mover: con el zoom automático, siempre quedan 2 m libres; con el zoom de la persona, que la estancia no se pierda
  function reajustar(id) {
    const w = cam.w / cam.e, h = cam.h / cam.e;
    if (cam.auto) {
      const l = limites(piezas), m = MARGEN - 0.01;
      if (l.x - cam.x < m || l.y - cam.y < m || cam.x + w - l.x - l.w < m || cam.y + h - l.y - l.h < m) ajustar();
      return;
    }
    const e = pieza(id), o = ocupa(e), m = 20 / cam.e;
    if (o.w + m * 2 <= w) cam.x = Math.min(Math.max(cam.x, e.x + o.w + m - w), e.x - m);
    if (o.h + m * 2 <= h) cam.y = Math.min(Math.max(cam.y, e.y + o.h + m - h), e.y - m);
    sujetar();
  }

  const ARTICULO = { la: /^(cocina|terraza|habitaci[oó]n|galer[ií]a|despensa|entrada|lavander[ií]a|sala|buhardilla|bodega)(?= |$)/i,
    el: /^(sal[oó]n|comedor|dormitorio|ba[nñ]o|aseo|recibidor|pasillo|despacho|lavadero|balc[oó]n|trastero|patio|porche|jard[ií]n|vestidor|estudio|garaje|distribuidor|cuarto)(?= |$)/i };
  function conArticulo(n) {
    const a = Object.keys(ARTICULO).find((k) => ARTICULO[k].test(n));
    return a ? a + " " + n.charAt(0).toLowerCase() + n.slice(1) : "«" + n + "»";
  }
  function avisoSolapes(l) {
    if (!l.length) return "";
    const frases = l.slice(0, 3).map((s) => {
      const t = `${conArticulo(pieza(s.a).nombre)} y ${conArticulo(pieza(s.b).nombre)} se pisan ${dec(s.metros)} m.`;
      return t.charAt(0).toUpperCase() + t.slice(1);
    });
    const mas = l.length - 3;
    if (mas > 0) frases.push(mas === 1 ? "Y hay otra pareja que se pisa." : `Y hay otras ${mas} parejas que se pisan.`);
    return `<p>${esc(frases.join(" "))} Puede ser la posición o una medida: revísala.</p>`;
  }

  function cuadricula(paso, soloMedios) {
    let d = "";
    const x2 = cam.x + cam.w / cam.e, y2 = cam.y + cam.h / cam.e;
    for (let i = Math.ceil(cam.x / paso); i * paso <= x2; i++) if (!soloMedios || i % 2) d += `M${i * paso} ${cam.y}V${y2}`;
    for (let i = Math.ceil(cam.y / paso); i * paso <= y2; i++) if (!soloMedios || i % 2) d += `M${cam.x} ${i * paso}H${x2}`;
    return d;
  }
  function pintarEditor() {
    if (!cam.w || !piezas.length) return;
    const pisan = solapes(piezas), marcadas = new Set(pisan.flatMap((s) => [s.a, s.b])), sinSitio = [];
    if (elegida && !pieza(elegida)) elegida = null;
    svg.setAttribute("viewBox", `${cam.x} ${cam.y} ${cam.w / cam.e} ${cam.h / cam.e}`);
    svg.querySelector(".cq-c05").setAttribute("d", cuadricula(0.5, true));
    svg.querySelector(".cq-c1").setAttribute("d", cuadricula(1));
    svg.querySelector("pattern").setAttribute("patternTransform", `scale(${1 / cam.e})`);
    nodos.forEach((g, id) => { if (!pieza(id)) { g.remove(); nodos.delete(id); } });
    piezas.forEach((e, i) => {
      let g = nodos.get(e.id);
      if (!g) {
        g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("tabindex", "0");
        g.setAttribute("role", "button");
        g.dataset.id = e.id;
        g.innerHTML = '<rect/><rect class="cq-raya"/><g></g>';
        nodos.set(e.id, g);
      }
      if (capa.children[i] !== g) capa.insertBefore(g, capa.children[i] || null);
      const o = ocupa(e), r = rotulo(e, cam.e);
      if (!r.cabe) sinSitio.push(e);
      g.querySelectorAll("rect").forEach((q) => Object.entries({ x: e.x, y: e.y, width: o.w, height: o.h }).forEach(([k, v]) => q.setAttribute(k, v)));
      g.firstChild.setAttribute("class", "cq-p" + (e.exterior ? " ext" : ""));
      g.setAttribute("class", "cq-pieza" + (e.id === elegida ? " sel" : "") + (marcadas.has(e.id) ? " pisa" : "") + (gesto && gesto.movido && gesto.id === e.id ? " mueve" : ""));
      g.setAttribute("aria-pressed", String(e.id === elegida));
      g.setAttribute("aria-label", `${e.nombre}, ${dec(e.largo)} por ${dec(e.ancho)} metros. Muévela con las flechas y gírala con la R`);
      g.lastChild.innerHTML = r.svg;
    });
    $("guias").innerHTML = (gesto ? gesto.guias : []).map((g) => {
      const a = g.desde - 0.4, b = g.hasta + 0.4;
      return `<path class="cq-guia" d="${g.eje === "x" ? `M${g.pos} ${a}V${b}` : `M${a} ${g.pos}H${b}`}"/>`;
    }).join("");
    $("escala").innerHTML = barraEscala(cam.x + 12 / cam.e, cam.y + (cam.h - 14) / cam.e, cam.e);
    poner($("leyenda"), leyenda(sinSitio));
    $("leyenda").hidden = !sinSitio.length;
    if (!gesto) poner($("solapes"), avisoSolapes(pisan)); // mientras se arrastra, solo el rayado
    const s = elegida && pieza(elegida);
    $("elegida").textContent = s ? `${s.nombre} · ${medidas(s)} m` : "Arrastra cada estancia a su sitio. Tócala para girarla o cambiar sus medidas.";
    $("elegida").classList.toggle("cq-una", !!s);
    $("botones").hidden = !s;
  }

  // Lo que la persona mueve o gira: desde aquí se guarda la posición de todas
  const movidas = new Set();
  let medidoColocar = colocado();                         // quien vuelve con su distribución hecha ya se contó
  function confirmarCambio(id, esMovimiento) {
    const por = new Map(piezas.map((e) => [e.id, e]));
    estado.estancias = estado.estancias.map((e) => { const p = por.get(e.id); return p ? Object.assign({}, e, { x: p.x, y: p.y, giro: p.giro }) : e; });
    guardar();
    reajustar(id); pintarEditor();
    if (esMovimiento) movidas.add(id);
    if (!medidoColocar && movidas.size >= 2) {
      medidoColocar = true;
      if (window.EuporiaMedir) window.EuporiaMedir("herramienta_completada", { herramienta: "croquis-colocar" });
    }
  }
  function girarPieza(id) {
    const e = pieza(id);
    if (!e || gesto) return;
    Object.assign(e, girar(e));
    confirmarCambio(id, false);
  }

  // Estancia bajo el puntero. Si hay varias, la más pequeña: así ninguna queda atrapada debajo de otra
  function bajo(ev) {
    const c = svg.getBoundingClientRect(), x = cam.x + (ev.clientX - c.left) / cam.e, y = cam.y + (ev.clientY - c.top) / cam.e;
    return piezas.filter((e) => { const o = ocupa(e); return x >= e.x && x <= e.x + o.w && y >= e.y && y <= e.y + o.h; })
      .sort((a, b) => a.area - b.area)[0] || null;
  }
  function soltarGesto(cancelar) {
    const g = gesto;
    if (!g) return;
    gesto = null;
    try { svg.releasePointerCapture(g.puntero); } catch (e) { /* ya estaba suelto */ }
    plano.classList.remove("moviendo");
    const e = g.id && pieza(g.id);
    if (e && g.movido) {
      if (cancelar) { e.x = g.x; e.y = g.y; }
      if (e.x !== g.x || e.y !== g.y) { confirmarCambio(g.id, true); return; }
    }
    if (!g.movido && !cancelar) {
      elegida = g.id;
      if (e) nodos.get(g.id).focus({ preventScroll: true });
    }
    pintarEditor();
  }
  svg.addEventListener("pointerdown", (ev) => {
    if (gesto || !ev.isPrimary || ev.button !== 0) return;
    const e = bajo(ev);
    // En una zona vacía, el dedo mueve la página; con ratón o a pantalla completa, desplaza el lienzo
    const desplaza = !e && (ev.pointerType === "mouse" || ampliado);
    gesto = { puntero: ev.pointerId, id: e ? e.id : null, px: ev.clientX, py: ev.clientY, x: e ? e.x : cam.x, y: e ? e.y : cam.y, movido: false, guias: [], desplaza };
    if (e || desplaza) try { svg.setPointerCapture(ev.pointerId); } catch (err) { /* el puntero ya se levantó */ }
  });
  svg.addEventListener("pointermove", (ev) => {
    const g = gesto;
    if (!g || ev.pointerId !== g.puntero) return;
    const dx = ev.clientX - g.px, dy = ev.clientY - g.py;
    if (!g.movido) {
      if (Math.hypot(dx, dy) < ARRASTRE) return;
      g.movido = true;
      if (g.id) { elegida = g.id; nodos.get(g.id).focus({ preventScroll: true }); }
      if (g.id || g.desplaza) plano.classList.add("moviendo");
    }
    if (g.id) {
      const e = pieza(g.id);
      const r = encajar(Object.assign({}, e, { x: g.x + dx / cam.e, y: g.y + dy / cam.e }), piezas.filter((o) => o !== e), { tabique: estado.tabique, umbral: UMBRAL / cam.e });
      e.x = r.x; e.y = r.y; g.guias = r.guias;
    } else if (g.desplaza) {
      cam.auto = false;
      cam.x = g.x - dx / cam.e; cam.y = g.y - dy / cam.e;
      sujetar();
    } else return;
    pintarEditor();
  });
  svg.addEventListener("pointerup", (ev) => { if (gesto && ev.pointerId === gesto.puntero) soltarGesto(false); });
  ["pointercancel", "lostpointercapture"].forEach((t) => svg.addEventListener(t, (ev) => { if (gesto && ev.pointerId === gesto.puntero) soltarGesto(true); }));
  window.addEventListener("pointerup", (ev) => { if (gesto && ev.pointerId === gesto.puntero) soltarGesto(true); }); // levantado fuera del lienzo
  svg.addEventListener("mousedown", (ev) => ev.preventDefault());        // el foco lo lleva soltarGesto, a la estancia correcta
  // Refuerzo de touch-action, por si el navegador no lo aplica dentro de un SVG
  svg.addEventListener("touchstart", (ev) => { if (ev.cancelable && (ampliado || ev.target.closest(".cq-pieza"))) ev.preventDefault(); }, { passive: false });

  svg.addEventListener("focusin", (ev) => {
    const g = ev.target.closest(".cq-pieza");
    if (!g || gesto) return;
    elegida = g.dataset.id;
    if (!cam.auto) reajustar(elegida);
    pintarEditor();
  });
  const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  svg.addEventListener("keydown", (ev) => {
    const g = ev.target.closest(".cq-pieza");
    if (!g || gesto || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const e = pieza(g.dataset.id), f = FLECHAS[ev.key];
    if (f) {
      const paso = ev.shiftKey ? 0.5 : PASO;
      e.x = mm(e.x + f[0] * paso); e.y = mm(e.y + f[1] * paso);
      confirmarCambio(e.id, true);
    } else if (ev.key === "r" || ev.key === "R") girarPieza(e.id);
    else if (ev.key === "Enter" || ev.key === " ") { elegida = e.id; pintarEditor(); }
    else return;
    ev.preventDefault();
  });

  // Pantalla completa: una capa fija sobre la página, que se queda quieta detrás
  function ampliar(si) {
    if (si === ampliado) return;
    soltarGesto(true);
    ampliado = si;
    $("hueco").style.height = si ? $("hueco").offsetHeight + "px" : "";   // la página no cambia de alto: al cerrar, sigue donde estaba
    editor.classList.toggle("cq-ampliado", si);
    document.documentElement.classList.toggle("cq-quieta", si);
    const dialogo = { role: "dialog", "aria-modal": "true", "aria-label": "Coloca las estancias" };
    Object.keys(dialogo).forEach((a) => (si ? editor.setAttribute(a, dialogo[a]) : editor.removeAttribute(a)));
    medirPlano(); ajustar(); pintarEditor();
    $(si ? "listo" : "ampliar").focus({ preventScroll: true });
  }
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      if (gesto && gesto.movido && gesto.id) soltarGesto(true);
      else if (ampliado) ampliar(false);
    } else if (ev.key === "Tab" && ampliado) {            // el tabulador no sale de la capa
      const l = Array.from(editor.querySelectorAll("button, .cq-pieza")).filter((b) => b.getClientRects().length);
      const i = l.indexOf(document.activeElement), fin = ev.shiftKey ? 0 : l.length - 1;
      if (i === -1 || i === fin) { ev.preventDefault(); l[ev.shiftKey ? l.length - 1 : 0].focus(); }
    }
  });

  editor.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (b.dataset.zoom) acercar(Number(b.dataset.zoom));
    else if (b.hasAttribute("data-ajustar")) { ajustar(); pintarEditor(); }
    else if (b.hasAttribute("data-ampliar")) ampliar(true);
    else if (b.hasAttribute("data-listo")) ampliar(false);
    else if (b.hasAttribute("data-girar")) girarPieza(elegida);
    else if (b.hasAttribute("data-medidas")) {
      const f = Array.from(form.querySelectorAll("[data-fila]")).find((el) => el.dataset.id === elegida);
      ampliar(false);
      if (f) { f.scrollIntoView({ block: "center" }); f.querySelector('[name="largo"]').focus({ preventScroll: true }); }
    } else if (b.hasAttribute("data-ordenar")) {
      if (!window.confirm("¿Volver a ordenar las estancias? Se pierde la colocación que has hecho; las medidas se quedan igual.")) return;
      estado.estancias = estado.estancias.map((e) => Object.assign({}, e, { x: null, y: null }));
      movidas.clear(); cam.auto = true;
      pintar();
    }
  });
  $("tabique").addEventListener("change", (ev) => { estado.tabique = Number(ev.target.value); guardar(); });
  salida.addEventListener("change", (ev) => {
    if (ev.target.name !== "cq-vista") return;
    estado.vista = ev.target.value; guardar(); verVista();
  });
  const alCambiarTamano = () => { if (medirPlano()) { if (cam.auto && !gesto) ajustar(); pintarEditor(); } };
  if (window.ResizeObserver) new ResizeObserver(alCambiarTamano).observe(plano);
  else window.addEventListener("resize", alCambiarTamano);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => pintarEditor()); // los rótulos se miden con la letra ya cargada

  const texto = (c) => ["*Croquis de mi casa*", "Hecho con la herramienta de Euporia",
    c.est.map((e) => `- ${e.nombre}: ${dec(e.largo)} × ${dec(e.ancho)} m = ${m2(e.area)}`).join("\n"),
    (c.exterior ? `Interior: ${m2(c.interior)}\nExterior: ${m2(c.exterior)}\n` : "") + `*Total medido: ${m2(c.total)}*`,
    "Es un croquis de medidas, no un plano."].join("\n\n");

  function hoja(c) {
    const fecha = new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
    return `<header class="cq-h-cab"><p class="cq-h-marca">Euporia</p><h2>Croquis de la vivienda por estancias</h2><p>${esc(fecha)} · ${c.est.length} ${c.est.length === 1 ? "estancia" : "estancias"} · ${m2(c.total)} medidos</p></header>
      ${colocado() ? dibujoColocado(piezas) : dibujo(c.est)}
      ${tabla(c)}
      <p class="cq-h-nota">${colocado() ? AVISO_COLOCADO : AVISO}</p>
      <p class="cq-h-nota">Hecho con la herramienta de croquis de Euporia: ${esc(location.origin + location.pathname)}</p>`;
  }

  estado.vista = colocado() ? "colocar" : "estancias";    // quien ya ha colocado algo vuelve a su distribución
  montar();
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
      store.del();
      estado = migrar(null); movidas.clear(); cam.auto = true;
      montar(); pintar();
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
