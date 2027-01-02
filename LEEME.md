# Euporia · web

Portal estático de varias páginas: acompañamiento a familias y propiedades off-market (Valencia).

## Estructura

```
build.py               Generador: plantilla común, SEO, sitemap, robots. Toda la configuración está arriba (SITIO)
contenido/             Una página por archivo (bloque de datos entre --- y cuerpo HTML)
estaticos/             estilos.css, app.js, favicon.svg, og-euporia.png y fuentes/ (tipografías alojadas aquí, no en Google)
docs/                  Copia antigua de GitHub Pages, en noindex. No se regenera ni se sube: Cloudflare genera la web al publicar
euporia-apps-script.gs Backend de formularios y fichas (Google Apps Script → Google Sheets)
```

## Páginas

| Dirección | Archivo |
|---|---|
| `/` | `contenido/inicio.html` |
| `/familias/` | `contenido/familias.html` |
| `/familias/hipoteca/` y ocho páginas más (entre ellas `evitar-la-subasta/`) | `contenido/familias-hipoteca*.html` |
| `/familias/vivienda-heredada/` | `contenido/familias-vivienda-heredada.html` |
| `/familias/vivienda-heredada/herederos-sin-acuerdo/` | `contenido/familias-herederos-sin-acuerdo.html` (nueve casos desplegables con ramas de preguntas, usa `estaticos/herederos.js` y `.css`) |
| `/familias/vivienda-heredada/casa-a-nombre-de-un-fallecido/` | `contenido/familias-casa-a-nombre-de-un-fallecido.html` (herencia sin hacer: recargos, prescripción, pasos y gastos) |
| `/familias/si-fallece-tu-pareja/` | `contenido/familias-fallece-pareja.html` |
| `/familias/vivienda-en-una-separacion/` | `contenido/familias-vivienda-en-una-separacion.html` |
| `/familias/cambiar-de-casa/` | `contenido/familias-cambiar-de-casa.html` |
| `/familias/vender-y-comprar-a-la-vez/` | `contenido/familias-vender-y-comprar-a-la-vez.html` |
| `/familias/hipoteca-inversa/` | `contenido/familias-hipoteca-inversa.html` (guía y calculadora, usa `estaticos/mayores.js`) |
| `/familias/nuda-propiedad/` | `contenido/familias-nuda-propiedad.html` (guía y calculadora, usa `estaticos/mayores.js`) |
| `/off-market/` | `contenido/off-market.html` |
| `/vender-sin-publicar/` | `contenido/vender-sin-publicar.html` |
| `/vender-sin-publicar/preparar-ficha/` | `contenido/vender-preparar-ficha.html` (asistente, usa `estaticos/ficha.js`) |
| `/vender-sin-publicar/inmueble-con-leasing/` | `contenido/vender-inmueble-con-leasing.html` |
| `/documentos/planos-de-la-vivienda/croquis/` | `contenido/documentos-planos-croquis.html` (croquis por estancias, rectangulares o en L (con una letra y una casilla por lado), que se pueden arrastrar, girar y encajar, con puertas y ventanas, para ver la distribución aproximada y cuánto mide la casa de punta a punta; sin medidas enseña un ejemplo inventado, `EJEMPLO`; el croquis se imprime o se comparte como imagen, creada en el navegador; usa `estaticos/croquis.js`; se pueden guardar varios croquis con nombre; todo se guarda solo en el navegador, el abierto en la clave `euporia_croquis` y los demás en `euporia_croquis_otros`; para abrirlo en otro dispositivo se crea un enlace con el croquis dentro, tras `#c=`; no envía nada, salvo que la persona cuente un problema en «¿Algo no encaja con tu casa?»: hoja «Problemas», con su croquis solo si lo marca) |
| `/documentos/valor-de-referencia/calculadora/` | `contenido/documentos-valor-de-referencia-calculadora.html` (ITP sobre el precio o el valor de referencia; base mínima en herencias y donaciones; usa `estaticos/valor-referencia.js`; no guarda ni envía nada) |
| `/documentos/para-vender/impuestos/` | `contenido/documentos-para-vender-impuestos.html` (plusvalía municipal por los dos métodos e IRPF de la venta, con exenciones de mayores de 65 y reinversión, y «Cómo ahorrar gastos»: las medidas que sirven en cada caso con su ahorro calculado; usa `estaticos/impuestos-venta.js`; no guarda ni envía nada; datos que caducan en `DATOS`) |
| `/documentos/para-vender/` | `contenido/documentos-para-vender.html` (lista de documentos para vender según el caso, usa `estaticos/documentos-venta.js`; no envía nada, «Pedir ayuda» rellena el formulario de documentos con lo que falta) |
| `/valorar-mi-casa/` | `contenido/valorar-mi-casa.html` (valorador conceptual para propietarios, usa `estaticos/conceptual.js`) |
| `/valorar-visita/` | `contenido/valorar-visita.html` (calculadora para compradores, usa `estaticos/visita.js`) |
| `/se-busca/` | `contenido/se-busca.html` (tablón de demandas verificadas, usa `estaticos/demandas.js`) |
| `/se-busca/ficha/?d=D-001` | `contenido/se-busca-ficha.html` (ficha pública de una demanda y formulario del propietario; noindex) |
| `/se-busca/nueva/?c=D-001-CLAVE` | `contenido/se-busca-nueva.html` (formulario de 5 pasos del demandante, usa `estaticos/demanda-form.js`; noindex) |
| `/herramientas/dejar-de-buscar/` | `contenido/herramientas-dejar-de-buscar.html` (calculadora, usa `estaticos/dejar-de-buscar.js`) |
| `/documentos/` y sus cuatro guías | `contenido/documentos*.html` (nota simple, valor de referencia, certificado energético, planos; formulario `{{form_documento:clave}}` → hoja «Documentos») |
| `/valoraciones-y-tasaciones/` | `contenido/valoraciones-y-tasaciones.html` (valoración profesional, tasación oficial e informe pericial; formulario `{{form_tasacion}}` → hoja «Tasaciones») |
| `/quienes-somos/` | `contenido/quienes-somos.html` |
| `/aviso-legal/` | `contenido/aviso-legal.html` |

