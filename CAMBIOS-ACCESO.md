# Rediseño de acceso — TIBURONES CBTIS 170

Solo cambia la presentación. No se tocó: servidor, MongoDB, autenticación (`SD.identificarCuenta`, `SD.login`,
`SD.activarCuenta`, `SD.solicitarRecuperacion`), validación de CURP, reglas de contraseña (`minLength=4`),
roles, rutas ni asistencia QR.

## Archivos
- NUEVOS: `client/src/Acceso.jsx` (panel, partículas, botón líquido, campo de contraseña, botón de sonido),
  `client/src/sonido.js` (sonidos sintetizados, sin archivos), `client/src/acceso.css`,
  `public/img/acceso/*` (fondos WebP y logos sin recuadro).
- MODIFICADOS: `client/src/Login.jsx` (presentación; mismas funciones de acceso), `client/src/Logo.jsx`
  (opción `acceso` para el logo sin recuadro), `client/src/main.jsx` (importa acceso.css),
  `public/sw.js` (caché v60 + imágenes nuevas).
- `Login.original.jsx` NO se incluye; el original está en tu repositorio de git.

## Adaptaciones funcionales (documentadas)
1. Los botones se bloquean mientras corre la animación o la transición (evita doble envío).
2. Si el navegador reporta un error de red crudo ("Failed to fetch"), se muestra:
   "No se pudo conectar con el servidor…". Los demás mensajes son los del servidor, sin cambios.
3. El éxito (palomita) solo aparece cuando el servidor ya respondió bien. Los errores se muestran al instante.
4. La contraseña ahora tiene botón de mostrar/ocultar (los campos y sus reglas son los mismos).
5. Sonidos: arrancan silenciados; se activan con el botón de arriba a la derecha y se recuerdan (`sd_sonido`).
6. Con "reducir movimiento" no hay disolución, partículas en movimiento ni morph; todo sigue funcionando.

## Para quitar el rediseño
Restaura `Login.jsx`, `Logo.jsx` y `main.jsx` desde git (`git checkout -- client/src/Login.jsx ...`).

## Inicio y funciones (cristal holográfico)
- Nuevo `client/src/Inicio.jsx` (+ `iconos.jsx`, `inicio-holo.css`): Inicio para todos los perfiles (alumno, docente, tutor y áreas de Control Escolar) con saludo, tarjeta "Ahora"/ciclo, selector de alumno (tutor), accesos rápidos en cristal y botón de tutorial.
- Estilo nuevo por defecto "Cristal holográfico" (`data-estilo="holo"`, clave `sd_estilo2`): fondo negro/rojo con partículas, tarjetas, menús, botones, campos y tablas en cristal, claro/oscuro.
- Transición entre páginas "Glass Dissolve" (View Transitions; se desactiva con movimiento reducido).
- Solo apariencia: no cambian datos, permisos, rutas ni lógica. Los demás estilos siguen disponibles en Opciones.
- Instalar: `npm run build` y `npm start`.

## Tema, Perfil y horarios completos
- Botón sol/luna (arriba a la derecha, en el acceso y en toda la app) con transición de tinta. Se quitó el audio (`sonido.js`) y el botón de sonido.
- Se eliminó "Opciones" (tema, estilo y tamaño de letra). El estilo queda fijo en Cristal holográfico.
- Alumno: el botón "Mi QR" de la barra ahora es "Perfil" y abre un Speed Dial con "Ver perfil" y "Ver QR". Docente y tutor tienen "Perfil" dentro de "Más".
- Horarios (Ing. Gabriela / Control): se captura el horario completo del grupo en una sola pantalla, una tarjeta por materia con las horas de lunes a viernes (7-8, 12-15, 7-8, 11-12). Se puede editar un horario ya capturado. Nueva ruta `POST /api/admin/horarios/grupo` y reglas en `horario-grupo-reglas.js` (con pruebas). Cada hora de la hoja equivale a un periodo de 50 min de la rejilla de la escuela; el descanso de 9:30 a 10:00 se respeta.

