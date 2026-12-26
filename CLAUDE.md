# CLAUDE.md · Euporia (euporia.es)

> Este archivo manda sobre el `CLAUDE.md` de la carpeta superior (`mequedocontuhipoteca.com/`), que describe el prototipo
> antiguo («un solo archivo HTML», nombre provisional, sin datos reales). Donde se contradigan, vale este.
> Antes de cambiar nada, **lee `LEEME.md`**: tiene la estructura, cada calculadora y cómo se publica.

## 1. Qué es

Portal estático en Valencia con **dos partes que no se mezclan**:

- **Familias:** acompañamiento inmobiliario (no puedo pagar la hipoteca, herencia, separación, cambiar de casa,
  hipoteca inversa, nuda propiedad). Por defecto defendemos a la familia.
- **Off-market:** venta discreta para propietarios y compradores (vender sin publicar, ficha ciega, calculadoras de compra).

Titular: PROA Y POPA EUROPEA S.L. Responsable: Ramón J. Giménez. Él no es programador: explícale los cambios en pocas palabras y sin tecnicismos.

## 2. Cómo está hecha y cómo se publica

- `build.py` genera la web desde `contenido/` (una página por archivo, con bloque de datos) y `estaticos/` (CSS y JS sin frameworks).
  Toda la configuración está arriba, en `SITIO`. Python 3.8+, sin dependencias.
- **Cloudflare Pages publica la rama `main`** en euporia.es: subir a `main` es publicar. Cada cambio a producción, solo con el visto bueno de Ramón.
- **No toques ni subas `docs/`.** Para probar, genera en una carpeta temporal (copia `build.py`, `contenido/` y `estaticos/` y ejecuta
  `CF_PAGES=1 python3 build.py` allí).
- La compilación falla si queda un marcador (`[CONFIRMAR]`, `[PENDIENTE]`…) en una página pública.
- Formularios: patrón `form[data-form]` de `estaticos/app.js` → `euporia-apps-script.gs` (Google Sheets). Si añades un tipo o una pestaña,
  avisa a Ramón de que tiene que pegar el script nuevo, ejecutar `configurar` y publicar una nueva versión.

**Página nueva:** archivo en `contenido/` con `ruta`, `titulo` (≤50 caracteres: con « · Euporia» queda en 60 y Google no lo corta), `descripcion` (≤160), `padre`, `miga` y `actualizado:`.
Si es una herramienta: `aplicacion: si` y `js:` con el nombre del script (eso además impide que se cargue Clarity).
Explicación indexable en `<details class="mas-info">` y preguntas frecuentes en `<div class="faq">…</div><!-- /faq -->` (salen en el Schema).
Enlázala desde el pie (`pie()` en `build.py`) o desde las páginas relacionadas, y añádela a la tabla de `LEEME.md`.

**Antes de entregar:** un solo H1 por página, títulos y descripciones únicos, sin enlaces rotos, sin errores de JavaScript
y sin desbordes a 375 px de ancho. Commits pequeños y revisables; no reestructures sin que se pida.

## 3. Calculadoras

Todas hacen las cuentas en el navegador. Estilos con las clases `.calc*` de `estaticos/estilos.css` y los tokens de color de `:root`
(funcionan en tono claro y oscuro). **Si cambias un supuesto o un umbral, actualiza el texto y las FAQ de su página**: salen en el Schema.

