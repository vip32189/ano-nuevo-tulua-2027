# Requisitos — Recibimos el 2027

## Objetivo
Una página festiva, responsive y pública para recibir el año 2027 en Colombia, con una interfaz genérica sin nombre de ciudad.

## Requisitos funcionales
- Mostrar la cuenta regresiva hasta `2027-01-01 00:00:00` en la zona `America/Bogota` y UTC−05:00, con milisegundos.
- Sincronizar el reloj con la Hora Legal de Colombia del Instituto Nacional de Metrología (INM); indicar si está sincronizado o si se utiliza el reloj local como respaldo. Mostrar el desfase estimado y cuándo se sincronizó por última vez cuando se disponga de ellos.
- No lanzar fuegos antes de los últimos 10 segundos; emitir una ráfaga de intensidad constante por segundo en `10, 9, …, 1`. Al llegar a `00:00:00.000`, mostrar una sola salva de 100 partículas al 100%, acotada para evitar carga excesiva. Mantener el contador en `00:00.000` durante el minuto posterior; reducir gradualmente la intensidad y partir de una cadencia moderada de una ráfaga por segundo, espaciándolas hasta cero a `00:01:00.000`.
- Acompañar los fuegos con audio sintetizado breve de golpe grave, explosión y chispas; activable/silenciable desde el encabezado, silenciado inicialmente y sujeto a una pulsación por las políticas del navegador.
- Ofrecer un modo de prueba con hora simulada seleccionable que no modifique el reloj ni la configuración del dispositivo. Conservar los presets y permitir reproducir el recorrido completo desde −60 s hasta +60 s en 120 s reales, detenerlo, reiniciarlo y volver a la hora real.
- Al llegar a `2027-01-01 00:01:00` mostrar una pantalla de cierre/autodestrucción limitada a la pestaña/página. No eliminar archivos, datos, historial ni afectar el sistema.
- Alojamiento estático en GitHub Pages, sin backend.

## Requisitos de experiencia
- La vista principal presenta el estado de sincronización, el encabezado «Recibimos el 2027» y la cuenta regresiva; los controles de sonido y de prueba se mantienen como iconos discretos en el encabezado.
- Mantener el diseño nocturno festivo con énfasis dorado, adaptación a móvil/escritorio y opción de movimiento reducido.
- Explicar que la precisión de pantalla se actualiza en el navegador y depende de la red, el dispositivo y la disponibilidad de la fuente oficial.

## Pruebas de aceptación
- Comprobar cálculo a −60 s, −10 s, 0, +59.999 s y +60 s respecto de la medianoche objetivo mediante reloj simulado/pruebas de software, sin cambiar el reloj del equipo; el recorrido continuo dura 120 s y el cierre inicia exactamente a +60 s (00:01).
- Comprobar correctamente el cálculo de zona horaria UTC−05:00 y del formato de días/horas/minutos/segundos/milisegundos.
- Verificar que no haya fuegos antes de −10 s, que aumenten hasta el pico a medianoche, que disminuyan durante el minuto posterior y que aparezca la pantalla final desde +60 s.
- Ejecutar typecheck, pruebas unitarias y build estático; comprobar el manifiesto de rutas y respuesta HTTP de la página.
