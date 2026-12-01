/* =====================================================================
   Euporia · conexión de las demandas con su Apps Script (euporia-demandas.gs)
   - Con SITIO["demandas_url"]: todo va al servidor, que es quien guarda, puntúa y filtra lo público.
   - Sin él, en la versión de pruebas (prototipo): un modo prueba en el navegador con la demanda D-000
     y el enlace de alta /se-busca/nueva/?c=D-001-PRUEBA. No se envía nada a ningún sitio.
   - Sin él, en la web publicada: el tablón sale vacío y los formularios no se abren.
   ===================================================================== */
(() => {
  const C = window.EUPORIA || {};
  const URL_ = C.demandasUrl;
  const PRUEBA = !URL_ && C.prototipo;
  const L = window.EuporiaLogica;

  async function get(params) {
    const r = await fetch(URL_ + "?" + new URLSearchParams(params).toString());
    return r.json();
  }
  async function post(datos) {
    const r = await fetch(URL_, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(datos) });
    return r.json();
  }
  const seguro = (fn) => async (...a) => {
    if (!URL_ && !PRUEBA) return { ok: false, sinConexion: true };
    try { return await fn(...a); } catch (e) { console.warn("Demandas:", e); return { ok: false, error: "red" }; }
  };

  /* ---------- Modo prueba (solo sin hoja conectada y en la versión de pruebas) ---------- */
  const ATRIBUTOS = [
    ["Zona", ["Colegio o trabajo a X minutos", "Transporte público a menos de 10 minutos", "Calle tranquila"]],
    ["Vivienda", ["Despacho", "Dormitorios en la misma planta", "Cocina independiente", "Salón amplio", "Almacenaje"]],
    ["Acceso y vida diaria", ["Garaje en el edificio", "Garaje conectado con el ascensor", "Ascensor", "Sin escalones hasta el ascensor", "Sitio para carritos o bicis", "Trastero"]],
    ["Exterior y luz", ["Terraza o balcón usable", "Exterior", "Orientación sur o este", "Vistas", "Jardín o patio"]],
    ["Estado", ["Entrar a vivir sin obra", "Reforma pequeña aceptable", "Reforma integral aceptable", "Certificado energético A, B o C"]],
    ["Edificio y entorno", ["Piscina o zona común", "Zona infantil", "Conserje", "Pocos vecinos", "Sin derramas previstas"]]
  ].flatMap(([grupo, ns], gi) => ns.map((nombre, i) => ({ grupo, nombre, orden: gi * 10 + i })));

  const hoy = new Date(), iso = (d) => d.toISOString().slice(0, 10);
  const D000 = {
    codigo: "D-000", estado: "verificada", verificada: iso(hoy), caduca: iso(new Date(hoy.getTime() + 90 * 864e5)),
    zonas: [
      { n: 1, circulos: [{ lat: 39.48352, lon: -0.36164, r: 600, lugar: "Valencia · Benimaclet" }, { lat: 39.47618, lon: -0.36992, r: 450, lugar: "Valencia · Ciudad Jardín" }] },
      { n: 2, circulos: [{ lat: 39.47952, lon: -0.39672, r: 900, lugar: "Valencia · Campanar" }] },
      { n: 3, circulos: [{ lat: 39.50893, lon: -0.41662, r: 1500, lugar: "Burjassot" }] }
    ],
    tipo: "Piso", dormitorios: 3, banos: 2, m2: 90, presupuesto_desde: 260000, presupuesto_hasta: 300000,
    mes_entrada: "2027-06", forma_pago: "Hipoteca con aprobación previa", sabeCuanto: true,
    atributos: [
      { nombre: "Ascensor", grupo: "Acceso y vida diaria", cat: "imprescindible" },
      { nombre: "Garaje conectado con el ascensor", grupo: "Acceso y vida diaria", cat: "imprescindible" },
      { nombre: "Despacho", grupo: "Vivienda", cat: "necesario", alternativa: "Un cuarto dormitorio que se pueda cerrar" },
      { nombre: "Colegio o trabajo a X minutos", grupo: "Zona", cat: "necesario", alternativa: "Parada de metro a 5 minutos", detalle: "15" },
      { nombre: "Entrar a vivir sin obra", grupo: "Estado", cat: "valorable", intensidad: 3 },
      { nombre: "Terraza o balcón usable", grupo: "Exterior y luz", cat: "valorable", intensidad: 2 },
      { nombre: "Orientación sur o este", grupo: "Exterior y luz", cat: "valorable", intensidad: 1 },
      { nombre: "Trastero", grupo: "Acceso y vida diaria", cat: "sacrificable" }
    ],
    importa_libre: "Que los niños puedan ir solos andando al colegio."
  };
  const publica = (d) => ({
    codigo: d.codigo, tipo: d.tipo, dormitorios: d.dormitorios, banos: d.banos, m2: d.m2,
    presupuestoDesde: d.presupuesto_desde, presupuestoHasta: d.presupuesto_hasta, mesEntrada: d.mes_entrada, formaPago: d.forma_pago,
    municipios: [...new Set(d.zonas.flatMap((z) => z.circulos.map((c) => (c.lugar || "").split(" · ")[0]).filter(Boolean)))].join(", "),
    zonas: d.zonas.map((z) => ({ n: z.n, lugares: [...new Set(z.circulos.map((c) => c.lugar).filter(Boolean))], circulos: z.circulos.map(L.difuminar) })),
    atributos: d.atributos.filter((a) => ["imprescindible", "necesario", "valorable"].includes(a.cat))
      .map((a) => ({ nombre: a.nombre, grupo: a.grupo, cat: a.cat, detalle: a.detalle, intensidad: a.intensidad, alternativa: a.alternativa })),
    importa: d.importa_libre || "", sabeCuanto: !!d.sabeCuanto, verificada: d.verificada, caduca: d.caduca
  });
  const LUGARES_PRUEBA = [
    ["Valencia, Comunitat Valenciana, España", 39.4699, -0.3763], ["Benimaclet, Valencia, España", 39.4835, -0.3616],
    ["Ruzafa, Valencia, España", 39.4623, -0.3747], ["Campanar, Valencia, España", 39.4795, -0.3967],
    ["Burjassot, Valencia, España", 39.5089, -0.4166], ["Paterna, Valencia, España", 39.5025, -0.4406],
    ["Torrent, Valencia, España", 39.4371, -0.4655], ["Madrid, Comunidad de Madrid, España", 40.4168, -3.7038]
  ];
  const ALMACEN = "euporia_demandas_prueba";
  const leerPrueba = () => { try { return JSON.parse(localStorage.getItem(ALMACEN)) || {}; } catch (e) { return {}; } };
  const escribirPrueba = (o) => { try { localStorage.setItem(ALMACEN, JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ } };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));

  const prueba = {
    async demandas() { await espera(150); return { ok: true, demandas: [publica(D000)] }; },
    async demanda(d) { await espera(150); return d === "D-000" ? { ok: true, demanda: publica(D000) } : { ok: false, error: "no_publicada" }; },
    async atributos() { return { ok: true, atributos: ATRIBUTOS }; },
    async buscar(q) {
      await espera(300);
      const n = L.normalizar(q);
      return { ok: true, lugares: LUGARES_PRUEBA.filter(([t]) => L.normalizar(t).includes(n)).map(([nombre, lat, lon]) => ({ nombre, lat, lon })) };
    },
    async abrir({ c, t }) {
      const p = leerPrueba();
      if (t) return p.token === t ? { ok: true, modo: "privado", codigo: "D-001", estado: p.estado, datos: p.datos || {}, atributos: ATRIBUTOS } : { ok: false, error: "enlace_no_valido" };
      if (String(c).toUpperCase() !== "D-001-PRUEBA") return { ok: false, error: "enlace_no_valido" };
      if (p.estado && p.estado !== "enlace enviado") return { ok: false, error: "ya_enviada" };
      return { ok: true, modo: "alta", codigo: "D-001", estado: "enlace enviado", datos: p.datos || {}, atributos: ATRIBUTOS };
    },
    async guardar({ datos, final }) {
      await espera(final ? 900 : 200);
      const error = comprobar(datos, final);
      if (error) return { ok: false, error: "datos", mensaje: error };
      const p = leerPrueba();
      p.datos = datos;
      p.estado = final ? "pendiente" : (p.estado || "enlace enviado");
      if (final) p.token = "prueba-" + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      escribirPrueba(p);
      return { ok: true, codigo: "D-001", estado: p.estado, enlacePrueba: final ? "/se-busca/nueva/?t=" + p.token : undefined };
    },
    async retirar() { const p = leerPrueba(); p.estado = "retirada"; escribirPrueba(p); return { ok: true }; },
    async encaje({ d, punto, respuestas }) {
      if (d !== "D-000") return { ok: false };
      return { ok: true, encaje: vista(L.puntuar(publica(D000), { punto, respuestas })) };
    },
    async encajeVarias({ punto, respuestas, excluir }) {
      const lista = [D000].filter((x) => x.codigo !== excluir).map((x) => Object.assign({ demanda: publica(x) }, vista(L.puntuar(publica(x), { punto, respuestas }, null, true))))
        .filter((x) => !x.fallos.length && x.total > 0);
      return { ok: true, demandas: lista };
    },
    async contacto(datos) {
      await espera(500);
      if (datos.d !== "D-000") return { ok: false };
      return { ok: true, prueba: true, encaje: vista(L.puntuar(publica(D000), { punto: datos.punto, respuestas: datos.respuestas })) };
    },
    async solicitarEnlace() { return { ok: false, prototipo: true }; }
  };
  const vista = (r) => ({ pct: r.pct, cumple: r.cumple, total: r.total, fallos: r.fallos, conObra: r.conObra, fueraDeZona: r.fueraDeZona });

  /** Las mismas comprobaciones que hace el servidor (comprobar_ en euporia-demandas.gs). */
  function comprobar(x, final) {
    const D = C.demandas || {};
    const zonas = x.zonas || [];
    for (const z of zonas) {
      if ((z.circulos || []).length > D.max_circulos) return `Como máximo ${D.max_circulos} círculos por zona.`;
      if (L.areaZona(z.circulos) > D.area_max_km2 + 0.001) return `La zona ${z.n} supera los ${D.area_max_km2} km².`;
    }
    const atr = x.atributos || [];
    if (atr.filter((a) => a.cat === "imprescindible").length > D.max_imprescindibles) return `Como máximo ${D.max_imprescindibles} imprescindibles.`;
    const v = L.terminoVetado([x.importa_libre, ...atr.map((a) => a.alternativa || "")], C.terminosVetados);
    if (v) return `El texto contiene «${v}»: la ficha no puede hablar de eso.`;
    if (!final) return "";
    if (!zonas.length || !(zonas[0].circulos || []).length) return "Falta dibujar la zona 1.";
    if (atr.some((a) => a.cat === "necesario" && !String(a.alternativa || "").trim())) return "Falta la alternativa de algún necesario.";
    if (!x.tipo || !x.presupuesto_hasta || !x.mes_entrada || !x.forma_pago) return "Faltan datos del paso 3.";
    if (!x.nombre || !x.telefono || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x.correo || ""))) return "Faltan tus datos de contacto.";
    if (!x.acepta_datos || !x.acepta_publicar) return "Faltan los consentimientos.";
    return "";
  }

  // Búsqueda de lugares: solo al pulsar «Buscar» y nunca más de una cada segundo desde esta página
  // (el servidor además hace cola para toda la web).
  let ultimaBusqueda = 0;
  async function buscarLugar(q) {
    const faltan = 1100 - (Date.now() - ultimaBusqueda);
    if (faltan > 0) await espera(faltan);
    ultimaBusqueda = Date.now();
    return PRUEBA ? prueba.buscar(q) : get({ accion: "buscar", q });
  }

  const real = {
    demandas: () => get({ accion: "demandas" }),
    demanda: (d) => get({ accion: "demanda", d }),
    atributos: () => get({ accion: "atributos" }),
    abrir: (o) => post(Object.assign({ tipo: "abrir" }, o)),
    guardar: (o) => post(Object.assign({ tipo: "guardar" }, o)),
    retirar: (o) => post(Object.assign({ tipo: "retirar" }, o)),
    encaje: (o) => post(Object.assign({ tipo: "encaje" }, o)),
    encajeVarias: (o) => post(Object.assign({ tipo: "encaje_varias" }, o)),
    contacto: (o) => post(Object.assign({ tipo: "contacto_propietario" }, o)),
    solicitarEnlace: (o) => post(Object.assign({ tipo: "solicitud_enlace" }, o)),
    crearEnlace: (o) => post(Object.assign({ tipo: "crear_enlace" }, o))
  };
  prueba.crearEnlace = async () => ({ ok: true, codigo: "D-001", enlace: "/se-busca/nueva/?c=D-001-PRUEBA", estado: "enlace enviado",
    solicitud: { nombre: "Ana Ejemplo", contacto: "600 111 222", esCorreo: false, mensaje: "Benimaclet o Ruzafa", fecha: iso(new Date()), precioMaximo: 304587, margen: 4587 } });
  const base = PRUEBA ? prueba : real;
  const api = { modoPrueba: PRUEBA, conectado: !!URL_, comprobar, buscarLugar: seguro(buscarLugar) };
  Object.keys(real).forEach((k) => { api[k] = seguro(base[k]); });
  window.EuporiaDemandasAPI = api;

  /* ---------- «Pedir mi enlace»: el único canal para quien busca casa ----------
     Cualquier <form data-solicitud-enlace> (en /se-busca/ y en la calculadora) va a la pestaña
     «Solicitudes de enlace» de la hoja de demandas. Si la página ha dejado números de la calculadora
     en form._calculadora, se envían con la solicitud. */
  document.addEventListener("submit", async (ev) => {
    const form = ev.target.closest && ev.target.closest("form[data-solicitud-enlace]");
    if (!form) return;
    ev.preventDefault();
    const estado = form.querySelector(".estado-envio"), boton = form.querySelector("button[type=submit]");
    if (!form.checkValidity()) { form.reportValidity(); return; }
    const fd = Object.fromEntries(new FormData(form));
    if (fd.web) return;                                            // trampa para bots
    const texto = boton.textContent;
    boton.disabled = true; boton.textContent = "Enviando…";
    const r = await api.solicitarEnlace({ nombre: fd.nombre, contacto: fd.contacto, mensaje: fd.mensaje,
      acepta_privacidad: fd.acepta_privacidad, calculadora: form._calculadora || null, pagina: location.href });
    boton.disabled = false; boton.textContent = texto;
    const E = window.EuporiaComun || {};
    if (r.ok) { form.reset(); estado.textContent = "Recibido. Te escribiremos con tu enlace personal para crear tu ficha de demanda."; }
    else if (E.avisoNoEnviado) E.avisoNoEnviado(estado, r.prototipo || r.sinConexion ? "prototipo" : "error");
    else estado.textContent = "No se ha podido enviar. Vuelve a intentarlo en unos minutos.";
  });
})();
