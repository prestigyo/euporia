/* =====================================================================
   Euporia · formulario de demanda /se-busca/nueva/
   Se abre solo con el enlace personal (?c=D-001-CLAVE) o con el enlace privado de edición (?t=TOKEN).
   Cinco pasos, móvil primero; cada paso se guarda en la hoja al pulsar «Siguiente».
   ===================================================================== */
(() => {
  const C = window.EUPORIA || {};
  const D = C.demandas || {};
  const API = window.EuporiaDemandasAPI;
  const LG = window.EuporiaLogica;
  const raiz = document.getElementById("demanda-form");
  if (!raiz || !API) return;
  const $ = (s, r = document) => r.querySelector(s);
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
  const MAX_IMP = D.max_imprescindibles || 5;
  const CATS = [
    ["imprescindible", "Imprescindible", "Sin esto no compro"],
    ["necesario", "Necesario, con alternativa", "Lo necesito, pero acepto otra cosa"],
    ["valorable", "Valorable", "Suma, y pagaría algo más"],
    ["sacrificable", "Sacrificable", "Me gustaría, pero renuncio"],
    ["indiferente", "Indiferente", "No influye"]
  ];
  const INTENSIDAD = [[1, "Un poco", "★"], [2, "Bastante", "★★"], [3, "Mucho", "★★★"]];
  const PAGARIA = ["nada", "hasta 5.000 €", "hasta 10.000 €", "hasta 20.000 €", "más"];
  const FORMAS_PAGO = ["Hipoteca con aprobación previa", "Ahorro", "Mezcla de hipoteca y ahorro"];
  const TIPOS = ["Piso", "Ático", "Bajo", "Dúplex", "Casa o chalet", "Estudio", "Me da igual"];
  const MOTIVOS = ["Necesitamos más espacio", "Cambio de trabajo", "Primera vivienda", "Acercarnos a la familia o al colegio", "Otro motivo", "Prefiero no decirlo"];
  const PASOS = ["Zonas y vivienda", "Lo que importa", "Plazo y presupuesto", "Tus números", "Enviar"];

  const params = new URLSearchParams(location.search);
  const acceso = params.get("t") ? { t: params.get("t") } : params.get("c") ? { c: params.get("c").trim() } : null;
  let datos = {}, atributosLista = [], paso = 0, modo = "alta", estadoDemanda = "", codigo = "";
  let editor = null, calc = null;

  const aviso = (texto, extra) => raiz.replaceChildren(el("div", { class: "form-card demanda-aviso" }, el("p", { text: texto }), extra || null));

  /* ---------- Arranque ---------- */
  async function iniciar() {
    if (!acceso) {
      aviso("Este formulario se abre con el enlace personal que te enviamos. Si todavía no lo tienes, haz la calculadora y pídenoslo desde allí.",
        el("p", {}, el("a", { class: "btn", href: (C.base || "") + "/herramientas/dejar-de-buscar/", text: "Ir a la calculadora" })));
      return;
    }
    raiz.replaceChildren(el("p", { class: "calc-vacio", text: "Abriendo tu demanda…" }));
    const r = await API.abrir(acceso);
    if (!r.ok) {
      const textos = {
        enlace_no_valido: "Este enlace no es válido. Si te lo hemos enviado nosotros, escríbenos y te mandamos otro.",
        ya_enviada: "Esta demanda ya está enviada. Para corregirla, usa el enlace privado que te llegó por correo al enviarla.",
        retirada: "Esta demanda está retirada. Si quieres volver a buscar, escríbenos y te enviamos un enlace nuevo.",
        red: "No hemos podido abrir tu demanda. Revisa la conexión y vuelve a cargar la página."
      };
      aviso(r.sinConexion ? "El formulario de demandas todavía no está abierto. Escríbenos y te avisamos en cuanto lo esté." : (textos[r.error] || textos.red));
      return;
    }
    modo = r.modo; estadoDemanda = r.estado; codigo = r.codigo;
    datos = r.datos || {};
    atributosLista = r.atributos || [];
    datos.atributos = Object.fromEntries((datos.atributos || []).map((a) => [a.nombre, a]));
    // Si viene de la calculadora con su código, sus números entran en el paso 4
    try {
      const guardado = JSON.parse(sessionStorage.getItem("euporia_calc_demanda") || "null");
      if (guardado && !datos.calculadora) datos.calculadora = guardado;
    } catch (e) { /* sin almacenamiento */ }
    pintar();
  }

  /* ---------- Estructura ---------- */
  function pintar() {
    const cabecera = modo === "privado"
      ? el("div", { class: "note demanda-modo" },
          el("p", {}, `Estás corrigiendo tu demanda ${codigo}. Estado: `, el("strong", { text: estadoDemanda }), "."),
          el("p", { text: "Si cambias el presupuesto, la forma de pago o las zonas, la ficha deja de verse hasta que lo comprobemos contigo otra vez." }))
      : null;
    const barra = el("div", { class: "demanda-progreso", role: "progressbar", "aria-valuemin": "1", "aria-valuemax": "5", "aria-valuenow": String(paso + 1),
      "aria-label": "Progreso del formulario" }, el("i", { style: `width:${((paso + 1) / 5) * 100}%` }));
    const titulo = el("p", { class: "demanda-paso-n", text: `Paso ${paso + 1} de 5 · ${PASOS[paso]}` });
    const cuerpo = el("div", { class: "demanda-cuerpo" });
    const error = el("p", { class: "error-campo demanda-error", role: "alert" });
    const atras = paso > 0 ? el("button", { class: "btn ghost", type: "button", text: "Atrás", onclick: () => ir(paso - 1, false) }) : null;
    const siguienteTexto = paso === 4 ? (modo === "privado" ? "Guardar los cambios" : "Enviar mi demanda") : paso === 3 ? "Seguir" : "Siguiente";
    const siguiente = el("button", { class: "btn", type: "button", id: "dm-siguiente", text: siguienteTexto, onclick: () => avanzar(error, siguiente) });
    const saltar = paso === 3 ? el("button", { class: "btn ghost", type: "button", text: "Saltar este paso", onclick: () => { datos.calculadora = datos.calculadora || null; ir(4, true, error, siguiente); } }) : null;
    raiz.replaceChildren(...[cabecera, barra, titulo, cuerpo, error, el("div", { class: "wizard-nav" }, atras, saltar, siguiente)].filter(Boolean));
    [paso1, paso2, paso3, paso4, paso5][paso](cuerpo);
    if (modo === "privado" && paso === 4) cuerpo.append(retirada());
  }

  async function ir(n, guardar, error, boton) {
    if (guardar) {
      const ok = await guardarEnHoja(false, error, boton);
      if (!ok) return;
    }
    paso = n; pintar();
    window.scrollTo({ top: raiz.getBoundingClientRect().top + window.scrollY - 90 });
  }

  async function avanzar(error, boton) {
    error.textContent = "";
    const fallo = [validar1, validar2, validar3, () => "", validar5][paso]();
    if (fallo) { error.textContent = fallo; return; }
    if (paso === 4) { await enviar(error, boton); return; }
    await ir(paso + 1, true, error, boton);
  }

  function datosParaEnviar() {
    const atributos = Object.values(datos.atributos || {}).filter((a) => a.cat && a.cat !== "");
    return Object.assign({}, datos, { atributos, zonas: editor ? editor.valor() : datos.zonas });
  }

  async function guardarEnHoja(final, error, boton) {
    const texto = boton ? boton.textContent : "";
    if (boton) { boton.disabled = true; boton.textContent = final ? "Enviando… puede tardar unos segundos" : "Guardando…"; }
    const r = await API.guardar(Object.assign({}, acceso, { datos: datosParaEnviar(), final }));
    if (boton) { boton.disabled = false; boton.textContent = texto; }
    if (!r.ok) {
      if (error) error.textContent = r.mensaje || (r.error === "ya_enviada" ? "Esta demanda ya está enviada: usa tu enlace privado." : "No se ha podido guardar. Revisa la conexión y vuelve a intentarlo; lo que has escrito sigue aquí.");
      return null;
    }
    return r;
  }

  /* ---------- Paso 1: zonas y vivienda ---------- */
  function paso1(c) {
    const mapa = el("div", { class: "demanda-mapa" });
    c.append(
      el("h2", { class: "demanda-h", text: "¿Dónde buscas?" }),
      el("p", { class: "paso-intro", text: "Dibuja hasta tres zonas con círculos, por orden de preferencia. Cada zona puede tener varios círculos: así sigues una avenida, la costa o dos pueblos vecinos. Los círculos exactos solo los vemos nosotros; en la ficha salen agrandados y con el nombre del municipio y del barrio." }),
      mapa,
      el("h2", { class: "demanda-h", text: "La vivienda" }),
      el("div", { class: "form-grid" },
        campoSelect("tipo", "Tipo de vivienda", TIPOS),
        campoSelect("dormitorios", "Dormitorios, como mínimo", ["1", "2", "3", "4", "5", "6"]),
        campoSelect("banos", "Baños, como mínimo", ["1", "2", "3", "4"]),
        campoTexto("m2", "Metros útiles, como mínimo", { inputmode: "numeric", placeholder: "m²", opcional: true })));
    editor = window.EuporiaMapa.editorZonas(mapa, { zonas: datos.zonas, alCambiar: (z) => { datos.zonas = z; } });
  }
  function validar1() {
    const e = editor ? editor.error() : "Falta el mapa.";
    if (e) return e;
    datos.zonas = editor.valor();
    if (!datos.tipo) return "Elige el tipo de vivienda.";
    return "";
  }

  function campoSelect(nombre, etiqueta, opciones, extra = {}) {
    const s = el("select", { name: nombre, onchange: (e) => { datos[nombre] = e.target.value; } },
      el("option", { value: "", text: "Elige una opción" }), opciones.map((o) => el("option", { value: o, text: o })));
    s.value = datos[nombre] != null ? String(datos[nombre]) : "";
    return el("label", { class: "campo" + (extra.full ? " full" : "") }, el("span", {}, etiqueta, extra.privado ? el("small", { text: " (solo para Euporia)" }) : null), s,
      extra.ayuda ? el("small", { text: extra.ayuda }) : null);
  }
  function campoTexto(nombre, etiqueta, o = {}) {
    const i = el("input", { type: o.tipo || "text", name: nombre, inputmode: o.inputmode, placeholder: o.placeholder, autocomplete: o.autocomplete || "off",
      maxlength: o.max || "120", value: datos[nombre] ?? "", oninput: (e) => { datos[nombre] = e.target.value.trim(); } });
    return el("label", { class: "campo" + (o.full ? " full" : "") },
      el("span", {}, etiqueta, o.opcional ? el("small", { text: " (opcional)" }) : null, o.privado ? el("small", { text: " (solo para Euporia)" }) : null),
      i, o.ayuda ? el("small", { text: o.ayuda }) : null);
  }

  /* ---------- Paso 2: atributos ---------- */
  function paso2(c) {
    const contador = el("p", { class: "demanda-contador", "aria-live": "polite" });
    const pintarContador = () => {
      const n = Object.values(datos.atributos).filter((a) => a.cat === "imprescindible").length;
      contador.textContent = `${n} de ${MAX_IMP} imprescindibles`;
      contador.classList.toggle("lleno", n >= MAX_IMP);
    };
    c.append(
      el("h2", { class: "demanda-h", text: "Lo que importa en la casa" }),
      el("p", { class: "paso-intro", text: `Califica cada cosa con una de cinco categorías. Como máximo ${MAX_IMP} imprescindibles: si todo es imprescindible, ninguna casa encaja. Lo que no marques cuenta como indiferente.` }),
      el("details", { class: "demanda-leyenda" }, el("summary", { text: "Qué significa cada categoría" }),
        el("dl", {}, CATS.map(([, t, d]) => [el("dt", { text: t }), el("dd", { text: d })]))),
      contador);
    const grupos = [...new Set(atributosLista.map((a) => a.grupo))];
    grupos.forEach((g) => {
      c.append(el("h3", { class: "demanda-grupo", text: g }));
      atributosLista.filter((a) => a.grupo === g).forEach((a) => c.append(filaAtributo(a, pintarContador)));
    });
    const libre = el("textarea", { name: "importa_libre", maxlength: "600", placeholder: "Por ejemplo: que los niños puedan ir andando al colegio, o una habitación que dé a un patio tranquilo.",
      oninput: (e) => { datos.importa_libre = e.target.value; } });
    libre.value = datos.importa_libre || "";
    c.append(el("label", { class: "campo full demanda-libre" }, el("span", { text: "Lo que para ti importa y no sale en los portales" }),
      el("small", { text: "Opcional. Se publica en tu ficha, sin tus datos. No hables de tu situación personal ni de por qué buscas." }), libre));
    pintarContador();
  }

  function filaAtributo(a, alCambiar) {
    const id = "at-" + LG.normalizar(a.nombre).replace(/[^a-z0-9]+/g, "-");
    const actual = datos.atributos[a.nombre] || { nombre: a.nombre, grupo: a.grupo, cat: "" };
    const extra = el("div", { class: "atributo-extra" });
    const aviso = el("p", { class: "error-campo", role: "status" });
    const fila = el("fieldset", { class: "atributo", id }, el("legend", { text: a.nombre.replace(" X ", " … ") }));
    const opciones = el("div", { class: "atributo-cats", role: "radiogroup", "aria-label": a.nombre });
    CATS.forEach(([v, t]) => {
      const input = el("input", { type: "radio", name: id, value: v, checked: actual.cat === v || (!actual.cat && false) });
      input.addEventListener("change", () => {
        if (v === "imprescindible") {
          const n = Object.values(datos.atributos).filter((x) => x.cat === "imprescindible" && x.nombre !== a.nombre).length;
          if (n >= MAX_IMP) {
            input.checked = false;
            const prev = opciones.querySelector(`input[value="${actual.cat}"]`);
            if (prev) prev.checked = true;
            aviso.textContent = `Ya tienes ${MAX_IMP} imprescindibles. Pasa alguno a «Necesario, con alternativa» o a «Valorable» para marcar este.`;
            return;
          }
        }
        aviso.textContent = "";
        actual.cat = v;
        if (v === "valorable" && !actual.intensidad) actual.intensidad = 2;
        datos.atributos[a.nombre] = actual;
        pintarExtra();
        alCambiar();
      });
      opciones.append(el("label", { class: "atributo-cat", "data-cat": v }, input, el("span", { text: t })));
    });
    function pintarExtra() {
      extra.replaceChildren();
      if (/\bX minutos\b/.test(a.nombre) && actual.cat && actual.cat !== "indiferente") {
        const min = el("input", { type: "text", inputmode: "numeric", maxlength: "3", value: actual.detalle || "", placeholder: "15",
          oninput: (e) => { actual.detalle = e.target.value.replace(/\D/g, ""); } });
        extra.append(el("label", { class: "campo" }, el("span", { text: "¿A cuántos minutos, como mucho?" }), min));
      }
      if (actual.cat === "valorable") {
        const nombreI = id + "-int";
        extra.append(el("div", { class: "opcion-grupo" }, el("p", { class: "etiqueta", text: "¿Cuánto te importa?" }),
          el("div", { class: "chips", role: "radiogroup" }, INTENSIDAD.map(([n, t, e]) => el("label", {},
            el("input", { type: "radio", name: nombreI, value: String(n), checked: Number(actual.intensidad) === n,
              onchange: () => { actual.intensidad = n; } }), el("span", { text: `${t} ${e}` }))))));
        const sel = el("select", { onchange: (e) => { actual.pagaria = e.target.value; } },
          el("option", { value: "", text: "Prefiero no decirlo" }), PAGARIA.map((p) => el("option", { value: p, text: p === "más" ? "Más de 20.000 €" : p.charAt(0).toUpperCase() + p.slice(1) })));
        sel.value = actual.pagaria || "";
        extra.append(el("label", { class: "campo" }, el("span", {}, "¿Cuánto pagarías de más por esto?", el("small", { text: " (opcional y privado: nunca sale en la ficha)" })), sel));
      }
      if (actual.cat === "necesario") {
        const alt = el("input", { type: "text", maxlength: "200", value: actual.alternativa || "", placeholder: "Por ejemplo: 3 dormitorios y un despacho que se pueda cerrar",
          oninput: (e) => { actual.alternativa = e.target.value; } });
        extra.append(el("label", { class: "campo" }, el("span", { text: "¿Qué alternativa aceptarías?" }), alt,
          el("small", { text: "Obligatorio. Se publica en tu ficha." })));
      }
    }
    fila.append(opciones, aviso, extra);
    pintarExtra();
    return fila;
  }

  function validar2() {
    const atr = Object.values(datos.atributos);
    if (atr.filter((a) => a.cat === "imprescindible").length > MAX_IMP) return `Como máximo ${MAX_IMP} imprescindibles.`;
    const sinAlt = atr.find((a) => a.cat === "necesario" && !String(a.alternativa || "").trim());
    if (sinAlt) { irA(sinAlt.nombre); return `Escribe qué alternativa aceptarías en «${sinAlt.nombre}».`; }
    const v = LG.terminoVetado([datos.importa_libre, ...atr.map((a) => a.alternativa || "")], C.terminosVetados);
    if (v) return `Quita «${v}» del texto: la ficha no puede hablar de la situación de nadie ni del motivo.`;
    return "";
  }
  const irA = (nombre) => {
    const f = document.getElementById("at-" + LG.normalizar(nombre).replace(/[^a-z0-9]+/g, "-"));
    if (f) { f.scrollIntoView({ block: "center" }); const i = f.querySelector(".atributo-extra input"); if (i) i.focus({ preventScroll: true }); }
  };

  /* ---------- Paso 3: plazo, presupuesto y pago ---------- */
  function paso3(c) {
    const meses = [];
    const hoy = new Date();
    for (let i = 1; i <= 24; i++) {
      const d = new Date(hoy.getFullYear(), hoy.getMonth() + i, 1);
      meses.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`);
    }
    const selMes = el("select", { name: "mes_entrada", onchange: (e) => { datos.mes_entrada = e.target.value; } },
      el("option", { value: "", text: "Elige un mes" }), meses.map((m) => el("option", { value: m, text: "Antes de " + LG.textoMes(m) })));
    selMes.value = datos.mes_entrada || "";
    const pago = el("div", { class: "opcion-grupo full", role: "radiogroup", "aria-labelledby": "et-pago" },
      el("p", { class: "etiqueta", id: "et-pago", text: "¿Cómo pagarías?" }),
      FORMAS_PAGO.map((f) => el("label", { class: "eleccion" }, el("input", { type: "radio", name: "forma_pago", value: f, checked: datos.forma_pago === f,
        onchange: () => { datos.forma_pago = f; } }), el("span", { text: f }))));
    c.append(
      el("h2", { class: "demanda-h", text: "Plazo y presupuesto" }),
      el("p", { class: "paso-intro", text: "En la ficha sale una horquilla de presupuesto y el mes en el que quieres entrar. El máximo exacto y el motivo solo los vemos nosotros." }),
      el("div", { class: "form-grid" },
        el("label", { class: "campo full" }, el("span", { text: "¿Cuándo quieres entrar a vivir?" }), selMes),
        campoTexto("presupuesto_desde", "Presupuesto desde", { inputmode: "numeric", placeholder: "€" }),
        campoTexto("presupuesto_hasta", "Presupuesto hasta", { inputmode: "numeric", placeholder: "€", ayuda: "Esta horquilla sí sale en la ficha." }),
        campoTexto("presupuesto_max", "Lo máximo que pagarías de verdad", { inputmode: "numeric", placeholder: "€", privado: true,
          full: true, ayuda: "Nunca se publica ni se le dice al propietario sin tu permiso." }),
        pago,
        campoSelect("motivo", "¿Por qué buscas?", MOTIVOS, { privado: true, full: true })));
  }
  const euros = (v) => Number(String(v || "").replace(/[^\d]/g, ""));
  function validar3() {
    if (!datos.mes_entrada) return "Elige cuándo quieres entrar a vivir.";
    const desde = euros(datos.presupuesto_desde), hasta = euros(datos.presupuesto_hasta), max = euros(datos.presupuesto_max);
    if (!hasta) return "Pon al menos hasta cuánto llega tu presupuesto.";
    if (desde && desde > hasta) return "El presupuesto «desde» es mayor que el «hasta».";
    if (max && max < hasta) return "El máximo de verdad no puede ser menor que el «hasta» de la horquilla.";
    if (!datos.forma_pago) return "Elige cómo pagarías.";
    return "";
  }

  /* ---------- Paso 4: la calculadora (opcional) ---------- */
  function paso4(c) {
    const sitio = el("div", { class: "demanda-calc" });
    let usar = true, ultimo = null;
    const guardar = el("label", { class: "check" }, el("input", { type: "checkbox", checked: true, onchange: (e) => { usar = e.target.checked; aplicar(); } }),
      el("span", { text: "Guardar estos números con mi demanda. Son privados: en la ficha solo sale el sello «Sabe cuánto puede pagar», sin cifras." }));
    const aplicar = () => { datos.calculadora = usar && ultimo ? ultimo : null; };
    c.append(el("h2", { class: "demanda-h", text: "¿Cuánto vale dejar de buscar?" }),
      el("p", { class: "paso-intro", text: "Opcional. Cuánto puedes pagar por encima del valor de mercado sin ponerte en riesgo. Casi siempre el límite es el ahorro, no la cuota." }),
      sitio, guardar);
    const e = (datos.calculadora && datos.calculadora.entradas) || {};
    const txt = (v) => (v === "" || v == null || !isFinite(v) ? undefined : String(v).replace(".", ","));
    const inicial = {};
    ["precio", "tasacion", "ahorro", "colchon", "ingresos", "deudas", "itp", "gastos", "interes", "plazo", "meses", "costeMes"].forEach((k) => { if (txt(e[k]) && !(k === "precio" && !e[k])) inicial[k] = txt(e[k]); });
    calc = window.EuporiaDejarDeBuscar.montar(sitio, { prefijo: "dm", inicial, alCambiar: (res) => { ultimo = res; guardar.hidden = !res; aplicar(); } });
    if (!ultimo) guardar.hidden = true;
  }

  /* ---------- Paso 5: aviso, contacto y consentimientos ---------- */
  function paso5(c) {
    const chk = (nombre, texto) => el("label", { class: "check full" },
      el("input", { type: "checkbox", name: nombre, checked: !!datos[nombre], onchange: (e) => { datos[nombre] = e.target.checked; } }), el("span", {}, ...texto));
    c.append(
      el("h2", { class: "demanda-h", text: "Antes de enviar" }),
      el("div", { class: "demanda-legal" },
        el("p", {}, el("strong", { text: "Euporia no representa a ninguna de las partes." }),
          " Pone en contacto a quien busca con quien vende. Si llegáis a un acuerdo, te ofreceremos servicios opcionales, cada uno con su precio cerrado antes de contratarlo."),
        el("p", { text: `La puesta en contacto tiene un coste de ${D.fee_contacto || "importe por confirmar"}. Antes de compartir ningún dato, las dos partes firmáis una hoja de intermediación que lo dice por escrito, junto con quién paga qué.` }),
        el("p", { text: "Ningún propietario recibe tus datos: nos escribe a nosotros. Lo que te contamos de él, y lo que le contamos a él de ti, solo con permiso de cada uno." })),
      el("h3", { class: "demanda-grupo", text: "Tus datos (solo para Euporia)" }),
      el("div", { class: "form-grid" },
        campoTexto("nombre", "Nombre", { autocomplete: "name", max: "80" }),
        campoTexto("telefono", "Teléfono", { tipo: "tel", autocomplete: "tel", max: "30", ayuda: "Te llamaremos para verificar la demanda." }),
        campoTexto("correo", "Correo electrónico", { tipo: "email", autocomplete: "email", max: "120", full: true, ayuda: "Te enviaremos aquí tu enlace privado para corregirla, renovarla o retirarla." }),
        chk("acepta_datos", ["Acepto que Euporia guarde y use estos datos para verificar mi demanda, publicar la ficha ciega y ponerme en contacto con propietarios, como explica la ",
          el("a", { class: "link", href: (C.base || "") + "/aviso-legal/#demandas", target: "_blank", rel: "noopener", text: "política de privacidad" }), "."]),
        chk("acepta_publicar", [`Acepto que, cuando la hayáis verificado conmigo, se publique la ficha ciega de mi demanda durante ${D.dias_vigencia || 90} días: zonas aproximadas, tipo de vivienda, lo que importa, la horquilla de presupuesto y el plazo. Nunca mi nombre ni mis datos de contacto.`])));
  }
  function validar5() {
    if (!datos.nombre) return "Escribe tu nombre.";
    if (!datos.telefono || String(datos.telefono).replace(/\D/g, "").length < 9) return "Escribe un teléfono para que podamos verificar tu demanda.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(datos.correo || ""))) return "Escribe un correo válido: ahí te llega tu enlace privado.";
    if (!datos.acepta_datos) return "Para enviar la demanda tienes que aceptar el uso de tus datos.";
    if (!datos.acepta_publicar) return "Para que la demanda se pueda publicar, acepta la publicación de la ficha ciega.";
    return "";
  }

  async function enviar(error, boton) {
    const r = await guardarEnHoja(true, error, boton);
    if (!r) return;
    try { sessionStorage.removeItem("euporia_calc_demanda"); } catch (e) { /* nada */ }
    const enlacePrueba = r.enlacePrueba ? el("p", { class: "note" }, "Modo prueba: tu enlace privado sería ",
      el("a", { class: "link", href: (C.base || "") + r.enlacePrueba, text: r.enlacePrueba }), ". No se ha enviado ningún correo.") : null;
    raiz.replaceChildren(el("div", { class: "form-card demanda-hecho" },
      el("h2", { text: modo === "privado" ? "Cambios guardados" : "Demanda recibida" }),
      el("p", { text: modo === "privado"
        ? (r.estado === "pendiente" ? "Como has cambiado algo importante, la ficha deja de verse hasta que lo comprobemos contigo. Te llamaremos." : "Tu ficha ya muestra los cambios.")
        : "Te hemos enviado un correo con tu enlace privado para corregirla, renovarla o retirarla. Te llamaremos para comprobar contigo presupuesto, financiación y plazo; hasta entonces no se publica nada." }),
      enlacePrueba,
      el("p", {}, el("a", { class: "btn ghost", href: (C.base || "") + "/se-busca/", text: "Ver el tablón «Se busca en Valencia»" }))));
    window.scrollTo({ top: raiz.getBoundingClientRect().top + window.scrollY - 90 });
  }

  function retirada() {
    const estado = el("p", { class: "estado-envio", role: "status" });
    return el("div", { class: "demanda-retirar" },
      el("h3", { class: "demanda-grupo", text: "Retirar mi demanda" }),
      el("p", { class: "paso-intro", text: "Si ya has encontrado casa o has dejado de buscar, retírala: deja de verse en el tablón al momento." }),
      el("button", { class: "btn ghost", type: "button", text: "Retirar mi demanda", onclick: async (e) => {
        if (!confirm("¿Retirar tu demanda? Dejará de verse en el tablón. Si quieres volver a buscar, te enviamos un enlace nuevo.")) return;
        e.target.disabled = true;
        const r = await API.retirar(acceso);
        e.target.disabled = false;
        if (r.ok) aviso("Tu demanda está retirada. Gracias por avisar.");
        else estado.textContent = "No se ha podido retirar. Vuelve a intentarlo o escríbenos.";
      } }), estado);
  }

  iniciar();
})();
