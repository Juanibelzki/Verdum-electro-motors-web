/**
 * Verdun Automotores: recibe los contactos de la web y los guarda en esta planilla.
 * Se publica como "Aplicación web" (ver docs/contactos-setup.md).
 */

var SHEET_NAME = "Contactos";
var FORMS = { visita: "Agendar visita", tasacion: "Tasación", novedades: "Novedades" };
var HEADERS = ["Fecha", "Formulario", "Nombre", "Teléfono", "Email", "Detalle", "Día y hora", "Origen", "Página"];

/**
 * Corta a 500 caracteres y guarda siempre como texto: el apóstrofo (que Sheets no muestra)
 * evita fórmulas y que un teléfono pierda el 0 inicial o un "4-12" se vuelva fecha.
 */
function safeCell(value) {
  var text = String(value == null ? "" : value).slice(0, 500);
  return text ? "'" + text : text;
}

function reply(ok) {
  return ContentService.createTextOutput(JSON.stringify({ ok: ok })).setMimeType(
    ContentService.MimeType.JSON
  );
}

function getSheet() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function doPost(e) {
  var data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (error) {
    return reply(false);
  }

  // Campo trampa: las personas no lo ven, los bots lo completan.
  if (data.website) return reply(true);
  if (!FORMS.hasOwnProperty(data.form)) return reply(false);

  var row = [
    new Date(),
    FORMS[data.form],
    safeCell(data.name),
    safeCell(data.phone),
    safeCell(data.email),
    safeCell(data.detail),
    safeCell(data.when),
    safeCell(data.origin),
    safeCell(data.page),
  ];

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    getSheet().appendRow(row);
  } finally {
    lock.releaseLock();
  }

  // Un email que falla no debe perder la fila ya guardada.
  try {
    var lines = HEADERS.slice(1).map(function (header, index) {
      return header + ": " + (row[index + 1] || "—");
    });
    MailApp.sendEmail(
      Session.getEffectiveUser().getEmail(),
      "Nuevo contacto web: " + FORMS[data.form],
      lines.join("\n") + "\n\nPlanilla: " + SpreadsheetApp.getActiveSpreadsheet().getUrl()
    );
  } catch (error) {
    console.error(error);
  }

  return reply(true);
}
