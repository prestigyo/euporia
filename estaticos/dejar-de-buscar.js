/* =====================================================================
   Euporia · «¿Cuánto vale dejar de buscar?»
   Página /herramientas/dejar-de-buscar/ y paso 4 del formulario de demanda.
   Las cuentas se hacen en el navegador. Solo salen de él si la persona
   pulsa «Crear mi ficha de demanda» (con código, van a su formulario; sin
   código, en la solicitud de enlace que ella envía).

   Modelo (A ahorro, C colchón, G gastos de compra, T tasación o valor estimado, t ITP):
     préstamo = 80 % del menor entre precio y tasación
     efectivo = precio − préstamo + t × precio + G
     precio máximo P = (A − C − G) / (0,2 + t); si P > T: P = (A − C − G + 0,8 × T) / (1 + t)
     cuota con amortización francesa; esfuerzo = (cuota + otras deudas) / ingresos
   Semáforo: verde si cabe el efectivo y el esfuerzo es ≤ 30 %; ámbar entre 30 y 35 %;
   rojo si no cabe el efectivo o pasa del 35 %.

   Casos de prueba (T 300.000, ITP 9 %, G 3.000, C 15.000):
     ahorro  95.000 → 265.517 €   (margen −34.483 €; cuota 896 €)
     ahorro 110.000 → 304.587 €   (margen 4.587 €;   cuota 1.012 €)
     ahorro 130.000 → 322.936 €   (margen 22.936 €)
     cuota de 240.000 € al 3 % a 30 años: 1.012 €
   ===================================================================== */
