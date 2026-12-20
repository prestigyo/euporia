/* =====================================================================
   Euporia · «¿Cuánto pagarás de impuestos al vender tu casa?»
   Estima los dos impuestos de quien vende una vivienda en territorio común:
   1. Plusvalía municipal (IIVTNU). Se calcula de dos formas y se paga la menor
      (TRLRHL arts. 104.5 y 107, tras el RDL 26/2021):
      - Objetiva: valor catastral del suelo × coeficiente según los años.
      - Real: (precio de venta − valor de adquisición) × (valor catastral del suelo / valor catastral total).
      Si no hay ganancia, no se paga. Menos de un año: el coeficiente se prorratea por meses completos.
   2. IRPF: ganancia = (precio − gastos de venta − plusvalía) − (adquisición + gastos de compra + mejoras),
      repartida entre los propietarios y con la escala del ahorro de cada uno.
      Exenciones: vivienda habitual con 65 años o más (LIRPF art. 33.4.b) y reinversión en otra vivienda
      habitual en dos años (LIRPF art. 38.1; RIRPF art. 41: «importe total obtenido» = valor de
      transmisión menos el préstamo pendiente que se cancela).
   No calcula: coeficientes de abatimiento de compras anteriores a 1995, amortizaciones de una vivienda
   alquilada, otras rentas del ahorro del año, no residentes ni sociedades. Lo dice en el resultado.

   DATOS QUE CADUCAN (revisión cada enero; ver LEEME.md, «Revisión anual de datos fiscales»):
   DATOS.plusvalia.coeficientes · DATOS.plusvalia.valencia.tipo · DATOS.irpf.tramos · DATOS.revisado.
   Si cambias algo, actualiza también el texto, las preguntas frecuentes y las fuentes de
   contenido/documentos-para-vender-impuestos.html.

   Casos de prueba (consola: EuporiaImpuestosVenta.calcular({...}); se comprueban con node, ver LEEME):
   A) Venta 300.000, compra 2014-03 por 180.000 + 20.000 gastos, venta 2026-12, gastos venta 9.000,
      suelo 40.000, total 100.000, Valencia, 1 propietario, sin exenciones →
      12 años (coef. 0,14): objetiva 5.600; real (300.000−180.000)×0,40 = 48.000 → base 5.600; plusvalía 1.663,20.
      Ganancia = 300.000 − 9.000 − 1.663,20 − 200.000 = 89.336,80 → IRPF 1.140 + 44.000×0,21 + 39.336,80×0,23 = 19.427,46.
   B) Igual que A con 2 propietarios → cada uno 44.668,40 de ganancia → IRPF 1.140 + 38.668,40×0,21 = 9.260,36 cada uno; 18.520,72 en total.
   C) Igual que A, vivienda habitual y 65 años o más → IRPF 0.
   D) Igual que A, vivienda habitual, reinvierte 150.000 y cancela 60.000 de hipoteca → obtenido
      300.000 − 9.000 − 1.663,20 − 60.000 = 229.336,80; exento 150.000/229.336,80 = 65,41 %; grava 30.905,18 → IRPF 6.370,09.
   E) Venta por 170.000 de una compra por 180.000 → plusvalía 0 (sin ganancia) y pérdida en el IRPF.
   F) Compra 2026-05, venta 2026-12 (7 meses) → coeficiente 0,17 × 7/12 → objetiva 3.966,67; plusvalía 1.178,10.
   G) Compra 2004-06 (22 años) → coeficiente 0,30. Compra 1990 → aviso de compras anteriores a 1995.
   ===================================================================== */