El diagnóstico está en `/familias/hipoteca/diagnostico/` (`estaticos/diagnostico.js` y `.css`). Sustituye al repositorio `Diagnostico-hipoteca`.

Cuando cambies una guía, actualiza `actualizado:` en su bloque de datos: es la fecha que ven el lector y Google. No la cambies si solo corriges una errata.

## Cómo cambiar algo

1. Edita el archivo de `contenido/` (o `SITIO` / `SITUACIONES` en `build.py`).
2. Si quieres verla antes, ejecuta `python3 build.py` (Python 3.8+, sin dependencias). Para verla como en Cloudflare: `CF_PAGES=1 python3 build.py`.
3. Sube solo `contenido/`, `estaticos/`, `build.py` y lo que hayas cambiado. **No subas la carpeta `docs/`** que genera tu ordenador: deshaz sus cambios (`git checkout -- docs && git clean -fd docs`). Cloudflare genera la web al publicar.

Cada página genera sola: `<title>`, meta description, canonical, Open Graph, migas y Schema
(RealEstateAgent, WebSite, WebPage, BreadcrumbList, Service y FAQPage si tiene preguntas frecuentes).

Para añadir una página nueva: copia una guía de `contenido/`, cambia el bloque de datos
(`ruta`, `titulo`, `descripcion`, `padre`, `miga`, `servicio`) y añade la situación en `SITUACIONES`.

## Calculadora «Cuánto vale esta casa para ti»

Página `/valorar-visita/`, pensada para usar en el móvil durante una visita. Funciona sin servidor:
las visitas se guardan solo en el navegador (`localStorage`, claves `euporia_visita_*`) y no se envía nada al Apps Script.

- Lógica: `estaticos/visita.js`. Los ajustes del modelo están arriba, en `CONFIG` (ajuste máximo ±15 %, horquilla ±4 %,
  coste de obras en €/m² por nivel de reforma) y `PESO` (esencial ×3, importante ×2, secundario ×1).
- Estilos: bloque final de `estaticos/estilos.css` (usa los tokens del sitio, vale en tono claro y oscuro).
- Texto y preguntas frecuentes: `contenido/valorar-visita.html`. Si cambias el modelo, actualiza las FAQ: salen en el Schema.
- Precarga opcional desde un enlace: `/valorar-visita/?ref=Calle%20Colón%2012&precio=285000&m2=95`.
- El botón «Comentarlo con Euporia» abre WhatsApp con el resumen (usa `SITIO["whatsapp"]`); el comprador decide si lo envía.
- Está enlazada desde el pie, Off-market y dos guías de familias. No está en el menú principal.