(function (raiz) {
  const SUPUESTOS = {
    itp: 9,            // % · vivienda usada en la Comunidad Valenciana; editable (sin tipos reducidos automáticos)
    gastos: 3000,      // € · notaría, registro y gestoría (orientativo, editable)
    interes: 3,        // % anual (ejemplo, editable)
    plazo: 30,         // años (ejemplo, editable)
    mesesColchon: 6,   // el colchón por defecto son 6 meses de gastos
    financiacion: 0.8, // el banco presta el 80 % del menor entre precio y tasación
    verde: 0.30,
    ambar: 0.35
  };

  function cuotaFrancesa(prestamo, interesAnual, anios) {
    const n = Math.round(anios * 12), r = interesAnual / 100 / 12;
    if (prestamo <= 0 || n <= 0) return 0;
    if (r === 0) return prestamo / n;
    return (prestamo * r) / (1 - Math.pow(1 + r, -n));
  }

  function semaforo(cabe, esfuerzo) {
    if (!cabe || esfuerzo > SUPUESTOS.ambar) return "rojo";
    if (esfuerzo > SUPUESTOS.verde) return "ambar";
    return "verde";
  }

  /** d: { precio?, tasacion, ahorro, colchon, ingresos, deudas, itp (%), gastos, interes (%), plazo, meses, costeMes } */
  function calcular(d) {
    const t = (d.itp ?? SUPUESTOS.itp) / 100, T = d.tasacion, G = d.gastos ?? SUPUESTOS.gastos;
    const interes = d.interes ?? SUPUESTOS.interes, plazo = d.plazo ?? SUPUESTOS.plazo;
    const f = SUPUESTOS.financiacion;
    const disponible = d.ahorro - d.colchon - G;
    let P = 0;
    if (disponible > 0) {
      P = disponible / (1 - f + t);
      if (P > T) P = (disponible + f * T) / (1 + t);
    }
    const evaluar = (precio) => {
      const prestamo = f * Math.min(precio, T);
      const efectivo = precio - prestamo + t * precio + G;
      const cuota = cuotaFrancesa(prestamo, interes, plazo);
      const esfuerzo = d.ingresos > 0 ? (cuota + (d.deudas || 0)) / d.ingresos : Infinity;
      const cabe = efectivo <= d.ahorro - d.colchon + 0.5;
      return { precio, prestamo, efectivo, cuota, esfuerzo, cabe, semaforo: semaforo(cabe, esfuerzo) };
    };
    return {
      maximo: evaluar(P),
      margen: P - T,
      precio: d.precio > 0 ? evaluar(d.precio) : null,
      gastadoBuscando: (d.meses || 0) * (d.costeMes || 0),
      supuestos: { itp: t * 100, gastos: G, interes, plazo, colchon: d.colchon, financiacion: f * 100 }
    };
  }

  raiz.EuporiaDejarDeBuscar = { SUPUESTOS, calcular, cuotaFrancesa };
  if (typeof document === "undefined") return;   // en pruebas (Node) solo hace falta el cálculo

  /* ---------------------------------------------------------------------
     Interfaz
     --------------------------------------------------------------------- */
  const E = () => window.EuporiaComun || {};
  const fmt = (n) => (E().num ? E().num.format(Math.round(n)) : String(Math.round(n)));
  const eur = (n) => fmt(n) + " €";
  const pct = (x) => (isFinite(x) ? (Math.round(x * 1000) / 10).toLocaleString("es-ES") + " %" : "—");
  const leer = (v) => {
    const s = String(v ?? "").replace(/[€%\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
    return s === "" ? NaN : Number(s);
  };
  const TXT_SEM = { verde: "Cabe con holgura", ambar: "Cabe, pero justo", rojo: "No cabe" };

  const CAMPOS = [
    ["precio", "Precio de la casa que te interesa", "opcional", "€", "Si ya tienes una en mente. Si no, te decimos hasta dónde llegas."],
    ["tasacion", "Valor estimado o tasación", "", "€", "Lo que crees que tasaría el banco. El banco presta sobre el menor entre precio y tasación."],
    ["ahorro", "Ahorro que tienes", "", "€", ""],
    ["gastosMes", "Gastos de tu casa al mes", "opcional", "€", "Para calcular el colchón: seis meses de gastos."],
    ["colchon", "Colchón que quieres conservar", "", "€", "Lo que no tocarías pase lo que pase. Si lo dejas vacío, seis meses de gastos."],
    ["ingresos", "Ingresos netos al mes", "", "€", "De todos los que firmaríais la hipoteca."],
    ["deudas", "Otras deudas al mes", "opcional", "€", "Coche, préstamos, tarjetas."],
    ["meses", "Meses que llevas buscando", "opcional", "", ""],
    ["costeMes", "Lo que te cuesta cada mes seguir buscando", "opcional", "€", "Alquiler que sigues pagando, desplazamientos, guardamuebles…"]
  ];
  const AJUSTES = [
    ["itp", "Impuesto de la compra, ITP (%)", SUPUESTOS.itp, "9 % es el general de la vivienda usada en la Comunidad Valenciana. Si te corresponde un tipo reducido, confírmalo con tu asesor."],
    ["gastos", "Gastos de compra (€)", SUPUESTOS.gastos, "Notaría, registro y gestoría. Orientativo."],
    ["interes", "Tipo de interés (%)", SUPUESTOS.interes, "Ejemplo. Pon el de una oferta si la tienes."],
    ["plazo", "Plazo (años)", SUPUESTOS.plazo, "Ejemplo."]
  ];

  function el(tag, attrs, ...hijos) {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (v == null || v === false) return;
      if (k === "class") n.className = v; else if (k === "text") n.textContent = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? "" : v);
    });
    hijos.flat().forEach((h) => h != null && n.append(h));
    return n;
  }

  /** Monta la calculadora en `raizDom`. opciones: { prefijo, inicial, alCambiar(resultado, entradas) } */
  function montar(raizDom, opciones = {}) {
    const p = opciones.prefijo || "ddb";
    const campo = ([k, et, opc, ud, ayuda], valor) => el("label", { class: "campo" },
      el("span", {}, et, opc ? el("small", { text: ` (${opc})` }) : null),
      el("input", { type: "text", inputmode: k === "meses" || k === "plazo" ? "numeric" : "decimal", name: k, id: `${p}-${k}`,
        autocomplete: "off", placeholder: ud, value: valor ?? "" }),
      ayuda ? el("small", { text: ayuda }) : null);
    const ini = opciones.inicial || {};
    const form = el("form", { class: "form-card calc-form", novalidate: true },
      el("div", { class: "form-grid" }, CAMPOS.map((c) => campo(c, ini[c[0]]))),
      el("details", { class: "calc-ajustes", open: true },
        el("summary", { text: "Supuestos que puedes cambiar" }),
        el("div", { class: "form-grid" }, AJUSTES.map(([k, et, def, ayuda]) => campo([k, et, "", "", ayuda], ini[k] ?? String(def).replace(".", ","))))),
      el("button", { class: "btn", type: "submit", text: "Ver mis números" }));
    const salida = el("div", { class: "calc-resultado", "aria-live": "polite", tabindex: "-1" },
      el("div", { class: "calc-vacio" }, el("p", { text: "Rellena el valor estimado, tu ahorro y tus ingresos. Las cuentas se hacen en tu dispositivo." })));
    raizDom.replaceChildren(el("div", { class: "calc" }, form, el("div", { class: "calc-salida" }, salida)));

    let ultimo = null;
    const entradas = () => {
      const v = {};
      [...CAMPOS, ...AJUSTES].forEach(([k]) => { v[k] = leer(form.elements[k].value); });
      return v;
    };
    const pintar = (enfocar) => {
      const v = entradas();
      if (!(v.tasacion > 0) || !(v.ahorro >= 0) || !(v.ingresos > 0)) { ultimo = null; if (opciones.alCambiar) opciones.alCambiar(null); return; }
      const colchon = v.colchon >= 0 ? v.colchon : (v.gastosMes > 0 ? v.gastosMes * SUPUESTOS.mesesColchon : 0);
      const d = { precio: v.precio, tasacion: v.tasacion, ahorro: v.ahorro, colchon, ingresos: v.ingresos, deudas: v.deudas || 0,
        itp: isFinite(v.itp) ? v.itp : SUPUESTOS.itp, gastos: isFinite(v.gastos) ? v.gastos : SUPUESTOS.gastos,
        interes: isFinite(v.interes) ? v.interes : SUPUESTOS.interes, plazo: v.plazo > 0 ? v.plazo : SUPUESTOS.plazo,
        meses: v.meses || 0, costeMes: v.costeMes || 0 };
      const r = calcular(d);
      ultimo = { entradas: d, resultado: r };
      salida.replaceChildren(...vistaResultado(r, d));
      if (enfocar) salida.focus({ preventScroll: false });
      if (opciones.alCambiar) opciones.alCambiar(resumen(r, d), d);
    };
    form.addEventListener("input", () => pintar(false));
    form.addEventListener("submit", (ev) => { ev.preventDefault(); pintar(true); });
    if (Object.keys(ini).length) pintar(false);
    return { resumen: () => (ultimo ? resumen(ultimo.resultado, ultimo.entradas) : null) };
  }

  /** Lo que se guarda (en la parte privada de la demanda) si la persona crea su ficha. */
  function resumen(r, d) {
    const red = (n) => Math.round(n);
    return {
      precio_maximo: red(r.maximo.precio), margen_tasacion: red(r.margen), cuota_maxima: red(r.maximo.cuota),
      esfuerzo_maximo: Math.round(r.maximo.esfuerzo * 1000) / 10, semaforo_maximo: r.maximo.semaforo,
      precio_casa: r.precio ? red(r.precio.precio) : "", semaforo_casa: r.precio ? r.precio.semaforo : "",
      efectivo_casa: r.precio ? red(r.precio.efectivo) : "", gastado_buscando: red(r.gastadoBuscando),
      entradas: d, fecha: new Date().toISOString().slice(0, 10)
    };
  }

  function caja(et, valor, nota, clase) {
    return el("div", { class: "calc-caja" + (clase ? " " + clase : "") }, el("span", { class: "bl", text: et }),
      el("span", { class: "bv", text: valor }), nota ? el("small", { text: nota }) : null);
  }

  function vistaResultado(r, d) {
    const m = r.maximo, out = [];
    out.push(el("div", { class: "calc-hero" },
      el("p", { class: "calc-lbl", text: "Precio máximo que puedes pagar sin tocar tu colchón" }),
      el("p", { class: "calc-big", text: eur(m.precio) }),
      el("p", { class: "calc-sub", text: r.margen >= 0
        ? `Son ${eur(r.margen)} por encima del valor estimado (${eur(d.tasacion)}). Ese es tu margen real si una casa te encaja de verdad.`
        : `Son ${eur(-r.margen)} por debajo del valor estimado (${eur(d.tasacion)}). Con este ahorro, el límite lo pone la entrada, no la cuota.` })));
    out.push(el("div", { class: "calc-cajas" },
      caja("Cuota a ese precio", eur(m.cuota) + "/mes", `Esfuerzo ${pct(m.esfuerzo)} de tus ingresos, contando otras deudas.`),
      el("div", { class: "calc-caja ddb-sem", "data-sem": m.semaforo },
        el("span", { class: "bl", text: "Semáforo" }), el("span", { class: "bv", text: TXT_SEM[m.semaforo] }),
        el("small", { text: m.semaforo === "rojo" ? "La cuota pasaría del 35 % de tus ingresos." : "Verde hasta el 30 %, ámbar entre el 30 y el 35 %." }))));
    if (r.precio) {
      const c = r.precio;
      out.push(el("h3", { class: "calc-h", text: `La casa de ${eur(c.precio)}` }));
      out.push(el("div", { class: "calc-cajas" },
        caja("Dinero que tendrías que poner", eur(c.efectivo), `Entrada, ITP y gastos. Tienes ${eur(d.ahorro - d.colchon)} sin tocar el colchón.`),
        caja("Cuota", eur(c.cuota) + "/mes", `Esfuerzo ${pct(c.esfuerzo)}.`),
        el("div", { class: "calc-caja ddb-sem", "data-sem": c.semaforo }, el("span", { class: "bl", text: "Semáforo" }),
          el("span", { class: "bv", text: TXT_SEM[c.semaforo] }),
          el("small", { text: !c.cabe ? `Te faltarían ${eur(c.efectivo - (d.ahorro - d.colchon))} de ahorro.` : (c.esfuerzo > 0.35 ? "La cuota pasaría del 35 %." : "") }))));
    }
    if (r.gastadoBuscando > 0) {
      out.push(el("p", { class: "calc-p", text: `Seguir buscando te ha costado unos ${eur(r.gastadoBuscando)} (${fmt(d.meses)} meses). Es un dato para comparar con tu margen, no una razón para decidir deprisa.` }));
    }
    out.push(el("div", { class: "calc-claves calc-nota" }, el("p", {},
      el("strong", { text: "Supuestos: " }),
      `préstamo del ${fmt(r.supuestos.financiacion)} % del menor entre precio y tasación, ITP del ${String(r.supuestos.itp).replace(".", ",")} %, ` +
      `gastos de ${eur(r.supuestos.gastos)}, colchón de ${eur(r.supuestos.colchon)}, interés del ${String(r.supuestos.interes).replace(".", ",")} % a ${fmt(r.supuestos.plazo)} años. ` +
      "Es una orientación: el banco decide con su propia tasación y tus papeles.")));
    return out;
  }

  raiz.EuporiaDejarDeBuscar.montar = montar;

  /* ---------- Página propia: /herramientas/dejar-de-buscar/ ---------- */
  document.addEventListener("DOMContentLoaded", () => {
    const sitio = document.getElementById("ddb-pagina");
    if (!sitio) return;
    const params = new URLSearchParams(location.search);
    const codigo = (params.get("c") || "").trim();
    let datos = null;
    const fin = document.getElementById("ddb-fin");
    fin.hidden = true;
    montar(sitio, { alCambiar: (res) => { datos = res; fin.hidden = !res; } });
    const conCodigo = document.getElementById("ddb-con-codigo"), sinCodigo = document.getElementById("ddb-sin-codigo");
    conCodigo.hidden = !codigo; sinCodigo.hidden = !!codigo;
    document.getElementById("ddb-crear").addEventListener("click", () => {
      try { sessionStorage.setItem("euporia_calc_demanda", JSON.stringify(datos)); } catch (e) { /* sin almacenamiento: se rellena en el paso 4 */ }
      location.href = (window.EUPORIA?.base || "") + "/se-busca/nueva/?c=" + encodeURIComponent(codigo) + "#paso-4";
    });
    const form = document.getElementById("ddb-solicitud");
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const estado = form.querySelector(".estado-envio");
      if (!form.checkValidity()) { form.reportValidity(); return; }
      const fd = Object.fromEntries(new FormData(form));
      if (fd.web) return;
      const boton = form.querySelector("button[type=submit]");
      boton.disabled = true;
      const r = await window.EuporiaDemandasAPI.solicitarEnlace({ nombre: fd.nombre, contacto: fd.contacto, mensaje: fd.mensaje,
        acepta_privacidad: fd.acepta_privacidad, calculadora: datos, pagina: location.href });
      boton.disabled = false;
      if (r.ok) { form.reset(); estado.textContent = "Recibido. Te escribiremos con tu enlace para crear la ficha de demanda."; }
      else E().avisoNoEnviado ? E().avisoNoEnviado(estado, r.prototipo ? "prototipo" : "error") : (estado.textContent = "No se ha podido enviar.");
    });
  });
})(typeof globalThis !== "undefined" ? globalThis : this);
