/* =====================================================================
   Euporia · «¿Pagarás por el precio o por el valor de referencia?»
   Compara el precio con el valor de referencia del Catastro y dice sobre
   cuál se paga el impuesto:
   - Compra o venta de vivienda usada: ITP sobre el mayor entre el precio y
     el valor de referencia (Ley del ITP, art. 10.2). En la Comunidad
     Valenciana, 9 % general desde el 1 de junio de 2026 y 11 % si el valor
     pasa de 1.000.000 € (sobre todo el valor, no solo el exceso).
   - Herencia o donación: base mínima del impuesto de sucesiones y donaciones
     (Ley del ISD, art. 9.3). No calcula ese impuesto: depende del parentesco,
     de las reducciones y de la comunidad autónoma.
   No guarda ni envía nada. Si cambias un tipo o una regla, actualiza el texto
   y las preguntas frecuentes de contenido/documentos-valor-de-referencia-calculadora.html.

   Casos de prueba (consola: EuporiaValorReferencia.calcular({...}) y .numero("250.000")):
   - numero("250.000") = 250000 · numero("250000") = 250000 · numero("250.000,50") = 250000.5 · numero("") = 0
   - compra, precio 200.000, ref 230.000, CV → base 230.000, tipo 9, impuesto 20.700; sobre el precio 18.000; de más 2.700
   - compra, precio 250.000, ref 180.000, CV → base 250.000, impuesto 22.500, de más 0
   - compra, precio 990.000, ref 1.050.000, CV → base 1.050.000, tipo 11, impuesto 115.500; sobre el precio 89.100 (9 %)
   - compra, precio 200.000, sin ref → base 200.000, impuesto 18.000, refConocida false
   - compra, precio 200.000, ref 230.000, tipo propio 6 → impuesto 13.800; sobre el precio 12.000
   - herencia, ref 150.000, declarado 170.000 → base 170.000 · sin declarado → base 150.000
   ===================================================================== */