## Valorador «Lo que vale tu casa, sin contar metros»

Página `/valorar-mi-casa/`, para propietarios que piensan vender. Describe la vivienda en ocho dimensiones
(luz y aire, calma, la vida que cabe, distribución, barrio y servicios, vida de barrio, cuerpo de la casa y carácter) con preguntas cerradas.
Devuelve el perfil (0–100 por dimensión), los argumentos de venta, los frenos y, si el propietario pone una cifra de partida
(casas parecidas, valor de referencia, tasación o precio que piensa pedir), un valor orientativo con ajuste máximo de ±15 %.
Nunca usa precios por zona ni €/m². Supuestos en `VALOR`. Si no tiene cifra, se le ofrece conseguirle el valor de referencia o una valoración.
- Imprimir saca un informe completo (`#vc-informe`, se monta al imprimir); WhatsApp comparte con cualquiera o con Euporia.

- Lógica, preguntas y puntuaciones: `estaticos/conceptual.js` (`D`, `UMBRAL`, `ARREGLO`). Casos de prueba en su cabecera.
- No envía nada: las respuestas se guardan en el navegador (`localStorage`, clave `euporia_conceptual`). WhatsApp abre el resumen y la persona decide si lo manda.
- Si cambias preguntas o umbrales, revisa el texto y las FAQ de `contenido/valorar-mi-casa.html`.

## Valoraciones y tasaciones

Página `/valoraciones-y-tasaciones/`. Tres servicios: la valoración la hace Euporia; la tasación oficial la firma una sociedad
homologada por el Banco de España, y el informe pericial, un perito. No se nombra a ninguna empresa sin contrato firmado ni se ponen precios
hasta que Ramón los decida. Los enlaces pueden dejar elegido el servicio: `?servicio=valoracion#contacto` (o `tasacion`, `pericial`).

- **Orden para publicar:** primero pegar `euporia-apps-script.gs`, ejecutar `configurar` y publicar versión nueva; después, la web.
  Al revés, el formulario daría error.
- **Hoja «Tasaciones»:** las columnas amarillas las rellena Ramón. `precio_cliente` es lo que paga el cliente; `ingreso_euporia`, lo que
  factura Euporia (son distintos si factura la tasadora o el perito). `num_factura` y `cobrado` siguen el cobro; `captacion`, si acaba en encargo de venta.
- **Captación:** solo se habla de vender a quien marcó la casilla (`acepta_contacto_venta = sí`).
- Si cambian la caducidad (seis meses) o la obligación del banco de aceptar la tasación, actualiza el texto y las FAQ. Fuentes al pie de la página.

## Demandas «Se busca en Valencia»

Tablón de demandas de vivienda verificadas, dentro del ala off-market. Backend propio: `euporia-demandas.gs`, en su
propia hoja «Euporia · demandas» (no en la de formularios ni en el CRM). Su URL /exec va en `SITIO["demandas_url"]`.

- **Alta:** en la hoja, menú Demandas → Nueva demanda. Crea el código (D-001), una clave y el enlace
  `/se-busca/nueva/?c=D-001-CLAVE`. Ese enlace solo sirve hasta que se envía la demanda; después, el demandante usa
  el enlace privado `?t=…` que le llega por correo para corregirla o retirarla.
- **Verificar:** llamar, comprobar presupuesto, financiación y plazo, y menú Demandas → Verificar la demanda seleccionada.
  Se publica 90 días. Si el demandante cambia presupuesto, forma de pago o zonas, vuelve a «pendiente».
- **Privado y público:** el servidor solo devuelve lo que construye `publica_()`. Los círculos exactos nunca salen:
  la ficha muestra el centro redondeado a 2 decimales y el radio + 1 km (mínimo 1 km).
- **Puntuación:** `puntuar` en la lógica común. Pesos en `PESOS` (y `AJUSTES.pesos` en el script). Al propietario se le
  enseña calculada con los círculos difuminados (para que no se puedan adivinar los exactos probando puntos); la que te
  llega a ti, en «Contactos de propietarios», usa los exactos.
- **Lógica común:** el bloque «LÓGICA COMÚN» está en `estaticos/demandas-logica.js` y copiado en `euporia-demandas.gs`.
  `build.py` avisa si no coinciden.
