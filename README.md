# Portal de Médicos — Clínica de Naranjo (CCSS)

Portal interno para que el personal médico consulte protocolos, guías, lineamientos y fichas de investigación,
con un panel de administración para gestionar el contenido.

**Tecnologías:** Node.js, Express 5, EJS con `express-ejs-layouts`, SQLite (módulo nativo `node:sqlite`,
sin dependencias que compilar) y `express-session`.

## Requisitos

- Node.js 22.13 o superior

## Puesta en marcha

```bash
npm install
npm run dev        # desarrollo: se reinicia al guardar cambios
npm start          # producción
```

Abre http://localhost:3000. La primera vez se crea `data/portal.db` con los datos iniciales y el administrador.

| Comando            | Qué hace                                                                     |
| ------------------ | ---------------------------------------------------------------------------- |
| `npm run db:init`  | Crea las tablas, carga los datos si la base está vacía y crea el administrador |
| `npm run db:reset` | Borra todo (también usuarios y sesiones) y lo vuelve a cargar desde `src/db/seeds/` |

La configuración opcional va en `.env` (copiar de `.env.example`).

## Panel de administración

Pulsa **Ingresar** en la barra superior del portal: se abre una ventana para escribir las credenciales
y, al entrar, lleva al panel. También se puede ir directo a **http://localhost:3000/admin**.

- Usuario inicial: `admin` — contraseña inicial: `admin123`
- **Cambia la contraseña** al entrar por primera vez, en *Mi cuenta* (`/admin/cuenta`).

Desde el panel se gestiona todo lo que ve el médico; los cambios se publican al guardar:

| Sección     | Qué se puede hacer                                                                  |
| ----------- | ----------------------------------------------------------------------------------- |
| Resumen     | Totales y lista de documentos que aún no tienen dirección                           |
| Protocolos  | Crear, editar y eliminar; agregar, quitar y ordenar sus documentos                  |
| Categorías  | Crear, editar (nombre, icono, color, orden) y eliminar si no tienen protocolos      |
| Enlaces     | Crear, editar y eliminar los accesos de la página Enlaces                           |
| Configuración | Tema de color del portal y del panel: Océano (predeterminado), Índigo, Grafito, Vino o Esmeralda, cada uno en tono claro, medio u oscuro |

**Tipos de documento** de un protocolo:

| Tipo        | En la tarjeta                                                                  |
| ----------- | ------------------------------------------------------------------------------ |
| PDF         | El primero se abre con «Abrir guía»; los demás quedan como enlaces             |
| Lineamiento | Botón «Lineamientos»: lista desplegable, agrupada y en orden alfabético         |
| Papelería   | Botón «Papelería»: fichas de investigación y boletas                           |

La página muestra una **tarjeta por categoría** con un botón por protocolo; el botón despliega debajo
ese protocolo (estrella de favorito, documentos de apoyo y «Abrir guía»), uno a la vez. Un protocolo
con lineamientos o papelería muestra esos botones en lugar de «Abrir guía». En esas listas, el nombre
`Dengue · Protocolo nacional…` se agrupa bajo «Dengue».

**Direcciones de documentos:** `https://…` (sitio externo), `/docs/…` (archivo guardado en
`public/docs/`) o `#` (pendiente: el portal muestra "documento aún no cargado"). Los PDF del portal
se ven en una ventana dentro de la página (en celulares se abren aparte); los Word y Excel se descargan.

**Seguridad:** contraseñas cifradas con scrypt, sesión de 8 horas guardada en SQLite, protección CSRF
en todos los formularios y bloqueo de 15 minutos tras 5 intentos fallidos de acceso.
Si el portal se publica detrás de un proxy con HTTPS, poner `TRUST_PROXY=1` en `.env`.

## Publicar en IIS

El portal corre en IIS con **iisnode**; `web.config` ya trae toda la configuración.

