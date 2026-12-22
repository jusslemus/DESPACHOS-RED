# Despachos RED

Prototipo de seguimiento y autorización de solicitudes de traslado para Red Intelfon Guatemala.

## Abrir el prototipo

Abra `despachos-red.html` en un navegador o utilice Live Server desde Visual Studio Code. No es necesario instalar dependencias ni configurar Node.js.

## Estructura

- `despachos-red.html`: estructura y pantalla principal.
- `css/styles.css`: estilos de la aplicación.
- `js/app.js`: datos de ejemplo, navegación y acciones del prototipo.

## Funcionalidades de demostración

- Resumen de solicitudes y bandejas de autorización y Bodega.
- Cambio de vista entre autorizador, Bodega y SAC.
- Búsqueda, filtros por estado, detalle e historial.
- Aprobación, rechazo y despacho simulados; los cambios se guardan en el almacenamiento local del navegador. Desde Historial se pueden restablecer los datos de ejemplo.

## Estado del proyecto

Este proyecto es un prototipo: no está conectado a SAP, SAN ni Supabase. Los roles son simulados y no constituyen autenticación ni permisos reales. Rechazar una solicitud no cierra documentos en SAP y marcar un despacho no registra movimientos reales.

Antes de usarlo en producción se deben confirmar las API y reglas operativas, implementar autenticación y permisos, persistencia compartida, integración y pruebas. El bloqueo de despachos sin autorización debe aplicarse también en el sistema donde Bodega ejecuta el despacho.
