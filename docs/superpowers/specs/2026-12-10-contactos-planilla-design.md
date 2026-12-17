# Contactos de la web a una planilla de Google

## Para qué
Hoy los formularios de la web solo abren WhatsApp con un mensaje armado. Si la persona no envía
ese mensaje, el contacto se pierde. Queremos que cada envío quede guardado en una planilla de
Google y que llegue un aviso por email, sin cambiar lo que ve el cliente (sigue yendo a WhatsApp).

## Objetivos
- Cada envío de **Agendar visita**, **Tasación (parte de pago)** y **Novedades del pie** agrega una fila
  a la planilla "Contactos web".
- El dueño de la planilla recibe un email por cada contacto.
- El formulario de **Tasación** pide además **nombre** y **teléfono**, obligatorios.
- Se guarda de dónde vino la visita (`utm_source`, `utm_campaign`, etc. si están en la URL), para
  medir anuncios más adelante.

## Fuera de alcance
- Guardar en la planilla los clics en "Consultar por WhatsApp": no son formularios y no traen datos
  de contacto. Se miden como conversión (ver Medición).
- Guardar en Supabase y verlo en el panel admin (queda para cuando se retome el rediseño del panel).
- Dominio propio, SEO, Perfil de Empresa en Google.

## Medición (sumado el 17/12, aprobado)
- **Google Analytics 4**, **píxel de Meta** y **Microsoft Clarity**, cargados solo en la web pública
  (no en `/admin`) y solo si su ID está configurado. Mientras falten los IDs, no se carga nada.
- IDs en `src/data/tracking.ts` (son públicos: van en el HTML de cualquier sitio que los use).
- Conversiones:
  - `generate_lead` (GA4) / `Lead` (Meta) al enviar Agendar visita, Tasación o Novedades, con el
    nombre del formulario.
  - `contact` (GA4) / `Contact` (Meta) al tocar cualquier link a WhatsApp o al teléfono, detectado
    con un solo listener de clics en el documento, sin tocar cada botón.
- `vercel.json`: sumar los dominios de Google Tag Manager/Analytics, Meta y Clarity a `script-src`,
  `connect-src` e `img-src`.

## Lo que no puede pasar
- Que un problema con Google frene o demore el paso a WhatsApp.
- Que se rompa algo de Supabase o del resto de la web.

## Formas consideradas
- **A. Incrustar un Formulario de Google:** casi sin código, pero se ve ajeno al sitio, no sigue a
  WhatsApp y obliga a abrir la política de seguridad a marcos de Google. Descartada.
- **B. Formularios actuales + script de Google que agrega la fila (elegida).** Igual a la vista,
  guarda todo y avisa por email. Requiere que el dueño publique un script en su cuenta de Google.
- **C. Guardar en Supabase:** lo más sólido, pero sin el panel no hay dónde verlo. Para después.

## Diseño
**En Google (lo hace el dueño, con instrucciones paso a paso):**
- Planilla nueva "Contactos web" → Extensiones → Apps Script → pegar `scripts/google-apps-script/contactos.gs`.
- Publicar como aplicación web: se ejecuta como el dueño, acceso "Cualquier persona". Copiar la URL.
- El script recibe el envío, valida largos, ignora envíos con el campo trampa lleno (bots), agrega
  la fila con la fecha y manda el email al dueño de la cuenta.
- Columnas: Fecha · Formulario · Nombre · Teléfono · Email · Detalle (auto o datos de la tasación) ·
  Día y hora · Origen (utm) · Página.

**En la web:**
- `src/data/leads.ts`: `sendLead(datos)` envía con `navigator.sendBeacon` (sigue funcionando aunque
  se abra WhatsApp) y con `fetch` `keepalive` como respaldo. No espera respuesta. Si la URL no está
  configurada, no hace nada.
- Se llama justo antes de abrir WhatsApp en `ScheduleModal`, `SellCar` y `Footer`.
- `SellCar`: suma campos Nombre y Teléfono, obligatorios, y los incluye en el mensaje de WhatsApp.
- Una línea bajo cada formulario: "Guardamos tus datos solo para contactarte."
- `vercel.json`: agregar `https://script.google.com` y `https://script.googleusercontent.com` a
  `connect-src`.

## Límites conocidos
- La URL del script es pública: alguien podría mandar filas basura. El campo trampa frena bots
  simples; si aparece spam, se agrega un límite por IP o se pasa a Supabase.
- Google limita los emails gratis a unos 100 por día.

## Queda a criterio de quien lo construye
- Textos exactos de las etiquetas y del aviso de privacidad, siguiendo el tono del sitio.
- Cómo probar localmente sin la URL real (interceptar el envío en el navegador).