## Horarios en tabla, Inicio simple, tutorial, intro y rendimiento
- Horarios: botón "CREAR HORARIO" abre un panel con la tabla (código, asignatura, H, catedrático, lunes a viernes). "Ver horarios" muestra la tabla del grupo y "EDITAR ESTE HORARIO" la abre para modificarla.
- Se quitó el cuadro del botón seleccionado en la barra inferior.
- Inicio: solo el apartado de cada perfil y "Ver tutorial".
- Tutorial: textos nuevos más claros y sin el paso "Cómo usar este tutorial".
- Intro con logo sin fondo (una vez por sesión; se salta tocando la pantalla).
- Rendimiento: modo ligero automático (equipos con poca memoria o pocos núcleos, ahorro de datos o "reducir movimiento"): sin partículas ni desenfoques. En todos: menos partículas a 30 cuadros por segundo, sin desenfoque en tarjetas, sombras más simples, transición de página más ligera e imágenes en caché una semana.

## Horarios con horas fijas, pantalla completa y más rendimiento
- Horarios: sin columna Código; "Catedrático" ahora es "Docente"; el panel abre a pantalla completa, sólido y con fondo.
- Las horas se eligen de una lista fija (7:00–7:50, 7:50–8:40, 8:40–9:30, descanso, 10:00–10:50 ... hasta 5:30–6:20). Las horas ocupadas por otra materia ese día salen deshabilitadas.
- Rendimiento: el paquete se divide (`build.mjs` usa `splitting`; `index.html` carga `type="module"`), así Excel solo se descarga al importar cuentas. Sin partículas dentro de la app (solo en el acceso), sin inclinación de tarjetas con el mouse.
- Importante: al compilar se crea la carpeta `public/chunks/`; hay que subirla junto con `bundle.js`.

## Transiciones del acceso más fluidas
- Las entradas y salidas del panel usan solo opacidad y movimiento (sin desenfoque animado) y el panel ya no usa `backdrop-filter`; el cambio de tamaño dura 380 ms y las sombras son más ligeras. En pruebas con el procesador 4 veces más lento, los cuadros lentos en CURP → Contraseña bajaron de 13 a 5 (oscuro) y de 5 a 0 (claro).
- Menú lateral con fondo sólido.

## Servidor: más capacidad bajo carga
- Contraseñas con `crypto.scrypt` asíncrono (antes `scryptSync` congelaba el servidor en cada inicio de sesión).
- Caché de 5 s de la sesión vigente: casi todas las peticiones ya no consultan la base de datos para validar sesión (se limpia al iniciar sesión).
- Compresión de respuestas (paquete `compression`; hay que correr `npm install`). Si no está instalado, el servidor funciona igual y avisa.
- Partes del paquete (`/chunks/`) con caché de un año; imágenes una semana.
- Índices nuevos en horarios y clases.

## Notificación de asistencia al alumno
- Asistencia general (QR de entrada/salida) y por clase (docente, o confirmada tras revisión offline): el alumno recibe "Asistencia correcta" (o "con retardo") como push, aviso en Notificaciones y notificación dentro de la app.
- No se repite en registros duplicados. Si falla el aviso, el registro de asistencia no se afecta.
- Solo `server.js` cambió; el push requiere permiso de notificaciones y claves VAPID configuradas.

## Interruptor de notificaciones (Ghost Trail)
- En Notificaciones, "Permitir notificaciones" ahora es un interruptor con la animación Ghost Trail (la perilla deja una estela). Activar: pide permiso y vincula el dispositivo. Desactivar: quita la suscripción push del dispositivo y del servidor, y deja de mostrar avisos locales.
- Si el navegador bloqueó el permiso, el interruptor se queda apagado y muestra cómo permitirlo (el navegador no deja que la app cambie un bloqueo).

## Portero, permisos y campos
- Portero: dos modos, "Escanear entrada" (abre 2 h antes de la primera clase del día y cierra cuando abre la salida) y "Escanear salida" (abre 1 h antes de que termine el primer grupo en salir). Sin horario cargado usa 07:00 y 14:10. Se valida también en el servidor (`/api/portero/ventana`). Se eliminó el botón manual: al escanear el QR (o escribir la CURP y OK) se registra directo.
- Tutor: al pedir permiso debe anexar foto de su firma (se comprime a JPG); Servicios Escolares y el tutor pueden verla con "Ver firma".
- Campos de formulario con borde marcado (oscuro en modo claro, claro en modo oscuro).

