/* =====================================================================
   Euporia · «¿Cuánto pagarás de impuestos al vender tu casa?» y «Cómo ahorrar gastos»
   Estima los dos impuestos de quien vende una vivienda en territorio común:
   1. Plusvalía municipal (IIVTNU). Se calcula de dos formas y se paga la menor
      (TRLRHL arts. 104.5 y 107, tras el RDL 26/2021):
      - Objetiva: valor catastral del suelo × coeficiente según los años.
      - Real: (precio de venta − valor de adquisición) × (valor catastral del suelo / valor catastral total).
      Si no hay ganancia, no se paga. Menos de un año: el coeficiente se prorratea por meses completos.
   2. IRPF: ganancia = (precio − gastos de venta − plusvalía) − (adquisición + gastos de compra + mejoras),
      repartida a partes iguales entre los propietarios y con la escala del ahorro de cada uno.
      Exenciones: vivienda habitual de quien tiene 65 años o más (LIRPF art. 33.4.b; por propietario) y
      reinversión en otra vivienda habitual en dos años (LIRPF art. 38.1; RIRPF art. 41: «importe total
      obtenido» = valor de transmisión menos el préstamo pendiente que se cancela).
   3. Cómo ahorrar gastos (medidas(d)): lo que la persona puede hacer en su caso, con el ahorro calculado
      volviendo a hacer las cuentas con el cambio: reinversión, cumplir 65, renta vitalicia de mayores de 65
      (LIRPF art. 38.3; RIRPF art. 42), vivienda habitual y sus plazos (RIRPF art. 41 bis.3, reformado por el
      RDL 29/2026 desde el 8-10-2026), gastos con factura (LIRPF art. 35; DGT V0926-18 para la cancelación
      registral), pérdidas de otros años (LIRPF art. 49), cobro aplazado (LIRPF art. 14.2.d), plusvalía por el
      método más bajo, comisión máxima por cancelar la hipoteca (Ley 5/2019, art. 23; préstamos firmados desde
      el 16-6-2019, disp. transitoria 1.ª) y gastos que se negocian. Más lo que no conviene hacer (LIRPF art. 35.2).
   No calcula: coeficientes de abatimiento de compras anteriores a 1995, amortizaciones de una vivienda
   alquilada, otras rentas del ahorro del año, no residentes ni sociedades. Lo dice en el resultado.

   DATOS QUE CADUCAN (revisión cada enero; ver LEEME.md, «Revisión anual de datos fiscales»):
   DATOS.plusvalia.coeficientes · DATOS.plusvalia.valencia.tipo · DATOS.irpf.tramos · DATOS.hipoteca ·
   DATOS.rentaVitalicia · DATOS.revisado. Si cambias algo, actualiza también el texto, las preguntas
   frecuentes y las fuentes de contenido/documentos-para-vender-impuestos.html.

   Casos de prueba (consola: EuporiaImpuestosVenta.calcular({...}) y .medidas({...}); se comprueban con node, ver LEEME):
   A) Venta 300.000, compra 2014-03 por 180.000 + 20.000 gastos, venta 2026-12, gastos venta 9.000,
      suelo 40.000, total 100.000, Valencia, 1 propietario, sin exenciones →
      12 años (coef. 0,14): objetiva 5.600; real (300.000−180.000)×0,40 = 48.000 → base 5.600; plusvalía 1.663,20.
      Ganancia = 300.000 − 9.000 − 1.663,20 − 200.000 = 89.336,80 → IRPF 1.140 + 44.000×0,21 + 39.336,80×0,23 = 19.427,46.
   B) Igual que A con 2 propietarios → cada uno 44.668,40 de ganancia → IRPF 1.140 + 38.668,40×0,21 = 9.260,36 cada uno; 18.520,72 en total.
   C) Igual que A, vivienda habitual y 65 años o más (mayores: 1) → IRPF 0.
   D) Igual que A, vivienda habitual, reinvierte 150.000 y cancela 60.000 de hipoteca → obtenido
      300.000 − 9.000 − 1.663,20 − 60.000 = 229.336,80; exento 150.000/229.336,80 = 65,41 %; grava 30.905,18 → IRPF 6.370,09.
   E) Venta por 170.000 de una compra por 180.000 → plusvalía 0 (sin ganancia) y pérdida en el IRPF.
   F) Compra 2026-05, venta 2026-12 (7 meses) → coeficiente 0,17 × 7/12 → objetiva 3.966,67; plusvalía 1.178,10.
   G) Compra 2004-06 (22 años) → coeficiente 0,30. Compra 1990 → aviso de compras anteriores a 1995.
   H) Igual que B, vivienda habitual, 1 de los 2 propietarios con 65 años → su parte exenta; el otro paga 9.260,36.
   I) Medidas de A: facturas y pérdidas, 230 € menos por cada 1.000 € (tramo del 23 %); cobro en dos años
      19.427,46 − 2 × 9.260,36 = 906,74 de ahorro; renta vitalicia no aparece (nadie tiene 65).
   J) A con mayores: 1 y no habitual → renta vitalicia: obtenido 289.336,80 > 240.000 → exenta el 82,95 %:
      grava 15.233,43 → IRPF 3.079,02; ahorro 16.348,44.
   K) Hipoteca 60.000 variable firmada 2022-03, venta 2026-12 (57 meses) → como mucho 0,15 % = 90 € (solo si el contrato
      eligió esa opción); fija firmada 2020-01 → 2 % = 1.200 €; firmada 2018-05 → «mira tu escritura».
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
    // Ley 5/2019, art. 23 (Banco de España, Portal del Cliente Bancario): comisión máxima por cancelar la hipoteca,
    // en % del capital, para préstamos firmados desde el 16-6-2019. [meses desde la firma (hasta), %].
    // Variable: 0,25 % los 3 primeros años o 0,15 % los 5 primeros (el contrato elige una); después, nada.
    hipoteca: { desde: "2019-06", variable: [[36, 0.25], [60, 0.15]], fijo: [[120, 2], [Infinity, 1.5]] },
    // LIRPF art. 38.3 y RIRPF art. 42: renta vitalicia asegurada de mayores de 65; máximo por persona y plazo.
    rentaVitalicia: { maximo: 240000, meses: 6 },
    abatimientoAntesDe: "1995-01"   // compras hasta el 31-12-1994: coeficientes de abatimiento (no se calculan)
  };

  /* ---------- Utilidades (sin DOM) ---------- */
  const r2 = (n) => Math.round(n * 100) / 100;
  const miles = (n, dec) => { const [e, f] = Math.abs(n).toFixed(dec).split("."); return (n < 0 ? "−" : "") + e.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (f ? "," + f : ""); };
  const eur = (n) => miles(Math.round(n), 0) + "\u00a0€";
  const pct = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(2)).replace(".", ",") + "\u00a0%";
  const enumera = (a) => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " ni " + a[a.length - 1];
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
    for (const [hasta, p] of DATOS.irpf.tramos) {
      const tramo = Math.min(resto, hasta - previo);
      if (tramo <= 0) break;
      cuota += tramo * p / 100; resto -= tramo; previo = hasta;
    }
    return r2(cuota);
  }

  /* ---------- Comisión máxima por cancelar la hipoteca ---------- */
  function comisionMaxima(d) {
    const cap = d.hipoteca || 0;
    if (!(cap > 0) || (d.hipotecaTipo !== "variable" && d.hipotecaTipo !== "fijo") || !d.hipotecaFirma) return null;
    const m = meses(d.hipotecaFirma, d.hasta);
    if (m == null || m < 0) return null;
    if (d.hipotecaFirma < DATOS.hipoteca.desde) return { anterior: true, meses: m };
    const fila = DATOS.hipoteca[d.hipotecaTipo].find(([hasta]) => m < hasta);
    const p = fila ? fila[1] : 0;
    return { anterior: false, meses: m, tipo: d.hipotecaTipo, pct: p, importe: r2(cap * p / 100),
      soloOpcion5: d.hipotecaTipo === "variable" && m >= 36 && m < 60 };
  }

  /* ---------- Impuestos ---------- */
  // d: { venta, compra, gastosCompra, mejoras, gastosVenta, desde, hasta ("AAAA-MM"), suelo, catastralTotal,
  //      municipio: "valencia" | "otro", tipoOtro, propietarios, mayores (cuántos tienen 65 o más), habitual,
  //      reinversion, hipoteca, hipotecaTipo: "variable" | "fijo" | "", hipotecaFirma ("AAAA-MM"), origen }
  function calcular(d) {
    if (!(d.venta > 0) || !(d.compra > 0)) return null;
    const m = meses(d.desde, d.hasta);
    if (m == null || m < 0) return null;
    const n = Math.max(1, Math.min(4, Math.round(d.propietarios || 1)));
    const mayores = Math.max(0, Math.min(n, Math.round(d.mayores != null ? d.mayores : (d.mayores65 ? n : 0))));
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

    // IRPF, por propietario
    const hip = d.hipoteca || 0;
    const transmision = r2(d.venta - (d.gastosVenta || 0) - pv.cuota);
    const adquisicion = r2(d.compra + (d.gastosCompra || 0) + (d.mejoras || 0));
    const ganancia = r2(transmision - adquisicion);
    const irpf = { transmision, adquisicion, ganancia, exenta: 0, gravada: 0, cuota: 0, personas: [], obtenido: null, proporcion: 0 };
    if (ganancia > 0) {
      const g = ganancia / n;
      let prop = 0;
      if (d.habitual && d.reinversion > 0) {
        const ob = transmision - hip;
        prop = ob > 0 ? Math.min(1, d.reinversion / ob) : 1;
        irpf.obtenido = r2(ob); irpf.proporcion = prop;
      }
      for (let i = 0; i < n; i++) {
        const mayor = i < mayores;
        let ex = 0, motivo = null;
        if (d.habitual && mayor) { ex = g; motivo = "mayores65"; }
        else if (prop > 0) { ex = g * prop; motivo = "reinversion"; }
        const gravada = r2(g - ex);
        irpf.personas.push({ mayor, motivo, ganancia: r2(g), exenta: r2(ex), gravada, cuota: escalaAhorro(gravada) });
      }
      const suma = (k) => r2(irpf.personas.reduce((s, p) => s + p[k], 0));
      irpf.exenta = suma("exenta"); irpf.gravada = suma("gravada"); irpf.cuota = suma("cuota");
    }
    const queda = r2(d.venta - (d.gastosVenta || 0) - pv.cuota - irpf.cuota - hip);
    return { n, mayores, pv, irpf, total: r2(pv.cuota + irpf.cuota), queda, hipoteca: hip, comision: comisionMaxima(d),
      abatimiento: (d.desde || "") < DATOS.abatimientoAntesDe, desde: d.desde };
  }

  /* ---------- Cómo ahorrar gastos ---------- */
  // Devuelve { hacer: [{ id, orden, ahorro, etiqueta, titulo, texto }], evitar: [texto] }.
  // orden 1 = ahorro en euros (de más a menos), 2 = ahorro por cada 1.000 €, 3 = consejo sin cifra.
  function medidas(d) {
    const r = calcular(d);
    if (!r) return null;
    const ir = r.irpf, pv = r.pv, hacer = [];
    const heredada = d.origen === "herencia";
    const cuotaCon = (cambios) => { const x = calcular(Object.assign({}, d, cambios)); return x ? x.irpf.cuota : ir.cuota; };
    const pagan = ir.personas.filter((p) => p.cuota > 0);
    const tiempo = (m) => m >= 12 ? `${Math.floor(m / 12)} ${Math.floor(m / 12) === 1 ? "año" : "años"}` : `${m} ${m === 1 ? "mes" : "meses"}`;

    // Plusvalía por el método más bajo
    if (pv.sinGanancia) hacer.push({ id: "plusvalia", orden: 3, titulo: "Plusvalía: no pagas, pero hay que presentarla",
      texto: `Como vendes por menos de lo que ${heredada ? "se declaró en la herencia" : "te costó"}, no hay plusvalía. Preséntala igualmente en el ayuntamiento en los 30 días hábiles siguientes a la escritura, con las dos escrituras para demostrarlo.` });
    else if (!pv.faltaSuelo && pv.metodo === "real") {
      const ahorro = r2((pv.objetiva - pv.real) * pv.tipo / 100);
      hacer.push({ id: "plusvalia", orden: 1, ahorro, etiqueta: `Ahorro: ${eur(ahorro)}`, titulo: "Guarda las escrituras: la plusvalía te sale más baja",
        texto: `Por la ganancia real pagas ${eur(pv.cuota)} de plusvalía, en vez de ${eur(pv.cuota + ahorro)} por la forma objetiva. Para que el ayuntamiento lo acepte, presenta las escrituras de ${heredada ? "la herencia o la donación" : "compra"} y de venta.` });
    } else if (!pv.faltaSuelo && pv.real == null) hacer.push({ id: "plusvalia", orden: 3, titulo: "Plusvalía: compárala con la ganancia real",
      texto: "Escribe arriba el valor catastral total (está en el recibo del IBI). Si la ganancia real sale más baja que la forma objetiva, pagas por ella; para demostrarla, guarda las escrituras." });

    // Reinvertir en otra vivienda habitual
    if (d.habitual && ir.cuota > 0 && r.mayores < r.n) {
      const ob = r2(ir.transmision - r.hipoteca);
      if (ob <= 0) hacer.push({ id: "reinversion", orden: 1, ahorro: ir.cuota, etiqueta: `Ahorro: hasta ${eur(ir.cuota)}`, titulo: "Compra otra vivienda habitual",
        texto: "Lo que obtienes de la venta se va casi todo en cancelar la hipoteca, así que lo que tendrías que reinvertir es poco o nada. Si compras otra vivienda habitual en los dos años anteriores o posteriores a la venta, pregunta a tu asesor cómo aplicar la exención." });
      else if (!(d.reinversion >= ob)) {
        const ahorro = r2(ir.cuota - cuotaCon({ reinversion: ob }));
        if (ahorro > 0) hacer.push({ id: "reinversion", orden: 1, ahorro, etiqueta: `Ahorro: ${eur(ahorro)}${d.reinversion > 0 ? " más" : ""}`, titulo: "Reinvierte en tu nueva vivienda habitual",
          texto: `Si pones ${eur(ob)} en otra vivienda habitual${r.hipoteca ? " (lo que te queda tras cancelar la hipoteca)" : ""}, comprada en los dos años anteriores o posteriores a la venta, la ganancia${r.mayores ? " de quien no tiene 65 años" : ""} no paga IRPF. Si pones menos, se libra la parte proporcional${d.reinversion > 0 ? `: con los ${eur(d.reinversion)} que has escrito, el ${miles(ir.proporcion * 100, 0)}\u00a0%` : "; escribe arriba cuánto pondrás y lo verás en las cuentas"}. La nueva casa tiene que ser tu vivienda habitual, y la exención se pide en la declaración de la renta.` });
      }
    }

    // Cumplir 65 antes de firmar
    if (d.habitual && r.mayores < r.n) {
      const p = ir.personas.find((x) => !x.mayor && x.cuota > 0);
      if (p) hacer.push({ id: "65", orden: 1, ahorro: p.cuota, etiqueta: `Ahorro: ${eur(p.cuota)}${r.n > 1 ? " por persona" : ""}`, titulo: "Si te falta poco para cumplir 65",
        texto: `Quien tiene 65 años o más el día de la escritura no paga IRPF por vender su vivienda habitual. Si te falta poco, firmar después de tu cumpleaños te ahorraría unos ${eur(p.cuota)}${r.n > 1 ? " por cada propietario que los cumpla" : ""}.` });
    }

    // Renta vitalicia: 65 o más y no es vivienda habitual
    if (r.mayores > 0 && !d.habitual && ir.cuota > 0) {
      const RV = DATOS.rentaVitalicia;
      const parte = ir.transmision / r.n, destino = Math.min(RV.maximo, parte), prop = parte > 0 ? destino / parte : 0;
      const ahorro = r2(ir.personas.filter((p) => p.mayor).reduce((s, p) => s + p.cuota - escalaAhorro(r2(p.gravada * (1 - prop))), 0));
      const quien = r.n === 1 ? "destinas lo que recibes de la venta" : r.mayores === 1 ? "el propietario de 65 años o más destina su parte" : "cada propietario de 65 años o más destina su parte";
      if (ahorro > 0) hacer.push({ id: "renta-vitalicia", orden: 1, ahorro, etiqueta: `Ahorro: ${eur(ahorro)}`, titulo: "Con 65 años o más: renta vitalicia",
        texto: `Si ${quien} (${eur(parte)}) a una renta vitalicia asegurada ${r.n === 1 ? "a tu favor" : "a su favor"} en los seis meses siguientes a la venta, ${r.n === 1 ? "la" : "su"} ganancia no paga IRPF${parte > RV.maximo ? ". El máximo es de 240.000 € por persona: poniendo esa cifra, queda exenta la parte proporcional" : ""}. Ojo: ese dinero se convierte en una cantidad al mes de por vida y deja de estar disponible como ahorro, y si se cobra por adelantado se pierde la ventaja. Decídelo con calma y con tu asesor: compensa si te encaja cobrar una renta.` });
    }

    // ¿Cuenta como vivienda habitual? Y sus plazos
    if (!d.habitual && ir.cuota > 0) hacer.push({ id: "habitual", orden: 1, ahorro: ir.cuota, etiqueta: `Ahorro: hasta ${eur(ir.cuota)}`, titulo: "Comprueba si cuenta como vivienda habitual",
      texto: "Cuenta si viviste en ella al menos tres años seguidos (hay excepciones, como una separación o un traslado de trabajo) y la vendes mientras vives allí o en los dos años siguientes a mudarte. Desde el 8 de octubre de 2026, ese plazo de dos años no corre si te mudaste a una residencia o a casa de un familiar por edad o dependencia, y tras una separación o un divorcio puede contar si en ella sigue viviendo tu excónyuge. Si es tu caso, márcalo arriba: con 65 años o más, o reinvirtiendo en otra vivienda habitual, no pagarías IRPF." });
    else if (d.habitual && ir.ganancia > 0) hacer.push({ id: "plazos", orden: 3, titulo: "No dejes pasar los plazos",
      texto: "Si ya no vives en la casa, véndela antes de que pasen dos años desde que te mudaste, o dejará de contar como vivienda habitual (salvo que te mudaras a una residencia o a casa de un familiar por edad o dependencia). Si vas a reinvertir, la nueva vivienda tiene que comprarse en los dos años anteriores o posteriores a la venta." });

    // Cobrar una parte del precio el año siguiente
    if (pagan.length) {
      const ahorro = r2(pagan.reduce((s, p) => s + p.cuota - 2 * escalaAhorro(r2(p.gravada / 2)), 0));
      if (ahorro >= 100) hacer.push({ id: "aplazado", orden: 1, ahorro, etiqueta: `Ejemplo: unos ${eur(ahorro)} menos`, titulo: "Cobrar una parte del precio al año siguiente",
        texto: `Si el comprador te paga una parte más adelante y el último pago llega más de un año después de entregarle la casa, puedes declarar la ganancia a medida que cobras. Repartida a partes iguales entre dos años, pagarías unos ${eur(ahorro)} menos, si esos años no tienes otras ganancias. Tiene un riesgo serio: si el comprador deja de pagar, el problema es tuyo. Hazlo solo con abogado y con garantías del pago.` });
    }

    // Gastos con factura
    if (ir.cuota > 0) {
      const por1000 = r2(ir.cuota - cuotaCon({ gastosVenta: (d.gastosVenta || 0) + 1000 }));
      const faltan = [];
      if (!d.gastosCompra) faltan.push(heredada ? "los gastos e impuestos de la herencia" : "los gastos de la compra");
      if (!d.mejoras) faltan.push("las obras de mejora");
      if (!d.gastosVenta) faltan.push("los gastos de la venta");
      hacer.push({ id: "facturas", orden: 2, ahorro: por1000, etiqueta: `${eur(por1000)} menos por cada 1.000\u00a0€`, titulo: "Suma todos los gastos con factura",
        texto: `Restan de la ganancia ${heredada ? "el impuesto de sucesiones y la notaría y el registro que pagaste por recibirla" : "el impuesto que pagaste al comprar (transmisiones o IVA), la notaría, el registro y la gestoría"}; las obras de mejora, pero no las reparaciones ni el mantenimiento; y en la venta, la agencia, el certificado energético, la plusvalía y la notaría y el registro de cancelar la hipoteca. ${faltan.length ? `No has escrito ${enumera(faltan)}: si tienes esos gastos, añádelos arriba.` : "Hacienda puede pedirte que los justifiques: guarda las facturas."}` });
    }

    // Pérdidas para compensar
    if (pagan.length) {
      const p = pagan[0];
      const por1000 = r2(p.cuota - escalaAhorro(Math.max(0, p.gravada - 1000)));
      hacer.push({ id: "perdidas", orden: 2, ahorro: por1000, etiqueta: `${eur(por1000)} menos por cada 1.000\u00a0€`, titulo: "Resta las pérdidas que tengas",
        texto: "Si este año has perdido dinero al vender otra cosa (acciones, fondos, otro inmueble) o te quedan pérdidas de los cuatro años anteriores sin compensar, se restan de esta ganancia. Aparecen en tus últimas declaraciones de la renta." });
    }

    // Hipoteca
    if (r.hipoteca > 0) {
      const c = r.comision;
      let t;
      if (!c) t = "Indica arriba si tu hipoteca es variable o fija y cuándo la firmaste, y te decimos lo máximo que puede cobrarte el banco por cancelarla.";
      else if (c.anterior) t = "Tu hipoteca se firmó antes del 16 de junio de 2019: la comisión por cancelarla es la que diga tu escritura (búscala como «compensación por desistimiento» o «comisión por amortización anticipada»).";
      else if (!c.pct) t = `Con ${tiempo(c.meses)} desde la firma, el banco no puede cobrarte comisión por cancelar una hipoteca variable.`;
      else t = `Por cancelar ${eur(r.hipoteca)}, con ${tiempo(c.meses)} desde la firma, el banco puede cobrarte como mucho el ${pct(c.pct)}: ${eur(c.importe)}${c.soloOpcion5 ? ", y solo si tu contrato eligió esa opción; si no, nada" : ""}. Y nunca más de lo que pierda con la cancelación.`;
      t += ` Pide por escrito la deuda pendiente al día de la firma, con la comisión, y presupuesto de la cancelación. Si el comprador se queda con tu hipoteca (subrogación), no hay que cancelarla, pero exige que el banco te libere por escrito: si no, sigues respondiendo de la deuda. Lo explicamos en <a class="link" href="/familias/hipoteca/vender-casa-con-hipoteca/">vender una casa con hipoteca</a>.`;
      hacer.push({ id: "hipoteca", orden: 3, etiqueta: c && !c.anterior ? `Comisión máxima: ${eur(c.importe)}` : null, titulo: "Hipoteca: lo que puede cobrarte el banco", texto: t });
    }

    // Lo que se negocia
    hacer.push({ id: "negociar", orden: 3, titulo: "Agencia, certificado energético e IBI",
      texto: 'La comisión de la agencia no la fija ninguna ley: se negocia. Antes de firmar el encargo, deja por escrito cuánto es, qué incluye, quién la paga y si hay exclusiva y hasta cuándo. Del <a class="link" href="/documentos/certificado-energetico/">certificado energético</a>, pide dos o tres presupuestos. El IBI del año lo paga quien era propietario el 1 de enero; en el contrato podéis pactar repartirlo por los días de cada uno.' });

    hacer.sort((a, b) => (a.orden - b.orden) || ((b.ahorro || 0) - (a.ahorro || 0)));
    const evitar = [
      "Poner en la escritura menos de lo que cobras. Es fraude, y te expones a pagar el impuesto con intereses y una sanción.",
      "Vender por debajo de su valor a un familiar para ahorrarte IRPF: si el precio es inferior al de mercado, Hacienda toma el de mercado.",
      'Aceptar una oferta que solo cubre tu deuda cuando la casa vale más: la diferencia es tuya. Lo explicamos en <a class="link" href="/familias/hipoteca/reunificar-deudas-y-otras-trampas/">trampas que conviene evitar</a>.',
      "Firmar las arras sin haber hecho estas cuentas: el precio que aceptes tiene que cubrir la hipoteca, los gastos y los impuestos."
    ];
    return { hacer, evitar };
  }
  window.EuporiaImpuestosVenta = { calcular, medidas, comisionMaxima, numero, escalaAhorro, meses, DATOS };

  const form = document.getElementById("iv-form");
  const salida = document.getElementById("iv-resultado");
  if (!form || !salida) return;

  /* ---------- Formulario ---------- */
  const coefTxt = (c) => c.toFixed(2).replace(".", ",");
  const hoy = new Date();
  const esteMes = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, "0")}`;
  const dinero = (name, etiqueta, ayuda, extra = "") =>
    `<label class="campo full"${extra}><span>${etiqueta}${ayuda ? ` <small>(${ayuda})</small>` : ""}</span><input type="text" inputmode="decimal" name="${name}" autocomplete="off"></label>`;
  form.innerHTML = `
    <h2>La venta</h2>
    <p class="vc-guardado">Las cuentas se hacen en tu dispositivo. No se guardan ni se envían.</p>
    <div class="form-grid">
      ${dinero("venta", "Precio de venta", "")}
      ${dinero("gastosVenta", "Gastos de la venta", "agencia, certificado energético, cancelar la hipoteca… opcional")}
      <label class="campo"><span>Mes de la venta</span><input type="month" name="hasta" value="${esteMes}"></label>
      <label class="campo"><span>Propietarios <small>(a partes iguales)</small></span>
        <select name="propietarios"><option value="1">Solo yo</option><option value="2">Dos</option><option value="3">Tres</option><option value="4">Cuatro</option></select></label>
      <label class="campo full"><span data-et-mayores>¿Tienes 65 años o más?</span><select name="mayores"></select></label>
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
    <h2>Si es tu vivienda habitual</h2>
    <fieldset class="dv-q">
      <div class="vc-op">
        <label><input type="checkbox" name="habitual"><span>Es o ha sido mi vivienda habitual <small>(al menos tres años; si ya no vivo en ella, me mudé hace menos de dos)</small></span></label>
      </div>
      <div data-habitual hidden>
        <div class="form-grid" style="margin-top:.6rem">
          ${dinero("reinversion", "Si vas a comprar otra vivienda habitual en los dos años antes o después de la venta, ¿cuánto pondrás en ella?", "opcional")}
        </div>
      </div>
    </fieldset>
    <h2>Si tiene hipoteca</h2>
    <div class="form-grid">
      ${dinero("hipoteca", "Hipoteca pendiente que se cancela al vender", "opcional")}
      <label class="campo full"><span>Mes en que firmaste la hipoteca</span><input type="month" name="hipotecaFirma"></label>
    </div>
    <fieldset class="dv-q">
      <legend>Tipo de interés</legend>
      <div class="vc-op">
        <label><input type="radio" name="hipotecaTipo" value="variable"><span>Variable</span></label>
        <label><input type="radio" name="hipotecaTipo" value="fijo"><span>Fijo</span></label>
        <label><input type="radio" name="hipotecaTipo" value="" checked><span>Mixto o no lo sé</span></label>
      </div>
    </fieldset>
    <button class="btn" type="submit">Calcular</button>`;

  const q = (s) => form.querySelector(s);
  const v = (name) => numero((q(`[name="${name}"]`) || {}).value);
  function opcionesMayores(n) {
    const sel = q('[name="mayores"]');
    if (sel.dataset.n === String(n)) return;
    const antes = +sel.value || 0;
    sel.innerHTML = n === 1 ? '<option value="0">No</option><option value="1">Sí</option>'
      : Array.from({ length: n + 1 }, (_, i) => `<option value="${i}">${i === 0 ? "Ninguno" : i === n ? `Todos (${n})` : i}</option>`).join("");
    sel.value = String(Math.min(antes, n));
    sel.dataset.n = String(n);
    q("[data-et-mayores]").textContent = n === 1 ? "¿Tienes 65 años o más?" : "¿Cuántos propietarios tienen 65 años o más?";
  }
  function leer() {
    const origen = (q('[name="origen"]:checked') || {}).value;
    const municipio = (q('[name="municipio"]:checked') || {}).value;
    const habitual = q('[name="habitual"]').checked;
    const propietarios = +q('[name="propietarios"]').value || 1;
    opcionesMayores(propietarios);
    q("[data-et-desde]").textContent = origen === "herencia" ? "Mes del fallecimiento o de la donación" : "Mes de la compra";
    q("[data-et-compra]").textContent = origen === "herencia" ? "Valor que se declaró en la herencia o la donación" : "Precio de compra";
    q("[data-et-gastos]").textContent = origen === "herencia" ? "Gastos e impuestos que pagaste por recibirla" : "Gastos de la compra";
    q("[data-tipo-otro]").hidden = municipio !== "otro";
    q("[data-habitual]").hidden = !habitual;
    const tipoOtro = parseFloat(String(q('[name="tipoOtro"]').value).replace(",", "."));
    return { origen, venta: v("venta"), compra: v("compra"), gastosCompra: v("gastosCompra"), mejoras: v("mejoras"), gastosVenta: v("gastosVenta"),
      desde: q('[name="desde"]').value, hasta: q('[name="hasta"]').value, suelo: v("suelo"), catastralTotal: v("catastralTotal"),
      municipio, tipoOtro: isFinite(tipoOtro) ? tipoOtro : 0, propietarios, mayores: +q('[name="mayores"]').value || 0,
      habitual, reinversion: habitual ? v("reinversion") : 0, hipoteca: v("hipoteca"),
      hipotecaTipo: (q('[name="hipotecaTipo"]:checked') || {}).value || "", hipotecaFirma: q('[name="hipotecaFirma"]').value };
  }

  /* ---------- Resultado ---------- */
  const caja = (l, val, s) => `<div class="calc-caja"><span class="bl">${l}</span><span class="bv">${val}</span>${s ? `<small>${s}</small>` : ""}</div>`;
  let completada = false;
  function pintar() {
    const d = leer();
    const r = calcular(d);
    if (!r) {
      salida.innerHTML = `<div class="calc-vacio"><p>Escribe el precio de venta, ${d.origen === "herencia" ? "el valor declarado en la herencia y su fecha" : "el precio de compra y su fecha"} para ver los impuestos y cómo ahorrar gastos.</p></div>`;
      return;
    }
    const varios = r.n > 1;
    const pv = r.pv, ir = r.irpf;
    const tiempo = pv.años >= 1 ? `${pv.años} ${pv.años === 1 ? "año" : "años"}` : `${pv.meses} ${pv.meses === 1 ? "mes" : "meses"}`;
    const mayoresExentos = d.habitual && r.mayores > 0;
    const quienPaga = ir.personas.find((p) => p.cuota > 0);

    let pvTxt;
    if (pv.sinGanancia) pvTxt = "No se paga: vendes por menos de lo que te costó. Guarda las dos escrituras para demostrarlo.";
    else if (pv.faltaSuelo) pvTxt = "Escribe el valor catastral del suelo (está en el recibo del IBI) para calcularla.";
    else pvTxt = (pv.años >= 20 ? `Con ${tiempo}, se cuentan como máximo 20: el coeficiente es ${coefTxt(pv.coef)}. ` : pv.años >= 1 ? `Por los ${tiempo} que la has tenido, el coeficiente es ${coefTxt(pv.coef)}. ` : `Con menos de un año, el coeficiente (${coefTxt(DATOS.plusvalia.coeficientes[0])}) se reduce en proporción a los ${tiempo}. `)
      + (pv.real != null ? `Forma objetiva: ${eur(pv.objetiva)} de base; según la ganancia real: ${eur(pv.real)}. Se paga por la menor, la ${pv.metodo === "real" ? "de la ganancia real" : "objetiva"}. ` : `Base objetiva: ${eur(pv.objetiva)}. Con el valor catastral total compararíamos también con la ganancia real y se pagaría por la menor. `)
      + `Al ${pct(pv.tipo)}${d.municipio === "otro" ? " que has indicado" : " de Valencia"}.`;

    let irTxt;
    if (ir.ganancia <= 0) irTxt = `No hay ganancia: ${ir.ganancia < 0 ? `hay una pérdida de ${eur(-ir.ganancia)}, que en la declaración se puede compensar con otras ganancias` : "no pagas nada por la venta"}.`;
    else if (ir.personas.every((p) => p.motivo === "mayores65")) irTxt = `La ganancia de ${eur(ir.ganancia)} está exenta: vendes tu vivienda habitual con 65 años o más${varios ? " (todos los propietarios)" : ""}.`;
    else {
      irTxt = `Ganancia de ${eur(ir.ganancia)}: lo que recibes (${eur(ir.transmision)}, ya restados los gastos de venta y la plusvalía) menos lo que te costó (${eur(ir.adquisicion)}).`;
      if (mayoresExentos) irTxt += r.mayores === 1 ? " El propietario de 65 años o más no paga: su parte está exenta." : ` Los ${r.mayores} propietarios de 65 años o más no pagan: su parte está exenta.`;
      if (ir.proporcion > 0) irTxt += ` Al reinvertir ${eur(d.reinversion)} de los ${eur(Math.max(0, ir.obtenido))} que te quedan tras cancelar la hipoteca, queda exento el ${miles(ir.proporcion * 100, 0)}\u00a0%${mayoresExentos ? " del resto" : ""}: tributan ${eur(ir.gravada)}.`;
      if (varios && quienPaga) irTxt += ` ${mayoresExentos ? "Cada uno de los demás" : "Cada propietario"} declara ${eur(quienPaga.gravada)} y paga ${eur(quienPaga.cuota)}.`;
    }

    const claves = [];
    claves.push("La plusvalía la paga quien vende, en los 30 días hábiles siguientes a la escritura. El IRPF se paga en la declaración de la renta del año siguiente.");
    if (r.abatimiento) claves.push("<strong>Compra anterior a 1995:</strong> puede aplicarse una reducción (los coeficientes de abatimiento) que esta calculadora no calcula. El IRPF real puede ser menor: pide a tu asesor que lo revise.");
    if (d.origen === "herencia") claves.push('En una casa heredada, lo que «te costó» es el valor que se declaró en el impuesto de sucesiones. Lo explicamos en <a class="link" href="/familias/vivienda-heredada/">vivienda heredada</a>.');
    if (d.municipio === "otro") claves.push("Usamos los coeficientes máximos que fija la ley. Tu ayuntamiento puede aplicar otros más bajos o tener bonificaciones: compruébalo en su ordenanza fiscal.");
    claves.push("Suponemos que esta venta es tu única ganancia del ahorro del año. Si tienes otras (intereses, fondos, otra venta), los tramos suben.");

    const md = medidas(d);
    const hayImpuestos = r.total > 0;
    salida.innerHTML = `
      <div class="calc-hero">
        <p class="calc-lbl">Pagarás de impuestos${varios ? ", entre todos los propietarios," : ""} unos</p>
        <p class="calc-big">${eur(r.total)}</p>
        <p class="calc-sub">${pv.faltaSuelo && !pv.sinGanancia ? "Falta la plusvalía municipal: escribe el valor catastral del suelo. " : ""}Te quedan unos <strong>${eur(r.queda)}</strong> de la venta${r.hipoteca ? ", después de cancelar la hipoteca" : ""}, restados los gastos de venta y los impuestos.${r.comision && r.comision.importe ? ` Si el banco cobra comisión por cancelarla, como mucho ${eur(r.comision.importe)} menos.` : ""}</p>
      </div>
      <div class="calc-cajas">
        ${caja("Plusvalía municipal", eur(pv.cuota), varios && pv.cuota ? `${eur(pv.cuota / r.n)} cada uno` : "")}
        ${caja("IRPF de la venta", eur(ir.cuota), varios && ir.cuota && quienPaga ? `${eur(quienPaga.cuota)} cada uno${mayoresExentos ? " de los demás" : ""}` : "")}
      </div>
      <div class="calc-claves">
        <p><strong>Plusvalía municipal.</strong> ${pvTxt}</p>
        <p><strong>IRPF.</strong> ${irTxt}</p>
        ${claves.map((t) => `<p>${t}</p>`).join("")}
      </div>
      <h3 class="calc-h" id="ahorrar-gastos">Cómo ahorrar gastos y aprovechar los que ya pagaste</h3>
      <p class="calc-p">${hayImpuestos ? "Lo que puedes hacer en tu caso para que los gastos sean menores o te sirvan para pagar menos impuestos, de más a menos ahorro." : "En tu caso no pagas impuestos por la venta. Aun así, esto te ayuda a que te quede más."} Todo es legal; confírmalo con tu asesor antes de firmar.</p>
      <ol class="iv-medidas">
        ${md.hacer.map((m) => `<li class="iv-medida"><h4>${m.titulo}</h4>${m.etiqueta ? `<p class="iv-ahorro">${m.etiqueta}</p>` : ""}<p>${m.texto}</p></li>`).join("")}
      </ol>
      <h3 class="calc-h">Lo que no conviene hacer</h3>
      <ul class="iv-no">${md.evitar.map((t) => `<li>${t}</li>`).join("")}</ul>
      <p class="calc-nota">Es una estimación con los datos revisados en ${DATOS.revisado}, no asesoramiento fiscal. Antes de firmar, confírmalo con tu asesor o en la notaría.</p>`;
    if (!completada && !pv.faltaSuelo && window.EuporiaMedir) { completada = true; window.EuporiaMedir("herramienta_completada", { herramienta: "impuestos-venta" }); }
  }

  form.addEventListener("input", pintar);
  form.addEventListener("change", pintar);
  form.addEventListener("submit", (e) => { e.preventDefault(); pintar(); salida.focus(); salida.scrollIntoView({ behavior: "smooth", block: "start" }); });
  pintar();
})();
// FIN DE ARCHIVO · impuestos-venta.js
