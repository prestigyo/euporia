/**
 * Euporia · demandas «Se busca en Valencia» (Google Apps Script)
 *
 * Va en su PROPIA hoja de cálculo («Euporia · demandas»), separada de la de formularios y del CRM.
 *
 * Qué hace
 *  - Menú «Demandas» en la hoja: Nueva demanda (crea código, clave y enlace para enviar), verificar,
 *    retirar, ordenar los contactos por encaje, demanda de prueba D-000 y limpieza de datos caducados.
 *  - doPost (lo usa la web):
 *      abrir                 abre el formulario con el enlace (?c=D-001-CLAVE) o con el enlace privado (?t=TOKEN)
 *      guardar               guarda cada paso; con final = true, envía la demanda (pasa a «pendiente»)
 *      retirar               el demandante retira su demanda desde su enlace privado
 *      encaje                puntuación de una casa con una demanda (para el propietario; no guarda nada)
 *      encaje_varias         lo mismo con todas las demandas publicadas («Ver otras demandas que encajan»)
 *      contacto_propietario  «Vendo algo muy parecido…»: guarda el contacto con su puntuación y te avisa
 *      solicitud_enlace      la calculadora sin código: alguien pide un enlace para crear su ficha
 *  - doGet (lo usa la web; solo devuelve datos PÚBLICOS):
 *      ?accion=demandas      listado de demandas verificadas y no caducadas
 *      ?accion=demanda&d=D-001
 *      ?accion=atributos     la lista de la pestaña Atributos
 *      ?accion=buscar&q=…    buscador de lugares (Nominatim, una petición por segundo para toda la web)
 *
 * Instalación
 *  1. Crea una hoja de cálculo nueva en Google Drive llamada «Euporia · demandas».
 *  2. Extensiones → Apps Script. Borra el código de ejemplo y pega este archivo entero.
 *  3. Ejecuta una vez la función `configurar` (crea las pestañas; pedirá permisos).
 *  4. Implementar → Nueva implementación → Tipo: Aplicación web. Ejecutar como: Yo · Acceso: Cualquier usuario.
 *  5. Copia la URL que termina en /exec y ponla en build.py: SITIO["demandas_url"] = "<URL>".
 *  6. Cada vez que cambies este código: Implementar → Gestionar implementaciones → editar → Nueva versión.
 *
 * Privacidad: la hoja guarda datos personales y los círculos exactos. Compártela solo con quien lleve los casos.
 * Los datos privados (nombre, teléfono, correo, círculos exactos, presupuesto máximo, motivo, lo que pagaría de más
 * y la calculadora) NUNCA salen por doGet: la web solo recibe lo que devuelve publica_().
 */

const AJUSTES = {
  web: "https://euporia.es",
  avisarA: "yo",                       // «yo» = la cuenta dueña de la hoja
  responderA: "hola@euporia.es",
  diasVigencia: 90,                    // caducidad = verificación + 90 días
  diasConservacion: 90,                // datos privados: hasta 90 días después de la caducidad
  maxImprescindibles: 5,
  maxZonas: 3,
  maxCirculos: 6,
  areaMaxKm2: 30,                      // suma de las áreas de los círculos de una zona
  radioMin: 200, radioMax: 10000,      // metros
  maxLongitud: 2000,
  pesos: {},                           // vacío = los de la lógica común (PESOS)
  // Proveedor de búsqueda de lugares. Política: https://operations.osmfoundation.org/policies/nominatim/
  lugares: {
    url: "https://nominatim.openstreetmap.org",
    email: "hola@euporia.es",          // identificación de Euporia ante OpenStreetMap
    agente: "Euporia/1.0 (+https://euporia.es; hola@euporia.es)",
    msEntrePeticiones: 1100,           // como máximo una por segundo para toda la web
    pais: "es"
  },
  terminosVetados: ["subasta", "urgente", "urgencia", "embargo", "ejecucion", "deuda", "impago", "desahucio",
    "lanzamiento", "herencia", "heredero", "divorcio", "separacion", "necesita vender", "chollo", "ganga",
    "liquidacion", "por debajo de mercado", "bajo mercado", "precio de derribo"]
};

const ESTADOS = ["enlace enviado", "pendiente", "verificada", "caducada", "retirada"];
const ESTADOS_CONTACTO = ["nuevo", "llamado", "descartado", "en intermediación"];
const CATEGORIAS = ["imprescindible", "necesario", "valorable", "sacrificable", "indiferente"];
const PAGARIA = ["nada", "hasta 5.000 €", "hasta 10.000 €", "hasta 20.000 €", "más"];
const FORMAS_PAGO = ["Hipoteca con aprobación previa", "Ahorro", "Mezcla de hipoteca y ahorro"];

const HOJAS = {
  demandas: "Demandas", atributos: "Atributos", contactos: "Contactos de propietarios", solicitudes: "Solicitudes de enlace"
};

const CABECERAS = {
  Demandas: [
    // Control
    "codigo", "clave_enlace", "token", "origen", "fecha_alta", "estado", "fecha_envio", "fecha_verificacion", "caducidad", "fecha_actualizacion",
    // Públicos
    "municipios", "zonas_publicas", "tipo", "dormitorios", "banos", "m2_utiles_min", "presupuesto_desde", "presupuesto_hasta",
    "mes_entrada", "forma_pago", "atributos", "importa_libre", "sabe_cuanto_puede_pagar",
    // Privados
    "nombre", "telefono", "correo", "circulos", "presupuesto_max", "motivo", "pagaria_mas", "calculadora",
    "consentimiento_datos", "consentimiento_publicar", "notas_internas"
  ],
  Atributos: ["grupo", "nombre", "orden"],
  "Contactos de propietarios": ["fecha", "demanda", "puntuacion", "porcentaje", "fuera_de_zona", "imprescindibles_que_faltan",
    "con_obra", "nombre", "telefono", "correo", "precio_orientativo", "punto", "respuestas", "mensaje",
    "acepta_condiciones", "acepta_privacidad", "pagina", "estado", "notas_internas"],
  "Solicitudes de enlace": ["fecha", "nombre", "contacto", "mensaje", "calculadora", "acepta_privacidad", "pagina", "estado", "demanda_creada", "id"]
};

const ATRIBUTOS_INICIALES = [
  ["Zona", ["Colegio o trabajo a X minutos", "Transporte público a menos de 10 minutos", "Calle tranquila"]],
  ["Vivienda", ["Despacho", "Dormitorios en la misma planta", "Cocina independiente", "Salón amplio", "Almacenaje"]],
  ["Acceso y vida diaria", ["Garaje en el edificio", "Garaje conectado con el ascensor", "Ascensor", "Sin escalones hasta el ascensor",
    "Sitio para carritos o bicis", "Trastero"]],
  ["Exterior y luz", ["Terraza o balcón usable", "Exterior", "Orientación sur o este", "Vistas", "Jardín o patio"]],
  ["Estado", ["Entrar a vivir sin obra", "Reforma pequeña aceptable", "Reforma integral aceptable", "Certificado energético A, B o C"]],
  ["Edificio y entorno", ["Piscina o zona común", "Zona infantil", "Conserje", "Pocos vecinos", "Sin derramas previstas"]]
];

/* =====================================================================
   Configuración de la hoja y menú
   ===================================================================== */