## Registro con filtros y calendario de periodos
- Entradas y salidas (alumno y tutor): filtros por periodo (semana, mes, todo) y estado (todos, con retardo, sin salida); cada día es una tarjeta resumida ("Entró 07:02 · Salió 14:10") que se abre. Retardo = entrada después de las 07:10. El tutor ya cambia de alumno con el selector de Inicio.
- Periodos escolares: calendario visual del ciclo (parciales en colores, ventanas de captura, días sin clases, marcador de hoy y "Hoy estás en el parcial N"). Se actualiza en vivo al editar las fechas.

## Sin pantallas de bienvenida
- Se quitaron las pantallas "TIBURONES" y "Control Escolar" con el botón CONTINUAR: ahora se abre directo la identificación con CURP (y la contraseña en /control-escolar).

## Campos sin línea, búsqueda por CURP y grupos
- Campos de formulario (CURP, contraseña y demás): sin línea; ahora llevan un relleno que contrasta con el fondo (claro y oscuro). Al enfocarlos aparece un aro rojo suave.
- Listas de cuentas (alumnos, tutores, docentes): la búsqueda pide solo la CURP y se quitó "Estado de cuenta".
- Grupos: en Cuentas (alumnos) y en Calificaciones, el grupo se elige después de Área y Semestre y se muestra como "Grupo A", sin la lista larga de todos los grupos mezclados.

## Diseño minimalista, horario por día y animaciones
- Tarjetas de menú sin insignias de icono ni barra de color: filas limpias con separador. Se quitó el icono junto al título de página.
- Alumno: "Mi horario escolar" muestra solo el horario por día (Lunes a Domingo). Docente/tutor conservan sus vistas.
- Animaciones de entrada escalonada, transición al cambiar de día y efecto al presionar; se desactivan en modo ligero y con "reducir movimiento".
- sw.js: sharkdark-v73.

## Login corto, fondo, Salir, asistencia docente y responsive
- Login: el paso de CURP muestra solo el campo y CONTINUAR; se quitó el texto descriptivo (se conservan Acceso de Control Escolar y Descargar acceso directo).
- Fondo con imagen (claro/oscuro, vertical/horizontal) en toda la app.
- "Salir" ahora es una fila más del menú y pide confirmación.
- Asistencia docente: tarjeta "Clase en curso" que toma automáticamente la materia y el grupo según el horario; botones Escanear y Revisar.
- Responsive: ya no hay marco de teléfono en pantallas grandes. Tablet (861-1099px) con menú deslizable a ancho completo; escritorio (1100px+) con menú lateral fijo y contenido amplio.
- sw.js: sharkdark-v74.

## Fondo de partículas, Salir en menú, notificaciones, entradas/salidas y paleta
- Todo el portal usa las mismas partículas del acceso (no en modo ligero).
- "Cerrar sesión" es una fila del menú con icono de salida y confirmación; se quitó del pie.
- Notificaciones: pestañas Hoy / Dirección / Todas; se eliminó la tarjeta con interruptor; botón "Permitir notificaciones" que desaparece al concederse.
- Registro de entradas y salidas: lista de movimientos "Nombre · entrada/salida" con fecha y hora, más reciente primero (filtros conservados).
- Se quitaron las descripciones de tarjetas de menú y subtítulos de página (Hero).
- Paleta: claro = fondo blanco, texto negro; oscuro = fondo negro, texto blanco; rojo solo en acentos. sw.js v75.

## Orden: notificaciones y toda la app
- Notificaciones: filas compactas agrupadas (Hoy / Ayer / Esta semana / Anteriores), punto rojo en no leídas, etiqueta Dirección/Sistema, se expanden al tocar y se marcan leídas solas; contador en las pestañas.
- General: separación uniforme entre bloques, tarjetas planas, títulos de tarjeta en mayúsculas pequeñas sin iconos ni barra dorada, etiquetas más pequeñas, listas con separadores. sw.js v77.