| Página | Archivo de contenido | Script | Notas |
|---|---|---|---|
| `/familias/hipoteca/diagnostico/` | `familias-hipoteca-diagnostico.html` | `diagnostico.js` + `.css` | Diagnóstico de hipoteca y cartas al banco |
| `/familias/vivienda-heredada/` | `familias-vivienda-heredada.html` | `herencia.js` | Cuatro caminos para herederos; no calcula impuestos |
| `/familias/hipoteca-inversa/` y `/familias/nuda-propiedad/` | `familias-hipoteca-inversa.html`, `familias-nuda-propiedad.html` | `mayores.js` | Supuestos en `MODELO`, con fuente |
| `/off-market/cuanta-hipoteca-puedo-pedir/` | `off-market-hipoteca.html` | `hipoteca.js` | Contacto a intermediario con consentimiento |
| `/valorar-visita/` | `valorar-visita.html` | `visita.js` | Para compradores, durante la visita; ajuste máx. ±15 % |
| `/valorar-mi-casa/` | `valorar-mi-casa.html` | `conceptual.js` | Para propietarios: valor sin metros (ver abajo) |
| `/documentos/planos-de-la-vivienda/croquis/` | `documentos-planos-croquis.html` | `croquis.js` | Croquis de medidas por estancias (rectangulares, en L o con una esquina en diagonal, con armarios que tapan una pared), que se pueden mover, girar, unir y colocar en su sitio con puertas y ventanas (distribución aproximada, con las medidas totales de punta a punta) y compartir como imagen; se pueden guardar varios en el navegador y pasar a otro dispositivo con un enlace que lleva el croquis dentro (tras `#`, sin servidor); no es un plano y lo dice. Casos de prueba en la cabecera |
| `/documentos/valor-de-referencia/calculadora/` | `documentos-valor-de-referencia-calculadora.html` | `valor-referencia.js` | ITP sobre el mayor entre precio y valor de referencia; tipos de la Comunidad Valenciana en `TIPO_CV` |
| `/documentos/para-vender/impuestos/` | `documentos-para-vender-impuestos.html` | `impuestos-venta.js` | Plusvalía municipal (dos métodos) e IRPF de la venta, y «Cómo ahorrar gastos» (`medidas()`: cada medida con su ahorro, sin inventar cifras: se rehacen las cuentas con el cambio); datos que caducan en `DATOS`, se revisan cada enero (LEEME, «Revisión anual de datos fiscales») |
| `/documentos/para-vender/` | `documentos-para-vender.html` | `documentos-venta.js` | Documentos para vender según el caso; cada dato con su fuente en la página |
| `/vender-sin-publicar/preparar-ficha/` | `vender-preparar-ficha.html` | `ficha.js` | Ficha ciega off-market, cinco niveles |
| `/herramientas/dejar-de-buscar/` | `herramientas-dejar-de-buscar.html` | `dejar-de-buscar.js` | Precio máximo sobre la tasación; también es el paso 4 de la ficha de demanda |

**Valorador conceptual (`conceptual.js`):** ocho dimensiones (luz y aire, calma, la vida que cabe, distribución, barrio y servicios, vida de barrio,
cuerpo de la casa, carácter) con preguntas cerradas → perfil 0–100, argumentos de venta y frenos. El valor en euros **solo** parte de una
cifra que pone el propietario (casas parecidas, valor de referencia del Catastro, tasación o precio que piensa pedir); ajuste máx. ±15 %,
supuestos en `VALOR` y casos de prueba en la cabecera del archivo. No envía nada; los datos de la solicitud (referencia catastral o dirección)
solo van al mensaje de WhatsApp y no se guardan. Es complementario de la calculadora de visitas: no las dupliques y mantenlas enlazadas.

## 4. Reglas de contenido que no se rompen

- **«Valencia», en castellano y sin acento** (nunca «València»), también en la portada: lo decidió Ramón.
- **Sin urgencia artificial** (cuentas atrás, «últimas plazas», colores de alarma) y **sin promesas** («garantizado», «sin riesgo», «100 %», «te salvamos»).
- **No prometer que algo es gratis** («gratis», «sin coste») salvo que Ramón lo decida expresamente. Decidido: el croquis de la vivienda se presenta como gratis y sin registro (9-12-2026).
- **Nada inventado:** ni casos, ni cifras, ni testimonios, ni teléfonos o direcciones de organismos. **Nunca precios por zona ni €/m² inventados.**
- Datos que caducan (euríbor, requisitos legales y fiscales, plazos): con fecha y fuente oficial. Si no hay un valor verificado, pregunta.
- **No es asesoramiento jurídico, fiscal ni financiero:** ante ejecución, herencia, fiscalidad o segunda oportunidad, remitir a abogado o asesor.
- **No mencionar a Huspy.** La web no capta inversores en la parte de familias ni deriva operaciones a terceros sin decirlo.
- Si una operación cobra de alguien, se dice por escrito quién paga a quién (`SITIO["honorarios"]`, `acuerdo_inversa`, `acuerdo_nuda`).
- Español claro y cercano, sin culpabilizar; un tecnicismo se explica en la misma frase.

## 5. Datos personales y medición

- Google Analytics y Clarity solo con consentimiento (`estaticos/medicion.js`). **Nunca datos personales en eventos de Analytics.**
  Clarity no se carga en las páginas con `js:` (calculadoras).
- Si una página envía datos, di en ella exactamente qué se envía y pide consentimiento cuando sean personales.
  Nunca DNI ni números de cuenta.
- Sin remarketing en la parte de familias.

## 6. Si no está claro

Si una tarea toca negocio, textos legales, cifras sin verificar o cómo se cobra, pregunta a Ramón antes de suponer.