1. **Instalar en el servidor:**
   - [Node.js](https://nodejs.org) 22.13 o superior (64 bits, en `C:\Program Files\nodejs\`; si va en otra
     carpeta, corregir `nodeProcessCommandLine` en `web.config`).
   - [iisnode](https://github.com/Azure/iisnode/releases) (x64).
   - [URL Rewrite](https://www.iis.net/downloads/microsoft/url-rewrite).
   - Reiniciar IIS después de instalar: `iisreset`.
2. **Copiar el proyecto** a la carpeta del sitio (p. ej. `C:\inetpub\portal-medicos`) **sin** `node_modules`
   ni `data\`, y en esa carpeta ejecutar `npm install --omit=dev`.
3. **Crear el sitio** en el Administrador de IIS apuntando a esa carpeta. El grupo de aplicaciones puede
   ser "Sin código administrado". Publicarlo como **sitio en la raíz** (no como subcarpeta `/portal`):
   las rutas de la aplicación empiezan en `/`.
4. **Dar permisos de escritura** a la identidad del grupo de aplicaciones (SQLite escribe en `data\`
   e iisnode escribe sus logs en `iisnode\`). En PowerShell como administrador, cambiando `PortalMedicos`
   por el nombre del grupo de aplicaciones:

   ```powershell
   cd C:\inetpub\portal-medicos
   mkdir data, iisnode -Force
   icacls data    /grant "IIS AppPool\PortalMedicos:(OI)(CI)M"
   icacls iisnode /grant "IIS AppPool\PortalMedicos:(OI)(CI)M"
   icacls .       /grant "IIS AppPool\PortalMedicos:(OI)(CI)RX"
   ```
5. Opcional: crear `.env` con `ADMIN_PASSWORD` y `SESSION_SECRET` propios. En IIS no hace falta `PORT`
   (iisnode lo asigna) ni `TRUST_PROXY` (se activa solo).
6. Recomendado: **HTTPS** (enlace `https` del sitio con un certificado; uno interno sirve). Sin HTTPS el
   portal funciona igual, pero los navegadores no permiten **instalarlo como app** ni la **consulta sin
   conexión** (service worker).

**Si no carga**, revisar los logs en `iisnode\` y estos errores típicos:

| Error                         | Causa                                                                 |
| ----------------------------- | --------------------------------------------------------------------- |
| 500.19                        | Falta instalar iisnode o URL Rewrite                                   |
| 500.1000 / 500.1001           | No encuentra `node.exe`: revisar la ruta en `nodeProcessCommandLine`   |
| 500.1002 / la página no responde | La app falla al arrancar: ver logs; casi siempre permisos en `data\` o Node menor a 22.13 |
| 403                           | Falta permiso de lectura para la identidad del grupo de aplicaciones   |

## Estructura

```
server.js                   Arranque: prepara la base y levanta el servidor
src/
├── app.js                  Express: vistas, archivos estáticos, rutas y errores
├── config/
│   ├── index.js            Variables de entorno, sesión, administrador inicial
│   └── catalogos.js        Iconos, colores y tipos de documento de los formularios
├── db/
│   ├── connection.js       Conexión SQLite y sentencias preparadas
│   ├── schema.sql          Tablas: categorias, protocolos, recursos, enlaces, usuarios, sesiones, ajustes
│   ├── init.js             Crea el esquema, migra bases anteriores, datos iniciales y administrador
│   ├── session-store.js    Sesiones de express-session guardadas en SQLite
│   ├── cli.js              Comandos db:init y db:reset
│   └── seeds/              Datos iniciales (categorías, protocolos, enlaces y documentos de epidemiología)
├── models/                 Consultas SQL por tabla (lectura y escritura)
├── controllers/
│   ├── *.controller.js     Páginas del portal y API
│   └── admin/              Acceso, resumen, protocolos, categorías, enlaces y cuenta
├── routes/
│   ├── web.routes.js       /  /enlaces
│   ├── api.routes.js       /api/…
│   └── admin.routes.js     /admin/…
├── middlewares/            Sesión, acceso, CSRF, avisos, límite de intentos, seguridad, errores
├── utils/                  Contraseñas (scrypt) y validación de formularios
└── views/
    ├── layouts/            main (portal), admin (panel), auth (acceso)
    ├── partials/           head, iconos, barra superior, pie y piezas del panel (admin/)
    ├── pages/              protocolos, enlaces, 404, error
    └── admin/              login, resumen, cuenta, protocolos/, categorias/, enlaces/
public/
├── css/                    base, themes (temas de color), components, layout, sections y admin
├── js/                     main.js (portal y visor de PDF), admin.js (panel) y motion.js (transiciones de avisos)
├── img/                    Logos, favicon/ (uno por tema y tono) e iconos de la app (app/)
├── sw.js                   Service worker: app instalable y consulta sin conexión
├── offline.html            Página que se muestra sin conexión
└── docs/                   Documentos que se sirven desde el portal
    └── epidemiologia/      Lineamientos por enfermedad, fichas/ (fichas de investigación) y boletas/ (INCIENSA)
data/                       portal.db y secreto de sesión (no se suben al repositorio)
```

## Rutas

| Ruta                                   | Descripción                                   |
| -------------------------------------- | --------------------------------------------- |
| `/?q=…&categoria=…`                    | Biblioteca de protocolos (página principal), se puede abrir ya filtrada |
| `/protocolos`                          | Dirección antigua: redirige a `/` con sus filtros |
| `/enlaces`                             | Enlaces institucionales                        |
| `/admin`                               | Panel de administración (requiere sesión)      |
| `/api/health`                          | Estado del servidor                            |
| `/api/categorias`                      | Categorías con su total de protocolos          |
| `/api/protocolos?categoria=…`          | Protocolos con sus documentos                  |
| `/api/protocolos/:id`                  | Un protocolo                                   |
| `/api/enlaces`                         | Enlaces institucionales                        |
| `/manifest.webmanifest`                | Datos de la app instalable (el color sigue al tema) |

## Experiencia del médico

- **Favoritos** y **Vistos recientemente** (los últimos 8 protocolos abiertos) se guardan en el navegador
  de cada médico (localStorage), no en el servidor.
- **Novedades:** los protocolos creados o editados desde el panel en los últimos 14 días llevan la
  etiqueta «Nuevo» o «Actualizado» y aparecen en la categoría «Novedades» (`novedadDias` en `src/config/index.js`).
- **Modo oscuro:** botón sol/luna en la barra superior; sin elección sigue al sistema. Es preferencia de
  cada usuario, aparte del tema de color que elige el administrador.
- **App instalable y sin conexión** (con HTTPS): `public/sw.js` guarda las páginas visitadas y los últimos
  30 documentos abiertos; el panel y la API nunca se guardan. Al cambiar `sw.js`, subir su `VERSION`.
