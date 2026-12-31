# Arquitectura y diseño

## Arquitectura
- Aplicación web estática con React 19, TypeScript, Vite y Canvas 2D sobre el starter `web-db-user`; solo se usa el modo estático. No requiere Express, base de datos, login ni secretos.
- Vite construye recursos relativos para que funcione tanto en Preview en raíz como bajo una ruta de proyecto de GitHub Pages. GitHub Actions publica `dist/` en Pages desde `main`.
- La hora legal oficial se toma del widget web de INM (`https://horalegalnueva.inm.gov.co/widget.html` o el widget compacto `/inm/`) con consulta de sincronización inocua desde cliente, previa comprobación de accesibilidad/CORS. Como un navegador no puede implementar NTP directamente ni inferir UTC a partir de un widget cruzado sin permiso, consultar el sitio oficial como referencia y usar una fuente HTTP de hora de terceros como alternativa si está disponible; documentar la fuente y distinguir el fallback local. Evitar declarar exactitud submilisegundo que navegador/red no pueden garantizar.
- Recalcular el objetivo de tiempo con `Date.now()` y un offset estimado; usar `requestAnimationFrame` para presentar milisegundos. La cuenta objetivo es 2027-01-01T00:00:00-05:00 (2027-01-01T05:00:00Z). Mantener la zona `America/Bogota` explícita.
- Fuente única de tiempo simulado para UI, transiciones de estado y fuegos; controles manuales no afectan el reloj del sistema.
- Canvas adaptable para fuegos artificiales, pausa/limitación de partículas cuando el tab está en segundo plano y respeto de `prefers-reduced-motion`.
- El modo final cubre el viewport en esta pestaña y declara claramente cierre local; no borra nada fuera del documento.

## Diseño aprobado
- **Movimiento:** celebración nocturna de fin de año con visual editorial, serif elegante para titulares y números tabulares de estética relojera.
- **Principios:** precisión legible; celebración dinámica sin tapar el contador; móvil primero; transparencia sobre sincronización y precisión real.
- **Color:** negro índigo y azul profundo para cielo; oro champaña como color de marca; acentos cálidos de fuegos.
- **Disposición:** composición vertical cinematográfica con ubicación/estado de hora en cabecera, título y contador dominante, línea de tiempo, controles de simulación en panel discreto.
- **Motivos:** halos orbitales dorados, sutiles líneas topográficas inspiradas en el Valle y partículas/fuegos canvas.
- **Interacción/animación:** números cambian con transición breve y estable; fuegos visibles en los intervalos aprobados; discreto acceso a modo de prueba; movimiento reducido respetado.
- **Marca:** «Tuluá recibe el 2027»; personal, precisa, luminosa; color propio: oro champaña.
- **Voz:** cálida, local y clara. Ejemplos: «Un nuevo año nace sobre el Valle» y «Sincronizado con la Hora Legal de Colombia».