- **Mapa:** Leaflet 1.9.4 alojado en `estaticos/` y teselas de OpenStreetMap (`SITIO["mapa_teselas"]` y su atribución).
  La búsqueda de lugares y el municipio/barrio de cada círculo van por el Apps Script a Nominatim: una petición por
  segundo para toda la web, sin autocompletar, con caché de 6 horas (`AJUSTES.lugares`).
- **Límites:** `SITIO["demandas"]` (fee, 5 imprescindibles, 3 zonas, 6 círculos, 30 km² por zona, radio 200 m–10 km)
  y lo mismo en `AJUSTES` del script.
- **Modo prueba:** sin `demandas_url` y en la versión de pruebas, la web usa la demanda D-000 y el enlace
  `/se-busca/nueva/?c=D-001-PRUEBA` en el navegador, sin enviar nada. En la web publicada, sin conexión, el tablón sale vacío.
- **Gestor de leads (CRM):** no comparte script ni hoja. El CRM lee esta hoja cada hora con su archivo `Euporia.gs`
  (en `Grao/content/crm-leads/`) y copia demandas, propietarios y solicitudes como leads. Un solo sentido: Euporia → CRM.
- **Pendiente (segunda entrega):** avisos de vigencia a los 45, 75 y 85 días, pausa y renovación automáticas, y sellos.

## Calculadoras de hipoteca inversa y nuda propiedad

Hacen las cuentas en el navegador y no guardan ni envían nada. Se pueden precargar desde un enlace: `?edad=78&edad2=75&valor=250000`.

- Lógica y supuestos: `estaticos/mayores.js`. Todo lo que se puede ajustar está arriba, en `MODELO`, con su fuente.
- Si cambias un supuesto, actualiza «Cómo está hecha esta calculadora» en la guía correspondiente.
- Revisa cada cierto tiempo el interés de `MODELO.INVERSA` y las fichas de las entidades, y actualiza `SITIO["revision_mayores"]`.
- Años de vida: es una curva ajustada a una cifra de España y a la forma de las tablas de Murcia. Si consigues la tabla del INE por edades, cambia `MODELO.VIDA`.
- La tabla común de las dos guías es el hueco `{{comparativa}}` de `build.py`.
- `SITIO["acuerdo_inversa"]` y `SITIO["acuerdo_nuda"]`: con quién se trabaja y quién paga qué. Mientras estén vacíos, salen marcados como pendientes. No nombres a una entidad como colaboradora sin contrato firmado.
- Nunca se usa la salud ni la edad de nadie como argumento de venta.

## Off-market: cinco niveles de revelación

El vendedor prepara su ficha en `/vender-sin-publicar/preparar-ficha/` y decide qué se revela en cada nivel:
0 ficha ciega pública, 1 registro, 2 cualificación, 3 confidencialidad y dossier, 4 dirección y visita.
Al enviarla, el Apps Script guarda sus datos y elecciones en la hoja **Propuestas** y un borrador en **Fichas**
con `publicar = no` y `autorizacion_escrita = pendiente`. Para publicarla: revisar, confirmar por teléfono,
firmar la hoja de encargo y poner las dos columnas a «sí». Las fichas con `visibilidad = oculta` nunca salen en el portal.

## Revisión anual de datos fiscales

Cada enero (hay una tarea programada que lo hace y avisa a Ramón) se comprueban, con fuente oficial, estos datos.
Si alguno cambia, se actualiza el valor, el texto y las preguntas frecuentes de su página y la fecha de «revisado»,
en una rama de prueba; se publica solo con el visto bueno de Ramón.