function configurar() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.entries(CABECERAS).forEach(([nombre, cab]) => {
    const hoja = ss.getSheetByName(nombre) || ss.insertSheet(nombre);
    if (hoja.getLastRow() === 0) hoja.appendRow(cab);
    else {
      const actuales = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0];
      const faltan = cab.filter((c) => !actuales.includes(c));
      if (faltan.length) hoja.getRange(1, actuales.length + 1, 1, faltan.length).setValues([faltan]);
    }
    hoja.setFrozenRows(1);
    hoja.getRange(1, 1, 1, hoja.getLastColumn()).setFontWeight("bold").setBackground("#eeeeee");
  });
  const atr = ss.getSheetByName(HOJAS.atributos);
  if (atr.getLastRow() < 2) {
    let orden = 0;
    const filas = [];
    ATRIBUTOS_INICIALES.forEach(([grupo, nombres]) => nombres.forEach((n) => filas.push([grupo, n, ++orden])));
    atr.getRange(2, 1, filas.length, 3).setValues(filas);
    atr.getRange(1, 1).setNote("Puedes añadir, quitar o reordenar atributos sin tocar código. Si cambias el nombre de uno, " +
      "las demandas que ya lo tenían conservan el nombre antiguo. Si el nombre lleva «X minutos», el formulario pide los minutos.");
  }
  const validar = (hoja, col, valores) => {
    const t = tabla_(hoja), i = t.col(col);
    if (i < 0) return;
    hoja.getRange(2, i + 1, Math.max(hoja.getMaxRows() - 1, 1), 1)
      .setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(valores, true).setAllowInvalid(false).build());
  };
  validar(ss.getSheetByName(HOJAS.demandas), "estado", ESTADOS);
  validar(ss.getSheetByName(HOJAS.contactos), "estado", ESTADOS_CONTACTO);
  const dem = ss.getSheetByName(HOJAS.demandas), cab = tabla_(dem).cab;
  const privadas = ["nombre", "telefono", "correo", "circulos", "presupuesto_max", "motivo", "pagaria_mas", "calculadora",
    "consentimiento_datos", "consentimiento_publicar", "notas_internas", "clave_enlace", "token"];
  privadas.forEach((c) => { const i = cab.indexOf(c); if (i >= 0) dem.getRange(1, i + 1).setBackground("#f4c7c3"); });
  dem.getRange(1, 1).setNote("Columnas rojas: privadas, nunca salen a la web. Para publicar una demanda, llama al demandante, " +
    "comprueba presupuesto, financiación y plazo, y usa el menú Demandas → Verificar la demanda seleccionada.");
  try { onOpen(); } catch (e) { console.log("El menú aparecerá al recargar la hoja."); }
}

function onOpen() {
  SpreadsheetApp.getUi().createMenu("Demandas")
    .addItem("Nueva demanda", "nuevaDemanda")
    .addItem("Verificar la demanda seleccionada", "verificarSeleccionada")
    .addItem("Retirar la demanda seleccionada", "retirarSeleccionada")
    .addSeparator()
    .addItem("Ordenar contactos por encaje", "ordenarContactos")
    .addItem("Marcar las demandas caducadas", "marcarCaducadas")
    .addItem("Borrar datos privados caducados hace más de 90 días", "borrarCaducados")
    .addSeparator()
    .addItem("Crear la demanda de prueba D-000", "crearDemandaPrueba")
    .addToUi();
}

/** Crea la fila, el código y el enlace para enviar al demandante. */
function nuevaDemanda() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt("Nueva demanda", "Código de origen del enlace (quién lo genera). Déjalo vacío para «euporia».", ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const origen = (r.getResponseText() || "euporia").trim().slice(0, 30);
  const d = crearDemanda_(origen, {});
  mostrarEnlace_(d.codigo, d.enlace);
}

/** Crea la fila de una demanda nueva (estado «enlace enviado») y devuelve su código y su enlace de alta.
    extra: columnas que se rellenan ya (nombre, teléfono, correo… de una solicitud de enlace). */
function crearDemanda_(origen, extra) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const hoja = hoja_(HOJAS.demandas), t = tabla_(hoja);
    const max = t.filas.reduce((m, f) => {
      const n = parseInt(String(f[t.col("codigo")]).replace(/\D/g, ""), 10);
      return Number.isFinite(n) && n > m ? n : m;
    }, 0);
    const codigo = "D-" + String(max + 1).padStart(3, "0"), clave = aleatorio_(6);
    anadirFila_(hoja, Object.assign({}, extra, { codigo, clave_enlace: clave, token: aleatorio_(32), origen, fecha_alta: new Date(), estado: "enlace enviado" }));
    return { codigo, clave, enlace: enlaceNueva_(codigo, clave) };
  } finally { lock.releaseLock(); }
}

function enlaceNueva_(codigo, clave) { return AJUSTES.web + "/se-busca/nueva/?c=" + codigo + "-" + clave; }
function enlacePrivado_(token) { return AJUSTES.web + "/se-busca/nueva/?t=" + token; }

function mostrarEnlace_(codigo, url) {
  const html = HtmlService.createHtmlOutput(
    `<div style="font:14px Arial,sans-serif"><p>Enlace para el demandante de <b>${codigo}</b>. Cópialo y envíaselo:</p>
     <input id="u" value="${url}" readonly style="width:100%;padding:8px;font:14px monospace" onclick="this.select()">
     <p><button onclick="document.getElementById('u').select();document.execCommand('copy');this.textContent='Copiado'">Copiar</button></p>
     <p style="color:#555">Solo sirve para rellenar la demanda una vez. Al enviarla, el demandante recibe por correo su enlace privado para corregirla o retirarla.</p></div>`)
    .setWidth(520).setHeight(230);
  SpreadsheetApp.getUi().showModalDialog(html, "Nueva demanda " + codigo);
}

function filaSeleccionada_() {
  const ui = SpreadsheetApp.getUi(), hoja = SpreadsheetApp.getActiveSheet();
  const n = hoja.getActiveRange() ? hoja.getActiveRange().getRow() : 0;
  if (hoja.getName() !== HOJAS.demandas || n < 2) { ui.alert("Ve a la pestaña Demandas y haz clic en una celda de la demanda."); return null; }
  const t = tabla_(hoja), fila = t.filas[n - 2];
  if (!fila || !fila[t.col("codigo")]) { ui.alert("Esa fila está vacía."); return null; }
  return { ui, hoja, t, fila, n, codigo: String(fila[t.col("codigo")]) };
}

function verificarSeleccionada() {
  const s = filaSeleccionada_();
  if (!s) return;
  const v = (c) => s.fila[s.t.col(c)];
  const faltan = [];
  if (!v("fecha_envio")) faltan.push("el demandante todavía no ha enviado el formulario");
  if (!v("consentimiento_publicar")) faltan.push("no ha aceptado publicar la ficha ciega");
  if (!v("zonas_publicas")) faltan.push("no tiene zonas");
  if (faltan.length) { s.ui.alert("No se puede verificar " + s.codigo, "✗ " + faltan.join("\n✗ "), s.ui.ButtonSet.OK); return; }
  const ok = s.ui.alert("¿Verificar " + s.codigo + "?",
    "Confirma que has llamado y que presupuesto, financiación y plazo son coherentes. La ficha ciega se publicará en /se-busca/ durante " +
    AJUSTES.diasVigencia + " días.", s.ui.ButtonSet.YES_NO);
  if (ok !== s.ui.Button.YES) return;
  const hoy = new Date();
  poner_(s.hoja, s.n, s.t, { estado: "verificada", fecha_verificacion: hoy, caducidad: sumarDias_(hoy, AJUSTES.diasVigencia), fecha_actualizacion: hoy });
  s.ui.alert(s.codigo + " verificada", "Compruébala en " + AJUSTES.web + "/se-busca/ficha/?d=" + s.codigo, s.ui.ButtonSet.OK);
}

function retirarSeleccionada() {
  const s = filaSeleccionada_();
  if (!s) return;
  if (s.ui.alert("¿Retirar " + s.codigo + "?", "Dejará de verse en la web. La fila se queda en la hoja.", s.ui.ButtonSet.YES_NO) !== s.ui.Button.YES) return;
  poner_(s.hoja, s.n, s.t, { estado: "retirada", fecha_actualizacion: new Date() });
}

function ordenarContactos() {
  const hoja = hoja_(HOJAS.contactos), t = tabla_(hoja);
  if (hoja.getLastRow() < 3) return;
  hoja.getRange(2, 1, hoja.getLastRow() - 1, hoja.getLastColumn()).sort({ column: t.col("puntuacion") + 1, ascending: false });
}

function marcarCaducadas() {
  const hoja = hoja_(HOJAS.demandas), t = tabla_(hoja), hoy = new Date();
  let n = 0;
  t.filas.forEach((f, i) => {
    if (f[t.col("estado")] === "verificada" && f[t.col("caducidad")] && new Date(f[t.col("caducidad")]) < hoy) {
      poner_(hoja, i + 2, t, { estado: "caducada" }); n++;
    }
  });
  SpreadsheetApp.getUi().alert(n ? n + " demandas marcadas como caducadas." : "No hay demandas caducadas sin marcar.");
}

