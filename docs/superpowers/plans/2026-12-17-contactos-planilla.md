# Contactos a planilla y medición — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que cada formulario de la web guarde el contacto en una planilla de Google (con aviso por email) y que la web mida visitas y conversiones con GA4, píxel de Meta y Clarity.

**Architecture:** Un Apps Script publicado como aplicación web recibe un POST `text/plain` con JSON y agrega una fila. La web lo llama con `navigator.sendBeacon` justo antes de abrir WhatsApp, sin esperar respuesta. La medición se carga desde `src/data/tracking.ts` solo en la web pública y solo con IDs configurados.

**Tech Stack:** React 19 + TypeScript + Vite (single file), Google Apps Script, Vitest (nuevo, solo desarrollo).

**Spec:** `docs/superpowers/specs/2026-12-10-contactos-planilla-design.md`

## Global Constraints

- Nada de esto puede demorar ni impedir el paso a WhatsApp: `sendLead` y `track*` son síncronos, no lanzan errores y no esperan red.
- No se tocan `src/admin/*`, `src/data/supabase.ts`, `vehicles.ts`, `heroScenes.ts`, `showroomStories.ts`.
- La medición no se carga en `/admin`.
- Sin IDs (`""`), `tracking.ts` no inyecta ningún script.
- Columnas de la planilla, en este orden: `Fecha · Formulario · Nombre · Teléfono · Email · Detalle · Día y hora · Origen · Página`.
- Aviso bajo cada formulario: "Guardamos tus datos solo para contactarte."
- Node: `export PATH="$HOME/.local/node/bin:$PATH"` antes de cada comando.

## Review Focus

1. **Google caído o lento** → WhatsApp se abre igual al instante. Test en Task 2: `sendLead` con `sendBeacon` que lanza error no propaga.
2. **Texto que empieza con `=`, `+`, `-` o `@`** (inyección de fórmulas en Sheets) → se guarda como texto. Lo resuelve `safeCell` en el script (Task 1), probado con el pedido de prueba manual.
3. **Textos larguísimos o con emojis/acentos** → se cortan a 500 caracteres y se guardan bien. Test en Task 2: `buildLeadPayload` corta a 500.
4. **Bloqueador de ventanas emergentes**: llamar `sendLead` no puede mover `window.open` fuera del gesto del usuario. Se verifica en Task 3 (llamada síncrona antes de `window.open`).
5. **Bots** que llenan el campo trampa → el script los descarta. Test manual en Task 1 con `website` lleno.

---

### Task 1: Apps Script y guía para publicarlo

**Files:**
- Create: `scripts/google-apps-script/contactos.gs`
- Create: `docs/contactos-setup.md`

**Interfaces:**
- Produces: endpoint `POST <URL>` con cuerpo JSON (texto plano) de campos `form, name, phone, email, detail, when, origin, page, website`. Responde `{"ok":true}` o `{"ok":false}`.

- [ ] **Step 1:** `doPost(e)` en `contactos.gs`: parsea `e.postData.contents`; si `website` no está vacío devuelve `{ok:true}` sin guardar; si `form` no es `visita|tasacion|novedades` devuelve `{ok:false}`; agrega fila con las columnas de Global Constraints (Fecha = `new Date()`), cada valor pasado por `safeCell(v)` = `String(v ?? "").slice(0, 500)` y con `'` delante si empieza con `=+-@`. La hoja se obtiene con `SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Contactos")`, creándola con encabezados si no existe. Luego `MailApp.sendEmail(Session.getEffectiveUser().getEmail(), "Nuevo contacto web: <form>", <resumen en líneas>)` dentro de try/catch (un email fallido no pierde la fila). Usar `LockService.getScriptLock()` alrededor del `appendRow`.
- [ ] **Step 2:** `docs/contactos-setup.md`: pasos en castellano simple — crear planilla "Contactos web", Extensiones → Apps Script, pegar el archivo, Implementar → Nueva implementación → Aplicación web, "Ejecutar como: yo", "Quién tiene acceso: cualquier persona", autorizar, copiar la URL y pasársela al desarrollador. Incluir el `curl` de prueba:
  `curl -L -H 'Content-Type: text/plain' -d '{"form":"visita","name":"=Prueba","phone":"123","website":""}' <URL>` → esperado `{"ok":true}` y fila con `'=Prueba`.
- [ ] **Step 3:** Commit `feat(leads): script de Google para guardar contactos`.

### Task 2: Envío de contactos desde la web

**Files:**
- Create: `src/data/leads.ts`
- Create: `src/data/leads.test.ts`
- Modify: `package.json` (devDependency `vitest`, script `"test": "vitest run"`)

**Interfaces:**
- Produces:
  - `type LeadForm = "visita" | "tasacion" | "novedades"`
  - `type Lead = { form: LeadForm; name?: string; phone?: string; email?: string; detail?: string; when?: string }`
  - `export const LEADS_ENDPOINT: string` (vacío hasta tener la URL)
  - `buildLeadPayload(lead: Lead, location: { search: string; href: string }): Record<string, string>`
  - `sendLead(lead: Lead, endpoint = LEADS_ENDPOINT): void`

- [ ] **Step 1: Tests que fallan** en `leads.test.ts`:
  - `buildLeadPayload` con `search: "?utm_source=ig&utm_campaign=dic"` → `origin === "ig / dic"`, `page === href`, `website === ""`.
  - sin utm → `origin === "directo"`.
  - `detail` de 800 caracteres → largo 500.
  - `sendLead(lead, "")` no llama a `navigator.sendBeacon`.
  - `sendLead(lead, "https://x")` llama `sendBeacon("https://x", Blob)` con tipo `text/plain`.
  - `sendBeacon` que lanza o devuelve `false` → cae a `fetch(url, { method: "POST", mode: "no-cors", keepalive: true, ... })` y `sendLead` no lanza aunque `fetch` también falle.
