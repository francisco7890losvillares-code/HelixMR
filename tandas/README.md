# Tandas

Juego de motos en circuito para el navegador, con física medianamente realista: dos motos, la **Kawasaki Ninja ZX-6R (636)** y la **ZX-6R Cup de 2004**, en el **Circuito de Almería**.

## Jugar

Abre `dist/tandas.html` con doble clic en Chrome, Edge, Firefox o Safari al día. Es un solo archivo: no hay que instalar nada ni hace falta internet. El mando se conecta por USB o Bluetooth y el navegador lo ve en cuanto pulsas uno de sus botones.

Estos son los controles de serie. **Todos se pueden cambiar** en Ajustes → Controles, con dos teclas y dos botones por acción, y se guardan en el navegador.

| | Teclado | Mando | Pantalla táctil |
|---|---|---|---|
| Gas | ↑ o W | RT / R2 | Pedal «Gas» |
| Freno delantero | ↓ o S | LT / L2 | Pedal «Freno» |
| Freno trasero | Espacio | B / ○ | |
| Inclinar | ← → o A D | Stick izquierdo | Arrastrar con el otro pulgar |
| Subir y bajar marcha | E y Q | A y X (✕ y □), o RB y LB | «Subir» y «Reducir», con cambio manual |
| Electrónica: elegir ajuste | F y V, o 1 a 5 | Cruceta ↓ y ↑ | Botón del centro, sobre los pedales |
| Electrónica: subir y bajar nivel | X y Z | Cruceta → y ← | + y − |
| Cambiar de cámara | C | Y / △ | «Cámara» |
| Mirar atrás | B | Stick derecho hacia abajo, o pulsarlo | |
| Volver a la pista | R | Select | «Volver a pista» |
| Neumáticos y suspensión | T | | |
| Línea de trazada | L | | |
| Marcador completo, esencial o ninguno | H | | |
| Silencio | M | | |
| Pausa | P o Esc | Start | «Pausa» |

Los menús también se manejan con el mando: cruceta o stick para moverse, A para aceptar, B para volver y LB y RB para cambiar de pestaña.

**Niveles.** *Fácil*: la moto sigue la trazada y frena sola si llegas pasado. *Normal*: llevas tú la dirección, el gas y el freno, con ayuda para mantener la línea y un límite de inclinación. *Pro*: pides la inclinación directamente, cambias a mano y te puedes caer por pasarte de tumbar, de freno o de gas. Cada ayuda se puede poner y quitar por separado en Ajustes.

**Cámaras.** Tercera persona, dentro del casco y manillar. «Ver una vuelta» añade la de televisión.

**La moto de cerca.** En el menú, «Verla de cerca y elegir colores»: se gira, se acerca y se elige entre ocho decoraciones, con piloto o sin él. Cada moto guarda la suya.

## Electrónica en marcha

Cinco ajustes que se cambian sin parar, como en una moto de carreras. Más nivel es siempre más de eso.

| | Niveles | Qué cambia |
|---|---|---|
| **TC**, control de tracción | 0 a 5 | cuánto deja patinar la trasera al abrir gas |
| **ABS** | 0 a 3 | 1 sólo delante, 2 pista, 3 calle; con 0 se puede bloquear |
| **AC**, anticaballito | 0 a 3 | cuánto deja levantar la rueda delantera |
| **FM**, freno motor | 1 a 5 | cuánto retiene al cortar gas |
| **POT**, potencia | 1 a 3 | lluvia, media y toda |

Lo que hace cada nivel, medido con `pruebas/electronica.mjs`. Se cambia sólo ese ajuste; el resto se queda en su nivel normal (TC 3, ABS 2, AC 2, FM 3, POT 3):

| | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| **TC**: a fondo en 1ª a 46°, goma fría | caída a los 0,4 s | caída a los 0,6 s | se cruza 9° | 6° | 3° | 3°, y sale algo más lenta |
| **ABS**: de 200 a 0 km/h, a fondo | da la voltereta | 139 m | 140 m | 144 m | | |
| **AC**: rueda delantera, a fondo en 1ª | vuelca a los 1,5 s | sube 32 cm | 12 cm | 4 cm | | |
| **AC**: 0 a 100 km/h | | 4,1 s | 3,6 s | 4,0 s | | |
| **FM**: de 160 a 100 km/h sin gas, en 3ª | | 10,7 s | 8,0 s | 6,2 s | 5,3 s | 4,5 s |
| **POT**: 0 a 200 km/h | | 15,0 s | 10,3 s | 9,4 s | | |

## Qué simula

- **Chasis**: once grados de libertad resueltos mil veces por segundo. Las dos suspensiones, la dirección y cada rueda se mueven por separado, así que el peso pasa de una rueda a otra al frenar y al acelerar, la horquilla se hunde, la moto se encabrita y la rueda trasera se levanta porque lo piden las fuerzas, no porque esté animado.
- **Neumáticos**: Fórmula Mágica con agarre combinado (frenar y tumbar gastan del mismo agarre), empuje por caída, longitudes de relajación, sensibilidad a la carga, desgaste y temperatura en tres bandas: izquierda, centro y derecha.
- **Motor y transmisión**: curva de par de cada moto, embrague, inercia, freno motor y sus seis relaciones.
- **Electrónica**: control de tracción, ABS, anticaballito, freno motor y mapas de potencia, por niveles y en marcha, más un límite de inclinación que se puede quitar.
- **Pista**: altura, peralte, pianos, tierra, grava y escapatorias, cada uno con su agarre.