/** Borra los datos privados de las demandas caducadas o retiradas hace más de 90 días. Deja la fila para las cuentas. */
function borrarCaducados() {
  const ui = SpreadsheetApp.getUi();
  if (ui.alert("Borrar datos privados", "Se vacían nombre, teléfono, correo, círculos exactos, presupuesto máximo, motivo, " +
    "lo que pagaría de más y la calculadora de las demandas caducadas o retiradas hace más de " + AJUSTES.diasConservacion +
    " días. No se puede deshacer.", ui.ButtonSet.YES_NO) !== ui.Button.YES) return;
  const hoja = hoja_(HOJAS.demandas), t = tabla_(hoja), limite = sumarDias_(new Date(), -AJUSTES.diasConservacion);
  let n = 0;
  t.filas.forEach((f, i) => {
    const estado = f[t.col("estado")];
    const desde = estado === "retirada" ? f[t.col("fecha_actualizacion")] : f[t.col("caducidad")];
    if ((estado === "caducada" || estado === "retirada") && desde && new Date(desde) < limite && f[t.col("nombre")] !== "") {
      poner_(hoja, i + 2, t, { nombre: "", telefono: "", correo: "", circulos: "", presupuesto_max: "", motivo: "", pagaria_mas: "",
        calculadora: "", token: "", notas_internas: "Datos privados borrados el " + new Date().toLocaleDateString("es-ES") });
      n++;
    }
  });
  ui.alert(n + " demandas limpiadas.");
}

/** Demanda de ejemplo, ya verificada, para probar la web. Bórrala cuando quieras (es una fila normal). */
function crearDemandaPrueba() {
  const hoja = hoja_(HOJAS.demandas), t = tabla_(hoja);
  if (t.filas.some((f) => f[t.col("codigo")] === "D-000")) { SpreadsheetApp.getUi().alert("D-000 ya existe."); return; }
  const d = DEMANDA_PRUEBA, hoy = new Date();
  const zonas = d.zonas.map((z) => Object.assign({}, z, { circulos: z.circulos.map(EuporiaLogica.normalizarCirculo) }));
  anadirFila_(hoja, Object.assign(columnasDeDatos_(d, zonas), {
    codigo: "D-000", clave_enlace: aleatorio_(6), token: aleatorio_(32), origen: "prueba", fecha_alta: hoy, estado: "verificada",
    fecha_envio: hoy, fecha_verificacion: hoy, caducidad: sumarDias_(hoy, AJUSTES.diasVigencia), fecha_actualizacion: hoy,
    consentimiento_datos: hoy, consentimiento_publicar: hoy, notas_internas: "Demanda de prueba: bórrala cuando quieras."
  }));
  SpreadsheetApp.getUi().alert("D-000 creada y verificada", "Mírala en " + AJUSTES.web + "/se-busca/ficha/?d=D-000", SpreadsheetApp.getUi().ButtonSet.OK);
}

const DEMANDA_PRUEBA = {
  zonas: [
    { n: 1, circulos: [{ lat: 39.48352, lon: -0.36164, r: 600, lugar: "Valencia · Benimaclet" }, { lat: 39.47618, lon: -0.36992, r: 450, lugar: "Valencia · Ciudad Jardín" }] },
    { n: 2, circulos: [{ lat: 39.47952, lon: -0.39672, r: 900, lugar: "Valencia · Campanar" }] },
    { n: 3, circulos: [{ lat: 39.50893, lon: -0.41662, r: 1500, lugar: "Burjassot" }] }
  ],
  tipo: "Piso", dormitorios: 3, banos: 2, m2: 90, presupuesto_desde: 260000, presupuesto_hasta: 300000, presupuesto_max: 305000,
  mes_entrada: "2027-06", forma_pago: "Hipoteca con aprobación previa", motivo: "Prueba",
  atributos: [
    { nombre: "Ascensor", grupo: "Acceso y vida diaria", cat: "imprescindible" },
    { nombre: "Garaje conectado con el ascensor", grupo: "Acceso y vida diaria", cat: "imprescindible" },
    { nombre: "Despacho", grupo: "Vivienda", cat: "necesario", alternativa: "Un cuarto dormitorio que se pueda cerrar" },
    { nombre: "Colegio o trabajo a X minutos", grupo: "Zona", cat: "necesario", alternativa: "Parada de metro a 5 minutos", detalle: "15" },
    { nombre: "Entrar a vivir sin obra", grupo: "Estado", cat: "valorable", intensidad: 3, pagaria: "hasta 10.000 €" },
    { nombre: "Terraza o balcón usable", grupo: "Exterior y luz", cat: "valorable", intensidad: 2, pagaria: "hasta 5.000 €" },
    { nombre: "Orientación sur o este", grupo: "Exterior y luz", cat: "valorable", intensidad: 1, pagaria: "nada" },
    { nombre: "Trastero", grupo: "Acceso y vida diaria", cat: "sacrificable" },
    { nombre: "Piscina o zona común", grupo: "Edificio y entorno", cat: "indiferente" }
  ],
  importa_libre: "Que los niños puedan ir solos andando al colegio.",
  calculadora: { precio_maximo: 304587, margen_tasacion: 4587, fecha: "prueba" },
  nombre: "PRUEBA · borrar", telefono: "", correo: ""
};

/* =====================================================================
   Web: lectura (solo datos públicos)
   ===================================================================== */
function doGet(e) {
  const p = (e && e.parameter) || {};
  try {
    if (p.accion === "demandas") return json_({ ok: true, demandas: demandasPublicas_().map(publica_) });
    if (p.accion === "demanda") {
      const f = demandasPublicas_().find((x) => x.codigo === String(p.d || "").toUpperCase());
      return json_(f ? { ok: true, demanda: publica_(f) } : { ok: false, error: "no_publicada" });
    }
    if (p.accion === "atributos") return json_({ ok: true, atributos: atributos_() });
    if (p.accion === "buscar") return json_(buscarLugar_(String(p.q || "")));
    if (p.accion === "crear_enlace") return paginaCrearEnlace_(p);
    return json_({ ok: true });
  } catch (err) {
    console.error(err);
    return json_({ ok: false });
  }
}

function atributos_() {
  const t = tabla_(hoja_(HOJAS.atributos));
  return t.filas.filter((f) => String(f[t.col("nombre")]).trim())
    .map((f) => ({ grupo: String(f[t.col("grupo")]).trim(), nombre: String(f[t.col("nombre")]).trim(), orden: Number(f[t.col("orden")]) || 999 }))
    .sort((a, b) => a.orden - b.orden);
}

/** Filas de demandas verificadas y no caducadas, como objetos {columna: valor}. */
function demandasPublicas_() {
  const t = tabla_(hoja_(HOJAS.demandas)), ahora = new Date();
  return t.filas.map((f) => objeto_(t, f))
    .filter((d) => d.codigo && d.estado === "verificada" && d.caducidad && new Date(d.caducidad) > ahora);
}

/** Lo ÚNICO que sale a la web de una demanda. */
function publica_(d) {
  const zonas = leerJSON_(d.zonas_publicas, []);
  const atributos = leerJSON_(d.atributos, [])
    .filter((a) => ["imprescindible", "necesario", "valorable"].includes(a.cat))
    .map((a) => ({ nombre: a.nombre, grupo: a.grupo, cat: a.cat, detalle: a.detalle || undefined,
      intensidad: a.cat === "valorable" ? Number(a.intensidad) || 1 : undefined,
      alternativa: a.cat === "necesario" && !vetado_(a.alternativa) ? String(a.alternativa || "") : undefined }));
  return {
    codigo: d.codigo, tipo: d.tipo, dormitorios: numero_(d.dormitorios), banos: numero_(d.banos), m2: numero_(d.m2_utiles_min),
    presupuestoDesde: numero_(d.presupuesto_desde), presupuestoHasta: numero_(d.presupuesto_hasta),
    mesEntrada: String(d.mes_entrada || ""), formaPago: d.forma_pago, municipios: String(d.municipios || ""),
    zonas: zonas, atributos: atributos, importa: vetado_(d.importa_libre) ? "" : String(d.importa_libre || ""),
    sabeCuanto: esSi_(d.sabe_cuanto_puede_pagar), verificada: fechaISO_(d.fecha_verificacion), caduca: fechaISO_(d.caducidad)
  };
}

/* =====================================================================
   Web: escritura
   ===================================================================== */
