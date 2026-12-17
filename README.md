# Objetivos

Aplicación web para organizar objetivos, tareas y recordatorios personales. Está hecha con Angular y guarda todos los datos en el navegador (`localStorage`), así que no necesita servidor ni base de datos.

## Funcionalidades

- **Listas inteligentes**: Mi día, Importantes, Planificadas y Completadas, con contador de pendientes en la barra lateral.
- **Agenda de Mi día**: eventos, reuniones o cualquier cosa que no sea un objetivo, con hora opcional. Solo aparecen en el día en que se crearon.
- **Cierre del día**: al cambiar el día, Mi día muestra una última vez las tareas que quedaron pendientes el día anterior. Se puede cerrar y no vuelve a aparecer para esa fecha.
- **Objetivos**: título, descripción, fecha límite y prioridad (baja, media o alta).
- **Subtareas**: árboles anidados de subtareas, con opción de colapsarlas. Se pueden marcar para Mi día.
- **Listas propias**: crear listas y asignarles objetivos.
- **Recordatorios**: lista de recordatorios con fecha y hora opcional, con su propia sección. Los vencidos se marcan en la lista. Se pueden añadir a Mi día.
- **Datos**: exportar e importar la información en un archivo.

## Requisitos

- Node.js y npm.
- Angular CLI (se puede usar `npx ng`, o instalarlo globalmente).

## Instalación

```bash
npm install
```

## Uso

Para levantar el servidor de desarrollo:

```bash
npm start
```

Después abrí `http://localhost:4200/`

## Tests y build

```bash
npm test
npm run build
```

Los tests usan Vitest a través del builder de Angular. Para correrlos una sola vez, sin modo watch: `npm test -- --watch=false`.

## Decisiones de diseño

### Sin backend, datos en el navegador
La app no necesita servidor ni base de datos. Todo el estado se guarda en `localStorage` bajo una sola clave, lo que simplifica el despliegue (cualquier hosting estático sirve) y permite usarla sin cuenta. El costo es que los datos viven en un solo navegador, por eso existe la exportación e importación en un archivo JSON.