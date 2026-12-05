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
- Puedes activar efectos de sonido desde el control inferior; la preferencia también se conserva en este dispositivo.
- La partida se guarda automáticamente en el almacenamiento local del navegador y se recupera al volver a abrirla. Los turnos que están ejecutándose no se guardan a mitad de acción.
- El juego incluye registro de combate, animaciones, controles de teclado y diseño responsive.

## Pruebas

Requiere Node.js 18 o superior. Ejecuta la suite con:

```bash
node --test
```

Las reglas de combate están aisladas en `game-logic.js`, sin dependencias del navegador, para probar daño, críticos, curación, defensa, fases y validación de partidas guardadas de forma determinista. El guardado utiliza una versión de esquema y descarta datos inválidos. La validación contempla también victorias con un golpe letal durante la Fase I y derrotas antes de que el dragón alcance la Fase II.

## Estructura

- `index.html`: interfaz y arena SVG.
- `style.css`: estética, animaciones y diseño responsive.
- `game.js`: interfaz, estado visual, turnos, animaciones y registro de eventos.
- `game-logic.js`: reglas puras del combate y cálculos deterministas.
- `tests/game-logic.test.js`: pruebas unitarias con el runner nativo de Node.js.

## Desarrollo

No necesita instalación. Para jugar localmente, abre `index.html`. Para publicar con GitHub Pages, configura la rama `main` y la carpeta raíz.

## Licencia

MIT — puedes reutilizar y modificar este proyecto.
