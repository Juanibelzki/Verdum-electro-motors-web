# Cómo activar los contactos en la planilla

Tarda unos 5 minutos. Se hace una sola vez, con la cuenta de Google que va a recibir los avisos.

1. Entrá a [sheets.new](https://sheets.new) y llamá a la planilla **Contactos web**.
2. Menú **Extensiones → Apps Script**. Se abre una pestaña nueva.
3. Borrá todo lo que aparece en el editor y pegá el contenido de
   `scripts/google-apps-script/contactos.gs`. Guardá (ícono de disquete).
4. Arriba a la derecha: **Implementar → Nueva implementación**.
   - En "Seleccionar tipo" (engranaje) elegí **Aplicación web**.
   - **Ejecutar como:** Yo.
   - **Quién tiene acceso:** Cualquier persona.
   - Tocá **Implementar**.
5. Google pide permisos: **Autorizar acceso**, elegí tu cuenta. Si aparece "Google no verificó
   esta app", tocá **Configuración avanzada → Ir a … (no seguro)**. Es tu propio script.
6. Copiá la **URL de la aplicación web** (termina en `/exec`) y pasásela al desarrollador.

## Probarlo

Con la URL, desde una terminal:

```bash
curl -L -H 'Content-Type: text/plain' -d '{"form":"visita","name":"=Prueba","phone":"123","website":""}' URL_DEL_SCRIPT
```

Tiene que responder `{"ok":true}`, aparecer una hoja **Contactos** con una fila cuyo nombre es
`=Prueba` (como texto, no como fórmula) y llegarte un email. Borrá esa fila de prueba después.

Si se cambia el script más adelante: **Implementar → Gestionar implementaciones → editar →
Versión: nueva**, así la URL no cambia.

## Límites

- Google permite unos 100 emails por día en cuentas gratuitas. Pasado eso las filas se siguen
  guardando, solo deja de llegar el aviso.
- La URL es pública. Si empiezan a llegar filas basura, avisá: se puede sumar un filtro.