Cifras medidas con `pruebas/banco.mjs`:

| | ZX-6R | ZX-6R Cup |
|---|---|---|
| 0 a 100 km/h | 3,6 s | 3,3 s |
| 0 a 200 km/h | 9,4 s | 8,1 s |
| Velocidad punta | 255 km/h | 264 km/h |
| Frenada de 99 a 0 km/h | 38,7 m, con la horquilla hundida 117 mm | 38,7 m, con la horquilla hundida 92 mm |
| Curva sostenida a 50° | 1,15 g | 1,14 g |
| Vuelta del piloto automático | 1:55,7 | 1:55,0 |

De la ZX-6R, lo que Kawasaki no publica (inercias, muelles, rigidez y agarre de la goma) está **estimado** con valores habituales en una supersport de 600. Los números de la ZX-6R Cup son los de su mod para GP Bikes.

## Construir

Hace falta Node 20 o posterior.

```sh
npm install
node herramientas/construye.mjs      # deja el juego en dist/tandas.html
```

## Probar

```sh
node pruebas/banco.mjs               # aceleración, frenada y curva
node pruebas/electronica.mjs         # qué cambia cada nivel de la electrónica
node pruebas/limites.mjs             # situaciones límite, con y sin ayudas
node pruebas/vuelta.mjs 1.0          # vueltas del piloto automático a ese ritmo
node pruebas/teclado.mjs teclas 0.75 1   # jugador simulado (teclas, guiado, unDedo o libre), nivel y semilla
node pruebas/pista.mjs               # superficies, pianos, escapatorias y protecciones
node pruebas/malla.mjs               # geometría del circuito
node pruebas/navegador.mjs controles # el juego entero en un navegador; hace falta Playwright
```

Las de física usan la ZX-6R; con `MOTO=zx6rcup` delante, la ZX-6R Cup.

`navegador.mjs` tiene siete pruebas: `teclado`, `controles` (reasignar teclas y botones), `mando` (con uno simulado), `tactil`, `moto` (expositor y colores), `motos` (elegir moto) y `marco` (el juego dentro de otra página).

## Carpetas

| | |
|---|---|
| `src/fisica/` | moto, neumático, cambio y álgebra |
| `src/motos/` | una ficha física por moto (masas, geometría, suspensiones, goma y motor) y `catalogo.js`, con las que se pueden elegir |
| `src/pista/` | circuito, superficies, choques y piloto automático |
| `src/vista/` | escena, materiales, moto y piloto animados, cámaras y efectos |
| `src/sonido/`, `src/ui/` | motor sintetizado, marcador y menús |
| `src/asistente.js` | ayudas de conducción |
| `src/controles.js`, `src/entrada.js` | qué tecla o botón hace cada cosa; lectura de teclado, mando y pantalla táctil |
| `src/descarga.js` | botón «Descargar el juego» cuando se juega como artefacto de Claude |
| `herramientas/circuito/` | descarga los datos abiertos de un circuito real y lo construye |
| `herramientas/modelos/` | modelos 3D hechos por código con Blender (`bpy`): `zx6r.py` y `zx6rcup.py` montan cada moto, con su carrocería y con la mecánica y el puesto de mando que comparten; `hojas.py` curva las chapas de la Cup a partir de sus piezas planas; `piloto.py` hace el piloto, con el dorsal de cada moto |
| `herramientas/texturas/`, `herramientas/fuentes/` | suelos, vegetación y cifras del marcador |

**Otra moto** necesita una ficha como `src/motos/zx6r.js`, un modelo como el que hace `herramientas/modelos/zx6r.py` (en `datos/motos/`) y una línea en `src/motos/catalogo.js`. **Otro circuito** necesita una configuración como `herramientas/circuito/almeria.json`; los pasos están al principio de `descargar.py` y `construir.py`.

## Datos y licencias

- **ZX-6R Cup 2004**: basada en el mod «ZX6R CUP V0.1» de X1mk_Z3 para GP Bikes. De él salen los números de su ficha y su aspecto; el modelo, los dibujos y el sonido se han hecho de nuevo, y aquí no hay ningún archivo suyo.
- **Trazado, edificios y caminos**: © colaboradores de OpenStreetMap, licencia ODbL. `datos/almeria.json` es una base de datos derivada y se distribuye con la misma licencia.
- **Relieve**: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, proporcionado en el marco de COPERNICUS por la Unión Europea y la ESA; todos los derechos reservados.
- **Color del terreno**: contiene datos modificados de Copernicus Sentinel 2024.
- **Letra**: Saira Condensed, licencia OFL 1.1 (`datos/fuentes/OFL.txt`). «Tandas Cifras» es una versión modificada, con la misma licencia.
- **Bibliotecas**: three.js (MIT), delaunator (ISC) y robust-predicates (dominio público).

El ancho exacto de la pista, los pianos y las escapatorias son una aproximación: no salen de una medición. Los modelos, las texturas y los sonidos están hechos para este juego y los anunciantes del muro son inventados.

Proyecto de aficionado, sin relación con Kawasaki ni con el Circuito de Almería. Las marcas pertenecen a sus dueños.