(() => {
  "use strict";
  const TIPO_CV = { general: 9, alto: 11, umbral: 1000000 };   // Comunidad Valenciana, desde el 1 de junio de 2026

  /* ---------- Cálculo (sin DOM) ---------- */
  function numero(v) {
    const s = String(v == null ? "" : v).replace(/[€\s]/g, "").replace(/\./g, "").replace(",", ".");
    const n = parseFloat(s);
    return isFinite(n) && n > 0 ? n : 0;
  }
  const redondear = (n) => Math.round(n * 100) / 100;
  const tipoCV = (valor) => (valor > TIPO_CV.umbral ? TIPO_CV.alto : TIPO_CV.general);

  // d: { operacion: "compra" | "venta" | "herencia", precio, referencia, declarado, tipoPropio (%) | null }
  function calcular(d) {
    const ref = d.referencia > 0 ? d.referencia : 0;
    if (d.operacion === "herencia") {
      const decl = d.declarado > 0 ? d.declarado : 0;
      if (!ref && !decl) return null;
      return { operacion: "herencia", referencia: ref, declarado: decl, base: Math.max(ref, decl),
        pesa: decl > ref ? "declarado" : "referencia", refConocida: ref > 0 };
    }
    if (!(d.precio > 0)) return null;
    const base = Math.max(d.precio, ref);
    const propio = d.tipoPropio > 0 ? d.tipoPropio : null;
    const tipo = propio != null ? propio : tipoCV(base);
    const tipoPrecio = propio != null ? propio : tipoCV(d.precio);
    const impuesto = redondear(base * tipo / 100);
    const sobrePrecio = redondear(d.precio * tipoPrecio / 100);
    return { operacion: d.operacion, precio: d.precio, referencia: ref, refConocida: ref > 0, base, tipo, tipoPrecio,
      propio: propio != null, impuesto, sobrePrecio, deMas: redondear(impuesto - sobrePrecio),
      pesa: ref > d.precio ? "referencia" : "precio", diferenciaBase: redondear(Math.abs(ref - d.precio)) };
  }
  window.EuporiaValorReferencia = { calcular, numero };

  const form = document.getElementById("vr-form");
  const salida = document.getElementById("vr-resultado");
  if (!form || !salida) return;

  /* ---------- Utilidades ---------- */
  // Miles siempre con punto (también 2.700, como en el resto de la web) y espacio que no se parte antes de € y %
  const miles = (n, dec) => { const [e, d] = n.toFixed(dec).split("."); return e.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (d ? "," + d : ""); };
  const eur = (n) => miles(n, n % 1 ? 2 : 0) + "\u00a0€";
  const pct = (n) => String(n).replace(".", ",") + "\u00a0%";
  const CONSULTAR = '<a class="link" href="/documentos/valor-de-referencia/#consultar">cómo consultarlo</a>';
  const CONSEGUIR = '<a class="link" href="#contacto">te lo conseguimos</a>';

  /* ---------- Formulario ---------- */
  const OPERACIONES = [["compra", "Comprar una vivienda usada"], ["venta", "Vender mi vivienda"], ["herencia", "Heredar o recibir una donación"]];
  form.innerHTML = `
    <h2>Tu caso</h2>
    <p class="vc-guardado">Las cuentas se hacen en tu dispositivo. No se guardan ni se envían.</p>
    <fieldset class="dv-q">
      <legend>¿Qué vas a hacer?</legend>
      <div class="vc-op">${OPERACIONES.map(([v, t], i) => `<label><input type="radio" name="operacion" value="${v}"${i === 0 ? " checked" : ""}><span>${t}</span></label>`).join("")}</div>
    </fieldset>
    <div class="form-grid">
      <label class="campo full" data-solo="compra venta"><span data-etiqueta-precio>Precio de la compra</span><input type="text" inputmode="decimal" name="precio" autocomplete="off" placeholder="200.000"></label>
      <label class="campo full"><span>Valor de referencia del Catastro <small>(si no lo sabes, déjalo vacío)</small></span><input type="text" inputmode="decimal" name="referencia" autocomplete="off" placeholder="230.000"></label>
      <label class="campo full" data-solo="herencia" hidden><span>Valor que vais a declarar <small>(opcional; por ejemplo, el de una tasación)</small></span><input type="text" inputmode="decimal" name="declarado" autocomplete="off" placeholder="250.000"></label>
    </div>
    <fieldset class="dv-q" data-solo="compra venta" style="margin-top:1.2rem">
      <legend>Tipo del impuesto</legend>
      <div class="vc-op">
        <label><input type="radio" name="tipo" value="cv" checked><span>9 %, el general en la Comunidad Valenciana (11 % si pasa del millón)</span></label>
        <label><input type="radio" name="tipo" value="propio"><span>Otro: un tipo reducido u otra comunidad</span></label>
      </div>
      <label class="campo" data-tipo-propio hidden style="margin-top:.6rem"><span>Tipo que te corresponde <small>(%)</small></span><input type="text" inputmode="decimal" name="tipoPropio" autocomplete="off" placeholder="6"></label>
    </fieldset>
    <button class="btn" type="submit">Calcular</button>`;

  const campo = (n) => form.querySelector(`[name="${n}"]`);
  function leer() {
    const op = (form.querySelector('[name="operacion"]:checked') || {}).value || "compra";
    const propio = (form.querySelector('[name="tipo"]:checked') || {}).value === "propio";
    const tp = parseFloat(String(campo("tipoPropio").value).replace(",", "."));
    return { operacion: op, precio: numero(campo("precio").value), referencia: numero(campo("referencia").value),
      declarado: numero(campo("declarado").value), tipoPropio: propio && isFinite(tp) && tp > 0 && tp < 30 ? tp : null };
  }
  function ajustar(op) {
    form.querySelectorAll("[data-solo]").forEach((el) => { el.hidden = !el.dataset.solo.split(" ").includes(op); });
    form.querySelector("[data-etiqueta-precio]").textContent = op === "venta" ? "Precio al que vendes" : "Precio de la compra";
    form.querySelector("[data-tipo-propio]").hidden = (form.querySelector('[name="tipo"]:checked') || {}).value !== "propio";
  }

  /* ---------- Resultado ---------- */
  const caja = (l, v, s) => `<div class="calc-caja"><span class="bl">${l}</span><span class="bv">${v}</span>${s ? `<small>${s}</small>` : ""}</div>`;
  let completada = false;
  function pintar() {
    const d = leer();
    ajustar(d.operacion);
    const r = calcular(d);
    if (!r) {
      salida.innerHTML = `<div class="calc-vacio"><p>${d.operacion === "herencia"
        ? "Escribe el valor de referencia de la vivienda a la fecha del fallecimiento o de la donación."
        : "Escribe el precio y, si lo tienes, el valor de referencia del Catastro."}</p></div>`;
      return;
    }
    salida.innerHTML = r.operacion === "herencia" ? herencia(r) : compraventa(r);
    if (!completada && r.refConocida && window.EuporiaMedir) {
      completada = true; window.EuporiaMedir("herramienta_completada", { herramienta: "valor-referencia" });
    }
  }

  function compraventa(r) {
    const venta = r.operacion === "venta";
    const quien = venta ? "Tu comprador pagará" : "Pagarás";
    const sobre = r.pesa === "referencia" ? "el valor de referencia" : "el precio";
    const tipoTxt = r.propio ? `al ${pct(r.tipo)} que has indicado` : `al ${pct(r.tipo)}${r.tipo === TIPO_CV.alto ? ", porque pasa del millón" : ""}`;
    const claves = [];
    if (!r.refConocida) {
      claves.push(`Sin el valor de referencia, la cuenta va sobre el precio. Si el valor de referencia resulta mayor, ${venta ? "tu comprador pagará" : "pagarás"} sobre él. Mira ${CONSULTAR} o, si te cuesta, ${CONSEGUIR}.`);
    } else if (r.pesa === "referencia") {
      claves.push(`El valor de referencia está ${eur(r.diferenciaBase)} por encima del precio, así que ${venta ? "tu comprador paga" : "pagas"} <strong>${eur(r.deMas)} más</strong> de impuesto que si fuera sobre el precio.`);
      claves.push(venta
        ? "Bajar el precio por debajo del valor de referencia no le ahorra impuestos a tu comprador: los paga igual sobre el valor de referencia. Tenlo en cuenta al negociar."
        : "Ese dinero de más sale de tus ahorros: el banco presta sobre el precio o la tasación, no sobre el valor de referencia.");
      claves.push("Si el valor de referencia está por encima de lo que vale de verdad la vivienda, solo se puede discutir después de pagar, pidiendo la rectificación con un informe. Háblalo antes con un asesor fiscal.");
    } else {
      claves.push(`El valor de referencia está ${eur(r.diferenciaBase)} por debajo del precio: no cambia nada, el impuesto va sobre el precio.`);
    }
    if (venta) claves.push("A ti, como vendedor, el valor de referencia no te cambia el IRPF ni la plusvalía municipal: el IRPF se calcula con el precio real, y la plusvalía, con el valor catastral del suelo o con la ganancia real.");
    else claves.push("A esto súmale notaría, registro y gestoría. Para ver cuánto tienes que poner en total, usa la calculadora de <a class=\"link\" href=\"/off-market/cuanta-hipoteca-puedo-pedir/\">cuánta hipoteca puedo pedir</a>.");
    const cajas = [caja("Impuesto (ITP)", eur(r.impuesto), `${pct(r.tipo)} sobre ${eur(r.base)}`)];
    if (r.refConocida && r.pesa === "referencia") {
      cajas.push(caja("Si fuera sobre el precio", eur(r.sobrePrecio), `${pct(r.tipoPrecio)} sobre ${eur(r.precio)}`));
      cajas.push(caja("De más", eur(r.deMas), "por el valor de referencia"));
    }
    return `
      <div class="calc-hero">
        <p class="calc-lbl">${quien} el impuesto sobre ${sobre}</p>
        <p class="calc-big">${eur(r.base)}</p>
        <p class="calc-sub">Impuesto de transmisiones patrimoniales ${tipoTxt}: <strong>${eur(r.impuesto)}</strong>.</p>
      </div>
      <div class="calc-cajas">${cajas.join("")}</div>
      <div class="calc-claves">${claves.map((t) => `<p>${t}</p>`).join("")}
        <p class="calc-nota">Es una estimación para vivienda usada. La vivienda nueva paga IVA en lugar de este impuesto. Los tipos reducidos tienen requisitos: confírmalos con el notario o tu asesor.</p></div>`;
  }

  function herencia(r) {
    const claves = [];
    if (!r.refConocida) claves.push(`Falta el valor de referencia a la fecha del fallecimiento o de la donación. Mira ${CONSULTAR} o, si te cuesta, ${CONSEGUIR}.`);
    else if (r.pesa === "declarado") claves.push(`Declaráis ${eur(r.declarado)}, más que el valor de referencia, así que se toma vuestro valor.`);
    else if (r.declarado) claves.push(`Declarar ${eur(r.declarado)}, menos que el valor de referencia, no sirve: el impuesto se calcula como mínimo sobre ${eur(r.referencia)}.`);
    claves.push("Si después vendéis, la ganancia del IRPF se calcula desde el valor que declarasteis. En la Comunidad Valenciana, hijos, cónyuge y padres tienen una bonificación del 99 % en sucesiones (fallecimientos desde el 28 de mayo de 2023), así que declarar un valor realista suele cambiar poco el impuesto de hoy y puede ahorrar IRPF al vender. Que lo calcule vuestro asesor.");
    claves.push('Lo explicamos paso a paso en <a class="link" href="/familias/vivienda-heredada/">vivienda heredada</a> y, si la casa sigue a nombre de quien falleció, en <a class="link" href="/familias/vivienda-heredada/casa-a-nombre-de-un-fallecido/">casa a nombre de un fallecido</a>.');
    return `
      <div class="calc-hero">
        <p class="calc-lbl">El impuesto se calcula, como mínimo, sobre</p>
        <p class="calc-big">${eur(r.base)}</p>
        <p class="calc-sub">${r.pesa === "declarado" ? "El valor que declaráis, porque es mayor que el de referencia." : "El valor de referencia de la vivienda."} Esta herramienta no calcula el impuesto de sucesiones o donaciones: depende del parentesco, de las reducciones y de la comunidad autónoma donde vivía quien fallece o quien recibe la donación.</p>
      </div>
      <div class="calc-claves">${claves.map((t) => `<p>${t}</p>`).join("")}</div>`;
  }

  /* ---------- Eventos ---------- */
  form.addEventListener("input", pintar);
  form.addEventListener("change", pintar);
  form.addEventListener("submit", (e) => { e.preventDefault(); pintar(); salida.focus(); salida.scrollIntoView({ behavior: "smooth", block: "start" }); });
  pintar();
})();
// FIN DE ARCHIVO · valor-referencia.js