(() => {
  "use strict";
  const DATOS = {
    revisado: "diciembre de 2026",
    plusvalia: {
      // Coeficientes máximos del art. 107.4 TRLRHL para devengos desde el 1 de diciembre de 2026
      // (Real Decreto-ley 29/2026, de 6 de octubre, art. 10). Clave = años completos (20 = 20 o más).
      coeficientes: { 0: 0.17, 1: 0.16, 2: 0.16, 3: 0.17, 4: 0.17, 5: 0.19, 6: 0.21, 7: 0.23, 8: 0.24, 9: 0.25,
        10: 0.22, 11: 0.18, 12: 0.14, 13: 0.12, 14: 0.11, 15: 0.11, 16: 0.11, 17: 0.11, 18: 0.13, 19: 0.20, 20: 0.30 },
      // Ordenanza fiscal 1.3 del Ayuntamiento de Valencia: art. 9.1 (tipo) y art. 8.3, que remite a los coeficientes del art. 107.4.
      valencia: { tipo: 29.7 },
      tipoMaximo: 30
    },
    // Escala del ahorro (estatal + autonómica), igual en todo el territorio común: [hasta, %]
    irpf: { tramos: [[6000, 19], [50000, 21], [200000, 23], [300000, 27], [Infinity, 30]] },
    abatimientoAntesDe: "1995-01"   // compras hasta el 31-12-1994: coeficientes de abatimiento (no se calculan)
  };

  /* ---------- Cálculo (sin DOM) ---------- */
  const r2 = (n) => Math.round(n * 100) / 100;
  function numero(v) {
    const s = String(v == null ? "" : v).replace(/[€%\s]/g, "").replace(/\./g, "").replace(",", ".");
    const n = parseFloat(s);
    return isFinite(n) && n > 0 ? n : 0;
  }
  function meses(desde, hasta) {               // "AAAA-MM" → meses completos
    const m = (t) => { const p = /^(\d{4})-(\d{2})/.exec(t || ""); return p ? +p[1] * 12 + (+p[2] - 1) : null; };
    const a = m(desde), b = m(hasta);
    return a == null || b == null ? null : b - a;
  }
  function escalaAhorro(base) {
    let resto = Math.max(0, base), previo = 0, cuota = 0;
    for (const [hasta, pct] of DATOS.irpf.tramos) {
      const tramo = Math.min(resto, hasta - previo);
      if (tramo <= 0) break;
      cuota += tramo * pct / 100; resto -= tramo; previo = hasta;
    }
    return r2(cuota);
  }

  // d: { venta, compra, gastosCompra, mejoras, gastosVenta, desde, hasta ("AAAA-MM"), suelo, catastralTotal,
  //      municipio: "valencia" | "otro", tipoOtro, propietarios, habitual, mayores65, reinversion, hipoteca }
  function calcular(d) {
    if (!(d.venta > 0) || !(d.compra > 0)) return null;
    const m = meses(d.desde, d.hasta);
    if (m == null || m < 0) return null;
    const n = Math.max(1, Math.min(10, Math.round(d.propietarios || 1)));
    const años = Math.floor(m / 12);
    const C = DATOS.plusvalia.coeficientes;
    const coef = años >= 20 ? C[20] : años === 0 ? C[0] * m / 12 : C[años];
    const tipo = d.municipio === "otro" ? Math.min(d.tipoOtro > 0 ? d.tipoOtro : 0, DATOS.plusvalia.tipoMaximo) : DATOS.plusvalia.valencia.tipo;

    // Plusvalía municipal
    const incremento = d.venta - d.compra;
    const pv = { años, meses: m, coef, tipo, sinGanancia: incremento <= 0, objetiva: null, real: null, base: 0, cuota: 0, metodo: null, faltaSuelo: !(d.suelo > 0) };
    if (!pv.sinGanancia && d.suelo > 0) {
      pv.objetiva = r2(d.suelo * coef);
      if (d.catastralTotal > 0 && d.catastralTotal >= d.suelo) pv.real = r2(incremento * d.suelo / d.catastralTotal);
      pv.metodo = pv.real != null && pv.real < pv.objetiva ? "real" : "objetiva";
      pv.base = pv.metodo === "real" ? pv.real : pv.objetiva;
      pv.cuota = r2(pv.base * tipo / 100);
    }

    // IRPF
    const transmision = r2(d.venta - (d.gastosVenta || 0) - pv.cuota);
    const adquisicion = r2(d.compra + (d.gastosCompra || 0) + (d.mejoras || 0));
    const ganancia = r2(transmision - adquisicion);
    const irpf = { transmision, adquisicion, ganancia, exenta: 0, motivo: null, gravada: 0, porPersona: 0, cuotaPersona: 0, cuota: 0 };
    if (ganancia > 0) {
      let prop = 0;
      if (d.habitual && d.mayores65) { prop = 1; irpf.motivo = "mayores65"; }
      else if (d.habitual && d.reinversion > 0) {
        const obtenido = transmision - (d.hipoteca || 0);
        prop = obtenido > 0 ? Math.min(1, d.reinversion / obtenido) : 1;
        irpf.motivo = "reinversion"; irpf.obtenido = r2(obtenido); irpf.proporcion = prop;
      }
      irpf.exenta = r2(ganancia * prop);
      irpf.gravada = r2(ganancia - irpf.exenta);
      irpf.porPersona = r2(irpf.gravada / n);
      irpf.cuotaPersona = escalaAhorro(irpf.porPersona);
      irpf.cuota = r2(irpf.cuotaPersona * n);
    }
    const queda = r2(d.venta - (d.gastosVenta || 0) - pv.cuota - irpf.cuota - (d.hipoteca || 0));
    return { n, pv, irpf, total: r2(pv.cuota + irpf.cuota), queda, hipoteca: d.hipoteca || 0,
      abatimiento: (d.desde || "") < DATOS.abatimientoAntesDe, desde: d.desde };
  }
  window.EuporiaImpuestosVenta = { calcular, numero, escalaAhorro, meses, DATOS };

  const form = document.getElementById("iv-form");
  const salida = document.getElementById("iv-resultado");
  if (!form || !salida) return;

  /* ---------- Utilidades ---------- */
  const miles = (n, dec) => { const [e, f] = Math.abs(n).toFixed(dec).split("."); return (n < 0 ? "−" : "") + e.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (f ? "," + f : ""); };
  const eur = (n) => miles(Math.round(n), 0) + "\u00a0€";
  const pct = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2)).replace(".", ",") + "\u00a0%";
  const coefTxt = (c) => c.toFixed(2).replace(".", ",");
  const hoy = new Date();
  const esteMes = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;

  /* ---------- Formulario ---------- */
  const dinero = (name, etiqueta, ayuda, extra = "") =>
    `<label class="campo full"${extra}><span>${etiqueta}${ayuda ? ` <small>(${ayuda})</small>` : ""}</span><input type="text" inputmode="decimal" name="${name}" autocomplete="off"></label>`;
  form.innerHTML = `
    <h2>La venta</h2>
    <p class="vc-guardado">Las cuentas se hacen en tu dispositivo. No se guardan ni se envían.</p>
    <div class="form-grid">
      ${dinero("venta", "Precio de venta", "")}
      ${dinero("gastosVenta", "Gastos de la venta", "agencia, certificado energético… opcional")}
      <label class="campo"><span>Mes de la venta</span><input type="month" name="hasta" value="${esteMes}"></label>
      <label class="campo"><span>Propietarios <small>(a partes iguales)</small></span>
        <select name="propietarios"><option value="1">Solo yo</option><option value="2">Dos</option><option value="3">Tres</option><option value="4">Cuatro</option></select></label>
    </div>
    <h2>Cuando la conseguiste</h2>
    <fieldset class="dv-q">
      <legend>¿Cómo la conseguiste?</legend>
      <div class="vc-op">
        <label><input type="radio" name="origen" value="compra" checked><span>La compré</span></label>
        <label><input type="radio" name="origen" value="herencia"><span>La heredé o me la donaron</span></label>
      </div>
    </fieldset>
    <div class="form-grid">
      <label class="campo"><span data-et-desde>Mes de la compra</span><input type="month" name="desde"></label>
      ${dinero("compra", "<span data-et-compra>Precio de compra</span>", "")}
      ${dinero("gastosCompra", "<span data-et-gastos>Gastos de la compra</span>", "impuesto, notaría, registro, gestoría")}
      ${dinero("mejoras", "Obras de mejora con factura", "opcional; no cuentan las reparaciones")}
    </div>
    <h2>Para la plusvalía municipal</h2>
    <p class="vc-guardado">Los dos valores vienen en el recibo del IBI.</p>
    <div class="form-grid">
      ${dinero("suelo", "Valor catastral del suelo", "")}
      ${dinero("catastralTotal", "Valor catastral total", "suelo + construcción")}
    </div>
    <fieldset class="dv-q">
      <legend>Municipio</legend>
      <div class="vc-op">
        <label><input type="radio" name="municipio" value="valencia" checked><span>Valencia (29,70 %)</span></label>
        <label><input type="radio" name="municipio" value="otro"><span>Otro municipio</span></label>
      </div>
      <label class="campo" data-tipo-otro hidden style="margin-top:.6rem"><span>Tipo de la plusvalía en tu municipio <small>(%, máximo 30)</small></span><input type="text" inputmode="decimal" name="tipoOtro" autocomplete="off"></label>
    </fieldset>
    <h2>Si era tu vivienda habitual</h2>
    <fieldset class="dv-q">
      <div class="vc-op">
        <label><input type="checkbox" name="habitual"><span>Ha sido mi vivienda habitual al menos tres años</span></label>
      </div>
      <div data-habitual hidden>
        <div class="vc-op" style="margin-top:.6rem">
          <label><input type="checkbox" name="mayores65"><span>Tengo 65 años o más</span></label>
        </div>
        <div class="form-grid" style="margin-top:.6rem">
          ${dinero("reinversion", "Si vas a comprar otra vivienda habitual en dos años, ¿cuánto pondrás en ella?", "opcional")}
          ${dinero("hipoteca", "Hipoteca pendiente que se cancela al vender", "opcional")}
        </div>
      </div>
    </fieldset>
    <button class="btn" type="submit">Calcular</button>`;

  const q = (s) => form.querySelector(s);
  const v = (name) => numero((q(`[name="${name}"]`) || {}).value);
  function leer() {
    const origen = (q('[name="origen"]:checked') || {}).value;
    const municipio = (q('[name="municipio"]:checked') || {}).value;
    const habitual = q('[name="habitual"]').checked;
    q("[data-et-desde]").textContent = origen === "herencia" ? "Mes del fallecimiento o de la donación" : "Mes de la compra";
    q("[data-et-compra]").textContent = origen === "herencia" ? "Valor que se declaró en la herencia o la donación" : "Precio de compra";
    q("[data-et-gastos]").textContent = origen === "herencia" ? "Gastos e impuestos que pagaste por recibirla" : "Gastos de la compra";
    q("[data-tipo-otro]").hidden = municipio !== "otro";
    q("[data-habitual]").hidden = !habitual;
    const tipoOtro = parseFloat(String(q('[name="tipoOtro"]').value).replace(",", "."));
    return { origen, venta: v("venta"), compra: v("compra"), gastosCompra: v("gastosCompra"), mejoras: v("mejoras"), gastosVenta: v("gastosVenta"),
      desde: q('[name="desde"]').value, hasta: q('[name="hasta"]').value, suelo: v("suelo"), catastralTotal: v("catastralTotal"),
      municipio, tipoOtro: isFinite(tipoOtro) ? tipoOtro : 0, propietarios: +q('[name="propietarios"]').value || 1,
      habitual, mayores65: habitual && q('[name="mayores65"]').checked, reinversion: habitual ? v("reinversion") : 0, hipoteca: v("hipoteca") };
  }

  /* ---------- Resultado ---------- */
  const caja = (l, val, s) => `<div class="calc-caja"><span class="bl">${l}</span><span class="bv">${val}</span>${s ? `<small>${s}</small>` : ""}</div>`;
  let completada = false;
  function pintar() {
    const d = leer();
    const r = calcular(d);
    if (!r) {
      salida.innerHTML = `<div class="calc-vacio"><p>Escribe el precio de venta, ${d.origen === "herencia" ? "el valor declarado en la herencia y su fecha" : "el precio de compra y su fecha"} para ver los impuestos.</p></div>`;
      return;
    }
    const varios = r.n > 1;
    const pv = r.pv, ir = r.irpf;
    const tiempo = pv.años >= 1 ? `${pv.años} ${pv.años === 1 ? "año" : "años"}` : `${pv.meses} ${pv.meses === 1 ? "mes" : "meses"}`;

    let pvTxt;
    if (pv.sinGanancia) pvTxt = "No se paga: vendes por menos de lo que te costó. Guarda las dos escrituras para demostrarlo.";
    else if (pv.faltaSuelo) pvTxt = "Escribe el valor catastral del suelo (está en el recibo del IBI) para calcularla.";
    else pvTxt = (pv.años >= 20 ? `Con ${tiempo}, se cuentan como máximo 20: el coeficiente es ${coefTxt(pv.coef)}. ` : pv.años >= 1 ? `Por los ${tiempo} que la has tenido, el coeficiente es ${coefTxt(pv.coef)}. ` : `Con menos de un año, el coeficiente (${coefTxt(DATOS.plusvalia.coeficientes[0])}) se reduce en proporción a los ${tiempo}. `)
      + (pv.real != null ? `Forma objetiva: ${eur(pv.objetiva)} de base; según la ganancia real: ${eur(pv.real)}. Se paga por la menor, la ${pv.metodo === "real" ? "de la ganancia real" : "objetiva"}. ` : `Base objetiva: ${eur(pv.objetiva)}. Con el valor catastral total compararíamos también con la ganancia real y se pagaría por la menor. `)
      + `Al ${pct(pv.tipo)}${d.municipio === "otro" ? " que has indicado" : " de Valencia"}.`;

    let irTxt;
    if (ir.ganancia <= 0) irTxt = `No hay ganancia: ${ir.ganancia < 0 ? `hay una pérdida de ${eur(-ir.ganancia)}, que en la declaración se puede compensar con otras ganancias` : "no pagas nada por la venta"}.`;
    else if (ir.motivo === "mayores65") irTxt = `La ganancia de ${eur(ir.ganancia)} está exenta: vendes tu vivienda habitual con 65 años o más.`;
    else {
      irTxt = `Ganancia de ${eur(ir.ganancia)}: lo que recibes (${eur(ir.transmision)}, ya restados los gastos de venta y la plusvalía) menos lo que te costó (${eur(ir.adquisicion)}).`;
      if (ir.motivo === "reinversion") irTxt += ` Al reinvertir ${eur(d.reinversion)} de los ${eur(Math.max(0, ir.obtenido))} que te quedan tras cancelar la hipoteca, queda exento el ${miles(ir.proporcion * 100, 0)}\u00a0%: tributan ${eur(ir.gravada)}.`;
      if (varios) irTxt += ` Cada propietario declara ${eur(ir.porPersona)} y paga ${eur(ir.cuotaPersona)}.`;
    }

    const claves = [];
    claves.push("La plusvalía la paga quien vende, en los 30 días hábiles siguientes a la escritura. El IRPF se paga en la declaración de la renta del año siguiente.");
    if (r.abatimiento) claves.push("<strong>Compra anterior a 1995:</strong> puede aplicarse una reducción (los coeficientes de abatimiento) que esta calculadora no calcula. El IRPF real puede ser menor: pide a tu asesor que lo revise.");
    if (d.habitual && !d.mayores65 && !d.reinversion) claves.push("Si vas a comprar otra vivienda habitual en los dos años anteriores o posteriores a la venta, escribe cuánto pondrás en ella: la parte reinvertida de la ganancia no paga IRPF.");
    if (d.origen === "herencia") claves.push('En una casa heredada, lo que «te costó» es el valor que se declaró en el impuesto de sucesiones. Lo explicamos en <a class="link" href="/familias/vivienda-heredada/">vivienda heredada</a>.');
    if (d.municipio === "otro") claves.push("Usamos los coeficientes máximos que fija la ley. Tu ayuntamiento puede aplicar otros más bajos o tener bonificaciones: compruébalo en su ordenanza fiscal.");
    claves.push("Suponemos que esta venta es tu única ganancia del ahorro del año. Si tienes otras (intereses, fondos, otra venta), los tramos suben.");

    salida.innerHTML = `
      <div class="calc-hero">
        <p class="calc-lbl">Pagarás de impuestos${varios ? ", entre todos los propietarios," : ""} unos</p>
        <p class="calc-big">${eur(r.total)}</p>
        <p class="calc-sub">${pv.faltaSuelo && !pv.sinGanancia ? "Falta la plusvalía municipal: escribe el valor catastral del suelo. " : ""}Te quedan unos <strong>${eur(r.queda)}</strong> de la venta${r.hipoteca ? ", después de cancelar la hipoteca" : ""}, restados los gastos de venta y los impuestos.</p>
      </div>
      <div class="calc-cajas">
        ${caja("Plusvalía municipal", eur(pv.cuota), varios && pv.cuota ? `${eur(pv.cuota / r.n)} cada uno` : "")}
        ${caja("IRPF de la venta", eur(ir.cuota), varios && ir.cuota ? `${eur(ir.cuotaPersona)} cada uno` : "")}
      </div>
      <div class="calc-claves">
        <p><strong>Plusvalía municipal.</strong> ${pvTxt}</p>
        <p><strong>IRPF.</strong> ${irTxt}</p>
        ${claves.map((t) => `<p>${t}</p>`).join("")}
        <p class="calc-nota">Es una estimación con los datos revisados en ${DATOS.revisado}, no asesoramiento fiscal. Antes de firmar, confírmalo con tu asesor o en la notaría.</p>
      </div>`;
    if (!completada && !pv.faltaSuelo && window.EuporiaMedir) { completada = true; window.EuporiaMedir("herramienta_completada", { herramienta: "impuestos-venta" }); }
  }

  form.addEventListener("input", pintar);
  form.addEventListener("change", pintar);
  form.addEventListener("submit", (e) => { e.preventDefault(); pintar(); salida.focus(); salida.scrollIntoView({ behavior: "smooth", block: "start" }); });
  pintar();
})();
// FIN DE ARCHIVO · impuestos-venta.js
