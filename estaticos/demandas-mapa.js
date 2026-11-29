/* =====================================================================
   Euporia · mapas de las demandas (Leaflet + teselas de OpenStreetMap)
   - editorZonas: el demandante dibuja hasta 3 zonas con círculos (formulario, paso 1)
   - vistaZonas:  la ficha pública, con los círculos difuminados que da el servidor
   - selectorPunto: el propietario marca un punto aproximado de su casa (nunca la dirección)
   El proveedor de teselas y su atribución vienen de build.py (SITIO["mapa_teselas"], SITIO["mapa_atribucion"]).
   ===================================================================== */
(() => {
  const C = window.EUPORIA || {};
  const D = C.demandas || {};
  const LG = window.EuporiaLogica;
  const COLORES = ["#1f6f8b", "#c47f17", "#7b4a9e"];          // zona 1, 2 y 3 (se distinguen también por número)
  const CENTRO = [39.4699, -0.3763];                           // Valencia
  const R_MIN = D.radio_min || 200, R_MAX = D.radio_max || 10000;
  const AREA_MAX = D.area_max_km2 || 30, MAX_CIRC = D.max_circulos || 6, MAX_ZONAS = D.max_zonas || 3;
  const PULSACION_MS = 500, TOLERANCIA_PX = 10;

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
  const km = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toLocaleString("es-ES", { maximumFractionDigits: 1 })} km`);
  const km2 = (a) => a.toLocaleString("es-ES", { maximumFractionDigits: a < 10 ? 1 : 0 }) + " km²";

  // Deslizador no lineal: más recorrido en los radios pequeños (200 m → 10 km en escala logarítmica)
  const ESCALA = 1000;
  const radioDe = (v) => {
    const r = R_MIN * Math.pow(R_MAX / R_MIN, v / ESCALA);
    const paso = r < 1000 ? 10 : r < 3000 ? 50 : 100;
    return Math.min(R_MAX, Math.max(R_MIN, Math.round(r / paso) * paso));
  };
  const valorDe = (r) => Math.round((ESCALA * Math.log(r / R_MIN)) / Math.log(R_MAX / R_MIN));

  function crearMapa(contenedor, opciones = {}) {
    if (!window.L) throw new Error("Leaflet no se ha cargado");
    const mapa = L.map(contenedor, Object.assign({ zoomControl: true, attributionControl: true, tap: false }, opciones))
      .setView(CENTRO, 13);
    mapa.attributionControl.setPrefix('<a href="https://leafletjs.com" target="_blank" rel="noopener">Leaflet</a>');
    L.tileLayer(C.mapa?.teselas || "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      { maxZoom: 19, attribution: C.mapa?.atribucion || "&copy; OpenStreetMap" }).addTo(mapa);
    return mapa;
  }

  /** Buscador de lugares: busca solo al pulsar «Buscar» (sin autocompletar). */
  function buscador(mapa, alElegir) {
    const input = el("input", { type: "search", enterkeyhint: "search", maxlength: "120", autocomplete: "off",
      placeholder: "Municipio, barrio o calle", "aria-label": "Buscar un lugar en el mapa" });
    const estado = el("p", { class: "mapa-estado", "aria-live": "polite" });
    const lista = el("ul", { class: "mapa-resultados" });
    const boton = el("button", { class: "btn ghost", type: "button", text: "Buscar" });
    const buscar = async () => {
      const q = input.value.trim();
      if (q.length < 2) { estado.textContent = "Escribe al menos dos letras."; return; }
      boton.disabled = true; estado.textContent = "Buscando…"; lista.replaceChildren();
      const r = await window.EuporiaDemandasAPI.buscarLugar(q);
      boton.disabled = false;
      if (!r.ok) { estado.textContent = "La búsqueda no responde ahora. Mueve el mapa con el dedo hasta tu zona."; return; }
      if (!r.lugares.length) { estado.textContent = `No encontramos «${q}». Prueba con el municipio.`; return; }
      estado.textContent = "";
      r.lugares.forEach((x) => lista.append(el("li", {}, el("button", { type: "button", text: x.nombre, onclick: () => {
        if (x.caja && x.caja.length === 4) mapa.fitBounds([[x.caja[0], x.caja[2]], [x.caja[1], x.caja[3]]], { maxZoom: 16 });
        else mapa.setView([x.lat, x.lon], 15);
        lista.replaceChildren();
        if (alElegir) alElegir(x);
      } }))));
    };
    boton.addEventListener("click", buscar);
    input.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); buscar(); } });
    return el("div", { class: "mapa-buscador" }, el("div", { class: "mapa-buscador-fila" }, input, boton), estado, lista,
      el("p", { class: "mapa-fuente", text: "Búsqueda con datos de OpenStreetMap (Nominatim)." }));
  }

  /** Pulsación larga (≈ 0,5 s) sin moverse y con un solo dedo. Arrastrar o pellizcar para hacer zoom la cancela. */
  function pulsacionLarga(mapa, alPulsar) {
    const cont = mapa.getContainer();
    let temporizador = null, inicio = null;
    const activos = new Set();
    const cancelar = () => { clearTimeout(temporizador); temporizador = null; inicio = null; };
    cont.addEventListener("pointerdown", (e) => {
      if (e.button > 0) return;
      activos.add(e.pointerId);
      if (activos.size > 1 || e.target.closest(".leaflet-control")) { cancelar(); return; }
      inicio = { x: e.clientX, y: e.clientY };
      temporizador = setTimeout(() => {
        const r = cont.getBoundingClientRect();
        const latlng = mapa.containerPointToLatLng([inicio.x - r.left, inicio.y - r.top]);
        cancelar();
        alPulsar(latlng);
      }, PULSACION_MS);
    });
    cont.addEventListener("pointermove", (e) => {
      if (inicio && Math.hypot(e.clientX - inicio.x, e.clientY - inicio.y) > TOLERANCIA_PX) cancelar();
    });
    ["pointerup", "pointercancel", "pointerleave"].forEach((t) => cont.addEventListener(t, (e) => { activos.delete(e.pointerId); cancelar(); }));
    mapa.on("movestart zoomstart", cancelar);
  }

  /* ------------------------------------------------------------------
     Editor de zonas (formulario)
     ------------------------------------------------------------------ */
  function editorZonas(raiz, opciones = {}) {
    const zonas = [0, 1, 2].slice(0, MAX_ZONAS).map((i) => ({ n: i + 1, circulos: [] }));
    (opciones.zonas || []).forEach((z, i) => { if (zonas[i]) zonas[i].circulos = (z.circulos || []).map((c) => ({ lat: c.lat, lon: c.lon, r: c.r, lugar: c.lugar })); });
    let zonaActiva = 0, seleccion = null;      // seleccion = { z, i }
    let ultimoAnadido = 0;

    const lienzo = el("div", { class: "mapa-lienzo", role: "application", "aria-label": "Mapa para dibujar tus zonas" });
    const pista = el("div", { class: "mapa-pista", text: "Mantén pulsado el mapa para añadir un círculo" });
    const marco = el("div", { class: "mapa-marco" }, lienzo, pista);
    const pestanas = el("div", { class: "zonas-pestanas", role: "radiogroup", "aria-label": "Zona que estás dibujando" });
    const resumen = el("p", { class: "zonas-resumen", "aria-live": "polite" });
    const panel = el("div", { class: "circulo-panel", hidden: true });
    const anadir = el("button", { class: "btn ghost", type: "button", text: "Añadir círculo aquí" });
    raiz.replaceChildren(pestanas, el("div", { class: "mapa-herramientas" }, anadir), marco, resumen, panel);

    const mapa = crearMapa(lienzo);
    raiz.prepend(buscador(mapa));
    const capa = L.layerGroup().addTo(mapa);

    let pistaVista = false;
    try { pistaVista = localStorage.getItem("euporia_pista_circulo") === "1"; } catch (e) { /* sin almacenamiento */ }
    const hayCirculos = () => zonas.some((z) => z.circulos.length);
    const actualizarPista = () => { pista.hidden = pistaVista || hayCirculos(); };

    function anadirCirculo(latlng, radio) {
      const z = zonas[zonaActiva];
      if (z.circulos.length >= MAX_CIRC) { resumen.textContent = `La zona ${z.n} ya tiene ${MAX_CIRC} círculos, el máximo. Agranda uno o borra alguno.`; return; }
      if (Date.now() - ultimoAnadido < 900) return;           // pulsación larga + menú contextual del móvil a la vez
      ultimoAnadido = Date.now();
      if (navigator.vibrate) try { navigator.vibrate(15); } catch (e) { /* no pasa nada */ }
      z.circulos.push({ lat: latlng.lat, lon: latlng.lng, r: radio || 500 });
      seleccion = { z: zonaActiva, i: z.circulos.length - 1 };
      pistaVista = true;
      try { localStorage.setItem("euporia_pista_circulo", "1"); } catch (e) { /* sin almacenamiento */ }
      pintar(); cambio();
    }

    pulsacionLarga(mapa, (latlng) => anadirCirculo(latlng));
    mapa.on("contextmenu", (e) => { if (e.originalEvent) e.originalEvent.preventDefault(); anadirCirculo(e.latlng); });
    lienzo.addEventListener("contextmenu", (e) => e.preventDefault());
    anadir.addEventListener("click", () => anadirCirculo(mapa.getCenter()));

    function pintarPestanas() {
      pestanas.replaceChildren(...zonas.map((z, i) => el("button", {
        type: "button", role: "radio", class: "zona-pestana", "aria-checked": String(i === zonaActiva), style: `--zona:${COLORES[i]}`,
        onclick: () => { zonaActiva = i; seleccion = null; pintar(); }
      }, el("span", { class: "zona-num", text: String(z.n) }),
        el("span", {}, i === 0 ? "Zona 1 · preferida" : `Zona ${z.n} · aceptable`,
          el("small", { text: z.circulos.length ? `${z.circulos.length} ${z.circulos.length === 1 ? "círculo" : "círculos"} · ${km2(LG.areaZona(z.circulos))}` : "Sin dibujar" })))));
    }

    function pintar() {
      capa.clearLayers();
      zonas.forEach((z, zi) => z.circulos.forEach((c, i) => {
        const sel = seleccion && seleccion.z === zi && seleccion.i === i;
        const forma = L.circle([c.lat, c.lon], { radius: c.r, color: COLORES[zi], weight: sel ? 4 : 2, fillOpacity: sel ? 0.28 : 0.16, bubblingMouseEvents: false })
          .addTo(capa);
        forma.bindTooltip(`Zona ${z.n}`, { permanent: false, direction: "center" });
        forma.on("click", (e) => { L.DomEvent.stop(e); zonaActiva = zi; seleccion = { z: zi, i }; pintar(); });
      }));
      pintarPestanas();
      pintarPanel();
      actualizarPista();
      const z = zonas[zonaActiva], area = LG.areaZona(z.circulos);
      resumen.classList.toggle("error-campo", area > AREA_MAX);
      resumen.textContent = area > AREA_MAX
        ? `La zona ${z.n} ocupa ${km2(area)} y el máximo son ${AREA_MAX} km². Reduce algún círculo: si la zona es muy grande, la ficha no le dice nada a quien vende.`
        : `Estás dibujando la zona ${z.n}. ${z.circulos.length ? `Ocupa ${km2(area)} de ${AREA_MAX} km².` : "Busca el lugar o mueve el mapa, y añade un círculo."}`;
    }

    function pintarPanel() {
      if (!seleccion || !zonas[seleccion.z].circulos[seleccion.i]) { panel.hidden = true; return; }
      const z = zonas[seleccion.z], c = z.circulos[seleccion.i];
      const salida = el("output", { text: km(c.r) });
      const rango = el("input", { type: "range", min: "0", max: String(ESCALA), step: "1", value: String(valorDe(c.r)),
        "aria-label": "Radio del círculo", "aria-valuetext": km(c.r) });
      let forma = null;
      capa.eachLayer((l) => { if (l.getLatLng && Math.abs(l.getLatLng().lat - c.lat) < 1e-9 && Math.abs(l.getLatLng().lng - c.lon) < 1e-9) forma = l; });
      rango.addEventListener("input", () => {
        c.r = radioDe(Number(rango.value));
        salida.textContent = km(c.r); rango.setAttribute("aria-valuetext", km(c.r));
        if (forma) forma.setRadius(c.r);
      });
      rango.addEventListener("change", () => { pintar(); cambio(); });
      panel.hidden = false;
      panel.replaceChildren(
        el("p", { class: "circulo-titulo" }, el("span", { class: "zona-num", style: `--zona:${COLORES[seleccion.z]}`, text: String(z.n) }),
          ` Zona ${z.n} · círculo ${seleccion.i + 1} de ${z.circulos.length}`),
        el("label", { class: "circulo-radio" }, el("span", {}, "Radio: ", salida), rango,
          el("span", { class: "circulo-escala" }, el("span", { text: km(R_MIN) }), el("span", { text: km(R_MAX) }))),
        el("div", { class: "btn-row" },
          el("button", { class: "btn ghost", type: "button", text: "Borrar círculo", onclick: () => {
            z.circulos.splice(seleccion.i, 1); seleccion = null; pintar(); cambio();
          } }),
          el("button", { class: "btn", type: "button", text: "Listo", onclick: () => { seleccion = null; pintar(); } })));
    }

    function cambio() { if (opciones.alCambiar) opciones.alCambiar(valor()); }

    /** Zonas con círculos, numeradas por orden de preferencia. */
    function valor() {
      return zonas.filter((z) => z.circulos.length).map((z, i) => ({ n: i + 1, circulos: z.circulos.map((c) => Object.assign(LG.normalizarCirculo(c), c.lugar ? { lugar: c.lugar } : {})) }));
    }
    function error() {
      if (!zonas[0].circulos.length) return hayCirculos() ? "La zona 1 es la que prefieres: dibuja primero esa." : "Dibuja al menos un círculo en la zona 1.";
      const grande = zonas.find((z) => LG.areaZona(z.circulos) > AREA_MAX + 0.001);
      if (grande) return `La zona ${grande.n} supera los ${AREA_MAX} km². Reduce algún círculo para poder seguir.`;
      return "";
    }

    pintar();
    const todos = zonas.flatMap((z) => z.circulos);
    if (todos.length) mapa.fitBounds(L.featureGroup(todos.map((c) => L.circle([c.lat, c.lon], { radius: c.r }))).getBounds(), { padding: [20, 20] });
    setTimeout(() => mapa.invalidateSize(), 50);
    return { valor, error, mapa, refrescar: () => mapa.invalidateSize() };
  }

  /* ------------------------------------------------------------------
     Ficha pública: círculos difuminados (los da el servidor ya difuminados)
     ------------------------------------------------------------------ */
  function vistaZonas(raiz, zonas) {
    const lienzo = el("div", { class: "mapa-lienzo mapa-lienzo-bajo", role: "img", "aria-label": "Mapa aproximado de las zonas que busca" });
    raiz.replaceChildren(lienzo);
    const mapa = crearMapa(lienzo, { scrollWheelZoom: false });
    const grupo = L.featureGroup().addTo(mapa);
    pintarDifuminadas(grupo, zonas);
    if (grupo.getLayers().length) mapa.fitBounds(grupo.getBounds(), { padding: [16, 16] });
    encuadrar(mapa, grupo);
    return mapa;
  }

  function pintarDifuminadas(grupo, zonas, interactivas = true) {
    (zonas || []).forEach((z) => (z.circulos || []).forEach((c) => {
      const color = COLORES[(z.n || 1) - 1] || COLORES[0];
      // Un halo exterior y un círculo suave: se ve la zona, no un punto exacto
      L.circle([c.lat, c.lon], { radius: c.r * 1.15, stroke: false, fillColor: color, fillOpacity: 0.08, interactive: false }).addTo(grupo);
      const forma = L.circle([c.lat, c.lon], { radius: c.r, stroke: true, color, weight: 1, opacity: 0.35, dashArray: "4 6", fillColor: color,
        fillOpacity: 0.16, interactive: interactivas });
      if (interactivas) forma.bindTooltip(`Zona ${z.n}`, { direction: "center" });
      forma.addTo(grupo);
    }));
  }

  /** Leaflet calcula el tamaño al crear el mapa; si el contenedor acaba de mostrarse, hay que recalcularlo y volver a encuadrar. */
  function encuadrar(mapa, grupo) {
    setTimeout(() => {
      mapa.invalidateSize();
      if (grupo && grupo.getLayers().length) mapa.fitBounds(grupo.getBounds(), { padding: [16, 16] });
    }, 60);
  }

  /* ------------------------------------------------------------------
     Propietario: punto aproximado de la casa
     ------------------------------------------------------------------ */
  function selectorPunto(raiz, opciones = {}) {
    let punto = opciones.punto || null, marca = null;
    const lienzo = el("div", { class: "mapa-lienzo", role: "application", "aria-label": "Mapa para marcar un punto cerca de tu casa" });
    const estado = el("p", { class: "zonas-resumen", "aria-live": "polite", text: "Toca el mapa cerca de tu casa. No hace falta que sea exacto: basta con la calle o la manzana." });
    raiz.replaceChildren(lienzo, estado);
    const mapa = crearMapa(lienzo);
    raiz.prepend(buscador(mapa));
    const grupo = L.featureGroup().addTo(mapa);
    pintarDifuminadas(grupo, opciones.zonas, false);   // no pulsables: el toque es para marcar el punto
    if (grupo.getLayers().length) mapa.fitBounds(grupo.getBounds(), { padding: [16, 16] });
    const poner = (latlng) => {
      punto = { lat: Math.round(latlng.lat * 1e4) / 1e4, lon: Math.round(latlng.lng * 1e4) / 1e4 };   // ≈ 10 m: es aproximado
      if (marca) marca.setLatLng(latlng);
      else marca = L.circleMarker(latlng, { radius: 9, color: "#141210", weight: 2, fillColor: "#f0e8d4", fillOpacity: 1 }).addTo(mapa);
      estado.textContent = "Punto marcado. Puedes moverlo tocando en otro sitio.";
      if (opciones.alCambiar) opciones.alCambiar(punto);
    };
    if (punto) poner(L.latLng(punto.lat, punto.lon));
    mapa.on("click", (e) => poner(e.latlng));
    encuadrar(mapa, grupo);
    return { valor: () => punto, mapa };
  }

  window.EuporiaMapa = { editorZonas, vistaZonas, selectorPunto, COLORES, km };
})();
