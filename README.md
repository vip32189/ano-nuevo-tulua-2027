# Tuluá recibe el 2027

Cuenta regresiva festiva para recibir el 1 de enero de 2027 en Tuluá, Valle del Cauca. Interfaz React + TypeScript + Vite, sin backend ni datos del usuario.

## Desarrollo, pruebas y build

```sh
pnpm install --frozen-lockfile
pnpm dev:static
pnpm test
pnpm check
pnpm build:static
```

## GitHub Pages

El workflow `.github/workflows/pages.yml` construye y despliega `dist/public` al hacer push a `main`. En la configuración del repositorio, elegir **Settings → Pages → Build and deployment → GitHub Actions**. Al terminar el primer workflow, GitHub mostrará la URL del sitio.

## Hora legal y precisión

El reloj oficial del Instituto Nacional de Metrología (INM) está disponible desde el control «Hora legal INM» como widget oficial de referencia. El INM no concede CORS para leer su endpoint horario desde otro dominio, así que una página estática de GitHub Pages no puede extraer esa lectura directamente ni abrir una conexión NTP desde JavaScript. Por eso el contador consulta una referencia horaria de Internet (no es una fuente certificada por INM) y cae al reloj del dispositivo si la API no está disponible. La cifra de milisegundos es la resolución de presentación del navegador; no representa exactitud metrológica ni garantiza sincronización submilisegundo.

El modo de prueba simula la fecha exclusivamente dentro de la página. A las 00:01, el estado final es un cierre visual local: no elimina archivos, datos ni modifica el dispositivo.