function doPost(e) {
  let d;
  try { d = JSON.parse((e && e.postData && e.postData.contents) || "{}"); } catch (err) { return json_({ ok: false, error: "json" }); }
  if (d.web) return json_({ ok: true });                       // trampa para bots
  try {
    switch (String(d.tipo || "")) {
      case "abrir": return json_(abrir_(d));
      case "guardar": return json_(guardar_(d));
      case "retirar": return json_(retirar_(d));
      case "encaje": return json_(encaje_(d));
      case "encaje_varias": return json_(encajeVarias_(d));
      case "contacto_propietario": return json_(contactoPropietario_(d));
      case "solicitud_enlace": return json_(solicitudEnlace_(d));
      default: return json_({ ok: false, error: "tipo desconocido" });
    }
  } catch (err) {
    console.error(err);
    return json_({ ok: false });
  }
}

/** Busca la fila por el enlace de alta (c = D-001-CLAVE) o por el enlace privado (t = TOKEN). */
function localizar_(d) {
  const hoja = hoja_(HOJAS.demandas), t = tabla_(hoja);
  let i = -1, modo = "";
  if (d.t && String(d.t).length >= 20) {
    i = t.filas.findIndex((f) => String(f[t.col("token")]) === String(d.t));
    modo = "privado";
  } else if (d.c) {
    const m = /^(D-\d{3,})-([A-Z0-9]{6})$/i.exec(String(d.c).trim());
    if (m) i = t.filas.findIndex((f) => String(f[t.col("codigo")]).toUpperCase() === m[1].toUpperCase()
      && String(f[t.col("clave_enlace")]).toUpperCase() === m[2].toUpperCase());
    modo = "alta";
  }
  if (i < 0) return null;
  return { hoja, t, n: i + 2, fila: objeto_(t, t.filas[i]), modo };
}

function abrir_(d) {
  const L = localizar_(d);
  if (!L) return { ok: false, error: "enlace_no_valido" };
  const f = L.fila;
  if (f.estado === "retirada") return { ok: false, error: "retirada" };
  if (L.modo === "alta" && f.estado !== "enlace enviado") return { ok: false, error: "ya_enviada" };
  return { ok: true, modo: L.modo, codigo: f.codigo, estado: f.estado, caducidad: fechaISO_(f.caducidad),
    datos: datosParaFormulario_(f), atributos: atributos_() };
}

function datosParaFormulario_(f) {
  const pagaria = leerJSON_(f.pagaria_mas, {});
  return {
    zonas: leerJSON_(f.circulos, []), tipo: f.tipo, dormitorios: f.dormitorios, banos: f.banos, m2: f.m2_utiles_min,
    presupuesto_desde: f.presupuesto_desde, presupuesto_hasta: f.presupuesto_hasta, presupuesto_max: f.presupuesto_max,
    mes_entrada: f.mes_entrada, forma_pago: f.forma_pago, motivo: f.motivo,
    atributos: leerJSON_(f.atributos, []).map((a) => Object.assign({}, a, { pagaria: pagaria[a.nombre] || "" })),
    importa_libre: f.importa_libre, calculadora: leerJSON_(f.calculadora, null),
    nombre: f.nombre, telefono: f.telefono, correo: f.correo,
    acepta_datos: !!f.consentimiento_datos, acepta_publicar: !!f.consentimiento_publicar
  };
}

/** Comprueba lo que manda el formulario. Con `final`, exige todo lo obligatorio. Devuelve "" o el motivo. */
function comprobar_(x, final) {
  const zonas = x.zonas || [];
  if (zonas.length > AJUSTES.maxZonas) return "Como máximo " + AJUSTES.maxZonas + " zonas.";
  for (const z of zonas) {
    const cs = z.circulos || [];
    if (cs.length > AJUSTES.maxCirculos) return "Como máximo " + AJUSTES.maxCirculos + " círculos por zona.";
    if (cs.some((c) => !isFinite(c.lat) || !isFinite(c.lon) || Math.abs(c.lat) > 90 || Math.abs(c.lon) > 180)) return "Hay un círculo sin posición.";
    if (cs.some((c) => c.r < AJUSTES.radioMin || c.r > AJUSTES.radioMax)) return "El radio va de 200 m a 10 km.";
    if (EuporiaLogica.areaZona(cs) > AJUSTES.areaMaxKm2 + 0.001) return "La zona " + z.n + " supera los " + AJUSTES.areaMaxKm2 + " km².";
  }
  const atr = x.atributos || [];
  if (atr.filter((a) => a.cat === "imprescindible").length > AJUSTES.maxImprescindibles) return "Como máximo " + AJUSTES.maxImprescindibles + " imprescindibles.";
  const v = vetado_([x.importa_libre].concat(atr.map((a) => a.alternativa || "")));
  if (v) return "El texto contiene «" + v + "»: la ficha no puede hablar de eso.";
  if (!final) return "";
  if (!zonas.length || !(zonas[0].circulos || []).length) return "Falta dibujar la zona 1.";
  if (atr.some((a) => a.cat === "necesario" && !String(a.alternativa || "").trim())) return "Falta la alternativa de algún necesario.";
  if (!x.tipo || !x.presupuesto_hasta || !x.mes_entrada || !x.forma_pago) return "Faltan datos del paso 3.";
  if (!x.nombre || !x.telefono || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(x.correo || ""))) return "Faltan tus datos de contacto.";
  if (!x.acepta_datos || !x.acepta_publicar) return "Faltan los consentimientos.";
  return "";
}

/** Pasa lo que llega del formulario a columnas. `zonas` son las exactas ya normalizadas (con «lugar» si se conoce). */
function columnasDeDatos_(x, zonas) {
  const atr = (x.atributos || []).filter((a) => a && a.nombre && CATEGORIAS.includes(a.cat)).map((a) => ({
    nombre: String(a.nombre).slice(0, 120), grupo: String(a.grupo || "").slice(0, 60), cat: a.cat,
    intensidad: a.cat === "valorable" ? Math.min(3, Math.max(1, Number(a.intensidad) || 1)) : undefined,
    alternativa: a.cat === "necesario" ? String(a.alternativa || "").slice(0, 200) : undefined,
    detalle: a.detalle ? String(a.detalle).replace(/\D/g, "").slice(0, 3) : undefined
  }));
  const pagaria = {};
  (x.atributos || []).forEach((a) => { if (a && a.cat === "valorable" && PAGARIA.includes(a.pagaria)) pagaria[a.nombre] = a.pagaria; });
  const publicas = zonas.map((z) => ({ n: z.n, lugares: unicos_(z.circulos.map((c) => c.lugar).filter(Boolean)),
    circulos: z.circulos.map(EuporiaLogica.difuminar) }));
  const municipios = unicos_(zonas.flatMap((z) => z.circulos.map((c) => String(c.lugar || "").split(" · ")[0]).filter(Boolean)));
  const calc = x.calculadora && typeof x.calculadora === "object" ? x.calculadora : null;
  return {
    municipios: municipios.join(", "), zonas_publicas: JSON.stringify(publicas), tipo: x.tipo,
    dormitorios: entero_(x.dormitorios), banos: entero_(x.banos), m2_utiles_min: entero_(x.m2),
    presupuesto_desde: entero_(x.presupuesto_desde), presupuesto_hasta: entero_(x.presupuesto_hasta),
    mes_entrada: /^\d{4}-\d{2}$/.test(String(x.mes_entrada || "")) ? x.mes_entrada : "",
    forma_pago: FORMAS_PAGO.includes(x.forma_pago) ? x.forma_pago : "", atributos: JSON.stringify(atr),
    importa_libre: String(x.importa_libre || "").slice(0, 600), sabe_cuanto_puede_pagar: calc ? "sí" : "no",
    nombre: x.nombre, telefono: x.telefono, correo: x.correo,
    circulos: JSON.stringify(zonas), presupuesto_max: entero_(x.presupuesto_max), motivo: String(x.motivo || "").slice(0, 300),
    pagaria_mas: JSON.stringify(pagaria), calculadora: calc ? JSON.stringify(calc).slice(0, 4000) : ""
  };
}