| Dato | Dónde está | Fuente que manda |
|---|---|---|
| Coeficientes máximos de la plusvalía (art. 107.4) | `estaticos/impuestos-venta.js` → `DATOS.plusvalia.coeficientes`; texto en `documentos-para-vender-impuestos.html` | Ley Reguladora de las Haciendas Locales consolidada (BOE-A-2004-4214) y la norma que los actualice |
| Tipo de la plusvalía en Valencia (29,70 %) y si la ordenanza sigue remitiendo a los coeficientes legales | `DATOS.plusvalia.valencia` | Ordenanza fiscal 1.3 del Ayuntamiento de Valencia (sede.valencia.es) |
| Escala del ahorro del IRPF (19-21-23-27-30 %) | `DATOS.irpf.tramos`; texto en `documentos-para-vender-impuestos.html` | Ley del IRPF, art. 76 (BOE-A-2006-20764) |
| ITP de vivienda usada en la Comunidad Valenciana (9 %, 11 % si pasa del millón, 6 % jóvenes) | `estaticos/valor-referencia.js` → `TIPO_CV`; `estaticos/hipoteca.js` → `impuestos`; `estaticos/dejar-de-buscar.js` → `SUPUESTOS.itp`; textos de `documentos-valor-de-referencia-calculadora.html`, `off-market-hipoteca.html` y `herramientas-dejar-de-buscar.html` | Ley 13/1997 de la Generalitat, art. 13 (DOGV o BOE) |
| IVA y AJD de vivienda nueva | `estaticos/hipoteca.js` → `impuestos.nueva` | Ley del IVA y Ley 13/1997, art. 14 |
| Comisión máxima por cancelar la hipoteca (fija 2 % / 1,5 %; variable 0,25 % tres años o 0,15 % cinco años) | `impuestos-venta.js` → `DATOS.hipoteca`; texto y preguntas de `documentos-para-vender-impuestos.html` | Ley 5/2019, art. 23 (BOE-A-2019-3814) y Portal del Cliente Bancario del Banco de España |
| Renta vitalicia de mayores de 65 (240.000 € por persona, seis meses) y plazo de dos años de la vivienda habitual (con la excepción de residencia o casa de un familiar desde el 8-10-2026) | `impuestos-venta.js` → `DATOS.rentaVitalicia` y textos de `medidas()`; texto y preguntas de `documentos-para-vender-impuestos.html` | Ley del IRPF, art. 38.3; Reglamento del IRPF, arts. 41 bis.3 y 42 (BOE-A-2007-6820) |
| Bonificación de sucesiones en la Comunidad Valenciana | textos de `familias-vivienda-heredada.html`, `familias-casa-a-nombre-de-un-fallecido.html` y `valor-referencia.js` (rama de herencia) | Ley 13/1997, art. 12 bis |

Después de cambiar algo: ejecutar los casos de prueba de la cabecera de cada script con `node` (cargando el script con un
`window` y un `document` vacíos) y corregir los resultados esperados si el cambio de tipos los altera.
El euríbor del diagnóstico (`estaticos/diagnostico.js`) es aparte: se actualiza cada mes.

## Publicar en Cloudflare Pages

El mismo repositorio sirve para los dos sitios. Cloudflare define `CF_PAGES=1` al compilar y `build.py` lo detecta:
genera la web en la raíz y añade `docs/_headers`. La carpeta `docs/` del repositorio sigue siendo la versión de GitHub Pages.

**Crear el proyecto**

1. Cloudflare → Workers & Pages → Create application → Pages → Connect to Git → GitHub.
2. Elige `prestigyo/euporia` y pulsa Begin setup.
3. Rama de producción: `main`. Framework preset: None. Build command: `python3 build.py`. Build output directory: `docs`.
4. Save and Deploy. La web queda en `https://<proyecto>.pages.dev`, siempre sin indexar.

Cada cambio subido a `main` vuelve a publicar la web. Otra rama genera su propia dirección de prueba.

**Cuando haya dominio**

1. Añade el dominio en Cloudflare y cambia en IONOS los nameservers por los que te indique.
2. En el proyecto: Custom domains → añade el dominio y `www`.
3. En `build.py`, pon `SITIO["dominio_final"] = "https://tudominio.es"`.
4. Cuando todo funcione, desactiva GitHub Pages y haz privado el repositorio.

Los registros del correo (MX, SPF, DKIM, DMARC) se añaden en el DNS de Cloudflare. Si son de correo, déjalos en «DNS only».
Las redirecciones 301 irán en un archivo `_redirects`, que se generará igual que `_headers` cuando haga falta.

## Publicar en Netlify (preparado; todavía no está en uso)

Motivo: en días de partido algunas operadoras bloquean las direcciones de Cloudflare y euporia.es no se ve.
`netlify.toml` lleva el comando y la carpeta, así que al conectar el repositorio no hay que rellenar nada. `build.py` detecta `NETLIFY=true`.

- Rama de producción: `main`. Las demás ramas salen en una dirección de prueba, sin indexar.
- Cuando `euporia.es` sea el dominio principal en Netlify, **vuelve a publicar una vez**: así la dirección `*.netlify.app` pasa a llevar a euporia.es.
- El DNS y el correo siguen en Cloudflare. El registro de `euporia.es` y el de `www` van en «DNS only»; los del correo no se tocan.
- Marcha atrás: volver a añadir `euporia.es` y `www` en Cloudflare Pages → Custom domains.

