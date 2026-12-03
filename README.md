# Dragon Fight ⚔️🐉

Un juego de combate por turnos hecho con **HTML, CSS y JavaScript vanilla**. Sin frameworks, dependencias, build ni servidor.

## Jugar

Abre `index.html` en un navegador moderno o publica el repositorio con GitHub Pages.

## Combate

Derrota a **Ignaroth**, el dragón ancestral, antes de que reduzca tu vida a cero.

| Acción | Tecla | Efecto |
|---|---|---|
| Atacar | A | Inflige 18–25 de daño; 15% de probabilidad de crítico (daño doble) |
| Golpe cargado | Q | Consume 2 de energía e inflige 35–45 de daño |
| Curarse | E | Consume 1 de energía y recupera hasta 28 de vida |
| Defender | W | Reduce un 65% el siguiente ataque recibido |

- Comienzas con 100 puntos de vida y 3 unidades de energía.
- Recuperas 1 de energía al finalizar cada ronda.
- Al bajar al 50% de vida, Ignaroth entra en **Fase II**: aumenta su daño y la frecuencia de su aliento ígneo.
- Puedes activar efectos de sonido desde el control inferior.
- El juego incluye registro de combate, animaciones, controles de teclado y diseño responsive.

## Estructura

- `index.html`: interfaz y arena SVG.
- `style.css`: estética, animaciones y diseño responsive.
- `game.js`: estado, turnos, combate, acciones y registro de eventos.

## Desarrollo

No necesita instalación. Para jugar localmente, abre `index.html`. Para publicar con GitHub Pages, configura la rama `main` y la carpeta raíz.

## Licencia

MIT — puedes reutilizar y modificar este proyecto.
