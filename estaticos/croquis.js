/* =====================================================================
   Euporia · «Croquis de tu casa por estancias»
   La persona escribe cada estancia con su largo y su ancho. La herramienta
   dibuja cada una a la misma escala (un rectángulo con sus medidas), calcula
   la superficie de cada estancia y la suma, y prepara una hoja para imprimir.
   El dibujo tiene dos vistas: «Por estancias» (cada una suelta, en filas) y
   «Mover y girar» (la persona las arrastra, las gira y ve la
   distribución aproximada; las paredes encajan solas y avisa si se pisan).
   Para que se vea sin explicarlo, la estancia elegida lleva en el dibujo un botón redondo para girarla (asa), y la
   primera vez sale una ayuda corta, que se vuelve a abrir con «Ayuda» (clave euporia_croquis_ayuda: solo si ya se leyó).
   Al tocar una estancia en el dibujo, sus casillas se resaltan en el formulario (marcarFila). Las medidas de una L que
   no cuadran salen en rojo (--mal), el único uso de ese color: no es urgencia, es un dato que hay que revisar.
   En la segunda vista se añaden puertas y ventanas a cada estancia: van pegadas
   a su pared, se arrastran por ella y la siguen al moverla o girarla.
   Una estancia en forma de L se escribe con su largo y su ancho totales y con el
   trozo que le falta en una esquina para ser un rectángulo (recorte). Con una esquina en diagonal (cinco lados), igual,
   con recorte.diagonal: lo que falta es la mitad de ese trozo, el triángulo de la esquina. La diagonal no se escribe
   (sale sola y se enseña para comprobarla), no lleva puertas ni ventanas y esa estancia no se une con otras. En el formulario se escribe
   pared a pared: cada lado tiene una letra en el dibujo y su casilla (ROLES, deducir).
   Si un armario tapa una pared entera y no deja medir hasta ella, se escribe la medida hasta sus puertas y se marca en
   qué pared está (armario). Su fondo se suma solo (entera); si no se puede medir, se cuentan 60 cm y sale como aproximado
   en la tabla, en los mensajes y en el total. Uno por estancia. Si el armario deja llegar a la pared por algún lado, no se marca.
   Dos o más estancias se pueden unir (grupo): son un solo espacio, sin pared entre ellas. Se mueven y giran juntas,
   y los metros que comparten se restan del total (silueta, comun). Cada una conserva su nombre y sus medidas.
   Cuando las estancias interiores están juntas, se acota cuánto mide la casa de punta
   a punta (totales): no cuenta los exteriores ni el grosor de los muros de fuera.
   Sin medidas escritas se enseña un ejemplo (EJEMPLO), que se puede abrir y
   tocar; no se guarda ni se mide, y al salir vuelve lo de la persona.
   NO es un plano: las posiciones son aproximadas y no dibuja el grosor real de los muros
   (el tabique es solo la separación que se deja al encajar; puede ser de un tabique o, hasta 40 cm, de un muro de carga). Para eso está
   el paso «Pedir un plano a escala».
   Para enviar hay un solo botón, «Enviar el croquis»: crea la imagen (con la marca, la web y el correo de Euporia) y,
   dentro de esa ventana, están también el texto por WhatsApp y el enlace para otro dispositivo.
   Medición (solo con consentimiento, por medicion.js): herramienta_completada al tener 3 estancias y al colocar 2;
   croquis_enviado con canal (imagen, imagen_guardada, whatsapp, enlace o pdf) cuando se envía o se pulsa imprimir;
   croquis_enlace_abierto al abrir un enlace de otro dispositivo, y plano_escala_pedido al pedir el plano por WhatsApp.
   croquis_problema al enviar un problema, sin decir cuál. Nunca llevan medidas, nombres ni nada escrito. El ejemplo no se mide.
   Las medidas y las posiciones se guardan solo en el navegador (localStorage,
   clave euporia_croquis) y no se envían, salvo que la persona cuente un problema («¿Algo no encaja con tu casa?»)
   y marque que quiere adjuntar su croquis: va a la hoja «Problemas» (euporia-apps-script.gs). Los botones de WhatsApp abren el texto
   escrito y la persona decide si lo manda. La imagen del croquis (PNG) también se
   crea en el navegador: se comparte con el menú del dispositivo o se guarda.
   Se pueden guardar varios croquis: el abierto está en euporia_croquis y los demás, en la lista
   euporia_croquis_otros, con el mismo formato. Cada uno lleva un id y, si la persona lo escribe, un titulo.
   Al abrir uno, el que estaba abierto pasa a la lista si tiene algo escrito (archivar). Se comprueba en cada
   guardado: así, con dos pestañas en croquis distintos, ninguno borra al otro.
   Para abrirlo en otro dispositivo, el croquis abierto se puede meter entero en un enlace (#c=…, aEnlace y
   deEnlace). Lo que va detrás de # no llega al servidor, y se quita de la dirección nada más leerlo, antes de
   que medicion.js cargue nada: las medidas no pueden acabar en Analytics. Es una copia: no se actualiza sola.
   Al abrirlo no se pisa nada: el que estaba pasa a la lista, y un enlace ya abierto no se repite.
   Los enlaces enviados tienen que seguir abriéndose: si cambia su formato, sube la versión y conserva la anterior.
   Formato guardado: { v: 2, id, titulo, tabique, vista, estancias: [{ id, nombre, largo,
   ancho, x, y, giro, huecos, recorte, grupo, armario }] }. armario es opcional: { lado, fondo }, con lado 0 a 3 (como en los
   huecos, SIN girar) y fondo como se escribió ("" si no se sabe). Con él, largo, ancho y recorte llegan solo hasta sus puertas. grupo es opcional: un texto, igual en las estancias unidas. huecos es opcional: [{ id, tipo: "puerta" o
   "ventana", lado, pos, ancho, bisagra, abre }], con lado 0 arriba, 1 derecha,
   2 abajo y 3 izquierda de la estancia SIN girar, y pos y ancho en metros (pos,
   desde la izquierda o desde arriba del rectángulo completo). Los lados 4 a 7 son las dos
   paredes del rincón de una L: 4 + el lado hacia el que miran.
   recorte es opcional: { largo, ancho, esquina, diagonal }, con diagonal true o ausente, y esquina 0 arriba a la izquierda,
   1 arriba a la derecha, 2 abajo a la derecha y 3 abajo a la izquierda, también SIN girar.
   recorte.lados es opcional: lo escrito en las casillas, [[total, falta, queda] a lo largo, lo mismo a lo ancho]. Solo
   está si se escribió algún «queda»; las medidas que valen son siempre largo, ancho y recorte. No va en los enlaces.
   Si al recorte le falta una medida o no es menor que la estancia, cuenta como rectángulo.
   Largo y ancho, como se escribieron. x e y valen null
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

   Casos de prueba de puertas y ventanas (salón 5×4 en (0, 0), cocina 3×4 en (5.1, 0), puerta de 0,80):
   - C.huecoNuevo(salón, [cocina], "puerta") → lado 1 (la pared que da a la cocina), pos 1.6 (centrada).
     C.huecoNuevo(salón, [cocina], "ventana") → lado 0, pos 1.9 (una pared libre, centrada).
   - C.moverHueco(salón, puerta, 2, 3.9) → lado 2, pos 1.6. Más allá de la esquina no se sale: desde el lado 1, (5, 4.2) → lado 1, pos 3.2.
   - C.huecoEnMuro({ ...salón, giro: 90 }, { lado: 0, pos: 1, ancho: 0.8 }) → lado 1, pos 1 (al girar, la de arriba pasa a la derecha).
   - C.fondoHueco(salón, { lado: 1, pos: 1, ancho: 0.8 }, [cocina]) → 0.1 (atraviesa el tabique). En el lado 0 → null.

   Casos de prueba de la L (ele = salón 5×4 en (0, 0) con recorte { largo: 2, ancho: 1.5, esquina: 1 }):
   - C.calcular([ele]) → 17,00 m². Con un recorte de 5 × 1,5 (no es menor que la estancia) → 20,00 m².
   - Dentro del rincón no se pisan: C.solapes([ele, aseo 1,9×1,4 en (3.1, 0)]) → []. Con el aseo en (2.8, 0) → metros 0.2.
   - Encaje en el rincón: C.encajar({ x: 3.17, y: 0.05, largo: 1.9, ancho: 1.4 }, [ele], { tabique: 0.10, umbral: 0.2 }) → x 3.1, y 0.
   - C.moverHueco(ele, puerta, 4, 1.4) → lado 4 (la pared del rincón que mira arriba), pos 3.6.
   - Giro: una L tiene cuatro posiciones. Girada cuatro veces vuelve a ser la misma; girada dos, la esquina pasa de 1 a 3 y sus huecos, a la pared opuesta.

   Casos de prueba de la esquina en diagonal (d = salón 5×4 en (0, 0) con recorte { largo: 1.2, ancho: 1.2, esquina: 0, diagonal: true }):
   - C.calcular([d]) → 19,28 m² (20 menos 1,2 × 1,2 / 2). Sin diagonal, 18,56.
   - C.huecoEnMuro(d, { lado: 0, pos: 0, ancho: 0.8 }).pos → 1.2: la pared de arriba empieza donde acaba la diagonal.
   - Unida con otra: C.conjuntos([d con grupo "u1", otra con "u1"]) → []. En el enlace va como cuarto dato del recorte (1).

   Casos de prueba del armario (a = dormitorio 3,45 de largo × 3 de ancho en (0, 0)):
   - Con armario { lado: 1, fondo: "" } → C.entera(a).largo 4.05 y C.calcular([a]) → 12,15 m², con armario de 1,80 m² y aprox true.
     Con fondo "55" → 4 m y 12,00 m², sin aprox. C.entera dos veces no lo suma dos veces.
   - C.sitioArmario(a) → { n: 1, x: 3.45, y: 0, w: 0.6, h: 3 }. Girada cuatro veces, vuelve a la misma pared.
   - En una L 5×4 con recorte 2 × 1,5 en la esquina 2: con el armario en el lado 0, ancho 4,6 y el recorte igual; en el lado 2, ancho 4,6 y recorte 2 × 2,1.
   - Con la esquina en diagonal, en una de sus dos paredes no se suma.

   Casos de prueba de los lados de la L ([total, falta, queda]):
   - C.deducir(["", "2", "3"]) → total "5,00", falta "2". C.deducir(["5", "", "3"]) → total "5", falta "2,00".
     C.deducir(["5", "2", ""]) → igual. Con una sola medida, o si queda más que el total, no inventa nada.

   Casos de prueba de las estancias unidas (a = pasillo 1×5 en (0, 0) y b = recibidor 2×2 en (0, 3), los dos con grupo "u1"):
   - C.calcular([a, b]) → total 7 y comun 2. Sin grupo → total 9 y sin comun. C.solapes([a, b]) → [].
   - C.silueta([a, b]).d → un solo contorno de seis esquinas, con area 7.
   - C.pegar(a, { x: 1.1, y: 0, largo: 3, ancho: 2 }) → { dx: 0.1, dy: 0 }. Con x 2 (lejos) → null.
   - C.girarJuntas([a, b]) cuatro veces → como al principio, con sus puertas y ventanas.

   Casos de prueba de las medidas totales (salón 5×4 en (0, 0) y cocina 3×2,5 en (5.1, 0)):
   - C.totales([salón, cocina]) → { x: 0, y: 0, w: 8.1, h: 4, exterior: false }. Con una terraza 5×1,3 en (0, -1.4), lo mismo y exterior: true.
   - Con la cocina en (5.5, 0) están separadas (más de JUNTAS) → null. Con una sola estancia interior → null.

   Casos de prueba de los varios croquis (a y b, con medidas, e ids "a" y "b"):
   - C.archivar(a, [], a) → null (nada que cambiar). C.archivar(a, [b], b) → [a]. C.archivar(a, null, { id: "n" }) → [a].
   - Uno sin título ni medidas no se guarda: C.archivar({ id: "v", estancias: [{ nombre: "Salón" }] }, [b], b) → [].

   Casos de prueba del enlace:
   - C.deEnlace(C.aEnlace(a)) → las mismas estancias, posiciones, huecos, recortes, separación y título que a.
   - Cortado, vacío o con otra cosa dentro → null.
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
  // Trozo que le falta a una estancia en L: { largo, ancho, esquina } en metros, o null si es un rectángulo
  function recorteDe(e) {
    const r = e.recorte, l = r ? medida(r.largo) : 0, a = r ? medida(r.ancho) : 0;
    return l > 0 && a > 0 && l < medida(e.largo) && a < medida(e.ancho) ? Object.assign({ largo: l, ancho: a, esquina: r.esquina }, r.diagonal === true ? { diagonal: true } : {}) : null;
  }
  // Con una esquina en diagonal (cinco lados): lo que falta es el triángulo de esa esquina, no el rectángulo entero
  const enDiagonal = (e) => { const r = recorteDe(e); return !!(r && r.diagonal); };
  /* Lados de una L, de la A a la F en el sentido de las agujas del reloj. A, C y E van a lo largo; B, D y F, a lo ancho.
     En cada sentido hay tres: 0, el total (de punta a punta); 1, lo que falta (la pared del rincón), y 2, lo que queda.
     El total es la suma de los otros dos, así que con dos basta. A es siempre el total a lo largo: la letra sigue a su
     pared al girar. ROLES[esquina % 2][lado] dice cuál es cada uno */
  const ROLES = [[0, 2, 1, 1, 2, 0], [0, 0, 2, 1, 1, 2]], HOLGURA = 0.101;   // HOLGURA: metros (10 cm) que pueden bailar las tres medidas sin avisar
  // [total, falta, queda], como se escribieron → el total y lo que falta, calculados si no están
  function deducir(l) {
    const [T, F, Q] = l.map(medida), txt = (n) => (n > LIMITE_CM ? String(Math.round(n * 100)) : n.toFixed(2).replace(".", ","));
    return { total: !T && F && Q ? txt(F + Q) : l[0], falta: !F && T && Q && T > Q ? txt(T - Q) : l[1] };
  }
  // Lo que va en las casillas: lo que se escribió (recorte.lados) si cuadra con las medidas guardadas; si no, estas
  function ladosDe(e) {
    const r = e.recorte, l = r.lados, base = [[e.largo || "", r.largo || "", ""], [e.ancho || "", r.ancho || "", ""]];
    return l && l.every((x, i) => { const d = deducir(x); return d.total === base[i][0] && d.falta === base[i][1]; }) ? l : base;
  }
  // Las seis esquinas de una L de W × H a la que le falta w × h, sin girar: el lado n va de la n a la siguiente
  function esquinasLados(W, H, w, h, esquina) {
    return [[[W, H], [0, H], [0, h], [w, h], [w, 0], [W, 0]], [[W, H], [0, H], [0, 0], [W - w, 0], [W - w, h], [W, h]],
      [[0, 0], [W, 0], [W, H - h], [W - w, H - h], [W - w, H], [0, H]], [[0, 0], [W, 0], [W, H], [w, H], [w, H - h], [0, H - h]]][esquina];
  }
  /* Armario que no deja medir hasta la pared: ocupa entera una de las cuatro paredes de fuera. Lo escrito llega hasta sus
     puertas y aquí se le suma el fondo. Si no se ha podido medir, se cuenta ARMARIO y se marca como aproximado (aprox) */
  const ARMARIO = 0.60, ARMARIO_RARO = 1;                 // fondo habitual, y desde cuál se pide revisarlo, en metros
  // Junto a una esquina en diagonal no cabe: la pared del fondo ya no sería la que se ha medido
  const enChaflan = (e) => { const r = recorteDe(e), a = e.armario; return !!(r && r.diagonal && a && (a.lado === r.esquina || a.lado === (r.esquina + 3) % 4)); };
  function armarioDe(e) {
    const a = e.armario;
    if (!a || ![0, 1, 2, 3].includes(a.lado) || enChaflan(e)) return null;
    const f = medida(a.fondo);
    return { lado: a.lado, fondo: f || ARMARIO, aprox: a.aprox === true || !f };
  }
  // La estancia de pared a pared, con el armario dentro. sumado: ya está hecho, y no se repite
  function entera(e) {
    const a = armarioDe(e), l = medida(e.largo), b = medida(e.ancho), r = recorteDe(e);
    if (!a || !l || !b || e.armario.sumado) return e;
    const mas = (n) => Math.round((n + a.fondo) * 100) / 100, eje = a.lado % 2 ? "largo" : "ancho";
    const t = Object.assign({}, e, { largo: l, ancho: b, armario: Object.assign(a, { sumado: true }) });
    t[eje] = mas(t[eje]);
    // En una L, si está al final de un brazo, el brazo crece y el rincón también
    if (r) { t.recorte = r; if (a.lado === r.esquina || a.lado === (r.esquina + 3) % 4) r[eje] = mas(r[eje]); }
    return t;
  }
  // Dónde está en el dibujo, respecto a la esquina de la estancia: n, la pared, ya girada, y su rectángulo
  function sitioArmario(e) {
    const t = entera(e), a = t.armario && t.armario.sumado ? t.armario : null;
    if (!a) return null;
    const m = muroDe(t, ladoGirado(a.lado, t.giro === 90 ? 1 : 0)), f = a.fondo, c = m.n === 1 || m.n === 2 ? mm(m.c - f) : 0, largo = mm(m.b - m.a);
    return Object.assign({ n: m.n }, m.n % 2 ? { x: c, y: m.a, w: f, h: largo } : { x: m.a, y: c, w: largo, h: f });
  }
  // filas = [{ nombre, largo, ancho, recorte, armario }] con largo y ancho ya en metros
  function calcular(filas) {
    const est = filas.filter((f) => f.largo > 0 && f.ancho > 0).map(entera).map((f, i) => {
      const r = recorteDe(f), s = sitioArmario(f);
      return Object.assign(f.n ? { n: f.n } : {}, {
        nombre: (f.nombre || "").trim() || "Estancia " + (f.n || i + 1), largo: f.largo, ancho: f.ancho,
        area: Math.round((f.largo * f.ancho - (r ? r.largo * r.ancho / (r.diagonal ? 2 : 1) : 0)) * 100) / 100, exterior: EXTERIOR.test(f.nombre || "")
      }, r ? { recorte: r } : {}, s ? { armario: Object.assign({}, f.armario, { area: Math.round(s.w * s.h * 100) / 100 }) } : {});
    });
    const suma = (a) => Math.round(a.reduce((s, x) => s + x.area, 0) * 100) / 100;
    const r2 = (n) => Math.round(n * 100) / 100, dentro = comun(filas, false), fuera = comun(filas, true), todo = r2(dentro + fuera);
    return Object.assign({ est, interior: r2(suma(est.filter((x) => !x.exterior)) - dentro), exterior: r2(suma(est.filter((x) => x.exterior)) - fuera), total: r2(suma(est) - todo) },
      todo ? { comun: todo } : {});
  }

  /* ---------- Colocación (sin DOM) ----------
     Estancia colocada = { id, nombre, largo, ancho, x, y, giro }. Largo y ancho pueden venir como texto o en metros;
     x e y son la esquina superior izquierda en metros (null si no está colocada) y giro es 0 o 90. */
  const TABIQUES = [0, 0.05, 0.10, 0.15, 0.20, 0.25, 0.30, 0.40], TABIQUE = 0.10; // separación entre estancias, en metros: tabiques y, desde 20 cm, muros de carga
  const MURO = 0.20;                                      // desde este grosor se llama muro
  const PASO = 0.05;                                      // las posiciones se redondean a 5 cm
  const HUECO = 0.5;                                      // separación al colocar automáticamente
  const JUNTAS = 0.4;                                     // hasta esta separación, dos estancias están juntas (cabe un muro de carga); menor que HUECO
  const TOLERANCIA = 0.01;                                // hasta 1 cm no se considera que se pisan
  const mm = (n) => Math.round(n * 1000) / 1000 || 0;     // quita los restos de los decimales (y el -0)
  const alPaso = (n) => mm(Math.round(n / PASO) * PASO);
  const numero = (n) => typeof n === "number" && isFinite(n);
  const puesta = (e) => numero(e.x) && numero(e.y);
  // Lo que ocupa en el dibujo: w en horizontal y h en vertical, ya girada
  function ocupa(e) {
    const t = entera(e), l = medida(t.largo), a = medida(t.ancho);
    return e.giro === 90 ? { w: a, h: l } : { w: l, h: a };
  }
  const visible = (e) => medida(e.largo) > 0 && medida(e.ancho) > 0;
  // El recorte tal como se ve, ya girado: w y h, lo que falta; izq y arriba, en qué esquina
  function corte(e) {
    const r = recorteDe(entera(e));
    if (!r) return null;
    const g = e.giro === 90, q = (r.esquina + (g ? 1 : 0)) % 4;
    return { w: g ? r.ancho : r.largo, h: g ? r.largo : r.ancho, izq: q === 0 || q === 3, arriba: q < 2, diagonal: !!r.diagonal };
  }
  // Rectángulos que la cubren, respecto a su esquina: uno o, en una L, sus dos brazos enteros (comparten una parte).
  // Con una esquina en diagonal, los mismos que en la L: el medio rectángulo que queda junto a la diagonal no cuenta al encajar ni al ver si se pisan
  function partes(e) {
    const o = ocupa(e), k = corte(e);
    return !k ? [{ x: 0, y: 0, w: o.w, h: o.h }]
      : [{ x: 0, y: k.arriba ? k.h : 0, w: o.w, h: mm(o.h - k.h) }, { x: k.izq ? k.w : 0, y: 0, w: mm(o.w - k.w), h: o.h }];
  }
  // Paredes, respecto a su esquina: n, hacia dónde miran (0 arriba, 1 derecha, 2 abajo, 3 izquierda); c, a qué altura
  // están en ese eje; a y b, de dónde a dónde van en el otro. lado es n o, en el rincón de una L, 4 + n
  function muros(e) {
    const o = ocupa(e), k = corte(e);
    const l = [[0, o.w], [o.w, o.h], [o.h, o.w], [0, o.h]].map(([c, b], n) => ({ lado: n, n, c, a: 0, b }));
    if (!k) return l;
    const h = l[k.arriba ? 0 : 2], v = l[k.izq ? 3 : 1], x = k.izq ? k.w : mm(o.w - k.w), y = k.arriba ? k.h : mm(o.h - k.h);
    h[k.izq ? "a" : "b"] = x;
    v[k.arriba ? "a" : "b"] = y;
    if (k.diagonal) return l;                             // la pared en diagonal no admite puertas ni ventanas
    return l.concat({ lado: 4 + h.n, n: h.n, c: y, a: k.izq ? 0 : x, b: k.izq ? x : o.w }, { lado: 4 + v.n, n: v.n, c: x, a: k.arriba ? 0 : y, b: k.arriba ? y : o.h });
  }
  // Contorno para el atributo d de un <path>, con la esquina de la estancia en (x, y)
  function contorno(e, x, y) {
    const o = ocupa(e), k = corte(e), p = [[[0, 0]], [[o.w, 0]], [[o.w, o.h]], [[0, o.h]]];
    if (k) {
      const u = k.izq ? k.w : o.w - k.w, v = k.arriba ? k.h : o.h - k.h, i = k.arriba ? (k.izq ? 0 : 1) : (k.izq ? 3 : 2), [X, Y] = p[i][0];
      p[i] = k.diagonal ? (i % 2 ? [[u, Y], [X, v]] : [[X, v], [u, Y]]) : i % 2 ? [[u, Y], [u, v], [X, v]] : [[X, v], [u, v], [u, Y]];
    }
    return "M" + p.flat().map(([a, b]) => mm(x + a) + " " + mm(y + b)).join("L") + "Z";
  }

  /* Estancias unidas: las que llevan el mismo grupo son un solo espacio. Se dibujan con un único contorno y lo que
     comparten se cuenta una vez. Un exterior y un interior no se juntan: se suman por separado. Una estancia con una esquina
     en diagonal no se une: el contorno común se calcula con rectángulos. */
  const esExterior = (e) => EXTERIOR.test(e.nombre || "");
  const unidas = (a, b) => !!a.grupo && a.grupo === b.grupo && esExterior(a) === esExterior(b) && !enDiagonal(a) && !enDiagonal(b);
  // Las uniones que hay: listas de dos o más estancias colocadas
  function conjuntos(estancias) {
    const l = estancias.filter((e) => e.grupo && visible(e) && puesta(e) && !enDiagonal(e));
    return l.filter((e, i) => l.findIndex((o) => unidas(o, e)) === i).map((e) => l.filter((o) => unidas(o, e))).filter((g) => g.length > 1);
  }
  // Contorno de varias estancias juntas, para el atributo d de un <path>, y los metros cuadrados que ocupan
  function silueta(l) {
    const cajas = l.flatMap((e) => partes(e).map((p) => ({ x: mm(e.x + p.x), y: mm(e.y + p.y), x2: mm(e.x + p.x + p.w), y2: mm(e.y + p.y + p.h) })));
    const cortes = (a, b) => Array.from(new Set(cajas.flatMap((c) => [c[a], c[b]]))).sort((m, n) => m - n), X = cortes("x", "x2"), Y = cortes("y", "y2");
    const hay = (i, j) => cajas.some((c) => c.x <= X[i] && X[i + 1] <= c.x2 && c.y <= Y[j] && Y[j + 1] <= c.y2);
    // Los bordes, siempre con el interior a la derecha, se encadenan: cada uno empieza donde acaba otro
    const sale = new Map(), borde = (a, b, c, d) => { const k = a + " " + b; sale.set(k, (sale.get(k) || []).concat([[c, d]])); };
    let area = 0;
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) {
      if (!hay(i, j)) continue;
      const [x, x2, y, y2] = [X[i], X[i + 1], Y[j], Y[j + 1]];
      area += (x2 - x) * (y2 - y);
      if (!hay(i, j - 1)) borde(x, y, x2, y);
      if (!hay(i + 1, j)) borde(x2, y, x2, y2);
      if (!hay(i, j + 1)) borde(x2, y2, x, y2);
      if (!hay(i - 1, j)) borde(x, y2, x, y);
    }
    let d = "";
    sale.forEach((fin, inicio) => {
      while (fin.length) {
        const p = [inicio.split(" ").map(Number)];
        for (let q = fin.pop(); q; q = (sale.get(q.join(" ")) || []).pop()) { p.push(q); if (q.join(" ") === inicio) break; }
        p.pop();
        // Fuera los puntos que no son esquina
        d += "M" + p.filter((q, n) => { const a = p[(n + p.length - 1) % p.length], b = p[(n + 1) % p.length]; return (a[0] === q[0]) !== (q[0] === b[0]); }).map((q) => q.join(" ")).join("L") + "Z";
      }
    });
    return { d, area };
  }
  // Metros cuadrados contados de más por las estancias unidas
  function comun(estancias, fuera) {
    const t = conjuntos(estancias).filter((g) => esExterior(g[0]) === fuera)
      .reduce((s, g) => s + g.reduce((n, e) => n + partes(e).reduce((m, p) => m + p.w * p.h, 0) - sobra(e), 0) - silueta(g).area, 0);
    return Math.max(0, Math.round(t * 100) / 100);
  }
  // En una L, los dos brazos de partes() comparten un trozo
  const sobra = (e) => { const o = ocupa(e), k = corte(e); return k ? (o.w - k.w) * (o.h - k.h) : 0; };
  // Lo que hay que mover «a» para que toque a «b» pared con pared, o null si están separadas o solo se tocan en una esquina
  function pegar(a, b) {
    let mejor = null;
    partes(a).forEach((p) => partes(b).forEach((q) => {
      const eje = (x, w, x2, w2) => ({ mueve: mm(x2 >= x + w ? x2 - x - w : x >= x2 + w2 ? x2 + w2 - x : 0), comparten: Math.min(x + w, x2 + w2) - Math.max(x, x2) });
      const h = eje(a.x + p.x, p.w, b.x + q.x, q.w), v = eje(a.y + p.y, p.h, b.y + q.y, q.h), d = Math.abs(h.mueve) + Math.abs(v.mueve);
      if ((h.comparten > TOLERANCIA || v.comparten > TOLERANCIA) && !(h.mueve && v.mueve) && d <= JUNTAS + 1e-9 && (!mejor || d < mejor.d)) mejor = { d, dx: h.mueve, dy: v.mueve };
    }));
    return mejor && { dx: mejor.dx, dy: mejor.dy };
  }
  // Un cuarto de vuelta para todas a la vez, sobre el centro del conjunto
  function girarJuntas(l) {
    const x = Math.min(...l.map((e) => e.x)), y = Math.min(...l.map((e) => e.y));
    const cx = (x + Math.max(...l.map((e) => e.x + ocupa(e).w))) / 2, cy = (y + Math.max(...l.map((e) => e.y + ocupa(e).h))) / 2;
    const a = mm(cx + cy), b = mm(cy - cx);               // redondeadas una sola vez: entre ellas no se abre ninguna rendija
    return l.map((e) => Object.assign(girar(e, true), { x: mm(a - e.y - ocupa(e).h), y: mm(b + e.x) }));
  }

  const HUECOS = { puerta: 0.8, ventana: 1.2 };           // ancho con el que aparecen; la persona escribe el suyo
  const PARED = 0.45;                                     // hasta esta separación, dos estancias comparten pared (cabe el muro más grueso; menor que HUECO)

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
      const n2 = Object.assign({}, e, { id, nombre: txt(e.nombre), largo: txt(e.largo), ancho: txt(e.ancho),
        x: p ? e.x : null, y: p ? e.y : null, giro: e.giro === 90 ? 90 : 0 });
      if ("grupo" in n2 && (typeof n2.grupo !== "string" || !n2.grupo)) delete n2.grupo;
      if ("huecos" in e) n2.huecos = (Array.isArray(e.huecos) ? e.huecos : []).filter((h) => h && HUECOS[h.tipo] && [0, 1, 2, 3, 4, 5, 6, 7].includes(h.lado) && numero(h.pos) && h.ancho > 0)
        .map((h, i) => Object.assign({}, h, { id: "h" + (i + 1) }));
      const r = e.recorte;
      if (r && typeof r === "object") n2.recorte = Object.assign({}, r, { largo: txt(r.largo), ancho: txt(r.ancho), esquina: [0, 1, 2, 3].includes(r.esquina) ? r.esquina : 1 });
      else delete n2.recorte;
      if (n2.recorte && n2.recorte.diagonal !== true) delete n2.recorte.diagonal;
      const arm = e.armario;
      if (arm && typeof arm === "object" && [0, 1, 2, 3].includes(arm.lado)) n2.armario = Object.assign({}, arm, { fondo: txt(arm.fondo) });
      else delete n2.armario;
      if (n2.recorte && "lados" in n2.recorte) {
        const l = n2.recorte.lados;
        if (Array.isArray(l) && l.length === 2 && l.every((x) => Array.isArray(x) && x.length === 3)) n2.recorte.lados = l.map((x) => x.map(txt));
        else delete n2.recorte.lados;
      }
      return n2;
    });
    return Object.assign({}, g, "titulo" in g ? { titulo: txt(g.titulo) } : null, { v: Math.max(2, numero(g.v) ? g.v : 2), tabique: TABIQUES.includes(g.tabique) ? g.tabique : TABIQUE,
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
    const m = ocupa(movida), cerca = tabique + umbral, mias = muros(movida);
    const eje = (p, q, menor, mayor, lados) => {          // p: posición en este eje; q: en el otro; menor y mayor: hacia dónde miran sus dos paredes
      let mejor = null;
      const probar = (pos, pared, o) => {
        const d = Math.abs(pos - p);
        if (d <= umbral + 1e-9 && (!mejor || d < mejor.d - 1e-9)) mejor = { d, pos: mm(pos), pared: mm(pared), o };
      };
      const cajas = otras.filter((o) => visible(o) && puesta(o)).map((o) => Object.assign(lados(o), { muros: muros(o) }));
      const parejas = (o, suya, mia, f) => o.muros.filter((s) => s.n === suya).forEach((s) => mias.filter((t) => t.n === mia).forEach((t) => f(s, t)));
      // Paredes enfrentadas: solo si están una frente a otra. Van primero: ganan los empates
      cajas.forEach((o) => [[mayor, menor, tabique], [menor, mayor, -tabique]].forEach(([suya, mia, sep]) => parejas(o, suya, mia, (s, t) => {
        if (q + t.a < o.q + s.b + cerca && o.q + s.a < q + t.b + cerca) probar(o.p + s.c + sep - t.c, o.p + s.c + sep, o);
      })));
      // Paredes del mismo lado: alineadas
      cajas.forEach((o) => [menor, mayor].forEach((n) => parejas(o, n, n, (s, t) => probar(o.p + s.c - t.c, o.p + s.c, o))));
      return mejor;
    };
    const enX = eje(movida.x, movida.y, 3, 1, (o) => ({ p: o.x, q: o.y, tamQ: ocupa(o).h }));
    const enY = eje(movida.y, movida.x, 0, 2, (o) => ({ p: o.y, q: o.x, tamQ: ocupa(o).w }));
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
    l.forEach((a, i) => l.slice(i + 1).filter((b) => !unidas(a, b)).forEach((b) => {
      let peor = null;
      partes(a).forEach((p) => partes(b).forEach((q) => {
        const ancho = mm(Math.min(a.x + p.x + p.w, b.x + q.x + q.w) - Math.max(a.x + p.x, b.x + q.x));
        const alto = mm(Math.min(a.y + p.y + p.h, b.y + q.y + q.h) - Math.max(a.y + p.y, b.y + q.y));
        const metros = Math.min(ancho, alto);
        if (metros > TOLERANCIA && (!peor || metros > peor.metros)) peor = { a: a.id, b: b.id, ancho, alto, metros };
      }));
      if (peor) r.push(peor);
    }));
    return r;
  }

  // Cuánto miden de punta a punta las estancias interiores, o null si hay menos de dos o no están todas juntas:
  // con alguna suelta, la cifra no diría nada. Un patio o una terraza pueden unir dos partes, pero no se miden
  function totales(estancias) {
    const l = estancias.filter((e) => visible(e) && puesta(e)), fuera = (e) => EXTERIOR.test(e.nombre || ""), dentro = l.filter((e) => !fuera(e));
    if (dentro.length < 2) return null;
    const juntas = (a, b) => partes(a).some((p) => partes(b).some((q) => Math.hypot(
      Math.max(0, a.x + p.x - b.x - q.x - q.w, b.x + q.x - a.x - p.x - p.w),
      Math.max(0, a.y + p.y - b.y - q.y - q.h, b.y + q.y - a.y - p.y - p.h)) <= JUNTAS + 1e-9));
    const grupo = new Set([dentro[0]]);
    grupo.forEach((a) => l.forEach((b) => { if (!grupo.has(b) && juntas(a, b)) grupo.add(b); })); // recorre también las que se van añadiendo
    if (!dentro.every((e) => grupo.has(e))) return null;
    const x = Math.min(...dentro.map((e) => e.x)), y = Math.min(...dentro.map((e) => e.y));
    return { x, y, w: mm(Math.max(...dentro.map((e) => e.x + ocupa(e).w)) - x), h: mm(Math.max(...dentro.map((e) => e.y + ocupa(e).h)) - y), exterior: l.some(fuera) };
  }

  // Gira 90° sobre el centro y vuelve a la cuadrícula de 5 cm. Los empates se redondean al revés a la vuelta,
  // para que girar dos veces deje la estancia donde estaba. Un rectángulo tiene dos posiciones; una L, cuatro: al volver
  // de 90 a 0 se da la vuelta a la esquina que falta y a sus puertas y ventanas. Con todas, también un rectángulo se
  // da la vuelta entero: hace falta cuando gira unido a otras
  function girar(e, todas) {
    const o = ocupa(e), giro = e.giro === 90 ? 0 : 90, sesgo = giro === 90 ? 1e-6 : -1e-6;
    const r = Object.assign({}, e, { giro });
    if (giro === 0 && (todas || recorteDe(e) || armarioDe(e))) {
      const t = entera(e);
      if (armarioDe(e)) r.armario = Object.assign({}, e.armario, { lado: e.armario.lado ^ 2 });
      if (recorteDe(e)) r.recorte = Object.assign({}, e.recorte, { esquina: (e.recorte.esquina + 2) % 4 });
      if (e.huecos) r.huecos = e.huecos.map((h) => Object.assign({}, h, { lado: h.lado ^ 2, pos: mm(medida(h.lado % 2 ? t.ancho : t.largo) - h.ancho - h.pos) },
        h.bisagra ? { bisagra: h.bisagra === "fin" ? "inicio" : "fin" } : {}));
    }
    if (!puesta(e)) return r;
    const aj = (n) => mm(Math.round(n / PASO + sesgo) * PASO);
    r.x = aj(e.x + (o.w - o.h) / 2);
    r.y = aj(e.y + (o.h - o.w) / 2);
    return r;
  }

  /* ---------- Puertas y ventanas (sin DOM) ----------
     Se guardan respecto a la estancia sin girar; estas funciones pasan de ahí al dibujo y al revés. */
  const entre = (n, a, b) => Math.max(a, Math.min(n, b));
  const largoCaja = (e, lado) => (lado % 2 ? ocupa(e).h : ocupa(e).w);
  // La pared de ese lado; si era del rincón y ya no está (la estancia ha dejado de ser una L), la exterior que mira igual
  const muroDe = (e, lado) => { const l = muros(e); return l.find((m) => m.lado === lado) || l[lado % 4]; };
  const ladoGirado = (lado, cuartos) => (lado > 3 ? 4 : 0) + (lado + cuartos) % 4;
  const enPared = (m, pos, ancho) => entre(pos, m.a, m.b - ancho);
  // Dónde queda en el dibujo: lado, pos, n y c (ver muros) ya con el giro. alReves: la pared se recorre en sentido contrario
  function huecoEnMuro(e, h) {
    const g = e.giro === 90, m = muroDe(e, g ? ladoGirado(h.lado, 1) : h.lado), ancho = Math.min(h.ancho, mm(m.b - m.a));
    const alReves = g && h.lado % 2 === 1;
    return { lado: m.lado, pos: mm(enPared(m, alReves ? largoCaja(e, m.lado) - ancho - h.pos : h.pos, ancho)), ancho, alReves, n: m.n, c: m.c };
  }
  function ponerEnMuro(e, h, lado, pos) {
    const m = muroDe(e, lado), ancho = Math.min(h.ancho, mm(m.b - m.a)), g = e.giro === 90, propio = g ? ladoGirado(m.lado, 3) : m.lado;
    const q = enPared(m, alPaso(pos), ancho);
    return Object.assign({}, h, { lado: propio, pos: mm(g && propio % 2 === 1 ? largoCaja(e, m.lado) - ancho - q : q) });
  }
  // Lo lleva a la pared de su estancia más cercana al punto (x, y), centrado en él
  function moverHueco(e, h, x, y) {
    const u = x - e.x, v = y - e.y, actual = huecoEnMuro(e, h).lado;
    const d = (m) => { const t = m.n % 2 ? v : u; return Math.hypot(t - entre(t, m.a, m.b), (m.n % 2 ? u : v) - m.c); };
    const m = muros(e).reduce((a, b) => (d(b) < d(a) - 1e-9 ? b : a), muroDe(e, actual)); // en una esquina, mejor quedarse en la que está
    return ponerEnMuro(e, h, m.lado, (m.n % 2 ? v : u) - Math.min(h.ancho, m.b - m.a) / 2);
  }
  // Separación con la estancia que hay justo detrás del hueco, o null si no hay ninguna que lo cubra entero
  function fondoHueco(e, h, otras) {
    const m = huecoEnMuro(e, h), vertical = m.n % 2 === 1, a = (vertical ? e.y : e.x) + m.pos, c = (vertical ? e.x : e.y) + m.c;
    const d = otras.filter((q) => q.id !== e.id && visible(q) && puesta(q)).flatMap((q) => {
      const b = vertical ? q.y : q.x, cq = vertical ? q.x : q.y;
      return muros(q).filter((s) => s.n === (m.n + 2) % 4 && b + s.a <= a + TOLERANCIA && b + s.b >= a + m.ancho - TOLERANCIA)
        .map((s) => mm((cq + s.c - c) * (m.n === 1 || m.n === 2 ? 1 : -1)));
    }).filter((n) => n >= -TOLERANCIA && n <= PARED);
    return d.length ? Math.max(0, Math.min(...d)) : null;
  }
  // Puerta: en una pared que dé a otra estancia. Ventana: en una que no. Lo más centrada posible y sin pisar otro hueco
  function huecoNuevo(e, otras, tipo) {
    const lista = e.huecos || [], n = Math.max(0, ...lista.map((h) => Number(String(h.id).slice(1)) || 0)) + 1;
    const base = Object.assign({ id: "h" + n, tipo, lado: 0, pos: 0, ancho: HUECOS[tipo] }, tipo === "puerta" ? { bisagra: "inicio", abre: "dentro" } : {});
    const puestos = lista.map((h) => huecoEnMuro(e, h));
    const arm = sitioArmario(e);
    let mejor = null;
    muros(e).filter((m) => !arm || m.lado !== arm.n).forEach(({ lado, a, b }) => {   // detrás del armario, no
      const ancho = Math.min(base.ancho, b - a), centro = (a + b - ancho) / 2, justa = ancho < base.ancho ? 20 : 0;   // mejor donde quepa entera
      for (let q = a; q <= b - ancho + 1e-9; q += PASO) {
        const h = ponerEnMuro(e, base, lado, q), m = huecoEnMuro(e, h);
        const libre = !puestos.some((t) => t.lado === lado && t.pos < m.pos + m.ancho && m.pos < t.pos + t.ancho);
        const nota = (libre ? 100 : 0) + ((fondoHueco(e, h, otras) !== null) === (tipo === "puerta") ? 50 : 0) - justa - Math.abs(m.pos - centro);
        if (!mejor || nota > mejor.nota + 1e-6) mejor = { nota, h };
      }
    });
    return mejor.h;
  }
  // ¿Tiene algo escrito? Los nombres de estancia que salen al empezar no cuentan
  function conDatos(c) {
    return !!c && (String(c.titulo || "").trim() !== "" || (Array.isArray(c.estancias) ? c.estancias : []).some((e) => e && (medida(e.largo) || medida(e.ancho))));
  }
  // La lista de los demás croquis cuando «abierto» pasa a ocupar el sitio de «guardado», o null si no cambia
  function archivar(guardado, otros, abierto) {
    const lista = (Array.isArray(otros) ? otros : []).filter((c) => c && typeof c === "object" && c.id);
    const sale = guardado && guardado.id && guardado.id !== abierto.id && conDatos(guardado) ? guardado : null;
    const nueva = (sale ? [sale] : []).concat(lista.filter((c) => c.id !== abierto.id && !(sale && c.id === sale.id)));
    return sale || nueva.length !== lista.length ? nueva : null;
  }
  // Croquis → texto para el enlace: listas sin nombres de campo, en base64 apto para direcciones.
  // Acaba siempre en 0: si acabara en guion, algunas aplicaciones lo dejarían fuera del enlace
  const MAX_ESTANCIAS = 80, MAX_HUECOS = 40, MAX_METROS = 1000;
  function aEnlace(croquis) {
    const c = migrar(croquis), n = (v) => Math.round(v * 1000) / 1000;
    const grupos = Array.from(new Set(conjuntos(c.estancias).flat().map((e) => e.grupo)));
    const datos = [1, c.titulo || "", c.tabique, c.estancias.map((e) => [e.nombre, e.largo, e.ancho, puesta(e) ? n(e.x) : null, puesta(e) ? n(e.y) : null, e.giro ? 1 : 0,
      e.recorte ? [e.recorte.largo, e.recorte.ancho, e.recorte.esquina].concat(e.recorte.diagonal ? [1] : []) : 0,
      (e.huecos || []).map((h) => [h.tipo === "puerta" ? 0 : 1, h.lado, n(h.pos), n(h.ancho), h.bisagra === "fin" ? 1 : 0, h.abre === "fuera" ? 1 : 0])].concat(grupos.includes(e.grupo) ? [grupos.indexOf(e.grupo) + 1] : e.armario ? [0] : [], e.armario ? [[e.armario.lado, e.armario.fondo]] : []))];
    const bytes = new TextEncoder().encode(JSON.stringify(datos));
    let t = "";
    bytes.forEach((b) => { t += String.fromCharCode(b); });
    return btoa(t).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") + "0";
  }
  // Al revés. Un enlace lo puede escribir cualquiera: solo se cogen los datos conocidos, con su tipo y sus límites
  function deEnlace(t) {
    try {
      if (!/^[\w-]+0$/.test(t)) return null;
      const b = atob(t.slice(0, -1).replace(/-/g, "+").replace(/_/g, "/"));
      const d = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from(b, (l) => l.charCodeAt(0))));
      if (!Array.isArray(d) || d[0] !== 1 || !Array.isArray(d[3])) return null;
      const txt = (v) => (typeof v === "string" || numero(v) ? String(v).slice(0, 60) : ""), cabe = (v) => numero(v) && Math.abs(v) <= MAX_METROS;
      const estancias = d[3].filter(Array.isArray).slice(0, MAX_ESTANCIAS).map((e) => {
        const bien = cabe(e[3]) && cabe(e[4]), s = { nombre: txt(e[0]), largo: txt(e[1]), ancho: txt(e[2]), x: bien ? e[3] : null, y: bien ? e[4] : null, giro: e[5] === 1 ? 90 : 0 };
        if (Array.isArray(e[6])) s.recorte = Object.assign({ largo: txt(e[6][0]), ancho: txt(e[6][1]), esquina: e[6][2] }, e[6][3] === 1 ? { diagonal: true } : {});
        if (Number.isInteger(e[8]) && e[8] > 0 && e[8] <= MAX_ESTANCIAS) s.grupo = "u" + e[8];
        if (Array.isArray(e[9])) s.armario = { lado: e[9][0], fondo: txt(e[9][1]) };
        const h = (Array.isArray(e[7]) ? e[7] : []).filter((q) => Array.isArray(q) && cabe(q[2]) && cabe(q[3])).slice(0, MAX_HUECOS);
        if (h.length) s.huecos = h.map((q) => (q[0] === 0 ? { tipo: "puerta", lado: q[1], pos: q[2], ancho: q[3], bisagra: q[4] === 1 ? "fin" : "inicio", abre: q[5] === 1 ? "fuera" : "dentro" }
          : { tipo: "ventana", lado: q[1], pos: q[2], ancho: q[3] }));
        return s;
      });
      const c = migrar(Object.assign({ tabique: d[2], estancias }, txt(d[1]) ? { titulo: txt(d[1]).slice(0, 40) } : null));
      return conDatos(c) ? c : null;
    } catch (e) { return null; }
  }
  window.EuporiaCroquis = { calcular, medida, migrar, archivar, aEnlace, deEnlace, deducir, esquinasLados, colocarInicial, encajar, solapes, totales, girar, girarJuntas, conjuntos, silueta, pegar, huecoEnMuro, moverHueco, fondoHueco, huecoNuevo, entera, sitioArmario };
  if (!form || !salida) return;

  /* ---------- Utilidades ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const dec = (n) => n.toFixed(2).replace(".", ",");
  const m2 = (n) => dec(n) + " m²";
  const CLAVE = "euporia_croquis", OTROS = "euporia_croquis_otros";
  const memoria = {};                                     // lo que el navegador no deja guardar dura, al menos, esta visita
  const store = {
    get(k) { if (k in memoria) return JSON.parse(memoria[k]); try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } },
    set(k, v) { const t = JSON.stringify(v); try { localStorage.setItem(k, t); delete memoria[k]; } catch (e) { memoria[k] = t; } },
    del(k) { delete memoria[k]; try { localStorage.removeItem(k); } catch (e) { /* sin almacenamiento */ } }
  };
  // Lo guardado, listo para usar y con su identificador
  function preparado(c) {
    const m = migrar(c);
    if (typeof m.id !== "string" || !m.id) m.id = "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    return m;
  }

  /* ---------- Formulario ---------- */
  // Vivienda inventada para enseñar cómo queda. Nunca se guarda
  const P = (lado, pos, ancho, bisagra, abre) => ({ id: "", tipo: "puerta", lado, pos, ancho, bisagra: bisagra || "inicio", abre: abre || "dentro" });
  const V = (lado, pos, ancho) => ({ id: "", tipo: "ventana", lado, pos, ancho });
  const EJEMPLO = migrar({ v: 2, vista: "colocar", estancias: [
    ["Salón comedor", "8,10", "4", 0, 0, [P(2, 3.6, 0.8, "fin"), V(0, 1.6, 1.8)], { largo: "3,10", ancho: "2,60", esquina: 1 }],
    ["Cocina", "3", "2,50", 5.1, 0, [P(2, 0.3, 0.8), V(1, 0.6, 1.2)]],
    ["Pasillo", "8,10", "1,10", 0, 4.1, [P(3, 0.15, 0.8)]],
    ["Dormitorio 1", "3,50", "3", 0, 5.3, [P(0, 2.5, 0.8, "fin"), V(2, 1.1, 1.2)]],
    ["Baño", "1,60", "3", 3.6, 5.3, [P(0, 0.4, 0.7), V(2, 0.5, 0.6)]],
    ["Dormitorio 2", "2,80", "3", 5.3, 5.3, [P(0, 0.2, 0.8), V(2, 0.8, 1.2)]],
    ["Terraza", "5", "1,30", 0, -1.4, []]
  ].map(([nombre, largo, ancho, x, y, huecos, recorte]) => ({ nombre, largo, ancho, x, y, giro: 0, huecos, recorte })) });
  let propio = null;                                      // lo de la persona, mientras mira el ejemplo
  let estado = preparado(store.get(CLAVE));
  let serie = 0;
  // Identificador que no use ninguna estancia, ni siquiera las quitadas en esta visita
  const usados = new Set(estado.estancias.map((e) => e.id));
  function idNuevo() {
    let n = 1;
    while (usados.has("e" + n)) n++;
    usados.add("e" + n);
    return "e" + n;
  }
  const ESQUINAS = ["arriba a la izquierda", "arriba a la derecha", "abajo a la derecha", "abajo a la izquierda"];
  // Formas que se eligen: 0 a 3, la L con el rincón en esa esquina; 4 a 7, la misma esquina cortada en diagonal
  const ICONOS = ["M14 4H36V28H4V15H14Z", "M4 4H26V15H36V28H4Z", "M4 4H36V17H26V28H4Z", "M4 4H36V28H14V17H4Z",
    "M14 4H36V28H4V15Z", "M4 4H26L36 15V28H4Z", "M4 4H36V17L26 28H4Z", "M4 4H36V28H14L4 17Z"];
  const PAREDES = ["de arriba", "de la derecha", "de abajo", "de la izquierda"];
  const ICONOS_ARM = ["M4 4H36V11H4Z", "M29 4H36V28H29Z", "M4 21H36V28H4Z", "M4 4H11V28H4Z"];   // el armario en cada pared
  const LETRAS = "ABCDEF", NUEVA = 2;                     // NUEVA: esquina que falta al marcar «Tiene forma de L»
  /* Con la esquina en diagonal, las dos paredes del rincón de la L son una sola: la diagonal. Quedan cinco lados y se
     pide solo el total y lo que queda en cada sentido (lo que falta sale solo). La diagonal es la letra que tenía la
     primera pared del rincón y las siguientes corren una. rincon(par): índice de la esquina de dentro en esquinasLados */
  const rincon = (par) => (par ? 4 : 3);
  const letraDe = (n, par, diag) => LETRAS[diag && n >= rincon(par) ? n - 1 : n];
  function fila(d) {
    const i = ++serie, f = d || {}, r = f.recorte || { esquina: NUEVA }, l = ladosDe({ largo: f.largo, ancho: f.ancho, recorte: r }), par = r.esquina % 2;
    return `<fieldset class="cq-fila${f.recorte ? " cq-es-ele" : ""}" data-fila data-id="${esc(f.id || idNuevo())}" data-par="${par}">
      <legend class="sr-only">Estancia</legend>
      <label class="campo cq-nombre"><span class="cq-num">Estancia</span><input type="text" name="nombre" list="cq-sugeridas" autocomplete="off" value="${esc(f.nombre || "")}" placeholder="Salón" id="cq-n-${i}"></label>
      <label class="campo cq-recta"><span>Largo <small>(m)</small></span><input type="text" inputmode="decimal" name="largo" autocomplete="off" value="${esc(f.largo || "")}"></label>
      <label class="campo cq-recta"><span>Ancho <small>(m)</small></span><input type="text" inputmode="decimal" name="ancho" autocomplete="off" value="${esc(f.ancho || "")}"></label>
      <button class="cq-quitar" type="button" data-quitar aria-label="Quitar esta estancia" title="Quitar">×</button>
      <label class="cq-ele"><input type="checkbox" name="ele"${f.recorte ? " checked" : ""}><span>Tiene forma de L o una esquina en diagonal</span></label>
      <div class="cq-recorte" data-recorte${f.recorte ? "" : " hidden"}>
        <div class="cq-formas" role="radiogroup" aria-label="Forma de la estancia en el dibujo"><p>Elige cómo es:</p>${ICONOS.map((p, n) => `<label${n === 3 ? ' class="cq-salto"' : ""}><input type="radio" name="forma-${i}" value="${n}"${n === r.esquina + (r.diagonal ? 4 : 0) ? " checked" : ""} aria-label="${n < 4 ? "En L, con el rincón " + ESQUINAS[n] : "Con la esquina de " + ESQUINAS[n - 4] + " en diagonal"}"><svg viewBox="0 0 40 32" aria-hidden="true"><path d="${p}"/></svg></label>`).join("")}</div>
        <svg class="cq-lados" viewBox="0 0 220 166" aria-hidden="true"></svg>
        <p>Mide cada pared y escribe su medida en la casilla de su letra. Si te falta alguna, se calcula con las demás cuando se puede. El dibujo es orientativo.</p>
        ${LETRAS.split("").map((t, n) => `<label class="campo"><span>Lado ${t} <small>(m)</small></span><input type="text" inputmode="decimal" name="lado" data-lado="${n}" autocomplete="off" value="${esc(l[n % 2][ROLES[par][n]])}"><small data-sale></small></label>`).join("")}
        <p class="cq-diag" data-diag></p>
        <p class="cq-pega" data-pega aria-live="polite"></p>
      </div>
      <label class="cq-ele"><input type="checkbox" name="arm"${f.armario ? " checked" : ""}><span>Un armario no me deja medir hasta la pared</span></label>
      <div class="cq-recorte cq-armario-datos" data-armario${f.armario ? "" : " hidden"}>
        <p><strong data-mide>Mide hasta las puertas del armario</strong> y escribe esa medida arriba, como si fueran la pared. El fondo se suma solo.</p>
        <div class="cq-formas" role="radiogroup" aria-label="Pared en la que está el armario"><p>¿En qué pared está?</p>${ICONOS_ARM.map((p, n) => `<label><input type="radio" name="pared-${i}" value="${n}"${n === (f.armario ? f.armario.lado : 0) ? " checked" : ""} aria-label="En la pared ${PAREDES[n]}"><svg viewBox="0 0 40 32" aria-hidden="true"><path class="cq-sala" d="M4 4H36V28H4Z"/><path d="${p}"/></svg></label>`).join("")}</div>
        <label class="campo"><span>Fondo del armario <small>(m)</small></span><input type="text" inputmode="decimal" name="fondo" autocomplete="off" placeholder="No lo sé" value="${esc(f.armario ? f.armario.fondo || "" : "")}"></label>
        <p>Para medirlo, abre una puerta y busca un sitio sin ropa: encima de la balda de arriba o a ras de suelo. <strong>¿No puedes? Déjalo vacío:</strong> contamos ${Math.round(ARMARIO * 100)} cm, lo habitual, y lo marcamos como aproximado.</p>
        <p class="cq-pega" data-suma aria-live="polite"></p>
      </div>
    </fieldset>`;
  }
  const casillas = (el) => Array.from(el.querySelectorAll("[data-lado]"));
  // Lo escrito en las casillas: [[total, falta, queda] a lo largo, lo mismo a lo ancho]
  function leerLados(el) {
    const l = [["", "", ""], ["", "", ""]];
    casillas(el).forEach((c, n) => { l[n % 2][ROLES[el.dataset.par][n]] = c.value; });
    return l;
  }
  const primera = (el) => el.querySelector(el.classList.contains("cq-es-ele") ? "[data-lado]" : '[name="largo"]');
  // Al marcar la L, el largo y el ancho escritos pasan a sus lados; al desmarcarla, vuelven
  function alternarEle(el) {
    const l = leerLados(el);
    ["largo", "ancho"].forEach((n, eje) => {
      const recta = el.querySelector(`[name="${n}"]`), total = deducir(l[eje]).total;
      if (!el.querySelector('[name="ele"]').checked) recta.value = total;
      else if (total !== recta.value) casillas(el).find((c, i) => i % 2 === eje && ROLES[el.dataset.par][i] === 0).value = recta.value;
    });
  }
  function montar() {
    const filas = estado.estancias.length ? estado.estancias : INICIALES.map((n) => ({ nombre: n }));
    filas.forEach((f) => { if (f.id) usados.add(f.id); }); // al cambiar de croquis, los suyos también están cogidos
    form.innerHTML = `
      ${propio ? "" : `<div class="cq-croquis">
        <p class="cq-dicho" data-dicho role="status"></p>
        <label class="campo"><span>Nombre del croquis <small>(opcional)</small></span><input type="text" name="titulo" maxlength="40" autocomplete="off" value="${esc(estado.titulo || "")}" aria-describedby="cq-titulo-nota"></label>
        <p class="note" id="cq-titulo-nota">Si lo escribes, sale en la hoja, en la imagen y en los mensajes.</p>
        <details data-otros hidden><summary></summary><ul></ul></details>
      </div>`}
      <h2 tabindex="-1">Tus estancias</h2>
      <p>Mide cada estancia de pared a pared y escribe su largo y su ancho en metros (por ejemplo, 3,45). Si te resulta más cómodo, escríbelo en centímetros (345).</p>
      <p class="vc-guardado">Las medidas se guardan solo en este dispositivo. No se envían a ningún sitio si tú no quieres.</p>
      <datalist id="cq-sugeridas">${SUGERIDAS.map((s) => `<option value="${esc(s)}">`).join("")}</datalist>
      <div data-filas>${filas.map((f) => fila(f)).join("")}</div>
      <div class="cq-fin">
        <button class="btn ghost" type="button" data-anadir>Añadir estancia</button>
        ${propio ? "" : `<button class="link cq-enlace" type="button" data-otro>Guardar y empezar otro croquis</button>`}
        <button class="link cq-enlace" type="button" data-borrar>${propio ? "Salir del ejemplo" : "Borrar este croquis"}</button>
      </div>
      <button class="btn cq-ver" type="submit">Ver el croquis</button>`;
    verOtros();
  }
  const nombreDe = (c) => String(c.titulo || "").trim() || "Croquis sin nombre";
  function verOtros() {
    const caja = form.querySelector("[data-otros]");
    if (!caja) return;
    const lista = archivar(null, store.get(OTROS), estado) || store.get(OTROS) || [];
    caja.hidden = !lista.length;
    caja.querySelector("summary").textContent = `Otros croquis guardados (${lista.length})`;
    caja.querySelector("ul").innerHTML = lista.map((o) => {
      const c = contar(migrar(o).estancias), n = c.est.length;
      return `<li><button type="button" data-abrir="${esc(o.id)}"><span>${esc(nombreDe(o))}</span> <small>${n ? `${n} ${n === 1 ? "estancia" : "estancias"} · ${m2(c.total)}` : "Sin estancias completas"}</small></button></li>`;
    }).join("");
  }
  // Las filas mandan en el nombre y las medidas; la posición sigue a cada estancia por su identificador
  function leer() {
    const antes = new Map(estado.estancias.map((e) => [e.id, e]));
    return Array.from(form.querySelectorAll("[data-fila]")).map((el) => {
      const v = (n) => el.querySelector(`[name="${n}"]`).value, id = el.dataset.id;
      const e = Object.assign({ id, x: null, y: null, giro: 0 }, antes.get(id), { nombre: v("nombre"), largo: v("largo"), ancho: v("ancho") });
      if (el.querySelector('[name="arm"]').checked) e.armario = Object.assign({}, e.armario, { lado: (Number(el.querySelector("[data-armario] :checked").value) + 4 - Number(el.dataset.giroArm || 0)) % 4, fondo: v("fondo") });
      else delete e.armario;
      if (!el.querySelector('[name="ele"]').checked) { delete e.recorte; return e; }
      const forma = Number(el.querySelector(".cq-formas :checked").value), diag = forma > 3, l = leerLados(el);
      if (diag) l.forEach((x) => { if (medida(x[2])) x[1] = ""; });   // en diagonal, lo que falta sale del total y de lo que queda
      const [a, b] = l.map(deducir);
      e.largo = a.total; e.ancho = b.total;
      e.recorte = Object.assign({}, e.recorte, { largo: a.falta, ancho: b.falta, esquina: (forma + 4 - Number(el.dataset.giro || 0)) % 4 });
      if (diag) e.recorte.diagonal = true; else delete e.recorte.diagonal;
      if (l[0][2] || l[1][2]) e.recorte.lados = l; else delete e.recorte.lados;
      return e;
    });
  }
  // La L se enseña como se ve en el dibujo: si está girada en «Mover y girar», girada también aquí, con cada letra en su pared
  function dibujoLados(r, g) {
    // Siempre ocupa 150 × 110, también girada, para que quepan las dos letras del rincón
    const en = (g ? esquinasLados(110, 150, 56, 76, r.esquina).map(([x, y]) => [150 - y, x]) : esquinasLados(150, 110, 76, 56, r.esquina)).map(([x, y]) => [x + 35, y + 28]);
    const k = rincon(r.esquina % 2);
    if (r.diagonal) en.splice(k, 1);                      // sin la esquina de dentro: sus dos paredes son la diagonal
    // data-pared: la casilla de cada pared (la de la L); la diagonal no tiene
    const pared = (n) => (!r.diagonal || n < k - 1 ? n : n === k - 1 ? "d" : n + 1);
    return `<path class="cq-forma" d="M${en.map((p) => p.join(" ")).join("L")}Z"/>` + en.map(([x, y], n) => {
      const [x2, y2] = en[(n + 1) % en.length], d = Math.hypot(x2 - x, y2 - y), px = (x + x2) / 2 + (y2 - y) / d * 14, py = (y + y2) / 2 - (x2 - x) / d * 14;
      return `<g data-pared="${pared(n)}"><path d="M${x} ${y}L${x2} ${y2}"/><text x="${px}" y="${py + 5.5}">${LETRAS[n]}</text></g>`;
    }).join("");
  }
  // Qué falta o qué no cuadra en un eje (0, a lo largo: A, C y E; 1, a lo ancho: B, D y F)
  function revisarEje(l, par, eje, diag) {
    const [T, F, Q] = l.map(medida), letra = (rol) => letraDe([0, 1, 2, 3, 4, 5].find((n) => n % 2 === eje && ROLES[par][n] === rol), par, diag);
    if (diag) {                                           // basta con el total y lo que queda (o lo que falta, si viene de una L)
      const q = Q || (T > F && F ? T - F : 0);
      if (!T || !q) return { falta: !T && !q ? `${letra(0)} y ${letra(2)}` : !T ? letra(0) : letra(2) };
      if (q >= T) return { mal: `El lado ${letra(0)} va de punta a punta: tiene que medir más que ${letra(2)}.` };
      return {};
    }
    const van = [T, F, Q].filter(Boolean).length, sin = [0, 1, 2].filter((r) => ![T, F, Q][r]).map(letra).sort();
    if (van < 2) return { falta: van ? sin.join(" o ") : `dos de estos tres: ${sin[0]}, ${sin[1]} y ${sin[2]}` };
    const dos = [letra(1), letra(2)].sort();
    if (T && (F >= T || Q >= T)) return { mal: `El lado ${letra(0)} va de punta a punta: tiene que medir más que ${dos[0]} y más que ${dos[1]}.` };
    if (van === 3 && Math.abs(T - F - Q) > HOLGURA) return { mal: `${dos[0]} y ${dos[1]} suman ${dec(F + Q)} m, pero ${letra(0)} mide ${dec(T)} m. Tendrían que coincidir: revisa esas medidas.` };
    return {};
  }
  // Como la L, el armario se enseña en la pared en la que se ve en el dibujo, también si la estancia está girada
  function verArmario(el, e) {
    const a = e && e.armario, q = (n) => el.querySelector(n), g = estado.vista === "colocar" && e && e.giro === 90 ? 1 : 0;
    q("[data-armario]").hidden = !a;
    el.dataset.giroArm = g;
    if (!a) return;
    q(`[data-armario] [value="${(a.lado + g) % 4}"]`).checked = true;
    const t = entera(e), hecho = !!(t.armario && t.armario.sumado), mal = enChaflan(e) || medida(a.fondo) > ARMARIO_RARO, eje = a.lado % 2 ? "largo" : "ancho";
    const mide = e.recorte ? "Mide hasta las puertas del armario" : `Mide el ${eje} hasta las puertas del armario`;
    if (q("[data-mide]").textContent !== mide) q("[data-mide]").textContent = mide;
    const f = medida(a.fondo) || ARMARIO, medido = medida(e[eje]);
    const dicho = enChaflan(e) ? "El armario no puede ir en una pared que acaba en la esquina en diagonal: elige otra pared. Mientras tanto, no se suma."
      : (hecho ? `De pared a pared: ${dec(medido)} + ${dec(f)} = ${dec(t[eje])} m${t.armario.aprox ? ", con el fondo aproximado" : ""}.` : "")
        + (medida(a.fondo) > ARMARIO_RARO ? ` ¿Seguro que tiene ${dec(f)} m de fondo? Un armario no suele pasar de 1 m.` : "");
    const p = q("[data-suma]");
    if (p.textContent !== dicho) p.textContent = dicho;
    p.classList.toggle("cq-mal", mal);
    q('[name="fondo"]').classList.toggle("cq-mal", medida(a.fondo) > ARMARIO_RARO);
  }
  function verEles() {
    const por = new Map(estado.estancias.map((e) => [e.id, e]));
    form.querySelectorAll("[data-fila]").forEach((el) => {
      const e = por.get(el.dataset.id), r = e && e.recorte, q = (n) => el.querySelector(n);
      verArmario(el, e);
      el.classList.toggle("cq-es-ele", !!r);
      el.classList.toggle("cq-es-diag", !!(r && r.diagonal));
      q("[data-recorte]").hidden = !r;
      if (!r) { el.dataset.giro = 0; return; }
      const g = estado.vista === "colocar" && e.giro === 90 ? 1 : 0, par = r.esquina % 2, l = ladosDe(e), cajas = casillas(el), diag = !!r.diagonal;
      el.dataset.giro = g;
      q(`.cq-formas [value="${(r.esquina + g) % 4 + (diag ? 4 : 0)}"]`).checked = true;
      // Al elegir otra forma, cada medida sigue a su pared, aunque cambie de letra
      if (Number(el.dataset.par) !== par) { el.dataset.par = par; cajas.forEach((c, n) => { c.value = l[n % 2][ROLES[par][n]]; }); }
      const clave = r.esquina + "/" + g + "/" + diag, svgL = q(".cq-lados");
      if (svgL.dataset.clave !== clave) {
        svgL.dataset.clave = clave; svgL.innerHTML = dibujoLados(r, g);
        cajas.forEach((c, n) => {                         // en diagonal, las paredes del rincón no se piden y las letras corren
          c.parentNode.classList.toggle("cq-rincon", diag && ROLES[par][n] === 1);
          c.parentNode.querySelector("span").firstChild.textContent = `Lado ${letraDe(n, par, diag)} `;
        });
      }
      const ejes = [0, 1].map((eje) => revisarEje(l[eje], par, eje, diag)), bien = recorteDe(e);
      const nota = diag ? `La pared en diagonal (${LETRAS[rincon(par) - 1]}) no hace falta escribirla${bien ? `: sale de ${dec(Math.hypot(bien.largo, bien.ancho))} m. Si al medirla te da bastante más o menos, revisa las otras medidas` : ""}.` : "";
      if (q("[data-diag]").textContent !== nota) q("[data-diag]").textContent = nota;
      q("[data-diag]").hidden = !diag;
      cajas.forEach((c, n) => {
        const v = l[n % 2].map(medida), rol = ROLES[par][n], sale = v[rol] ? 0 : [v[1] && v[2] ? v[1] + v[2] : 0, v[0] && v[2] ? v[0] - v[2] : 0, v[0] && v[1] ? v[0] - v[1] : 0][rol];
        c.classList.toggle("cq-pide", !v[rol] && !!ejes[n % 2].falta && l.some((x) => x.some(medida)));   // solo cuando ya ha empezado
        c.parentNode.querySelector("[data-sale]").textContent = sale > 0 ? `Sale ${dec(sale)} m` : "";
      });
      cajas.forEach((c, n) => c.classList.toggle("cq-mal", !!ejes[n % 2].mal));   // las tres del sentido que no cuadra
      q("[data-pega]").classList.toggle("cq-mal", ejes.some((x) => x.mal));
      const faltan = ejes.map((x) => x.falta).filter(Boolean);
      const pega = (faltan.length ? [`Falta medir ${faltan.join(", y también ")}. ${medida(e.largo) && medida(e.ancho) ? "Mientras tanto, cuenta como un rectángulo." : "Sin eso, la estancia no sale en el dibujo."}`] : [])
        .concat(ejes.map((x) => x.mal).filter(Boolean)).join(" ");
      if (q("[data-pega]").textContent !== pega) q("[data-pega]").textContent = pega;
    });
  }

  // El armario: su frente y un aspa, que es como se suele dibujar un armario en un plano
  function dibujoArmario(e, x, y) {
    const s = sitioArmario(e);
    if (!s) return "";
    const p = (a, b) => mm(x + s.x + a) + " " + mm(y + s.y + b), { w, h } = s;
    const frente = [[[0, h], [w, h]], [[0, 0], [0, h]], [[0, 0], [w, 0]], [[w, 0], [w, h]]][s.n];
    return `<path class="cq-arco cq-armario" d="M${p(...frente[0])}L${p(...frente[1])}M${p(0, 0)}L${p(w, h)}M${p(w, 0)}L${p(0, h)}"/>`;
  }
  const conArmario = (e) => (e.armario ? `con armario de ${dec(e.armario.fondo)} m de fondo${e.armario.aprox ? " aproximado" : ""}` : "");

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
      piezas += `<g><path d="${contorno(e, cx - e.largo / 2, y)}" class="cq-r${e.exterior ? " ext" : ""}"/>${dibujoArmario(e, cx - e.largo / 2, y)}
        <text x="${cx.toFixed(3)}" y="${(y + e.ancho + fs * 1.3).toFixed(3)}" class="cq-tn">${esc(e.nombre)}</text>
        <text x="${cx.toFixed(3)}" y="${(y + e.ancho + fs * 2.5).toFixed(3)}" class="cq-tm">${dec(e.largo)} × ${dec(e.ancho)} m${e.recorte ? " " + forma(e) : ""} · ${m2(e.area)}</text></g>`;
      altoFila = Math.max(altoFila, e.ancho);
      x += caja + hueco;
    });
    const alto = y + altoFila + pie;
    // Barra de escala de 1 metro
    const escala = `<g class="cq-esc"><line x1="0" y1="${(alto + fs).toFixed(3)}" x2="1" y2="${(alto + fs).toFixed(3)}"/><text x="1.2" y="${(alto + fs * 1.35).toFixed(3)}" class="cq-tm" style="text-anchor:start">1 metro</text></g>`;
    return `<svg class="cq-svg" viewBox="${-fs} 0 ${(ANCHO + fs * 2).toFixed(3)} ${(alto + fs * 2.4).toFixed(3)}" role="img" aria-label="Croquis: cada estancia dibujada a la misma escala" style="font-size:${fs.toFixed(3)}px">${piezas}${escala}</svg>`;
  }
  const menos = (e) => e.recorte.diagonal ? `menos la esquina en diagonal, ${dec(e.recorte.largo)} × ${dec(e.recorte.ancho)} m / 2` : `menos ${dec(e.recorte.largo)} × ${dec(e.recorte.ancho)} m`;
  const forma = (e) => (!e.recorte ? "" : e.recorte.diagonal ? "con esquina en diagonal" : "en L");
  const tabla = (c) => `<table class="calc-tabla cq-tabla"><thead><tr><th>Estancia</th><th>Largo</th><th>Ancho</th><th>Superficie</th></tr></thead><tbody>${
    c.est.map((e) => `<tr><th><b class="cq-n">${e.n}</b> ${esc(e.nombre)}${e.exterior ? " <small>(exterior)</small>" : ""}${e.recorte ? ` <small>(${forma(e)}, ${menos(e)})</small>` : ""}${e.armario ? ` <small>(${conArmario(e)})</small>` : ""}</th><td>${dec(e.largo)} m</td><td>${dec(e.ancho)} m</td><td>${m2(e.area)}</td></tr>`).join("")}
    ${c.comun ? `<tr><th>Compartido por las estancias unidas <small>(se cuenta una sola vez)</small></th><td></td><td></td><td>−${m2(c.comun)}</td></tr>` : ""}
    ${c.exterior ? `<tr><th>Interior</th><td></td><td></td><td>${m2(c.interior)}</td></tr><tr><th>Exterior</th><td></td><td></td><td>${m2(c.exterior)}</td></tr>` : ""}
    <tr class="cq-total"><th>Total medido</th><td></td><td></td><td>${m2(c.total)}</td></tr></tbody></table>`;
  const AVISO = "Es un croquis de medidas, no un plano: cada estancia está dibujada a la misma escala, pero no en su sitio, y no aparecen puertas, ventanas ni tabiques. La suma es la superficie que has medido: no coincide con los metros construidos de la escritura o del Catastro, que incluyen muros y, a veces, zonas comunes.";
  const AVISO_COLOCADO = "Es un croquis de medidas, no un plano: la distribución es aproximada, según has colocado las estancias, las puertas y las ventanas, y no aparece el grosor real de los muros. La suma es la superficie que has medido: no coincide con los metros construidos de la escritura o del Catastro, que incluyen muros y, a veces, zonas comunes.";

  /* ---------- Dibujo colocado: piezas comunes del editor y de la hoja impresa ----------
     Pieza = estancia calculada (nombre, largo, ancho, area, exterior) + { id, n, x, y, giro }, siempre con posición.
     n es su número en la lista de estancias, el mismo que sale en su casilla del formulario y en la leyenda. «escala» son los píxeles que mide un metro. */
  const MARGEN = 2;                                       // metros libres alrededor de lo colocado
  const medidas = (e) => dec(e.largo) + " × " + dec(e.ancho) + (e.recorte ? (e.recorte.diagonal ? " en diagonal" : " en L") : "");
  const cuenta = (e) => `${dec(e.largo)} × ${dec(e.ancho)} m${e.recorte ? ", " + menos(e) : ""} = ${m2(e.area)}${e.armario ? ", " + conArmario(e) : ""}`;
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
  // Nombre y medidas si caben (de 15 a 11 px en pantalla); si no, el número de la estancia, que va a la leyenda.
  // En una L, en el brazo donde quepan más grandes. El sitio del armario se deja libre
  function libres(e) {
    const o = ocupa(e), s = sitioArmario(e);
    return partes(e).map((p) => {
      if (!s) return p;
      const x = s.n === 3 ? Math.max(p.x, s.w) : p.x, y = s.n === 0 ? Math.max(p.y, s.h) : p.y;
      const q = { x, y, w: (s.n === 1 ? Math.min(p.x + p.w, o.w - s.w) : p.x + p.w) - x, h: (s.n === 2 ? Math.min(p.y + p.h, o.h - s.h) : p.y + p.h) - y };
      return q.w > 0 && q.h > 0 ? q : p;
    });
  }
  function rotulo(e, escala) {
    const ancho100 = Math.max(anchoTexto(e.nombre, 100, 500), anchoTexto(medidas(e), 100, 400));
    const { p, px } = libres(e).map((q) => ({ p: q, px: Math.min(15, Math.floor(Math.min((q.w * escala - 10) * 100 / ancho100, (q.h * escala - 6) / 2.5))) }))
      .sort((a, b) => b.px - a.px || b.p.w * b.p.h - a.p.w * a.p.h)[0], cabe = px >= 11;
    const t = cabe ? `<text y="${-px * 0.25}" font-size="${px}" class="cq-tn">${esc(e.nombre)}</text><text y="${px}" font-size="${px}" class="cq-tl">${medidas(e)}</text>`
      : `<text y="4.5" font-size="13" class="cq-tn">${e.n}</text>`;
    return { cabe, svg: dibujoArmario(e, e.x, e.y) + `<g transform="translate(${mm(e.x + p.x + p.w / 2)} ${mm(e.y + p.y + p.h / 2)}) scale(${1 / escala})">${t}</g>` };
  }
  const barraEscala = (x, y, escala) => `<g class="cq-metro" transform="translate(${x} ${y}) scale(${1 / escala})"><path d="M0 -4V4M0 0H${escala}M${escala} -4V4"/><text x="${escala + 8}" y="4" font-size="12">1 metro</text></g>`;
  // Hueco que hay que dejar alrededor para las puertas que abren hacia fuera
  const bordeDe = (piezas) => Math.max(0.2, ...piezas.flatMap((e) => (e.huecos || []).filter((h) => h.abre === "fuera").map((h) => h.ancho + PARED)));
  // Medidas totales: una cota encima del dibujo y otra a su izquierda. Ocupan COTA píxeles a partir del borde
  const COTA = 28;
  function cotas(piezas, escala) {
    const t = totales(piezas);
    if (!t) return "";
    const l = limites(piezas), sep = bordeDe(piezas) + 8 / escala;
    const una = (x, y, largo, giro) => { const a = largo * escala; return `<g class="cq-cota" transform="translate(${mm(x)} ${mm(y)}) scale(${1 / escala})${giro}"><path d="M0 -5V5M0 0H${a}M${a} -5V5"/><text x="${a / 2}" y="-6" font-size="14" class="cq-tn">${dec(largo)} m</text></g>`; };
    return una(t.x, l.y - sep, t.w, "") + una(l.x - sep, t.y + t.h, t.h, " rotate(-90)");
  }
  const SIN_MUROS = (t) => "sin contar los muros de fuera" + (t.exterior ? " ni las zonas exteriores" : "");
  function fraseTotales(piezas) {
    const t = totales(piezas);
    return t ? `De punta a punta: ${dec(t.w)} × ${dec(t.h)} m, ${SIN_MUROS(t)}.` : "";
  }
  const leyenda = (piezas) => piezas.map((e) => `<li><b>${e.n}</b> ${esc(e.nombre)} · ${medidas(e)}</li>`).join("");

  // Puerta (hoja y arco) o ventana (marco y cristal). Si detrás hay otra estancia, abre también su pared
  function dibujoHueco(e, h, piezas, escala) {
    const m = huecoEnMuro(e, h), a = m.ancho, px = 1 / escala, fondo = fondoHueco(e, h, piezas) || 0;
    // t: metros a lo largo de la pared; n: hacia fuera de la estancia
    const pt = (t, n) => [[e.x + m.pos + t, e.y + m.c - n], [e.x + m.c + n, e.y + m.pos + t], [e.x + m.pos + t, e.y + m.c + n], [e.x + m.c - n, e.y + m.pos + t]][m.n].map(mm);
    const caja = (t1, n1, t2, n2) => `M${pt(t1, n1)}L${pt(t2, n1)}L${pt(t2, n2)}L${pt(t1, n2)}Z`;
    const tapa = `<path class="cq-tapa" d="${caja(0, -2.5 * px, a, fondo + 2.5 * px)}"/>`;
    if (h.tipo === "ventana") {
      const g = Math.max(fondo, 7 * px) / 2, c = fondo / 2;
      return `${tapa}<path class="cq-trazo" d="${caja(0, c - g, a, c + g)}M${pt(0, c)}L${pt(a, c)}"/>`;
    }
    const dentro = h.abre !== "fuera", alFin = (h.bisagra === "fin") !== m.alReves, n = dentro ? 0 : fondo;
    const eje = pt(alFin ? a : 0, n), punta = pt(alFin ? a : 0, dentro ? -a : fondo + a), otro = pt(alFin ? 0 : a, n);
    const giro = (punta[0] - eje[0]) * (otro[1] - eje[1]) - (punta[1] - eje[1]) * (otro[0] - eje[0]) > 0 ? 1 : 0;
    return `${tapa}<path class="cq-trazo" d="M${pt(0, -3 * px)}L${pt(0, fondo + 3 * px)}M${pt(a, -3 * px)}L${pt(a, fondo + 3 * px)}M${eje}L${punta}"/><path class="cq-arco" d="M${punta}A${a} ${a} 0 0 ${giro} ${otro}"/>`;
  }

  const dibujoUnidas = (piezas) => conjuntos(piezas).map((g) => `<path d="${silueta(g).d}" class="cq-p${g[0].exterior ? " ext" : ""}"/>`).join("");

  // Para la hoja impresa y el ejemplo: sin cuadrícula ni selección
  function dibujoColocado(piezas, altoMax) {
    const l = limites(piezas), borde = bordeDe(piezas), sitio = totales(piezas) ? COTA : 0;
    const escala = Math.min((680 - sitio) / (l.w + borde * 2), ((altoMax || 500) - sitio) / (l.h + borde * 2), 110), cota = sitio / escala;
    const pie = 30 / escala, sinSitio = [], juntas = conjuntos(piezas).flat();
    const dentro = dibujoUnidas(piezas) + piezas.map((e) => {
      const r = rotulo(e, escala);
      if (!r.cabe) sinSitio.push(e);
      return (juntas.includes(e) ? "" : `<path d="${contorno(e, e.x, e.y)}" class="cq-p${e.exterior ? " ext" : ""}"/>`) + r.svg;
    }).join("") + piezas.map((e) => (e.huecos || []).map((h) => dibujoHueco(e, h, piezas, escala)).join("")).join("");
    const w = Math.max(l.w + borde * 2, 1 + 80 / escala) + cota, h = l.h + borde * 2 + pie + cota;
    // Debajo, las que no han cabido y la cuenta de las que tienen forma de L o una esquina en diagonal, que no sale de multiplicar largo por ancho
    const notas = leyenda(sinSitio.filter((e) => !e.recorte && !e.armario)) + piezas.filter((e) => e.recorte || e.armario).map((e) => `<li>${sinSitio.includes(e) ? `<b>${e.n}</b> ` : ""}${esc(e.nombre)} · ${cuenta(e)}</li>`).join("");
    return `<svg class="cq-mapa" viewBox="${mm(l.x - borde - cota)} ${mm(l.y - borde - cota)} ${mm(w)} ${mm(h)}" style="width:${Math.round(w * escala)}px" role="img" aria-label="Croquis con las estancias colocadas">${dentro}${cotas(piezas, escala)}${
      barraEscala(l.x, mm(l.y + l.h + borde + pie / 2), escala)}</svg>${notas ? `<ul class="cq-leyenda">${notas}</ul>` : ""}`;
  }

  // Estancias con posición → piezas. calcular() deja fuera las mismas que visible() y en el mismo orden
  const aPiezas = (puestas, c) => puestas.filter(visible).map((e, i) => Object.assign({}, c.est[i], { id: e.id, x: e.x, y: e.y, giro: e.giro, huecos: e.huecos || [] }, e.grupo ? { grupo: e.grupo } : {}));
  const contar = (l) => calcular(l.map((f, i) => ({ n: i + 1, x: f.x, y: f.y, giro: f.giro, grupo: f.grupo, nombre: f.nombre, largo: medida(f.largo), ancho: medida(f.ancho), recorte: f.recorte, armario: f.armario })));
  const muestra = () => `<figure class="cq-muestra"><figcaption>Así puede quedar el croquis de tu casa <small>(ejemplo con medidas inventadas)</small></figcaption>${
    dibujoColocado(aPiezas(EJEMPLO.estancias, contar(EJEMPLO.estancias)))}<button class="btn ghost" type="button" data-ejemplo>Abrir el ejemplo y probarlo</button></figure>`;

  /* ---------- Resultado: se monta una vez y después solo se actualizan sus partes ---------- */
  const GIRO = '<path d="M23 4V10H17"/><path d="M20.49 15A9 9 0 1 1 18.37 5.64L23 10"/>';   // flecha que gira hacia la derecha, en 24 × 24
  const icono = (d) => `<svg class="cq-icono" viewBox="-1 -1 26 26" aria-hidden="true">${d}</svg>`;
  salida.innerHTML = `
    <div class="calc-vacio" data-vacio><p>Escribe el largo y el ancho de una estancia para ver su dibujo y su superficie.</p><div data-muestra></div></div>
    <div data-lleno hidden>
      <div class="cq-aviso-ejemplo" data-es-ejemplo hidden><p>Estás viendo un ejemplo: toca y arrastra lo que quieras, no se guarda.</p><button class="btn" type="button" data-salir>Empezar con mi casa</button></div>
      <div class="calc-hero" data-total aria-live="polite"></div>
      <fieldset class="cq-vistas"><legend class="sr-only">Cómo ver el dibujo</legend>
        <label><input type="radio" name="cq-vista" value="estancias"><span>Por estancias</span></label>
        <label><input type="radio" name="cq-vista" value="colocar"><span>Mover y girar</span></label>
      </fieldset>
      <div data-suelta-vista><p class="cq-pista">Aquí cada estancia va suelta, para ver sus medidas. <button class="link cq-enlace" type="button" data-a-mover>Moverlas y girarlas</button></p>
      <div class="cq-lienzo" data-sueltas></div></div>
      <div data-hueco><div class="cq-editor" data-editor hidden>
        <div class="cq-cab"><p>Mueve y gira las estancias</p><button class="btn" type="button" data-listo>Listo</button></div>
        <div class="cq-ayuda" data-ayuda id="cq-ayuda" hidden>
          <ul>
            <li>${icono('<path d="M12 1V23M1 12H23M8 5L12 1L16 5M8 19L12 23L16 19M5 8L1 12L5 16M19 8L23 12L19 16"/>')}<span><strong>Mover:</strong> arrastra la estancia. Al acercarla a otra, encaja sola.</span></li>
            <li>${icono(GIRO)}<span><strong>Girar:</strong> toca la estancia y pulsa este símbolo. Cada vez da un cuarto de vuelta.</span></li>
            <li>${icono('<path d="M4 22V3H5M4 3A18 18 0 0 1 22 21H4"/>')}<span><strong>Puertas y ventanas:</strong> toca la estancia y pulsa «+ Puerta» o «+ Ventana». Arrástralas por la pared.</span></li>
            <li>${icono('<path d="M1 4H12V9H23V21H8V16H1Z"/>')}<span><strong>Unir:</strong> si dos estancias son un mismo espacio, toca una y pulsa «Unir».</span></li>
            <li class="cq-teclas">${icono('<path d="M1 5H23V19H1ZM5 9H6M10 9H11M15 9H16M19 9H20M7 15H17"/>')}<span><strong>Con el teclado:</strong> elige una estancia, muévela con las flechas y gírala con la <kbd>R</kbd>.</span></li>
          </ul>
          <button class="btn ghost" type="button" data-entendido>Entendido</button>
        </div>
        <div class="cq-barra"><p data-elegida></p>
          <div data-botones hidden><button class="btn ghost" type="button" data-girar>${icono(GIRO)}Girar</button><button class="btn ghost" type="button" data-medidas aria-label="Cambiar medidas">Medidas</button><button class="btn ghost" type="button" data-nuevo="puerta" aria-label="Añadir una puerta">+ Puerta</button><button class="btn ghost" type="button" data-nuevo="ventana" aria-label="Añadir una ventana">+ Ventana</button><button class="btn ghost" type="button" data-unir aria-label="Unir con otra estancia">Unir</button><button class="btn ghost" type="button" data-separar aria-label="Separar de las estancias unidas">Separar</button></div>
          <div data-botones-unir hidden><label><span>Con</span> <select data-con aria-label="Estancia con la que se une"></select></label><button class="btn" type="button" data-unir-ya>Unir</button><button class="btn ghost" type="button" data-unir-no>Cancelar</button></div>
          <div data-botones-hueco hidden><label>Ancho <input type="text" inputmode="decimal" autocomplete="off" data-ancho-hueco aria-label="Ancho en metros"> m</label><button class="btn ghost" type="button" data-apertura aria-label="Cambiar hacia dónde abre">Apertura</button><button class="btn ghost" type="button" data-quitar-hueco>Quitar</button></div></div>
        <div class="cq-plano" data-plano><svg class="cq-mapa" role="application" aria-label="Distribución de la vivienda. Pasa de una estancia a otra con el tabulador">
          <defs><pattern id="cq-rayas" patternUnits="userSpaceOnUse" width="8" height="8"><path d="M-2 2L2 -2M0 8L8 0M6 10L10 6"/></pattern></defs>
          <path class="cq-c05"/><path class="cq-c1"/><g data-cotas></g><g data-unidas></g><g data-piezas></g><g data-huecos></g><g data-guias></g><g data-escala></g><g data-asa class="cq-asa" aria-hidden="true"><title>Girar</title><circle class="cq-asa-zona" r="22"/><circle r="15"/><g transform="scale(.68) translate(-12.5 -12.5)">${GIRO}</g></g></svg></div>
        <div class="cq-zoom"><button class="btn ghost" type="button" data-zoom="0.8" aria-label="Alejar">−</button><button class="btn ghost" type="button" data-zoom="1.25" aria-label="Acercar">+</button><button class="btn ghost" type="button" data-ajustar>Ajustar</button><button class="btn ghost" type="button" data-ampliar>Ampliar</button><button class="btn ghost" type="button" data-ver-ayuda aria-controls="cq-ayuda" aria-expanded="false">Ayuda</button></div>
        <ul class="cq-leyenda" data-leyenda hidden></ul>
        <div class="cq-solapes" data-solapes aria-live="polite"></div>
        <p class="cq-totales" data-totales hidden></p>
        <div class="cq-ajustes">
          <label class="campo"><span>Separación entre estancias (tabique o muro)</span><select data-tabique>${
            TABIQUES.map((t) => `<option value="${t}">${Math.round(t * 100)} cm${t >= MURO - 1e-9 ? " · muro" : ""}</option>`).join("")}</select><small>Puedes medirlo en el marco de una puerta. Vale para la estancia que acercas: si entre dos hay un muro de carga, elige su grosor, acércala y vuelve al de los tabiques.</small></label>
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
  // «Colocado» es que la persona ha movido o girado algo, o ha puesto una puerta o una ventana; la colocación automática sola no se guarda
  const colocado = () => estado.estancias.some((e) => e.x !== null || (e.huecos || []).length);
  // El que se abre no sale de la lista hasta que está bien guardado: si algo falla a medias, sobra una copia, pero no falta ninguno
  function guardar() {
    if (propio) return;
    const otros = archivar(store.get(CLAVE), store.get(OTROS), estado);
    if (otros) store.set(OTROS, otros.concat(estado));
    store.set(CLAVE, estado);
    if (!otros) return;
    if (!(CLAVE in memoria)) store.set(OTROS, otros);
    verOtros();
  }
  // Abre otro croquis, o uno vacío con null. El que estaba abierto ya está guardado y guardar() lo pasa a la lista
  function cambiar(c, dicho) {
    estado = preparado(c);
    estado.vista = colocado() ? "colocar" : "estancias";
    elegida = huecoElegido = null; movidas.clear(); cam.auto = true;
    const ejemplo = document.querySelector(".cq-muestra-movil");
    if (ejemplo && conDatos(estado)) ejemplo.remove();
    montar(); pintar();
    form.querySelector("[data-dicho]").textContent = dicho;
    form.scrollIntoView({ block: "start" });
    form.querySelector("h2").focus({ preventScroll: true });
  }

  function pintar() {
    estado.estancias = leer();
    if (!propio) {
      const t = form.querySelector('[name="titulo"]').value;
      if (t || estado.titulo) estado.titulo = t;
      form.querySelector("[data-otro]").hidden = !conDatos(estado);
    }
    const c = contar(estado.estancias);
    const puestas = colocarInicial(estado.estancias);
    if (colocado()) estado.estancias = puestas;
    guardar();
    verEles();
    piezas = aPiezas(puestas, c);
    if (piezas.some((e) => !nodos.has(e.id))) cam.auto = true; // una estancia nueva tiene que verse
    const acciones = document.getElementById("cq-acciones"), hay = c.est.length > 0;
    $("vacio").hidden = hay;
    $("lleno").hidden = !hay;
    $("es-ejemplo").hidden = !propio;
    if (acciones) acciones.hidden = !hay || !!propio;     // el ejemplo no se imprime ni se manda
    ultimo = hay && !propio ? c : null;
    if (!hay) return;
    verCifras(c);
    poner($("sueltas"), dibujo(c.est));
    verVista();
    if (!propio && !completada && c.est.length >= 3 && window.EuporiaMedir) {
      completada = true; window.EuporiaMedir("herramienta_completada", { herramienta: "croquis" });
    }
  }
  function fraseArmarios(c) {
    const l = c.est.filter((e) => e.armario), n = l.filter((e) => e.armario.aprox).length;
    return !l.length ? "" : `<p class="calc-sub">Incluye ${m2(l.reduce((s, e) => s + e.armario.area, 0))} de ${l.length === 1 ? "un armario" : l.length + " armarios"}${n ? `, ${n === l.length ? "" : `${n} de ellos `}con el fondo aproximado` : ""}.</p>`;
  }
  function verCifras(c) {
    poner($("total"), `<p class="calc-lbl">Superficie medida · ${c.est.length} ${c.est.length === 1 ? "estancia" : "estancias"}</p>
        <p class="calc-big">${dec(c.total)} <small>m²</small></p>
        ${c.exterior ? `<p class="calc-sub">${m2(c.interior)} de interior y ${m2(c.exterior)} de exterior (terrazas, balcones, patios).</p>` : ""}${c.comun ? `<p class="calc-sub">Los ${m2(c.comun)} que comparten las estancias unidas se cuentan una sola vez.</p>` : ""}${fraseArmarios(c)}`);
    poner($("tabla"), tabla(c));
  }
  function verVista() {
    const colocar = estado.vista === "colocar";
    salida.querySelectorAll('[name="cq-vista"]').forEach((r) => { r.checked = r.value === estado.vista; });
    $("suelta-vista").hidden = colocar;
    $("editor").hidden = !colocar;
    $("aviso").textContent = colocar ? AVISO_COLOCADO : AVISO;
    $("tabique").value = String(estado.tabique);
    if (colocar) { medirPlano(); if (cam.auto) ajustar(); pintarEditor(); } else marcarFila(null);
  }

  /* ---------- Editor «Mover y girar» ---------- */
  const editor = $("editor"), plano = $("plano"), svg = plano.querySelector("svg"), capa = $("piezas");
  const UMBRAL = 12, ARRASTRE = 4;                        // en píxeles: encaje y mínimo para empezar a arrastrar
  // Cámara: x e y, esquina del lienzo en metros; e, píxeles por metro. auto: nadie ha tocado el zoom ni lo ha desplazado
  const cam = { x: 0, y: 0, e: 40, w: 0, h: 0, auto: true };
  const nodos = new Map();                                // id → <g>. Se reutilizan para no perder el foco
  const capaHuecos = $("huecos"), nodosHueco = new Map();  // "estancia/hueco" → <g>
  let elegida = null, huecoElegido = null, uniendo = null, gesto = null, ampliado = false;   // huecoElegido: id dentro de la estancia elegida; uniendo: la que se va a unir, mientras se elige con cuál
  const pieza = (id) => piezas.find((e) => e.id === id);
  const hueco = (e, id) => (e && id ? e.huecos.find((h) => h.id === id) : null) || null;
  const cambiarHueco = (e, h) => { e.huecos = e.huecos.map((q) => (q.id === h.id ? h : q)); };
  // Zona para tocarlo, en píxeles a cada lado de la pared: mayor si su estancia está elegida, para no estorbar al moverla
  const agarre = (e) => (e.id === elegida ? 14 : 7);
  function zonaHueco(e, h) {
    const m = huecoEnMuro(e, h), g = agarre(e) / cam.e, f = fondoHueco(e, h, piezas) || 0;
    const [x, y] = [[e.x + m.pos, e.y + m.c - f], [e.x + m.c, e.y + m.pos], [e.x + m.pos, e.y + m.c], [e.x + m.c - f, e.y + m.pos]][m.n];
    return m.n % 2 ? { x: x - g, y, width: f + g * 2, height: m.ancho } : { x, y: y - g, width: m.ancho, height: f + g * 2 };
  }
  function pintarHuecos() {
    const vivos = new Set();
    let i = 0;
    piezas.forEach((e) => e.huecos.forEach((h) => {
      const clave = e.id + "/" + h.id;
      vivos.add(clave);
      let g = nodosHueco.get(clave);
      if (!g) {
        g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("tabindex", "0");
        g.setAttribute("role", "button");
        g.dataset.id = e.id; g.dataset.hueco = h.id;
        nodosHueco.set(clave, g);
      }
      if (capaHuecos.children[i] !== g) capaHuecos.insertBefore(g, capaHuecos.children[i] || null);
      i++;
      const sel = e.id === elegida && h.id === huecoElegido, z = zonaHueco(e, h), puerta = h.tipo === "puerta";
      g.setAttribute("class", "cq-hueco" + (sel ? " sel" : ""));
      g.setAttribute("aria-pressed", String(sel));
      g.setAttribute("aria-label", `${puerta ? "Puerta" : "Ventana"} de ${dec(h.ancho)} metros en ${e.nombre}. Muévela con las flechas${puerta ? ", cambia la apertura con la A" : ""} y quítala con Suprimir`);
      g.innerHTML = dibujoHueco(e, h, piezas, cam.e) + `<rect class="cq-agarre" x="${z.x}" y="${z.y}" width="${z.width}" height="${z.height}"/>`;
    }));
    nodosHueco.forEach((g, k) => { if (!vivos.has(k)) { g.remove(); nodosHueco.delete(k); } });
  }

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
    const unibles = l.slice(0, 3).filter((s) => esExterior(pieza(s.a)) === esExterior(pieza(s.b)));
    return `<p>${esc(frases.join(" "))} Puede ser la posición o una medida: revísala.${unibles.length ? ` Si son un mismo espacio, únelas: lo que comparten se contará una sola vez. ${unibles.map((s) => `<button class="link cq-enlace" type="button" data-une="${esc(s.a)}" data-y="${esc(s.b)}">Unir ${esc(conArticulo(pieza(s.a).nombre))} y ${esc(conArticulo(pieza(s.b).nombre))}</button>`).join(" ")}` : ""}</p>`;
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
    if (!hueco(pieza(elegida), huecoElegido)) huecoElegido = null;
    if (uniendo !== elegida || huecoElegido) uniendo = null;
    const grupos = conjuntos(piezas), enGrupo = (e) => grupos.find((g) => g.includes(e));
    $("unidas").innerHTML = dibujoUnidas(piezas);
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
        g.innerHTML = '<path/><path class="cq-raya"/><g></g>';
        nodos.set(e.id, g);
      }
      if (capa.children[i] !== g) capa.insertBefore(g, capa.children[i] || null);
      const r = rotulo(e, cam.e), d = contorno(e, e.x, e.y);
      if (!r.cabe) sinSitio.push(e);
      [g.children[0], g.children[1]].forEach((q) => q.setAttribute("d", d));
      g.firstChild.setAttribute("class", "cq-p" + (e.exterior ? " ext" : ""));
      g.setAttribute("class", "cq-pieza" + (e.id === elegida && !huecoElegido ? " sel" : "") + (marcadas.has(e.id) ? " pisa" : "") + (enGrupo(e) ? " unida" : "") + (gesto && gesto.movido && gesto.id === e.id ? " mueve" : ""));
      g.setAttribute("aria-pressed", String(e.id === elegida && !huecoElegido));
      g.setAttribute("aria-label", `${e.nombre}, ${dec(e.largo)} por ${dec(e.ancho)} metros${e.recorte ? (e.recorte.diagonal ? ", con una esquina en diagonal" : ", en forma de L") : ""}${e.armario ? ", con armario" : ""}${enGrupo(e) ? `, unida con ${enGrupo(e).filter((o) => o !== e).map((o) => o.nombre).join(", ")}` : ""}. Muévela con las flechas y gírala con la R`);
      g.lastChild.innerHTML = r.svg;
    });
    pintarHuecos();
    $("guias").innerHTML = (gesto ? gesto.guias : []).map((g) => {
      const a = g.desde - 0.4, b = g.hasta + 0.4;
      return `<path class="cq-guia" d="${g.eje === "x" ? `M${g.pos} ${a}V${b}` : `M${a} ${g.pos}H${b}`}"/>`;
    }).join("");
    $("cotas").innerHTML = cotas(piezas, cam.e);
    $("escala").innerHTML = barraEscala(cam.x + 12 / cam.e, cam.y + (cam.h - 14) / cam.e, cam.e);
    poner($("leyenda"), leyenda(sinSitio));
    $("leyenda").hidden = !sinSitio.length;
    if (!gesto) {                                         // mientras se arrastra, solo el rayado y las cotas
      const varias = piezas.filter((e) => !e.exterior).length > 1;
      poner($("solapes"), avisoSolapes(pisan));
      $("totales").hidden = !varias;
      $("totales").textContent = !varias ? "" : fraseTotales(piezas) || "Junta todas las estancias interiores para ver cuánto mide la casa de punta a punta.";
    }
    ponerAsa();
    const s = elegida && pieza(elegida), h = hueco(s, huecoElegido), campo = $("ancho-hueco");
    $("elegida").textContent = h ? `${h.tipo === "puerta" ? "Puerta" : "Ventana"} · ${s.nombre}` : s ? `${s.n} · ${s.nombre} · ${dec(s.largo)} × ${dec(s.ancho)} m${s.recorte ? " " + forma(s) : ""}`
      : "Arrastra una estancia para moverla. Tócala para girarla o ponerle puertas y ventanas.";
    $("elegida").classList.toggle("cq-una", !!s);
    marcarFila(s && s.id);
    $("botones").hidden = !s || !!h || !!uniendo;
    $("separar").hidden = !s || !enGrupo(s);
    $("unir").hidden = !s || enDiagonal(s);              // con la esquina en diagonal no se une
    $("botones-unir").hidden = !uniendo;
    $("botones-hueco").hidden = !h;
    if (h) {
      $("apertura").hidden = h.tipo !== "puerta";
      if (document.activeElement !== campo) campo.value = dec(h.ancho); // no se toca mientras se escribe
    }
  }

  // Las casillas de la estancia elegida en el dibujo se resaltan en el formulario
  function marcarFila(id) {
    form.querySelectorAll("[data-fila]").forEach((el) => el.classList.toggle("cq-elegida", !!id && el.dataset.id === id));
  }

  // Botón redondo para girar, junto a la esquina de arriba a la derecha de la estancia elegida. Al pulsarlo se queda
  // quieto un momento (asaFija), para poder dar varias vueltas sin perseguirlo
  let asaFija = null;
  function ponerAsa() {
    const e = elegida && !huecoElegido && pieza(elegida), asa = $("asa");
    asa.style.display = e && !(gesto && gesto.movido) ? "" : "none";
    if (!e) return;
    const o = ocupa(e), dentro = (v, max) => Math.min(Math.max(v, 20), max - 20);
    const q = asaFija && asaFija.id === e.id ? asaFija : { x: dentro((e.x + o.w - cam.x) * cam.e + 11, cam.w), y: dentro((e.y - cam.y) * cam.e - 11, cam.h) };
    asa.dataset.x = q.x; asa.dataset.y = q.y;
    asa.setAttribute("transform", `translate(${cam.x + q.x / cam.e} ${cam.y + q.y / cam.e}) scale(${1 / cam.e})`);
  }
  function soltarAsa() { if (asaFija) { clearTimeout(asaFija.reloj); asaFija = null; } }
  $("asa").addEventListener("click", () => {
    const d = $("asa").dataset, id = elegida;
    soltarAsa();
    asaFija = { id, x: Number(d.x), y: Number(d.y), reloj: setTimeout(() => { asaFija = null; pintarEditor(); }, 1500) };
    girarPieza(id);
  });

  // Ayuda: sale sola hasta que se pulsa «Entendido»
  const LEIDA = "euporia_croquis_ayuda";
  function verAyuda(si) { $("ayuda").hidden = !si; $("ver-ayuda").setAttribute("aria-expanded", String(si)); }

  // Lo que la persona mueve o gira: desde aquí se guarda la posición de todas
  const movidas = new Set();
  let medidoColocar = colocado();                         // quien vuelve con su distribución hecha ya se contó
  function confirmarCambio(id, esMovimiento) {
    const por = new Map(piezas.map((e) => [e.id, e]));
    estado.estancias = estado.estancias.map((e) => { const p = por.get(e.id); return p ? Object.assign({}, e, { x: p.x, y: p.y, giro: p.giro }, p.huecos.length || e.huecos ? { huecos: p.huecos } : {},
      p.recorte && e.recorte ? { recorte: Object.assign({}, e.recorte, { esquina: p.recorte.esquina }) } : {}, p.armario && e.armario ? { armario: Object.assign({}, e.armario, { lado: p.armario.lado }) } : {}, p.grupo || e.grupo ? { grupo: p.grupo } : {}) : e; });
    guardar(); verEles();
    const c = contar(estado.estancias);                   // al mover o unir estancias unidas cambia lo que comparten
    if (!propio) ultimo = c;
    verCifras(c);
    reajustar(id); pintarEditor();
    if (esMovimiento && !propio) movidas.add(id);
    if (!medidoColocar && movidas.size >= 2) {
      medidoColocar = true;
      if (window.EuporiaMedir) window.EuporiaMedir("herramienta_completada", { herramienta: "croquis-colocar" });
    }
  }
  function girarPieza(id) {
    const e = pieza(id);
    if (!e || gesto) return;
    const g = conjuntoDe(e), giradas = g.length > 1 ? girarJuntas(g) : [girar(e)];
    g.forEach((o, i) => Object.assign(o, giradas[i]));
    confirmarCambio(id, false);
  }
  // Las estancias unidas a esta, con ella incluida: se mueven y giran juntas
  const conjuntoDe = (e) => conjuntos(piezas).find((g) => g.includes(e)) || [e];
  // Con cuáles se puede unir: del mismo tipo, sin unir ya con ella y que se toquen o casi. Primero, las que se pisan
  function vecinas(e) {
    const g = conjuntoDe(e);
    return piezas.filter((o) => !g.includes(o) && esExterior(o) === esExterior(e) && !enDiagonal(o)).map((o) => ({ o, p: pegar(e, o) })).filter((v) => v.p)
      .sort((a, b) => solapes([e, b.o]).length - solapes([e, a.o]).length || a.o.n - b.o.n).map((v) => v.o);
  }
  function unir(id, con) {
    const a = pieza(id), b = pieza(con), p = a && b && pegar(a, b);
    uniendo = null;
    if (!p || gesto) { pintarEditor(); return; }
    const todas = conjuntoDe(a).concat(conjuntoDe(b)), usados = new Set(estado.estancias.map((e) => e.grupo));
    let n = 1;
    while (usados.has("u" + n)) n++;
    conjuntoDe(a).forEach((o) => { o.x = mm(o.x + p.dx); o.y = mm(o.y + p.dy); });   // si hay un tabique por medio, se cierra
    todas.forEach((o) => { o.grupo = "u" + n; });
    elegida = id; huecoElegido = null;
    confirmarCambio(id, false);
    nodos.get(id).focus({ preventScroll: true });
  }
  function separar(id) {
    delete pieza(id).grupo;
    confirmarCambio(id, false);
    nodos.get(id).focus({ preventScroll: true });
  }
  function elegirConQuien() {
    const l = vecinas(pieza(elegida));
    uniendo = elegida;
    $("con").innerHTML = l.length ? l.map((o) => `<option value="${esc(o.id)}">${o.n} · ${esc(o.nombre)}</option>`).join("") : "<option>Acércala antes a otra</option>";
    $("con").disabled = $("unir-ya").disabled = !l.length;
    pintarEditor();
    (l.length ? $("con") : $("unir-no")).focus({ preventScroll: true });
  }

  function enfocarHueco(e, h) {
    elegida = e.id; huecoElegido = h.id;
    pintarEditor();
    nodosHueco.get(e.id + "/" + h.id).focus({ preventScroll: true });
  }
  function anadirHueco(tipo) {
    const e = pieza(elegida);
    if (!e || gesto) return;
    const h = huecoNuevo(e, piezas, tipo);
    e.huecos = e.huecos.concat(h);
    huecoElegido = h.id;
    confirmarCambio(e.id, false);
    enfocarHueco(e, h);
  }
  function quitarHueco(e, id) {
    e.huecos = e.huecos.filter((h) => h.id !== id);
    huecoElegido = null;
    confirmarCambio(e.id, false);
    nodos.get(e.id).focus({ preventScroll: true });
  }
  // Las cuatro formas de abrir, una detrás de otra
  function cambiarApertura(e, h) {
    const formas = [["inicio", "dentro"], ["fin", "dentro"], ["fin", "fuera"], ["inicio", "fuera"]];
    const i = formas.findIndex((f) => f[0] === h.bisagra && f[1] === h.abre), f = formas[(i + 1) % 4];
    cambiarHueco(e, Object.assign({}, h, { bisagra: f[0], abre: f[1] }));
    confirmarCambio(e.id, false);
  }
  // Con las flechas recorre la pared; al llegar a la esquina, pasa a la siguiente
  function empujarHueco(e, h, dx, dy, paso) {
    const m = huecoEnMuro(e, h), w = muroDe(e, m.lado), d = w.n % 2 ? dy : dx;
    if (!d) return;
    let lado = m.lado, pos = m.pos + d * paso;
    if (d > 0 ? m.pos >= w.b - m.ancho - 1e-6 : m.pos <= w.a + 1e-6) {
      const fin = d > 0 ? w.b : w.a, junto = (a, b) => Math.abs(a - b) < 1e-6; // la otra pared que empieza o acaba en esta esquina
      const s = muros(e).find((q) => q.n % 2 !== w.n % 2 && junto(q.c, fin) && (junto(q.a, w.c) || junto(q.b, w.c)));
      lado = s.lado; pos = junto(s.a, w.c) ? s.a : s.b;
    }
    cambiarHueco(e, ponerEnMuro(e, h, lado, pos));
    confirmarCambio(e.id, false);
  }

  const punto = (ev) => { const c = svg.getBoundingClientRect(); return { x: cam.x + (ev.clientX - c.left) / cam.e, y: cam.y + (ev.clientY - c.top) / cam.e }; };
  // Puerta o ventana bajo el puntero; primero, las de la estancia elegida
  function huecoBajo(ev) {
    const { x, y } = punto(ev);
    for (const e of piezas.slice().sort((a, b) => (b.id === elegida) - (a.id === elegida))) {
      const h = e.huecos.find((q) => { const z = zonaHueco(e, q); return x >= z.x && x <= z.x + z.width && y >= z.y && y <= z.y + z.height; });
      if (h) return { e, h };
    }
    return null;
  }
  // Estancia bajo el puntero. Si hay varias, la más pequeña: así ninguna queda atrapada debajo de otra
  function bajo(ev) {
    const { x, y } = punto(ev);
    return piezas.filter((e) => partes(e).some((p) => x >= e.x + p.x && x <= e.x + p.x + p.w && y >= e.y + p.y && y <= e.y + p.y + p.h))
      .sort((a, b) => a.area - b.area)[0] || null;
  }
  // La estancia del gesto va a (x, y) y, con ella, las que tenga unidas
  function mover(g, x, y) {
    const e = pieza(g.id), dx = x - e.x, dy = y - e.y;
    g.juntas.forEach((id) => { const o = pieza(id); if (o) { o.x = mm(o.x + dx); o.y = mm(o.y + dy); } });
  }
  function soltarGesto(cancelar) {
    const g = gesto;
    if (!g) return;
    gesto = null;
    try { svg.releasePointerCapture(g.puntero); } catch (e) { /* ya estaba suelto */ }
    plano.classList.remove("moviendo");
    const e = g.id && pieza(g.id);
    if (g.h) {
      if (cancelar) cambiarHueco(e, g.h);
      else if (g.movido) { confirmarCambio(g.id, false); return; }
      else { enfocarHueco(e, g.h); return; }
      pintarEditor();
      return;
    }
    if (e && g.movido) {
      if (cancelar) mover(g, g.x, g.y);
      if (e.x !== g.x || e.y !== g.y) { confirmarCambio(g.id, true); return; }
    }
    if (!g.movido && !cancelar) {
      elegida = g.id; huecoElegido = null;
      if (e) nodos.get(g.id).focus({ preventScroll: true });
    }
    pintarEditor();
  }
  svg.addEventListener("pointerdown", (ev) => {
    if (gesto || !ev.isPrimary || ev.button !== 0 || ev.target.closest("[data-asa]")) return;
    soltarAsa();
    const hb = huecoBajo(ev), e = hb ? hb.e : bajo(ev);
    // En una zona vacía, el dedo mueve la página; con ratón o a pantalla completa, desplaza el lienzo
    const desplaza = !e && (ev.pointerType === "mouse" || ampliado);
    gesto = { puntero: ev.pointerId, id: e ? e.id : null, px: ev.clientX, py: ev.clientY, x: e ? e.x : cam.x, y: e ? e.y : cam.y, movido: false, guias: [], desplaza, juntas: e ? conjuntoDe(e).map((o) => o.id) : [], h: hb ? hb.h : null };
    if (e || desplaza) try { svg.setPointerCapture(ev.pointerId); } catch (err) { /* el puntero ya se levantó */ }
  });
  svg.addEventListener("pointermove", (ev) => {
    const g = gesto;
    if (!g || ev.pointerId !== g.puntero) return;
    const dx = ev.clientX - g.px, dy = ev.clientY - g.py;
    if (!g.movido) {
      if (Math.hypot(dx, dy) < ARRASTRE) return;
      g.movido = true;
      if (g.h) enfocarHueco(pieza(g.id), g.h);
      else if (g.id) { elegida = g.id; huecoElegido = null; nodos.get(g.id).focus({ preventScroll: true }); }
      if (g.id || g.desplaza) plano.classList.add("moviendo");
    }
    if (g.h) {
      const e = pieza(g.id), q = punto(ev);
      cambiarHueco(e, moverHueco(e, hueco(e, g.h.id), q.x, q.y));
    } else if (g.id) {
      const e = pieza(g.id);
      const r = encajar(Object.assign({}, e, { x: g.x + dx / cam.e, y: g.y + dy / cam.e }), piezas.filter((o) => !g.juntas.includes(o.id)), { tabique: estado.tabique, umbral: UMBRAL / cam.e });
      mover(g, r.x, r.y); g.guias = r.guias;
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
  svg.addEventListener("touchstart", (ev) => { if (ev.cancelable && !ev.target.closest("[data-asa]") && (ampliado || ev.target.closest(".cq-pieza, .cq-hueco"))) ev.preventDefault(); }, { passive: false });

  svg.addEventListener("focusin", (ev) => {
    const g = ev.target.closest(".cq-pieza, .cq-hueco");
    if (!g || gesto) return;
    elegida = g.dataset.id; huecoElegido = g.dataset.hueco || null;
    if (!cam.auto) reajustar(elegida);
    pintarEditor();
  });
  const FLECHAS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  svg.addEventListener("keydown", (ev) => {
    const g = ev.target.closest(".cq-pieza, .cq-hueco");
    if (!g || gesto || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const e = pieza(g.dataset.id), f = FLECHAS[ev.key], h = hueco(e, g.dataset.hueco);
    if (h) {
      if (f) empujarHueco(e, h, f[0], f[1], ev.shiftKey ? 0.5 : PASO);
      else if ((ev.key === "a" || ev.key === "A") && h.tipo === "puerta") cambiarApertura(e, h);
      else if (ev.key === "Delete" || ev.key === "Backspace") quitarHueco(e, h.id);
      else if (ev.key === "Enter" || ev.key === " ") enfocarHueco(e, h);
      else return;
    } else if (f) {
      const paso = ev.shiftKey ? 0.5 : PASO;
      conjuntoDe(e).forEach((o) => { o.x = mm(o.x + f[0] * paso); o.y = mm(o.y + f[1] * paso); });
      confirmarCambio(e.id, true);
    } else if (ev.key === "r" || ev.key === "R") girarPieza(e.id);
    else if (ev.key === "Enter" || ev.key === " ") { elegida = e.id; huecoElegido = null; pintarEditor(); }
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
    if (si) verAyuda(false);                              // a pantalla completa, todo el sitio para el dibujo; sigue el botón «Ayuda»
    else verAyuda(!store.get(LEIDA));
    soltarAsa();
    medirPlano(); ajustar(); pintarEditor();
    $(si ? "listo" : "ampliar").focus({ preventScroll: true });
  }
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") {
      if (gesto && gesto.movido && gesto.id) soltarGesto(true);
      else if (ampliado) ampliar(false);
    } else if (ev.key === "Tab" && ampliado) {            // el tabulador no sale de la capa
      const l = Array.from(editor.querySelectorAll("button, input, select, .cq-pieza, .cq-hueco")).filter((b) => b.getClientRects().length);
      const i = l.indexOf(document.activeElement), fin = ev.shiftKey ? 0 : l.length - 1;
      if (i === -1 || i === fin) { ev.preventDefault(); l[ev.shiftKey ? l.length - 1 : 0].focus(); }
    }
  });

  editor.addEventListener("click", (ev) => {
    const b = ev.target.closest("button");
    if (!b) return;
    if (!b.hasAttribute("data-girar")) soltarAsa();
    if (b.hasAttribute("data-ver-ayuda")) {
      verAyuda($("ayuda").hidden);
      if (!$("ayuda").hidden) $("ayuda").scrollIntoView({ block: "nearest" });
    } else if (b.hasAttribute("data-entendido")) { store.set(LEIDA, 1); verAyuda(false); $("ver-ayuda").focus({ preventScroll: true }); }
    else if (b.dataset.zoom) acercar(Number(b.dataset.zoom));
    else if (b.hasAttribute("data-ajustar")) { ajustar(); pintarEditor(); }
    else if (b.hasAttribute("data-ampliar")) ampliar(true);
    else if (b.hasAttribute("data-listo")) ampliar(false);
    else if (b.hasAttribute("data-girar")) girarPieza(elegida);
    else if (b.hasAttribute("data-unir")) elegirConQuien();
    else if (b.hasAttribute("data-unir-ya")) unir(elegida, $("con").value);
    else if (b.hasAttribute("data-unir-no")) { uniendo = null; pintarEditor(); $("unir").focus({ preventScroll: true }); }
    else if (b.hasAttribute("data-separar")) separar(elegida);
    else if (b.dataset.une) unir(b.dataset.une, b.dataset.y);
    else if (b.dataset.nuevo) anadirHueco(b.dataset.nuevo);
    else if (b.hasAttribute("data-apertura")) cambiarApertura(pieza(elegida), hueco(pieza(elegida), huecoElegido));
    else if (b.hasAttribute("data-quitar-hueco")) quitarHueco(pieza(elegida), huecoElegido);
    else if (b.hasAttribute("data-medidas")) {
      const f = Array.from(form.querySelectorAll("[data-fila]")).find((el) => el.dataset.id === elegida);
      ampliar(false);
      if (f) { f.scrollIntoView({ block: "center" }); primera(f).focus({ preventScroll: true }); }
    } else if (b.hasAttribute("data-ordenar")) {
      if (!window.confirm("¿Volver a ordenar las estancias? Se pierden la colocación y las uniones que has hecho; las medidas, las puertas y las ventanas se quedan igual.")) return;
      estado.estancias = estado.estancias.map((e) => Object.assign({}, e, { x: null, y: null, grupo: undefined }));
      movidas.clear(); cam.auto = true;
      pintar();
    }
  });
  $("ancho-hueco").addEventListener("input", (ev) => {
    const e = pieza(elegida), h = hueco(e, huecoElegido), n = medida(ev.target.value);
    if (!h || !n) return;
    cambiarHueco(e, Object.assign({}, h, { ancho: n }));
    confirmarCambio(e.id, false);
  });
  $("ancho-hueco").addEventListener("blur", () => setTimeout(pintarEditor, 0)); // vuelve a enseñar la medida que vale

  // Ejemplo: se abre encima de lo que tenga la persona y, al salir, vuelve lo suyo
  function verEjemplo(si) {
    if (si === !!propio) return;
    if (ampliado) ampliar(false);
    if (si) { propio = estado; estado = migrar(JSON.parse(JSON.stringify(EJEMPLO))); } else { estado = propio; propio = null; }
    elegida = huecoElegido = null; cam.auto = true;
    montar(); pintar();
    (si ? $("es-ejemplo") : form).scrollIntoView({ block: "start" });
    (si ? $("salir") : primera(form.querySelector("[data-fila]"))).focus({ preventScroll: true });
  }
  document.addEventListener("click", (ev) => {
    if (ev.target.closest("[data-ejemplo]")) verEjemplo(true);
    else if (ev.target.closest("[data-salir]")) verEjemplo(false);
  });
  $("tabique").addEventListener("change", (ev) => { estado.tabique = Number(ev.target.value); guardar(); });
  const ponerVista = (v) => { estado.vista = v; guardar(); verEles(); verVista(); };
  salida.addEventListener("change", (ev) => { if (ev.target.name === "cq-vista") ponerVista(ev.target.value); });
  $("a-mover").addEventListener("click", () => { ponerVista("colocar"); salida.querySelector('[name="cq-vista"]:checked').focus({ preventScroll: true }); });
  verAyuda(!store.get(LEIDA));
  const alCambiarTamano = () => { if (medirPlano()) { if (cam.auto && !gesto) ajustar(); pintarEditor(); } };
  if (window.ResizeObserver) new ResizeObserver(alCambiarTamano).observe(plano);
  else window.addEventListener("resize", alCambiarTamano);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => pintarEditor()); // los rótulos se miden con la letra ya cargada

  // Eventos de Analytics. Sin consentimiento, EuporiaMedir no hace nada. Se mandan después de «load», cuando la
  // medición ya ha configurado Google: un evento anterior se perdería. Solo el canal, nunca datos de la casa
  function medirCroquis(nombre, canal) {
    if (propio) return;
    const ir = () => { if (window.EuporiaMedir) window.EuporiaMedir(nombre, Object.assign({ herramienta: "croquis" }, canal ? { canal } : {})); };
    if (document.readyState === "complete") setTimeout(ir, 0); else window.addEventListener("load", () => setTimeout(ir, 0), { once: true });
  }

  const titular = (sinNombre) => { const t = String(estado.titulo || "").trim(); return t ? "Croquis: " + t : sinNombre; };
  const PAGINA = location.origin + location.pathname, CORREO = SITE.email || "";
  const texto = (c) => [`*${titular("Croquis de mi casa")}*`,
    c.est.map((e) => `- ${e.nombre}: ${cuenta(e)}`).join("\n"),
    (c.comun ? `Compartido por las estancias unidas (se cuenta una vez): −${m2(c.comun)}\n` : "") + (c.exterior ? `Interior: ${m2(c.interior)}\nExterior: ${m2(c.exterior)}\n` : "") + `*Total medido: ${m2(c.total)}*`,
    colocado() ? fraseTotales(piezas) : "",
    "Es un croquis de medidas, no un plano.",
    `Haz el tuyo gratis, sin registrarte, en Euporia: ${PAGINA}`].filter(Boolean).join("\n\n");

  function hoja(c) {
    const fecha = new Date().toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
    return `<header class="cq-h-cab"><p class="cq-h-marca">Euporia</p><h2>${esc(titular("Croquis de la vivienda por estancias"))}</h2><p>${esc(fecha)} · ${c.est.length} ${c.est.length === 1 ? "estancia" : "estancias"} · ${m2(c.total)} medidos</p></header>
      ${colocado() ? dibujoColocado(piezas) : dibujo(c.est)}
      ${colocado() && fraseTotales(piezas) ? `<p class="cq-totales">${fraseTotales(piezas)}</p>` : ""}
      ${tabla(c)}
      <p class="cq-h-nota">${colocado() ? AVISO_COLOCADO : AVISO}</p>
      <p class="cq-h-nota">Hecho gratis con el croquis de Euporia: ${esc(PAGINA)}${CORREO ? ` · ${esc(CORREO)}` : ""}</p>`;
  }

  /* ---------- Imagen del croquis (PNG) ----------
     Pasa a un lienzo el mismo SVG de la hoja impresa, con la letra de la página y siempre en tono claro. */
  function pintarSvg(ctx, marca, x0, y0, color) {
    const caja = document.createElement("div");
    caja.innerHTML = marca;
    const el = caja.querySelector("svg"), vb = el.getAttribute("viewBox").split(" ").map(Number);
    const ancho = Math.min(parseFloat(el.style.width) || 680, 680), k = ancho / vb[2], letra = parseFloat(el.style.fontSize) || 0;
    const x = x0 + (680 - ancho) / 2, base = new DOMMatrix([k, 0, 0, k, x - vb[0] * k, y0 - vb[1] * k]);
    el.querySelectorAll("path, line, text").forEach((q) => {
      const n = (a) => Number(q.getAttribute(a)) || 0, es = (c) => q.classList.contains(c);
      const t = /translate\(([^ ]+) ([^)]+)\) scale\(([^)]+)\)(?: rotate\(([^)]+)\))?/.exec(q.parentNode.getAttribute("transform") || "");
      const m = t ? base.multiply(new DOMMatrix([+t[3], 0, 0, +t[3], +t[1], +t[2]]).rotate(Number(t[4]) || 0)) : base, cota = !!q.closest(".cq-cota");
      if (q.tagName === "text") {
        const px = (n("font-size") || letra * (es("cq-tm") ? 0.85 : 1)) * Math.hypot(m.a, m.b), pos = m.transformPoint({ x: n("x"), y: n("y") });
        ctx.font = `${es("cq-tn") ? 500 : 400} ${px}px ${color.sans}`;
        ctx.fillStyle = es("cq-tn") ? color.tinta : color.suave;
        ctx.textAlign = q.closest(".cq-metro, .cq-esc") ? "left" : "center";
        ctx.save();
        ctx.translate(pos.x, pos.y); ctx.rotate(Math.atan2(m.b, m.a));
        ctx.fillText(q.textContent, 0, 0);
        ctx.restore();
        return;
      }
      const suelto = new Path2D(q.tagName === "path" ? q.getAttribute("d") : undefined), camino = new Path2D();
      if (q.tagName === "line") { suelto.moveTo(n("x1"), n("y1")); suelto.lineTo(n("x2"), n("y2")); }
      camino.addPath(suelto, m);                          // el trazo se pinta ya en píxeles: no engorda con la escala
      if (es("cq-tapa")) { ctx.fillStyle = color.papel; ctx.fill(camino); return; }
      if ((es("cq-p") || es("cq-r")) && !es("ext")) { ctx.globalAlpha = 0.1; ctx.fillStyle = color.acento; ctx.fill(camino); ctx.globalAlpha = 1; }
      ctx.setLineDash(es("ext") ? [6, 4] : []);
      ctx.lineWidth = es("cq-arco") || cota ? 1 : 1.5;
      ctx.strokeStyle = es("cq-arco") || cota ? color.suave : color.tinta;
      ctx.stroke(camino);
    });
    ctx.setLineDash([]);
    return { alto: vb[3] * k, leyenda: Array.from(caja.querySelectorAll(".cq-leyenda li")).map((l) => l.textContent) };
  }
  async function crearImagen(c) {
    const v = getComputedStyle(document.documentElement), tok = (t) => v.getPropertyValue(t).trim();
    const color = { papel: tok("--paper"), tinta: tok("--ink"), suave: tok("--ink-soft"), acento: tok("--slate"), sans: tok("--sans") }, serif = tok("--serif");
    if (document.fonts) await Promise.all([`400 20px ${color.sans}`, `500 20px ${color.sans}`, `500 20px ${serif}`].map((f) => document.fonts.load(f).catch(() => null)));
    const marca = colocado() ? dibujoColocado(piezas, 800) : dibujo(c.est), W = 720, M = 20;
    const lienzo = document.createElement("canvas"), ctx = lienzo.getContext("2d");
    // Se recorre dos veces: la primera solo para saber cuánto mide de alto
    const componer = () => {
      const linea = (t, px, y, o) => { ctx.font = `${o.peso || 400} ${px}px ${o.letra || color.sans}`; ctx.fillStyle = o.color || color.suave; ctx.textAlign = "left"; ctx.fillText(t, o.x || M, y, W - M - (o.x || M)); };
      ctx.font = `500 22px ${serif}`; ctx.fillStyle = color.acento; ctx.textAlign = "left"; ctx.fillText("Euporia", M, 36);
      ctx.font = `400 15px ${color.sans}`; ctx.fillStyle = color.suave; ctx.textAlign = "right"; ctx.fillText(new URL(PAGINA).host, W - M, 36);
      ctx.fillStyle = color.acento; ctx.fillRect(M, 50, W - M * 2, 2);
      ctx.save(); ctx.translate(0, 42);
      linea(titular("Croquis de mi casa"), 34, 50, { peso: 500, letra: serif, color: color.tinta });
      linea(`${c.est.length} ${c.est.length === 1 ? "estancia" : "estancias"} · ${m2(c.total)} medidos${c.exterior ? ` (${m2(c.exterior)} de exterior)` : ""}`, 17, 78, {});
      const d = pintarSvg(ctx, marca, M, 104, color);
      let x = M, y = 104 + d.alto + 26;
      d.leyenda.forEach((t) => {
        ctx.font = `400 15px ${color.sans}`;
        const w = ctx.measureText(t).width;
        if (x > M && x + w > W - M) { x = M; y += 23; }
        linea(t, 15, y, { x, color: color.tinta });
        x += w + 22;
      });
      if (d.leyenda.length) y += 32;
      const total = colocado() && fraseTotales(piezas);
      if (total) { linea(total, 15, y, { color: color.tinta }); y += 30; }
      linea(colocado() ? "Distribución aproximada. Es un croquis de medidas, no un plano." : "Estancias a la misma escala, no en su sitio. Es un croquis de medidas, no un plano.", 14, y, {});
      ctx.restore();
      y += 42;
      ctx.fillStyle = color.acento; ctx.fillRect(M, y + 10, W - M * 2, 1);
      linea(`Haz el tuyo gratis y sin registrarte en ${new URL(PAGINA).host}`, 15, y + 36, { peso: 500, color: color.tinta });
      if (CORREO) linea(CORREO, 14, y + 58, {});
      return y + (CORREO ? 80 : 58);
    };
    lienzo.width = lienzo.height = 1;
    const H = Math.ceil(componer()), f = Math.min(2, Math.sqrt(14e6 / (W * H)));   // algunos móviles no admiten lienzos mayores
    lienzo.width = Math.round(W * f); lienzo.height = Math.round(H * f);
    ctx.scale(f, f);
    ctx.fillStyle = color.papel; ctx.fillRect(0, 0, W, H);
    componer();
    return new Promise((si, no) => lienzo.toBlob((b) => (b ? si(b) : no(new Error("sin imagen"))), "image/png"));
  }

  // Ventana con la imagen ya hecha: se ve antes de enviarla y el menú de compartir se abre justo al pulsar
  const ventana = document.createElement("dialog");
  ventana.className = "cq-imagen";
  ventana.setAttribute("aria-labelledby", "cq-imagen-t");
  ventana.innerHTML = `<h2 id="cq-imagen-t">Enviar el croquis</h2><img alt="Croquis de tu casa, con el dibujo y las medidas de cada estancia">
    <p data-como></p><div class="btn-row"><button class="btn" type="button" data-enviar>Compartir</button><a class="btn" data-bajar download="croquis-de-mi-casa.png">Guardar imagen</a><button class="btn ghost" type="button" data-cerrar>Cerrar</button></div>
    <ul class="cq-mas"><li><button class="link cq-enlace" type="button" data-compartir>Enviar solo las medidas por WhatsApp</button></li>
    <li><button class="link cq-enlace" type="button" data-enlace>Abrirlo en otro dispositivo</button></li></ul>`;
  document.body.appendChild(ventana);
  const enV = (q) => ventana.querySelector(q);
  let archivo = null, creando = false;
  async function verImagen() {
    if (creando || !ultimo) return;
    creando = true;
    try {
      archivo = new File([await crearImagen(ultimo)], "croquis-de-mi-casa.png", { type: "image/png" });
      const url = URL.createObjectURL(archivo);
      let puede = false;
      try { puede = !!(navigator.share && navigator.canShare && navigator.canShare({ files: [archivo], text: texto(ultimo) })); } catch (e) { /* no deja compartir archivos */ }
      enV("img").src = url;
      enV("[data-bajar]").href = url;
      enV("[data-bajar]").classList.toggle("ghost", puede);
      enV("[data-enviar]").hidden = !puede;
      enV("[data-como]").textContent = (puede ? "Pulsa «Compartir» y elige WhatsApp o la aplicación que quieras: va la imagen con las medidas." : "Guarda la imagen y adjúntala en WhatsApp o en un correo.")
        + " Se crea en tu dispositivo y no se envía si no lo haces tú.";
      ventana.showModal();
    } catch (e) {
      window.alert("No se ha podido crear la imagen en este navegador. Puedes usar «Guardar en PDF o imprimir».");
    } finally { creando = false; }
  }
  ventana.addEventListener("close", () => { URL.revokeObjectURL(enV("img").src); enV("img").removeAttribute("src"); archivo = null; });
  ventana.addEventListener("click", (ev) => {
    if (ev.target === ventana || ev.target.closest("[data-cerrar]")) ventana.close();
    else if (ev.target.closest("[data-bajar]")) medirCroquis("croquis_enviado", "imagen_guardada");
    else if (ev.target.closest("[data-compartir]")) { medirCroquis("croquis_enviado", "whatsapp"); ventana.close(); window.open("https://wa.me/?text=" + encodeURIComponent(texto(ultimo)), "_blank", "noopener"); }
    else if (ev.target.closest("[data-enlace]")) { ventana.close(); verEnlace(); }
    else if (ev.target.closest("[data-enviar]") && archivo) {
      navigator.share({ files: [archivo], text: texto(ultimo) }).then(() => medirCroquis("croquis_enviado", "imagen"), (e) => {
        if (e && e.name !== "AbortError") enV("[data-como]").textContent = "No se ha podido abrir el menú de compartir. Guarda la imagen y adjúntala en WhatsApp.";
      });
    }
  });

  /* ---------- Enlace para abrirlo en otro dispositivo ---------- */
  const ventanaEnlace = document.createElement("dialog"), enE = (q) => ventanaEnlace.querySelector(q);
  ventanaEnlace.className = "cq-imagen";
  ventanaEnlace.setAttribute("aria-labelledby", "cq-enlace-t");
  ventanaEnlace.innerHTML = `<h2 id="cq-enlace-t">Abrir en otro dispositivo</h2>
    <p>Este enlace lleva dentro el croquis, tal como está ahora. Envíatelo por WhatsApp o por correo y ábrelo en el otro dispositivo.</p>
    <p>Quien tenga el enlace puede ver el croquis y sus medidas. Si después cambias algo, crea otro: el anterior no se actualiza.</p>
    <label class="campo"><span>Enlace</span><input type="text" readonly data-url></label>
    <p data-como role="status"></p>
    <div class="btn-row"><button class="btn" type="button" data-enviar>Compartir enlace</button><button class="btn" type="button" data-copiar>Copiar enlace</button><button class="btn ghost" type="button" data-cerrar>Cerrar</button></div>`;
  document.body.appendChild(ventanaEnlace);
  function verEnlace() {
    enE("[data-url]").value = location.origin + location.pathname + "#c=" + aEnlace(estado);
    enE("[data-como]").textContent = "";
    enE("[data-enviar]").hidden = !navigator.share;
    enE("[data-copiar]").classList.toggle("ghost", !!navigator.share);
    ventanaEnlace.showModal();
  }
  ventanaEnlace.addEventListener("close", () => { enE("[data-url]").value = ""; });
  ventanaEnlace.addEventListener("click", async (ev) => {
    const url = enE("[data-url]"), di = (t) => { enE("[data-como]").textContent = t; };
    if (ev.target === ventanaEnlace || ev.target.closest("[data-cerrar]")) ventanaEnlace.close();
    else if (ev.target === url) url.select();
    else if (ev.target.closest("[data-enviar]")) {
      navigator.share({ title: titular("Croquis de mi casa"), url: url.value }).then(() => medirCroquis("croquis_enviado", "enlace"), (e) => { if (e && e.name !== "AbortError") di("No se ha podido abrir el menú de compartir. Copia el enlace y pégalo en un mensaje."); });
    } else if (ev.target.closest("[data-copiar]")) {
      try { await navigator.clipboard.writeText(url.value); di("Enlace copiado. Pégalo en un mensaje."); medirCroquis("croquis_enviado", "enlace"); } catch (e) { url.focus(); url.select(); di("No se ha podido copiar solo. El enlace está seleccionado: cópialo tú."); }
    }
  });
  /* ---------- «¿Algo no encaja con tu casa?»: problemas y formas que faltan, para mejorar la herramienta ---------- */
  const CASOS = ["Varias plantas", "Parcela o jardín", "Piscina", "Paredes curvas u otras formas", "Algo no funciona", "Otra cosa"];
  const ventanaProblema = document.createElement("dialog"), enP = (q) => ventanaProblema.querySelector(q);
  ventanaProblema.className = "cq-imagen cq-problema";
  ventanaProblema.setAttribute("aria-labelledby", "cq-problema-t");
  ventanaProblema.innerHTML = `<h2 id="cq-problema-t">¿Algo no encaja con tu casa?</h2><form novalidate>
    <fieldset><legend>¿Qué te falta o qué falla?</legend><div class="cq-casos">${CASOS.map((c) => `<label class="eleccion"><input type="checkbox" name="caso" value="${c}"> <span>${c}</span></label>`).join("")}</div></fieldset>
    <label class="campo"><span>Cuéntanoslo <small>(sin nombres ni direcciones)</small></span><textarea name="mensaje" maxlength="1900"></textarea></label>
    <label class="campo"><span>Correo o teléfono <small>(opcional, por si necesitamos preguntarte)</small></span><input type="text" name="contacto" maxlength="200" autocomplete="email"></label>
    <label class="eleccion" data-adjuntar><input type="checkbox" name="croquis"> <span>Adjuntar mi croquis <small>Veremos sus medidas, su título y los nombres de las estancias.</small></span></label>
    <label class="check" data-permiso hidden><input type="checkbox" name="acepta_privacidad"> <span>Acepto que uséis estos datos para entender el problema y, si os dejo mi contacto, para preguntarme. <a class="link" href="${(SITE.base || "")}/aviso-legal/" target="_blank" rel="noopener">Privacidad</a></span></label>
    <div class="hp" aria-hidden="true"><label>Web <input type="text" name="web" tabindex="-1" autocomplete="off"></label></div>
    <p class="estado-envio" role="status" aria-live="polite"></p>
    <div class="btn-row"><button class="btn" type="submit">Enviar</button><button class="btn ghost" type="button" data-cerrar>Cerrar</button></div></form>`;
  document.body.appendChild(ventanaProblema);
  const formP = enP("form"), diceP = enP(".estado-envio");
  // El permiso solo hace falta si se deja un contacto o se adjunta el croquis
  const pidePermiso = () => { const si = !!formP.contacto.value.trim() || formP.croquis.checked; enP("[data-permiso]").hidden = !si; return si; };
  formP.addEventListener("input", pidePermiso);
  function verProblema() {
    const hay = !propio && conDatos(estado);
    enP("[data-adjuntar]").hidden = !hay;
    if (!hay) formP.croquis.checked = false;
    pidePermiso();
    diceP.textContent = "";
    ventanaProblema.showModal();
  }
  ventanaProblema.addEventListener("click", (ev) => { if (ev.target === ventanaProblema || ev.target.closest("[data-cerrar]")) ventanaProblema.close(); });
  formP.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    const boton = enP("[type=submit]"), casos = Array.from(formP.querySelectorAll('[name="caso"]:checked')).map((c) => c.value);
    const mensaje = formP.mensaje.value.trim(), permiso = pidePermiso();
    if (formP.web.value || boton.disabled) return;                       // trampa para bots
    if (!casos.length && !mensaje) { diceP.textContent = "Marca al menos una opción o cuéntanos qué pasa."; formP.mensaje.focus(); return; }
    if (permiso && !formP.acepta_privacidad.checked) { diceP.textContent = "Para enviar tu contacto o tu croquis, marca que lo aceptas."; formP.acepta_privacidad.focus(); return; }
    const pagina = location.origin + location.pathname;
    boton.disabled = true; boton.textContent = "Enviando…";
    const r = await window.EuporiaComun.enviar({ tipo: "croquis_problema", caso: casos.join(", "), mensaje, contacto: formP.contacto.value.trim(),
      croquis: formP.croquis.checked ? pagina + "#c=" + aEnlace(estado) : "", acepta_privacidad: permiso ? "sí" : "", pagina });
    boton.disabled = false; boton.textContent = "Enviar";
    if (r !== "ok") { window.EuporiaComun.avisoNoEnviado(diceP, r); return; }
    medirCroquis("croquis_problema");
    formP.reset(); pidePermiso();
    diceP.textContent = "Recibido, gracias. Nos ayuda a mejorar la herramienta.";
  });
  const avisos = document.querySelector("[data-avisos]");
  if (avisos) { avisos.hidden = false; avisos.querySelector("[data-problema]").addEventListener("click", verProblema); }

  // Identificador fijo para cada enlace: abrirlo dos veces no hace dos copias
  const idEnlace = (t) => { let a = 5381, b = 52711; for (const l of t) { const n = l.charCodeAt(0); a = (a * 33 ^ n) >>> 0; b = (b * 31 + n) >>> 0; } return "l" + a.toString(36) + b.toString(36); };
  function recibir() {
    const m = /^#c=(.*)$/.exec(location.hash);
    if (!m) return;
    history.replaceState(history.state, "", location.pathname + location.search);   // lo primero: que las medidas no queden en la dirección
    [ventana, ventanaEnlace, ventanaProblema].forEach((v) => { if (v.open) v.close(); });
    if (ampliado) ampliar(false);
    if (propio) { estado = propio; propio = null; }
    const c = deEnlace(m[1]);
    if (c) medirCroquis("croquis_enlace_abierto");
    if (!c) { cambiar(estado, "Este enlace está incompleto o no es de un croquis. Pide que te lo envíen otra vez."); return; }
    const id = idEnlace(m[1]), lista = [store.get(CLAVE)].concat(store.get(OTROS) || []).filter((o) => o && o.id);
    const igual = lista.find((o) => aEnlace(o) === m[1]), abierto = lista.find((o) => o.id === id);
    if (igual || abierto) { cambiar(igual || abierto, igual ? "Este croquis ya lo tienes en este dispositivo. Aquí está." : "Este enlace ya lo habías abierto. Aquí está el croquis, con los cambios que has hecho."); return; }
    const queda = conDatos(estado);
    cambiar(Object.assign(c, { id }), "Has abierto el croquis del enlace. Es una copia: si la cambias, la original sigue igual." + (queda ? ` «${nombreDe(estado)}» está en «Otros croquis guardados».` : ""));
  }

  estado.vista = colocado() ? "colocar" : "estancias";    // quien ya ha colocado algo vuelve a su distribución
  montar();
  // Sin medidas, el ejemplo se ve desde el principio: junto al formulario en pantallas anchas y encima en el móvil (estilos.css)
  $("muestra").innerHTML = muestra();
  if (!estado.estancias.some(visible)) form.insertAdjacentHTML("beforebegin", `<div class="cq-muestra-movil">${muestra()}</div>`);
  // Al pasar de L a diagonal, lo que queda se escribe si no estaba (sale del total y de lo que falta); al volver, lo
  // que falta se vacía: se calcula solo y no se queda una medida vieja que no cuadre
  function cambiarForma(el, diag) {
    if (el.classList.contains("cq-es-diag") === diag) return;
    const par = Number(el.dataset.par), l = leerLados(el);
    casillas(el).forEach((c, n) => {
      const rol = ROLES[par][n], [T, F, Q] = l[n % 2].map(medida);
      if (diag && rol === 2 && !Q && T > F && F) c.value = dec(T - F);
      if (!diag && rol === 1) c.value = "";
    });
  }
  form.addEventListener("input", (ev) => {
    if (ev.target.name === "ele") alternarEle(ev.target.closest("[data-fila]"));
    if (ev.target.closest("[data-recorte] .cq-formas")) cambiarForma(ev.target.closest("[data-fila]"), Number(ev.target.value) > 3);
    pintar();
  });
  // La pared que se está escribiendo se resalta en el dibujo de las letras
  ["focusin", "focusout"].forEach((n) => form.addEventListener(n, (ev) => {
    if (!ev.target.dataset.lado) return;
    const p = ev.target.closest("[data-fila]").querySelector(`[data-pared="${ev.target.dataset.lado}"]`);
    if (p) p.classList.toggle("cq-toca", n === "focusin");
  }));
  form.addEventListener("submit", (e) => { e.preventDefault(); pintar();
    // Una L empezada que no se puede dibujar como L: se lleva a la persona a la casilla que falta
    const coja = Array.from(form.querySelectorAll(".cq-es-ele")).find((el) => casillas(el).some((q) => medida(q.value)) && !recorteDe(estado.estancias.find((q) => q.id === el.dataset.id)));
    if (coja) {
      const campo = coja.querySelector(".cq-pide") || primera(coja);
      campo.scrollIntoView({ block: "center" }); campo.focus({ preventScroll: true });
      return;
    }
    salida.focus(); salida.scrollIntoView({ behavior: "smooth", block: "start" }); });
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
      if (propio) { verEjemplo(false); return; }
      if (!window.confirm("¿Borrar este croquis de este dispositivo? No se puede recuperar.")) return;
      const a = store.get(CLAVE), hay = archivar(null, store.get(OTROS), estado);
      if (!a || !a.id || a.id === estado.id) store.del(CLAVE);   // si otra pestaña ha abierto otro, ese se queda
      if (hay) store.set(OTROS, hay);
      cambiar(null, "Croquis borrado.");
    } else if (e.target.closest("[data-otro]")) {
      cambiar(null, `«${nombreDe(estado)}» está en «Otros croquis guardados». Aquí empieza uno nuevo.`);
    } else if (e.target.closest("[data-abrir]")) {
      const id = e.target.closest("[data-abrir]").dataset.abrir;
      const c = [store.get(CLAVE)].concat(store.get(OTROS) || []).find((o) => o && o.id === id);
      if (c) cambiar(c, `Has abierto «${nombreDe(c)}».`); else verOtros();
    }
  });
  window.addEventListener("storage", (ev) => { if (ev.key === OTROS) verOtros(); });   // cambios desde otra pestaña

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
    if (eu) eu.closest("[data-plano-escala]").hidden = !SITE.whatsapp;
    acciones.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b || !ultimo) return;
      const t = texto(ultimo);
      if (b.hasAttribute("data-imprimir")) { medirCroquis("croquis_enviado", "pdf"); preparar(); window.print(); }
      if (b.hasAttribute("data-imagen")) verImagen();
      if (b.hasAttribute("data-euporia") && SITE.whatsapp) {
        medirCroquis("plano_escala_pedido");
        window.open(`https://wa.me/${SITE.whatsapp}?text=` + encodeURIComponent("Hola, he hecho el croquis de mi casa con la herramienta de Euporia y necesito un plano a escala:\n\n" + t), "_blank", "noopener");
      }
    });
  }
  pintar();
  recibir();
  // Un enlace pegado con la página ya abierta. «popstate» llega antes que «hashchange» y antes de que lo mire la medición
  ["popstate", "hashchange"].forEach((n) => window.addEventListener(n, recibir));
})();
// FIN DE ARCHIVO · croquis.js
