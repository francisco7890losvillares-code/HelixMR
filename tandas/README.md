# Tandas

Juego de motos en circuito para el navegador, con física medianamente realista. Primer boceto: una **Kawasaki Ninja ZX-6R (636)** en el **Circuito de Almería**.

## Jugar

Abre `dist/tandas.html` con doble clic en Chrome, Edge, Firefox o Safari al día. Es un solo archivo: no hay que instalar nada ni hace falta internet.

| | Teclado | Mando | Pantalla táctil |
|---|---|---|---|
| Gas | ↑ o W | Gatillo derecho | Pedal «Gas» |
| Frenar | ↓ o S | Gatillo izquierdo | Pedal «Freno» |
| Freno trasero | Espacio | B | |
| Inclinar | ← → o A D | Stick izquierdo | Arrastrar con el pulgar izquierdo |
| Subir y bajar marcha | E y Q | A y X | + y − (con cambio manual) |
| Cambiar de cámara | C o 1 a 4 | Y | «Cámara» |
| Mirar atrás | B | Pulsar un stick | |
| Volver a la pista | R | Select | «Volver a pista» |
| Línea de trazada | L | Cruceta arriba | |
| Telemetría | T | Cruceta abajo | |
| Quitar el marcador | H | | |
| Silencio | M | | |
| Pausa | Esc | Start | «Pausa» |

**Niveles.** *Fácil*: la moto sigue la trazada y frena sola si llegas pasado. *Normal*: llevas tú la dirección, el gas y el freno, con ayuda para mantener la línea, ABS y control de tracción. *Pro*: pides la inclinación directamente, cambias a mano y te puedes caer por pasarte de tumbar, de freno o de gas. Cada ayuda se puede poner y quitar por separado en Ajustes.

**Cámaras.** Tercera persona, dentro del casco, manillar y televisión.

## Qué simula

- **Chasis**: once grados de libertad resueltos mil veces por segundo. Las dos suspensiones, la dirección y cada rueda se mueven por separado, así que el peso pasa de una rueda a otra al frenar y al acelerar, la horquilla se hunde, la moto se encabrita y la rueda trasera se levanta porque lo piden las fuerzas, no porque esté animado.
- **Neumáticos**: Fórmula Mágica con agarre combinado (frenar y tumbar gastan del mismo agarre), empuje por caída, longitudes de relajación, sensibilidad a la carga, desgaste y temperatura en tres bandas: izquierda, centro y derecha.
- **Motor y transmisión**: curva de par del 636, embrague, inercia, freno motor y las seis relaciones de catálogo.
- **Electrónica**: ABS, control de tracción, anticaballitos y límite de inclinación.
- **Pista**: altura, peralte, pianos, tierra, grava y escapatorias, cada uno con su agarre.

Cifras medidas con `pruebas/banco.mjs`:

| | |
|---|---|
| 0 a 100 km/h | 3,5 s |
| 0 a 200 km/h | 9,3 s |
| Velocidad punta | 255 km/h |
| Frenada de 99 a 0 km/h | 38,8 m, con la horquilla hundida 117 mm |
| Curva sostenida a 50° | 1,15 g |
| Vuelta del piloto automático | 1:55,6 |

Lo que Kawasaki no publica (inercias, muelles, rigidez y agarre de la goma) está **estimado** con valores habituales en una supersport de 600.

## Construir

Hace falta Node 20 o posterior.

```sh
npm install
node herramientas/construye.mjs      # deja el juego en dist/tandas.html
```

## Probar

```sh
node pruebas/banco.mjs               # aceleración, frenada y curva
node pruebas/limites.mjs             # situaciones límite, con y sin ayudas
node pruebas/vuelta.mjs 1.0          # vueltas del piloto automático a ese ritmo
node pruebas/teclado.mjs teclas 0.75 1   # jugador simulado (teclas, guiado, unDedo o libre), nivel y semilla
node pruebas/pista.mjs               # superficies, pianos, escapatorias y protecciones
node pruebas/malla.mjs               # geometría del circuito
```

## Carpetas

| | |
|---|---|
| `src/fisica/` | moto, neumático, cambio y álgebra |
| `src/motos/zx6r.js` | ficha física de la ZX-6R: masas, geometría, suspensiones, goma y motor |
| `src/pista/` | circuito, superficies, choques y piloto automático |
| `src/vista/` | escena, materiales, moto y piloto animados, cámaras y efectos |
| `src/sonido/`, `src/ui/` | motor sintetizado, marcador y menús |
| `src/asistente.js`, `src/entrada.js` | ayudas de conducción; teclado, mando y pantalla táctil |
| `herramientas/circuito/` | descarga los datos abiertos de un circuito real y lo construye |
| `herramientas/modelos/` | modelos 3D de la moto y del piloto, hechos por código con Blender (`bpy`) |
| `herramientas/texturas/`, `herramientas/fuentes/` | suelos, vegetación y cifras del marcador |

**Otra moto** necesita una ficha como `src/motos/zx6r.js` y un modelo como `herramientas/modelos/zx6r.py`. **Otro circuito** necesita una configuración como `herramientas/circuito/almeria.json`; los pasos están al principio de `descargar.py` y `construir.py`.

## Datos y licencias

- **Trazado, edificios y caminos**: © colaboradores de OpenStreetMap, licencia ODbL. `datos/almeria.json` es una base de datos derivada y se distribuye con la misma licencia.
- **Relieve**: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, proporcionado en el marco de COPERNICUS por la Unión Europea y la ESA; todos los derechos reservados.
- **Color del terreno**: contiene datos modificados de Copernicus Sentinel 2024.
- **Letra**: Saira Condensed, licencia OFL 1.1 (`datos/fuentes/OFL.txt`). «Tandas Cifras» es una versión modificada, con la misma licencia.
- **Bibliotecas**: three.js (MIT), delaunator (ISC) y robust-predicates (dominio público).

El ancho exacto de la pista, los pianos y las escapatorias son una aproximación: no salen de una medición. Los modelos, las texturas y los sonidos están hechos para este juego y los anunciantes del muro son inventados.

Proyecto de aficionado, sin relación con Kawasaki ni con el Circuito de Almería. Las marcas pertenecen a sus dueños.