function guardar_(d) {
  const x = d.datos || {}, final = !!d.final;
  const zonas = (x.zonas || []).slice(0, AJUSTES.maxZonas).map((z, i) => ({ n: i + 1,
    circulos: (z.circulos || []).slice(0, AJUSTES.maxCirculos).map((c) => Object.assign(EuporiaLogica.normalizarCirculo(c), c.lugar ? { lugar: String(c.lugar).slice(0, 120) } : {})) }));
  x.zonas = zonas;
  const error = comprobar_(x, final);
  if (error) return { ok: false, error: "datos", mensaje: error };

  let L = localizar_(d);
  if (!L) return { ok: false, error: "enlace_no_valido" };
  if (L.fila.estado === "retirada") return { ok: false, error: "retirada" };
  if (L.modo === "alta" && L.fila.estado !== "enlace enviado") return { ok: false, error: "ya_enviada" };

  // Municipio y barrio del centro de cada círculo: solo al enviar (o al cambiar los círculos de una demanda ya enviada),
  // en el servidor, fuera del bloqueo de la hoja y respetando una petición por segundo.
  const anteriores = leerJSON_(L.fila.circulos, []);
  const lugarAnterior = {};
  anteriores.forEach((z) => (z.circulos || []).forEach((c) => { if (c.lugar) lugarAnterior[c.lat + "," + c.lon] = c.lugar; }));
  zonas.forEach((z) => z.circulos.forEach((c) => { if (!c.lugar && lugarAnterior[c.lat + "," + c.lon]) c.lugar = lugarAnterior[c.lat + "," + c.lon]; }));
  const enviada = final || L.fila.estado !== "enlace enviado";
  if (enviada) zonas.forEach((z) => z.circulos.forEach((c) => { if (!c.lugar) c.lugar = lugarDe_(c.lat, c.lon); }));

  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  let aviso = "";
  try {
    L = localizar_(d);                                            // relee por si ha cambiado mientras tanto
    const cols = columnasDeDatos_(x, zonas), ahora = new Date();
    cols.fecha_actualizacion = ahora;
    if (x.acepta_datos && !L.fila.consentimiento_datos) cols.consentimiento_datos = ahora;
    if (x.acepta_publicar && !L.fila.consentimiento_publicar) cols.consentimiento_publicar = ahora;
    if (final && L.fila.estado === "enlace enviado") { cols.estado = "pendiente"; cols.fecha_envio = ahora; aviso = "nueva"; }
    else if (L.modo === "privado" && L.fila.estado === "verificada") {
      // Si cambian presupuesto, forma de pago o zonas, vuelve a «pendiente» hasta que la verifiques otra vez
      const cambia = String(cols.presupuesto_desde) !== String(L.fila.presupuesto_desde) || String(cols.presupuesto_hasta) !== String(L.fila.presupuesto_hasta)
        || String(cols.presupuesto_max) !== String(L.fila.presupuesto_max) || cols.forma_pago !== L.fila.forma_pago
        || JSON.stringify(zonas.map((z) => z.circulos.map((c) => [c.lat, c.lon, c.r]))) !== JSON.stringify(anteriores.map((z) => (z.circulos || []).map((c) => [c.lat, c.lon, c.r])));
      if (cambia) { cols.estado = "pendiente"; aviso = "modificada"; }
    }
    poner_(L.hoja, L.n, L.t, cols);
  } finally { lock.releaseLock(); }

  try {
    if (aviso === "nueva") {
      avisar_("Euporia · nueva demanda", "Hay una demanda nueva para verificar: <strong>" + L.fila.codigo + "</strong>.");
      correoDemandante_(x, L.fila.codigo, L.fila.token);
    } else if (aviso === "modificada") {
      avisar_("Euporia · demanda modificada", "<strong>" + L.fila.codigo + "</strong> ha cambiado presupuesto, forma de pago o zonas y ha vuelto a «pendiente». Verifícala de nuevo para publicarla.");
    }
  } catch (err) { console.error(err); }
  return { ok: true, codigo: L.fila.codigo, estado: aviso === "nueva" || aviso === "modificada" ? "pendiente" : L.fila.estado };
}

function retirar_(d) {
  if (!d.t) return { ok: false, error: "enlace_no_valido" };
  const L = localizar_({ t: d.t });
  if (!L) return { ok: false, error: "enlace_no_valido" };
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { poner_(L.hoja, L.n, L.t, { estado: "retirada", fecha_actualizacion: new Date() }); } finally { lock.releaseLock(); }
  try { avisar_("Euporia · demanda retirada", "El demandante ha retirado <strong>" + L.fila.codigo + "</strong> desde su enlace privado."); } catch (e) { console.error(e); }
  return { ok: true };
}

/* ---------- Encaje con la casa de un propietario ---------- */
function demandaExacta_(f) { return { zonas: leerJSON_(f.circulos, []), atributos: leerJSON_(f.atributos, []) }; }
function demandaDifuminada_(f) { return { zonas: leerJSON_(f.zonas_publicas, []), atributos: leerJSON_(f.atributos, []) }; }

function casa_(d) {
  const punto = d.punto && isFinite(d.punto.lat) && isFinite(d.punto.lon) ? { lat: Number(d.punto.lat), lon: Number(d.punto.lon) } : null;
  const respuestas = {};
  Object.entries(d.respuestas || {}).forEach(([k, v]) => { if (["si", "no", "obra", "alternativa"].includes(v)) respuestas[String(k).slice(0, 120)] = v; });
  return { punto, respuestas };
}

/** Lo que ve el propietario. Se calcula con los círculos DIFUMINADOS: con los exactos, moviendo el punto
    se podría adivinar dónde están. La puntuación exacta solo te llega a ti, con el contacto. */
function vistaPropietario_(r) {
  return { pct: r.pct, cumple: r.cumple, total: r.total, fallos: r.fallos, conObra: r.conObra, fueraDeZona: r.fueraDeZona };
}

function encaje_(d) {
  const f = demandasPublicas_().find((x) => x.codigo === String(d.d || "").toUpperCase());
  if (!f) return { ok: false, error: "no_publicada" };
  return { ok: true, encaje: vistaPropietario_(EuporiaLogica.puntuar(demandaDifuminada_(f), casa_(d), AJUSTES.pesos)) };
}

function encajeVarias_(d) {
  const casa = casa_(d);
  const lista = demandasPublicas_().filter((f) => f.codigo !== String(d.excluir || ""))
    .map((f) => Object.assign({ demanda: publica_(f) }, vistaPropietario_(EuporiaLogica.puntuar(demandaDifuminada_(f), casa, AJUSTES.pesos, true))))
    .filter((x) => !x.fallos.length && x.total > 0)
    .sort((a, b) => b.pct - a.pct).slice(0, 12);
  return { ok: true, demandas: lista };
}

function contactoPropietario_(d) {
  if (String(d.acepta_condiciones) !== "sí" || String(d.acepta_privacidad) !== "sí") return { ok: false, error: "sin consentimiento" };
  if (!d.nombre || !(d.telefono || d.correo)) return { ok: false, error: "datos" };
  const f = demandasPublicas_().find((x) => x.codigo === String(d.d || "").toUpperCase());
  if (!f) return { ok: false, error: "no_publicada" };
  const casa = casa_(d);
  const exacta = EuporiaLogica.puntuar(demandaExacta_(f), casa, AJUSTES.pesos);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    anadirFila_(hoja_(HOJAS.contactos), {
      fecha: new Date(), demanda: f.codigo, puntuacion: exacta.puntos, porcentaje: exacta.pct,
      fuera_de_zona: exacta.fueraDeZona ? "FUERA DE ZONA" : "", imprescindibles_que_faltan: exacta.fallos.join("; "),
      con_obra: exacta.conObra.join("; "), nombre: d.nombre, telefono: d.telefono, correo: d.correo,
      precio_orientativo: entero_(d.precio), punto: casa.punto ? casa.punto.lat.toFixed(5) + ", " + casa.punto.lon.toFixed(5) : "",
      respuestas: JSON.stringify(casa.respuestas), mensaje: d.mensaje, acepta_condiciones: "sí", acepta_privacidad: "sí",
      pagina: d.pagina, estado: "nuevo"
    });
  } finally { lock.releaseLock(); }
  try {
    avisar_("Euporia · propietario para " + f.codigo + " · " + exacta.pct + " %" + (exacta.fueraDeZona ? " · fuera de zona" : ""),
      "Un propietario cree que su casa encaja con <strong>" + f.codigo + "</strong>. Encaje: " + exacta.pct + " %" +
      (exacta.fallos.length ? ". Le falta: " + exacta.fallos.join(", ") : "") + ". Nada se ha enviado al demandante.");
  } catch (e) { console.error(e); }
  return { ok: true, encaje: vistaPropietario_(EuporiaLogica.puntuar(demandaDifuminada_(f), casa, AJUSTES.pesos)) };
}

