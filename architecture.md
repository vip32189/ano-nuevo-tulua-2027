# Arquitectura y diseño

## Arquitectura
- Aplicación web estática con React 19, TypeScript, Vite y Canvas 2D; sin backend, base de datos, login ni secretos.
- Vite usa la raíz en Preview/desarrollo y configura el prefijo `/ano-nuevo-tulua-2027/` al construir en GitHub Actions; Vite y Wouter comparten ese prefijo para que recursos, ruta inicial y 404 funcionen bajo GitHub Pages. GitHub Actions publica `dist/public` desde `main`.
- Referencia oficial consultada: Hora Legal del INM, https://horalegal.inm.gov.co/; widget oficial https://horalegalnueva.inm.gov.co/widget.html y https://horalegalnueva.inm.gov.co/inm/; dominios NTP publicados por el INM: `ntp1.inm.gov.co` y `ntp2.inm.gov.co`. La página del INM no incluye una cabecera `Access-Control-Allow-Origin` que permita leer su reloj desde GitHub Pages; un navegador tampoco implementa NTP directamente. La interfaz intenta los servicios HTTP `https://worldtimeapi.org/api/timezone/America/Bogota` y `https://timeapi.io/api/Time/current/zone?timeZone=America%2FBogota`, e indica si cae al reloj del dispositivo; estas fuentes de Internet no están certificadas por el INM.
- El destino es `2027-01-01T00:00:00-05:00` (`2027-01-01T05:00:00Z`) en la zona `America/Bogota`. El navegador calcula el contador con `Date.now()` y un offset estimado, y presenta milisegundos mediante `requestAnimationFrame`; no se promete exactitud metrológica ni submilisegundo.
- El sonido se sintetiza en el navegador con Web Audio API, combinando crack filtrado, cuerpo de explosión, golpe grave descendente y chispas breves; una ganancia maestra moderada mantiene el efecto audible sin saturar, comienza silenciado y requiere un gesto del usuario.
- Los tiempos simulados alimentan contador, transiciones y fuegos sin alterar el reloj del equipo. El modo de prueba conserva sus presets y puede reproducir, detener o reiniciar un recorrido lineal de 120 s desde `−00:01:00` hasta `+00:01:00`, avanzando con `performance.now()`. No hay fuegos antes de los últimos 10 s; en `10, 9, …, 1` se emite una ráfaga por segundo con intensidad constante. A medianoche hay una sola salva de exactamente 100 partículas al 100%; el contador sigue en `00:00.000` durante el minuto posterior, con intensidad y sonido decrecientes y una cadencia que parte de 1 ráfaga/s y se reduce hasta 1 cada 3 s. A `00:01:00` solo se cierra la vista.
- El canvas limita el trabajo de partículas en segundo plano y respeta `prefers-reduced-motion`.

## Diseño
- Estética editorial nocturna de celebración: titulares serif, dígitos monoespaciados, cielo índigo y acento oro champaña.
- La vista principal muestra exclusivamente el estado de sincronización, el encabezado «Recibimos el 2027» y el contador con milisegundos. Los controles de prueba se ocultan tras un icono.
- Los fuegos artificiales aparecen únicamente en los últimos 10 s y el minuto posterior; el crescendo y el desvanecimiento conservan contraste sin tapar la lectura del contador.
