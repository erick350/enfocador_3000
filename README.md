# Enfocador 3000

Extensión Manifest V3 para Chromium que reduce distracciones ocultando contenido elegido y bloqueando sitios durante sesiones de estudio.

## Funciones

- Incluye filtros iniciales para YouTube Shorts, Instagram Reels y Facebook Reels.
- Permite agregar otros dominios, definir filtros mediante selectores CSS y decidir si se aplican siempre o solo durante el estudio.
- Cada sitio puede bloquearse por completo durante el estudio. El Pomodoro alterna entre estudio y descanso.
- Incluye un bloqueo de red básico para dominios de publicidad conocidos, configurable para funcionar siempre o solo durante el estudio.
- Los permisos de sitios personalizados se solicitan al agregarlos y se pueden revocar al quitarlos.

## Agregar un filtro personalizado

1. Abre el popup y agrega la dirección de la página. Confirma el permiso de acceso al dominio.
2. En la tarjeta del sitio, escribe un nombre para el contenido y un selector CSS que identifique los elementos a ocultar.
3. Elige si el filtro funciona siempre o únicamente durante el estudio y pulsa **Agregar filtro**.

El selector puede probarse desde las herramientas de desarrollador del sitio con `document.querySelectorAll("TU_SELECTOR")`. La extensión solo oculta los elementos que coinciden; no modifica ni envía el contenido de la página.

El bloqueo de anuncios utiliza reglas de red de Manifest V3 y una lista pequeña de servidores publicitarios. No reemplaza una lista especializada como EasyList y puede afectar funciones de páginas que dependan de esos servidores; se puede apagar desde el popup.

Para instalarla localmente, abre `chrome://extensions`, activa el modo de desarrollador y carga esta carpeta como extensión descomprimida.
