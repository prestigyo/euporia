/* =====================================================================
   Euporia · lógica común de las demandas («Se busca en Valencia»)
   Este bloque está COPIADO TAL CUAL en euporia-demandas.gs (entre las
   marcas LÓGICA COMÚN). El servidor es quien manda: la web solo lo usa
   en modo prueba, sin hoja conectada. Si cambias algo aquí, cópialo
   también allí: build.py avisa si las dos copias no coinciden.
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