function solicitudEnlace_(d) {
  if (String(d.acepta_privacidad) !== "sí" || !d.nombre || !d.contacto) return { ok: false, error: "datos" };
  const id = aleatorio_(10);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const hoja = hoja_(HOJAS.solicitudes);
    asegurarColumna_(hoja, "id");
    anadirFila_(hoja, { fecha: new Date(), nombre: d.nombre, contacto: d.contacto, mensaje: d.mensaje,
      calculadora: d.calculadora ? JSON.stringify(d.calculadora).slice(0, 4000) : "", acepta_privacidad: "sí", pagina: d.pagina, estado: "nueva", id: id });
  } finally { lock.releaseLock(); }
  try {
    const nombre = String(d.nombre).split(/\s+/)[0].replace(/[<>&"]/g, "");
    avisar_("Euporia · solicitud de enlace de demanda",
      "<strong>" + nombre + "</strong> pide un enlace para crear su ficha de demanda" + (d.calculadora ? ", y ha hecho la calculadora" : "") + ".",
      { texto: "Crear su enlace", url: urlCrearEnlace_(id) });
  } catch (e) { console.error(e); }
  return { ok: true };
}

/* ---------- «Crear su enlace» desde el correo ----------
   El botón del correo abre esta página (en el propio Apps Script, con el diseño de Euporia). Va firmado con una clave
   secreta del script, así que solo funciona desde tu correo: nadie puede crear demandas probando direcciones. */
function firma_(texto) {
  const props = PropertiesService.getScriptProperties();
  let secreto = props.getProperty("FIRMA");
  if (!secreto) { secreto = aleatorio_(32); props.setProperty("FIRMA", secreto); }
  return Utilities.base64EncodeWebSafe(Utilities.computeHmacSha256Signature(String(texto), secreto)).slice(0, 22);
}
function urlCrearEnlace_(id) {
  return ScriptApp.getService().getUrl() + "?accion=crear_enlace&s=" + encodeURIComponent(id) + "&f=" + firma_("s:" + id);
}

function paginaCrearEnlace_(p) {
  const id = String(p.s || "");
  if (!id || p.f !== firma_("s:" + id)) return paginaEuporia_("Enlace no válido", "<p>Este botón no es válido. Ábrelo desde el correo de aviso.</p>");
  const hoja = hoja_(HOJAS.solicitudes), t = tabla_(hoja);
  const i = t.filas.findIndex((f) => String(f[t.col("id")]) === id);
  if (i < 0) return paginaEuporia_("No encuentro la solicitud", "<p>Puede que se haya borrado de la pestaña Solicitudes de enlace.</p>");
  const s = objeto_(t, t.filas[i]);
  let codigo = String(s.demanda_creada || ""), enlace = "", aviso = "";
  if (codigo) {
    const dem = tabla_(hoja_(HOJAS.demandas)), fila = dem.filas.map((f) => objeto_(dem, f)).find((x) => x.codigo === codigo);
    if (fila && fila.estado === "enlace enviado") enlace = enlaceNueva_(codigo, fila.clave_enlace);
    else aviso = fila ? "Esta persona ya rellenó su demanda " + codigo + " (estado: " + fila.estado + ")." : "La demanda " + codigo + " ya no está en la hoja.";
  } else {
    const contacto = String(s.contacto || "").trim(), esCorreo = /@/.test(contacto);
    const d = crearDemanda_("solicitud web", { nombre: s.nombre, telefono: esCorreo ? "" : contacto, correo: esCorreo ? contacto : "",
      notas_internas: s.mensaje ? "Dónde busca (al pedir el enlace): " + s.mensaje : "" });
    codigo = d.codigo; enlace = d.enlace;
    poner_(hoja, i + 2, t, { demanda_creada: codigo, estado: "enlace creado" });
  }
  const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const contacto = String(s.contacto || "").trim(), esCorreo = /@/.test(contacto);
  let tel = contacto.replace(/\D/g, ""); if (tel.length === 9) tel = "34" + tel;
  const nombre = String(s.nombre || "").split(/\s+/)[0];
  const calc = leerJSON_(s.calculadora, null);
  const mensaje = "Hola " + nombre + ", te escribo de Euporia. Aquí tienes tu enlace para crear tu ficha de demanda: " + enlace +
    "\nSon unos diez minutos y se guarda al pasar de paso. Cuando la envíes, te llamamos para verificarla.";
  const datos = "<dl class=\"datos\">" +
    "<div><dt>Nombre</dt><dd>" + esc(s.nombre) + "</dd></div><div><dt>Contacto</dt><dd>" + esc(contacto) + "</dd></div>" +
    (s.mensaje ? "<div class=\"ancho\"><dt>Dónde busca</dt><dd>" + esc(s.mensaje) + "</dd></div>" : "") +
    (calc && calc.precio_maximo ? "<div class=\"ancho\"><dt>Calculadora</dt><dd>Precio máximo " + esc(Number(calc.precio_maximo).toLocaleString("es-ES")) +
      " € · margen sobre la tasación " + esc(Number(calc.margen_tasacion).toLocaleString("es-ES")) + " €</dd></div>" : "") +
    "<div><dt>Pidió el enlace</dt><dd>" + esc(fechaISO_(s.fecha).split("-").reverse().join("/")) + "</dd></div></dl>";
  const acciones = enlace ? "<p class=\"ref\">" + esc(codigo) + "</p>" +
    "<p>Su ficha de demanda está creada, con su nombre y contacto ya puestos. Elige cómo seguir:</p>" +
    "<div class=\"botones\"><a class=\"btn\" target=\"_blank\" href=\"" + esc(enlace) + "\">Rellenar el formulario ahora</a>" +
    (tel.length >= 11 && !esCorreo ? "<a class=\"btn ghost\" target=\"_blank\" href=\"https://wa.me/" + tel + "?text=" + encodeURIComponent(mensaje) + "\">Enviar por WhatsApp</a>" : "") +
    (esCorreo ? "<a class=\"btn ghost\" target=\"_blank\" href=\"mailto:" + esc(contacto) + "?subject=" + encodeURIComponent("Tu ficha de demanda · Euporia") +
      "&body=" + encodeURIComponent(mensaje) + "\">Enviar por correo</a>" : "") +
    "<button class=\"btn ghost\" type=\"button\" onclick=\"var i=document.getElementById('u');i.select();document.execCommand('copy');this.textContent='Copiado'\">Copiar enlace</button></div>" +
    "<input id=\"u\" readonly value=\"" + esc(enlace) + "\" onclick=\"this.select()\">" +
    "<p class=\"nota\">«Rellenar el formulario ahora» sirve si la estás atendiendo por teléfono. Si se lo envías, lo rellena ella desde su móvil.</p>"
    : "<p class=\"nota\">" + esc(aviso) + "</p>";
  return paginaEuporia_("Ficha de demanda para " + nombre, datos + acciones);
}

/** Página con el aspecto de euporia.es (tono oscuro del ala off-market). */
function paginaEuporia_(titulo, cuerpo) {
  const html = "<!doctype html><html lang=\"es\"><head><meta charset=\"utf-8\"><title>Euporia</title>" +
    "<link href=\"https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Jost:wght@400;500&display=swap\" rel=\"stylesheet\">" +
    "<style>" +
    ":root{--bg:#141210;--bg2:#1d1a16;--fg:#f0e8d4;--soft:#bdb4a0;--gold:#c9a84c;--line:rgba(201,168,76,.38)}" +
    "*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:400 17px/1.6 Jost,system-ui,sans-serif}" +
    "header{border-bottom:1px solid var(--line);padding:16px 20px}header b{font:600 26px Cormorant Garamond,Georgia,serif}" +
    "main{max-width:640px;margin:0 auto;padding:28px 20px 60px}h1{font:500 clamp(30px,6vw,42px)/1.1 Cormorant Garamond,Georgia,serif;margin:0 0 18px}" +
    ".ref{font:500 28px Cormorant Garamond,Georgia,serif;color:var(--gold);margin:22px 0 4px}" +
    ".datos{display:grid;grid-template-columns:1fr 1fr;gap:12px 18px;margin:0;padding:16px 0;border-top:1px solid var(--line);border-bottom:1px solid var(--line)}" +
    ".datos .ancho{grid-column:1/-1}dt{font-size:13px;color:var(--soft)}dd{margin:0}" +
    ".botones{display:flex;flex-wrap:wrap;gap:10px;margin:16px 0}" +
    ".btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:10px 20px;border:1px solid var(--gold);border-radius:3px;" +
    "background:var(--gold);color:var(--bg);font:500 15px Jost,sans-serif;text-decoration:none;cursor:pointer}" +
    ".btn.ghost{background:transparent;color:var(--fg);border-color:var(--line)}" +
    "input{width:100%;min-height:44px;padding:8px 10px;background:var(--bg2);color:var(--fg);border:1px solid var(--line);border-radius:3px;font:14px monospace}" +
    ".nota{font-size:14px;color:var(--soft);border-left:2px solid var(--gold);padding-left:12px;margin-top:18px}" +
    "@media(max-width:520px){.datos{grid-template-columns:1fr}.btn{width:100%}}" +
    "</style></head><body><header><b>Euporia</b></header><main><h1>" + String(titulo).replace(/[<>&]/g, "") + "</h1>" + cuerpo + "</main></body></html>";
  return HtmlService.createHtmlOutput(html).setTitle("Euporia · ficha de demanda")
    .addMetaTag("viewport", "width=device-width, initial-scale=1");
}

function asegurarColumna_(hoja, nombre) {
  const cab = hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0].map(String);
  if (!cab.includes(nombre)) hoja.getRange(1, cab.length + 1).setValue(nombre).setFontWeight("bold");
}

