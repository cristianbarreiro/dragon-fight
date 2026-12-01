# Dragon Fight ⚔️🐉

Un pequeño juego de combate por turnos construido con **HTML, CSS y JavaScript vanilla**. Sin frameworks, dependencias, build ni servidor.

## Jugar

Abre `index.html` en un navegador moderno o publica el repositorio con GitHub Pages.

## Cómo se juega

Tu objetivo es derrotar a **Ignaroth**, el dragón ancestral, antes de que reduzca tu vida a cero.

| Acción | Tecla | Efecto |
|---|---|---|
| Atacar | A | Inflige 18–25 de daño |
| Golpe cargado | Q | Consume 2 de energía e inflige 35–45 de daño |
| Curarse | E | Consume 1 de energía y recupera hasta 28 de vida |

- Comienzas con 100 puntos de vida y 3 unidades de energía.
- Recuperas 1 de energía al finalizar cada ronda.
- Ignaroth responde a cada acción con un ataque normal o un aliento de fuego.
- Puedes activar efectos de sonido desde el control inferior.

## Estructura

- `index.html`: interfaz y arena SVG.
- `style.css`: estética, animaciones y diseño responsive.
- `game.js`: estado, turnos, combate, acciones y registro de eventos.

## Decisiones

- JavaScript puro para mantener el proyecto fácil de entender y modificar.
- SVG inline para representar los personajes sin recursos externos.
- DOM y CSS para animaciones y barras de estado.
- Aleatoriedad acotada para el daño de combate.

## Licencia

MIT — puedes reutilizar y modificar este proyecto.