## Orden general (fase 2)
- Menú lateral en grupos: Académico, Trámites, Gestión (admin) y Cuenta (Mi cuenta, Mi QR para alumno, Cerrar sesión).
- Permisos, Reportes y Citatorios como filas con separador.
- Un solo botón rojo principal por bloque (los siguientes en contorno); formularios con etiqueta arriba y botón a ancho completo.
- Tablas en celular como bloques con etiqueta; escala tipográfica y estados vacíos uniformes; colores de etiquetas: verde correcto, ámbar retardo, rojo falta/error. sw.js v78.

- Tarjetas de menú (Asistencia, Horario, etc.): cuadro con borde fino y esquinas redondeadas; sw.js v79.
- Menú lateral: títulos de grupo en letra normal y fondo/selección rojos como antes; sw.js v80.
- Menú: sin títulos de grupo (solo separadores); tipografía de títulos, etiquetas y textos restaurada a la anterior; sw.js v81.
- Pestañas de Notificaciones y filtros: activo en rojo degradado, inactivos con borde rojo suave, texto centrado; sw.js v82.
- Horarios: solo Lunes a Viernes (sin sábado ni domingo) para alumno, tutor y docente; sw.js v83.

## Cancelar o terminar clases por grupo (solo Lic. Sara)
- Notificaciones (Lic. Sara): botón "Cancelar o terminar clases de un grupo". Elige carrera, semestre y grupo, fecha, acción (cancelar todo el día o terminar desde una hora) y motivo. Avisa por notificación a alumnos y tutores del grupo; se pueden quitar las programadas.
- Servidor: colección `cancelaciones`, rutas POST /api/admin/cancelaciones, GET /api/cancelaciones, POST /api/admin/cancelaciones/:id/borrar; el registro de asistencia se rechaza (403) para clases canceladas.
- Horario: la clase aparece tachada con la etiqueta "Cancelada" ese día; en asistencia del docente la clase cancelada no se habilita. sw.js v84.

## Portal administrativo y nuevos nombres
- "Control Escolar" como entrada es ahora "Portal administrativo" (pantalla de acceso, botón, contraseña y tipo de cuenta). Control Escolar se conserva como una cuenta administradora.
- Nombres: Lic. Sara → Servicios Escolares; Lic./Ing. Gabriela → Servicios Docentes; Portero → Prefectura (menú, encabezado, registros y mensajes). Los identificadores internos y variables de entorno no cambian. sw.js v85.

## Orden de salida al cancelar clases
- Al cancelar o terminar clases de un grupo, Prefectura puede escanear la salida de los alumnos de ese grupo desde ese momento, aunque la ventana normal de salida aún no abra. Los alumnos de otros grupos siguen con su horario normal (el servidor rechaza su salida anticipada). sw.js v86.

## Salida por clases canceladas: filtro y cierre automático
- La salida habilitada por cancelación se cierra sola cuando todos los alumnos del grupo que entraron ya registraron su salida (vuelve a regir el horario normal).
- Si la entrada sigue abierta, el escáner mantiene entrada y salida activas (modo automático). Filtro por alumno: grupo con clases canceladas que ya salió → "Ya salió"; alumno de otro grupo que ya entró → "Ya asistió". sw.js v87.

## Escáner de Prefectura: un solo botón y un registro por día
- El escáner tiene un botón "Escanear" que abre y cierra la cámara; ya no hay pestañas de entrada/salida. El servidor decide solo (modo automático): entrada, salida normal o salida anticipada por clases canceladas.
- Un alumno solo puede tener una entrada y una salida por día: después de la salida, cualquier lectura responde "Ya salió"; una segunda entrada responde "Ya asistió". En automático, sin entrada registrada y con la entrada ya cerrada, se avisa para reportarlo. sw.js v88.
- Menú lateral: fondo opaco (sin transparencia) y cada opción en cuadro con borde; sw.js v89.