/* =====================================================================
   Lugares: Nominatim (OpenStreetMap)
   Política: una petición por segundo como máximo para toda la web, identificación y atribución.
   Se busca solo al pulsar «Buscar» (sin autocompletar) y las respuestas se guardan 6 horas.
   ===================================================================== */
function peticionLugares_(ruta, params) {
  const P = AJUSTES.lugares;
  const q = Object.entries(Object.assign({ format: "jsonv2", "accept-language": "es", email: P.email }, params))
    .map(([k, v]) => encodeURIComponent(k) + "=" + encodeURIComponent(v)).join("&");
  const url = P.url + ruta + "?" + q;
  const cache = CacheService.getScriptCache(), clave = "n:" + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, url));
  const guardado = cache.get(clave);
  if (guardado) return JSON.parse(guardado);
  const lock = LockService.getDocumentLock() || LockService.getScriptLock();   // un turno para toda la web
  lock.waitLock(25000);
  try {
    const props = PropertiesService.getScriptProperties();
    const espera = P.msEntrePeticiones - (Date.now() - Number(props.getProperty("lugares_ultima") || 0));
    if (espera > 0) Utilities.sleep(espera);
    const r = UrlFetchApp.fetch(url, { muteHttpExceptions: true, headers: { "User-Agent": P.agente, Referer: AJUSTES.web + "/" } });
    props.setProperty("lugares_ultima", String(Date.now()));
    if (r.getResponseCode() !== 200) { console.warn("Lugares " + r.getResponseCode() + ": " + r.getContentText().slice(0, 200)); return null; }
    const datos = JSON.parse(r.getContentText());
    try { cache.put(clave, JSON.stringify(datos), 21600); } catch (e) { /* respuesta demasiado grande para la caché */ }
    return datos;
  } finally { lock.releaseLock(); }
}

function buscarLugar_(q) {
  q = q.trim().slice(0, 120);
  if (q.length < 2) return { ok: true, lugares: [] };
  const r = peticionLugares_("/search", { q: q, countrycodes: AJUSTES.lugares.pais, limit: 6, addressdetails: 0 });
  if (!r) return { ok: false, error: "lugares" };
  return { ok: true, lugares: r.map((x) => ({ nombre: x.display_name, lat: Number(x.lat), lon: Number(x.lon),
    caja: (x.boundingbox || []).map(Number) })) };
}

/** «Municipio · Barrio» (o solo el municipio) del centro de un círculo. */
function lugarDe_(lat, lon) {
  try {
    const r = peticionLugares_("/reverse", { lat: lat, lon: lon, zoom: 16, addressdetails: 1 });
    const a = (r && r.address) || {};
    const municipio = a.city || a.town || a.village || a.municipality || a.hamlet || a.county || "";
    const barrio = a.suburb || a.neighbourhood || a.quarter || a.city_district || "";
    return [municipio, barrio && barrio !== municipio ? barrio : ""].filter(Boolean).join(" · ");
  } catch (e) {
    console.error(e);
    return "";
  }
}

/* =====================================================================
   Correos
   ===================================================================== */
/** Aviso para ti. boton (opcional): { texto, url } → botón principal; la hoja queda como enlace secundario. */
function avisar_(asunto, html, boton) {
  const destino = AJUSTES.avisarA === "yo" ? Session.getEffectiveUser().getEmail() : AJUSTES.avisarA;
  if (!destino) return;
  const url = SpreadsheetApp.getActiveSpreadsheet().getUrl();
  const principal = boton ? "<p style=\"margin:22px 0\"><a href=\"" + boton.url + "\" style=\"display:inline-block;background:#c9a84c;color:#141210;" +
    "padding:12px 22px;border-radius:3px;text-decoration:none;font-weight:bold\">" + boton.texto + "</a></p>" : "";
  MailApp.sendEmail({ to: destino, subject: asunto,
    body: html.replace(/<[^>]+>/g, "") + "\n" + (boton ? boton.texto + ": " + boton.url + "\n" : "") + "Hoja: " + url,
    htmlBody: plantilla_(asunto.replace("Euporia · ", ""), "<p>" + html + "</p>" + principal +
      "<p><a href=\"" + url + "\" style=\"color:#2f5d7c\">Abrir la hoja</a></p>") });
}