## Publicar en GitHub Pages (versión antigua, ya no se usa)

Se deja por si hiciera falta. Mientras exista, `docs/` debe seguir en noindex: no la regeneres para euporia.es.


1. Crea el repositorio (p. ej. `prestigyo/euporia`) y sube todo.
2. Settings → Pages → Deploy from a branch → `main` y carpeta `/docs`.
3. Sin dominio propio: en `build.py` pon `"base": "/euporia"` y `"dominio": "https://prestigyo.github.io"`. Genera y sube.
4. Con dominio propio: `"base": ""` y `"dominio": "https://tudominio.es"`. El generador crea `docs/CNAME`; configura el DNS según GitHub.

Con la dirección de GitHub (sin dominio propio), `robots.txt` y `sitemap.xml` no quedan en la raíz del dominio: envía el sitemap a mano en Google Search Console.

## Buscador de las guías

En la portada y en la página de error. `build.py` escribe `docs/buscador.json` (título visible, sección,
descripción y palabras de cada página: títulos de apartados y preguntas frecuentes) y `estaticos/app.js`
busca en el navegador, con algunos sinónimos («divorcio» → separación, «desahucio» → subasta…).
Si `SITIO["buscador_log"]` tiene la URL de `euporia-buscador.gs` (hoja propia, separada de la de
formularios), se guarda de forma anónima qué se busca y cuántas guías encontró, sumado por día;
nada de la persona. En la hoja, el menú «Búsquedas → Sin resultados» da la lista de guías que faltan.

## Indexación y medición

- En Cloudflare el sitio se genera siempre indexable, con `robots.txt` abierto y `sitemap.xml`. `docs/` (GitHub Pages) sigue en `noindex`, y las direcciones `*.pages.dev` también.
- La compilación falla si queda un marcador (`[CONFIRMAR]`, `[PENDIENTE]`…) en una página pública: sigue activa la versión anterior.
- `SITIO["ga4"]` y `SITIO["clarity"]`: al rellenarlos, aparece el aviso de cookies y se carga `estaticos/medicion.js`. Sus eventos están descritos al principio de ese archivo.
- Cada evento de Analytics lleva el parámetro `seccion` (Familias, Compradores, Vendedores, Documentos o General), según la ruta de la página; se puede forzar con `seccion:` en el bloque de datos. En Analytics es la dimensión personalizada «Parte de la web». (`content_group` no sirve: Google lo descarta en la vista de página.)
- Google Analytics: registra `porcentaje`, `segundos`, `formulario`, `canal` y `herramienta` como dimensiones personalizadas, y marca `generate_lead` como evento clave. `plano_escala_pedido` (plano pedido desde el croquis) también debe ser evento clave; los envíos del croquis van en `croquis_enviado`, separados por `canal`.
- Publicidad: sin remarketing en la parte de familias. Google prohíbe usar audiencias propias en anuncios sobre dificultades económicas.

## Pendientes legales

**Desde el primer contacto real:**

- [ ] NIF y domicilio en `SITIO["nif"]` y `SITIO["domicilio"]` (LSSI, art. 10), y el titular definitivo si no eres tú.
- [ ] Revisar el aviso legal, la política de cookies y la conservación de datos con un asesor.
- [ ] Google Workspace (contrato de encargado) antes de guardar datos de familias en Sheets.
- [ ] Inscripción en el Registro de Agentes de Intermediación Inmobiliaria de la Comunitat Valenciana, si te corresponde, y su número en `SITIO["registro_agente"]`.
- [ ] Registro de actividades de tratamiento y análisis de riesgos: los datos económicos de familias son delicados.

**Con más notoriedad o más negocio:**

- [ ] Hoja de encargo y contratos revisados por un abogado; autorización escrita por cada ficha.
- [ ] Certificado energético en la publicidad de cada inmueble (RD 390/2021).
- [ ] Prevención de blanqueo de capitales: las inmobiliarias son sujeto obligado (Ley 10/2010).
- [ ] Publicidad y comisiones de entidades: declararlas, enlaces con `rel="sponsored"` y revisar si exige registro como intermediario.
- [ ] Marca «Euporia» en la OEPM o la EUIPO.
- [ ] Fuentes de Google alojadas en el propio sitio, para no enviar la IP de cada visita a Google.