- [ ] **Step 2:** `npm test` → FAIL (módulo no existe).
- [ ] **Step 3:** Implementar en `leads.ts`. `origin` = `utm_source / utm_campaign` (los que existan, unidos con ` / `), o `"directo"`.
- [ ] **Step 4:** `npm test` → PASS. `npx tsc -b --noEmit` → sin errores.
- [ ] **Step 5:** Commit `feat(leads): envío de contactos sin frenar WhatsApp`.

### Task 3: Conectar los formularios

**Files:**
- Modify: `src/components/ScheduleModal.tsx` (`handleSubmit`, ~l.66)
- Modify: `src/components/SellCar.tsx` (estado `form`, `handleSubmit` ~l.157, JSX del form ~l.359)
- Modify: `src/components/Footer.tsx` (`subscribe` ~l.46)

**Interfaces:**
- Consumes: `sendLead(lead)` de Task 2; `trackLead(form: LeadForm)` de Task 4 (si Task 4 aún no existe, se agrega en Task 4).

- [ ] **Step 1:** ScheduleModal: antes de `window.open`, `sendLead({ form: "visita", name, phone, email, detail: vehicle, when: "<día> · <hora> h" })`.
- [ ] **Step 2:** Footer: antes de `window.open`, `sendLead({ form: "novedades", email })`.
- [ ] **Step 3:** SellCar: sumar campos `name` y `phone` (obligatorios, `autoComplete="name"` / `"tel"`, `type="tel"`, mismo estilo que los existentes) y validarlos junto con marca/modelo (teléfono ≥ 7 dígitos, mismo criterio que ScheduleModal). Agregarlos al mensaje de WhatsApp (`Nombre:` y `Teléfono:` primero). Llamar `sendLead({ form: "tasacion", name, phone, detail: "<marca> <modelo> <año> · <km> km" })` después de validar y antes del `navigator.share`/`window.open`.
- [ ] **Step 4:** En los tres formularios, línea "Guardamos tus datos solo para contactarte." en texto chico del estilo del formulario.
- [ ] **Step 5: Verificar** con el servidor `web`: interceptar `navigator.sendBeacon` en la página, enviar cada formulario y confirmar un llamado por envío con el `form` correcto, y que WhatsApp se abre (se puede interceptar `window.open`). Tasación sin nombre → no envía y muestra error.
- [ ] **Step 6:** Commit `feat(leads): formularios guardan el contacto; tasación pide nombre y teléfono`.

### Task 4: Medición (GA4, píxel de Meta, Clarity)

**Files:**
- Create: `src/data/tracking.ts`
- Create: `src/data/tracking.test.ts`
- Modify: `src/main.tsx` (llamar `initTracking()` solo si no es ruta admin)
- Modify: `src/components/ScheduleModal.tsx`, `SellCar.tsx`, `Footer.tsx` (llamar `trackLead` junto a `sendLead`)
- Modify: `vercel.json` (CSP)

**Interfaces:**
- Produces:
  - `export const TRACKING_IDS = { ga4: "", metaPixel: "", clarity: "" }`
  - `initTracking(ids = TRACKING_IDS): void` — inyecta los scripts oficiales de cada uno con ID no vacío y registra un listener de clics en `document` (captura) que llama `trackContact()` si el link cumple `isContactHref`.
  - `isContactHref(href: string): boolean` — true para `https://wa.me/…`, `https://api.whatsapp.com/…`, `tel:…`.
  - `trackLead(form: LeadForm): void` — `gtag("event", "generate_lead", { form })` y `fbq("track", "Lead", { content_name: form })` si existen.
  - `trackContact(): void` — `gtag("event", "contact")` y `fbq("track", "Contact")` si existen.

- [ ] **Step 1: Tests que fallan:** `isContactHref` (wa.me, api.whatsapp.com, `tel:+54…` → true; `https://maps.google.com`, `#vehiculos` → false); `initTracking({ga4:"",metaPixel:"",clarity:""})` no agrega ningún `<script>`; `initTracking({ga4:"G-TEST",…})` agrega un script cuyo `src` contiene `googletagmanager.com/gtag/js?id=G-TEST`; `trackLead("visita")` sin `gtag`/`fbq` en `window` no lanza. (Vitest con `environment: "jsdom"` en este archivo: devDependency `jsdom`.)
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3:** Implementar. Snippets oficiales de GA4, Meta y Clarity, cargados con `async`.
- [ ] **Step 4:** `vercel.json`: sumar a `script-src` `https://www.googletagmanager.com https://connect.facebook.net https://www.clarity.ms https://*.clarity.ms`; a `connect-src` `https://script.google.com https://script.googleusercontent.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://www.facebook.com https://*.clarity.ms https://c.bing.com`; `img-src` ya permite `https:`. Verificar: `node -e "JSON.parse(require('fs').readFileSync('vercel.json'))"`.
- [ ] **Step 5:** `npm test` → PASS; `npm run build` OK; en el navegador, sin IDs, no aparece ningún pedido a Google/Meta/Clarity y la consola no tiene errores.
- [ ] **Step 6:** Commit `feat(tracking): GA4, píxel de Meta y Clarity listos para activar`.

### Task 5: Cierre

- [ ] Correr `npm test`, `npx tsc -b --noEmit`, `npm run build`.
- [ ] Abrir PR a `main` explicando qué falta del lado del dueño: publicar el script (`docs/contactos-setup.md`) y pasar la URL e IDs. Con esos datos se completa `LEADS_ENDPOINT` y `TRACKING_IDS` en un commit chico.