function correoDemandante_(x, codigo, token) {
  const destino = String(x.correo || "").trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(destino)) return;
  const nombre = String(x.nombre || "").split(" ")[0].replace(/[<>&"]/g, "");
  const enlace = enlacePrivado_(token);
  const texto = "Hemos recibido tu demanda " + codigo + ". Te llamaremos para comprobar contigo presupuesto, financiación y plazo. " +
    "Hasta entonces no se publica nada; después, solo la ficha ciega, sin tus datos.";
  MailApp.sendEmail({
    to: destino, subject: "Tu demanda " + codigo + " · Euporia", name: "Euporia", replyTo: AJUSTES.responderA,
    body: (nombre ? "Hola, " + nombre + ":" : "Hola:") + "\n\n" + texto + "\n\nTu enlace privado para corregirla, renovarla o retirarla (no lo compartas):\n" + enlace + "\n\nEuporia\n" + AJUSTES.web,
    htmlBody: plantilla_(nombre ? "Hola, " + nombre + ":" : "Hola:", "<p>" + texto + "</p><p>Tu enlace privado para corregirla, renovarla o retirarla. No lo compartas: quien lo tenga puede cambiar tu demanda.</p>" +
      "<p><a href=\"" + enlace + "\" style=\"color:#2f5d7c\">Abrir mi demanda</a></p>")
  });
}

function plantilla_(titulo, contenido) {
  return `<div style="background:#f6f5f2;padding:24px 12px;font-family:Georgia,'Times New Roman',serif;color:#1f2328">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #d6d3cc;padding:28px">
      <div style="font-size:24px;margin-bottom:18px">Euporia</div>
      <div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55">
        <p style="margin-top:0"><strong>${titulo}</strong></p>${contenido}
      </div>
    </div>
    <p style="max-width:560px;margin:14px auto 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#57606a">
      Euporia · <a href="https://euporia.es" style="color:#57606a">euporia.es</a> ·
      <a href="https://euporia.es/aviso-legal/" style="color:#57606a">Privacidad</a></p>
  </div>`;
}

/* =====================================================================
   Utilidades
   ===================================================================== */
function hoja_(nombre) {
  const h = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nombre);
  if (!h) throw new Error("Falta la pestaña " + nombre + ": ejecuta configurar.");
  return h;
}
function tabla_(hoja) {
  const datos = hoja.getDataRange().getValues();
  const cab = (datos.shift() || []).map(String);
  return { cab, filas: datos, col: (n) => cab.indexOf(n) };
}
function objeto_(t, fila) { const o = {}; t.cab.forEach((c, i) => { o[c] = fila[i]; }); return o; }
function anadirFila_(hoja, datos) {
  const cab = tabla_(hoja).cab;
  hoja.appendRow(cab.map((c) => limpiar_(datos[c])));
}
function poner_(hoja, n, t, valores) {
  Object.entries(valores).forEach(([c, v]) => { const i = t.col(c); if (i >= 0) hoja.getRange(n, i + 1).setValue(limpiar_(v)); });
}
function limpiar_(v) {
  if (v == null) return "";
  if (typeof v === "number" || v instanceof Date) return v;
  let s = String(v).slice(0, 45000);
  if (!/^[\[{]/.test(s)) s = s.slice(0, AJUSTES.maxLongitud);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
}
function leerJSON_(v, defecto) { try { return v ? JSON.parse(v) : defecto; } catch (e) { return defecto; } }
function numero_(v) { return v === "" || v == null || isNaN(Number(v)) ? undefined : Number(v); }
function entero_(v) { const n = parseInt(String(v == null ? "" : v).replace(/[^\d]/g, ""), 10); return Number.isFinite(n) ? n : ""; }
function esSi_(v) { return ["si", "sí", "true", "x"].includes(String(v).trim().toLowerCase()); }
function unicos_(a) { return a.filter((x, i) => a.indexOf(x) === i); }
function sumarDias_(f, n) { const d = new Date(f); d.setDate(d.getDate() + n); return d; }
function fechaISO_(v) { if (!v) return ""; const d = new Date(v); return isNaN(d) ? "" : Utilities.formatDate(d, "Europe/Madrid", "yyyy-MM-dd"); }
function aleatorio_(n) {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  while (s.length < n) Utilities.getUuid().replace(/-/g, "").split("").forEach((h, i, arr) => {
    if (s.length < n && i % 2 === 0) s += abc[parseInt(h + arr[i + 1], 16) % abc.length];
  });
  return s;
}
function vetado_(textos) { return EuporiaLogica.terminoVetado([].concat(textos || []), AJUSTES.terminosVetados); }
function json_(obj) { return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON); }

/* =====================================================================
   Lógica común (copiada de estaticos/demandas-logica.js; build.py comprueba que coinciden)
   ===================================================================== */
// === LÓGICA COMÚN · inicio ===
(function (raiz) {
  // Pesos de la puntuación de encaje. Son un punto de partida: se ajustan con casos reales.
  const PESOS = {
    zona: [3, 2, 1],          // dentro de un círculo de la zona 1, 2 o 3
    necesario: 2,             // necesario cumplido
    necesarioAlternativa: 1,  // necesario cumplido con la alternativa que acepta
    valorable: [1, 2, 3],     // según su intensidad (1, 2 o 3 estrellas)
    conObra: 0.5              // «Con obra»: parte de los puntos (supuesto, a revisar)
  };
  const R_TIERRA = 6371008.8;
  const rad = (g) => (g * Math.PI) / 180;

  /** Distancia en metros entre dos puntos (fórmula del semiverseno). */
  function distancia(lat1, lon1, lat2, lon2) {
    const dLat = rad(lat2 - lat1), dLon = rad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
    return 2 * R_TIERRA * Math.asin(Math.min(1, Math.sqrt(a)));
  }

  /** Suma de las áreas de los círculos de una zona, en km². */
  function areaZona(circulos) {
    return (circulos || []).reduce((s, c) => s + Math.PI * (c.r / 1000) ** 2, 0);
  }

  const redondear = (n, d) => Math.round(n * 10 ** d) / 10 ** d;

  /** Círculo tal como se guarda: 5 decimales y radio en metros enteros. */
  function normalizarCirculo(c) {
    return { lat: redondear(Number(c.lat), 5), lon: redondear(Number(c.lon), 5), r: Math.round(Number(c.r)) };
  }

  /** Círculo público: centro a 2 decimales (≈ 1 km) y radio = mayor entre 1 km y el real + 1 km.
      Así el círculo público siempre contiene al real y no deja adivinar su centro. */
  function difuminar(c) {
    return { lat: redondear(c.lat, 2), lon: redondear(c.lon, 2), r: Math.max(1000, Math.round(c.r) + 1000) };
  }

  /** ¿En qué zona cae un punto? 1, 2, 3 o 0 si está fuera de todas. */
  function zonaDelPunto(zonas, punto) {
    if (!punto || !isFinite(punto.lat) || !isFinite(punto.lon)) return 0;
    const orden = (zonas || []).slice().sort((a, b) => a.n - b.n);
    for (const z of orden) {
      if ((z.circulos || []).some((c) => distancia(c.lat, c.lon, punto.lat, punto.lon) <= c.r)) return z.n;
    }
    return 0;
  }

  /** Puntuación de encaje de una casa con una demanda.
      demanda: { zonas: [{ n, circulos: [{lat, lon, r}] }], atributos: [{ nombre, cat, intensidad }] } con los círculos EXACTOS.
      casa:    { punto: {lat, lon}, respuestas: { nombreAtributo: "si" | "no" | "obra" | "alternativa" } }
      soloContestadas: si es true, los atributos sin respuesta no cuentan en el máximo (para «otras demandas»). */
  function puntuar(demanda, casa, pesos, soloContestadas) {
    const P = Object.assign({}, PESOS, pesos || {});
    const resp = (casa && casa.respuestas) || {};
    let puntos = 0, maximo = 0, cumple = 0, total = 0;
    const fallos = [], conObra = [];
    const hayZonas = (demanda.zonas || []).some((z) => (z.circulos || []).length);
    const zona = hayZonas ? zonaDelPunto(demanda.zonas, casa && casa.punto) : 0;
    if (hayZonas) {
      maximo += P.zona[0];
      if (zona) puntos += P.zona[zona - 1] || 0;
    }
    (demanda.atributos || []).forEach((a) => {
      if (!["imprescindible", "necesario", "valorable"].includes(a.cat)) return;
      const r = resp[a.nombre];
      if (soloContestadas && !r) return;
      total++;
      if (r === "si" || (r === "alternativa" && a.cat === "necesario")) cumple++;
      if (a.cat === "imprescindible") {
        if (r === "obra") conObra.push(a.nombre);
        else if (r !== "si") fallos.push(a.nombre);
        return;
      }
      if (a.cat === "necesario") {
        maximo += P.necesario;
        if (r === "si") puntos += P.necesario;
        else if (r === "alternativa") puntos += P.necesarioAlternativa;
        else if (r === "obra") { puntos += P.necesario * P.conObra; conObra.push(a.nombre); }
        return;
      }
      const v = P.valorable[Math.min(3, Math.max(1, Number(a.intensidad) || 1)) - 1];
      maximo += v;
      if (r === "si") puntos += v;
      else if (r === "obra") { puntos += v * P.conObra; conObra.push(a.nombre); }
    });
    return {
      puntos: redondear(puntos, 1), maximo: maximo, pct: maximo ? Math.round((puntos / maximo) * 100) : 0,
      zona: zona, fueraDeZona: hayZonas && !zona, fallos: fallos, conObra: conObra, cumple: cumple, total: total
    };
  }

  function normalizar(s) {
    return String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }

  /** Primer término vetado que aparece en alguno de los textos, o "" si no hay ninguno. */
  function terminoVetado(textos, lista) {
    const t = normalizar([].concat(textos || []).join(" "));
    return (lista || []).find((v) => t.includes(normalizar(v))) || "";
  }

  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  /** "2027-06" → "junio de 2027" */
  function textoMes(aaaamm) {
    const m = /^(\d{4})-(\d{2})/.exec(String(aaaamm || ""));
    return m ? MESES[Number(m[2]) - 1] + " de " + m[1] : "";
  }

  raiz.EuporiaLogica = { PESOS, distancia, areaZona, normalizarCirculo, difuminar, zonaDelPunto, puntuar, terminoVetado, normalizar, textoMes };
})(typeof globalThis !== "undefined" ? globalThis : this);
// === LÓGICA COMÚN · fin ===
