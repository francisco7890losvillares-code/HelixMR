# Tandas

Juego de motos en circuito para el navegador, con física medianamente realista: cinco motos, la **Kawasaki Ninja ZX-6R (636)**, la **ZX-6R Cup de 2004** y, en versión Superbikes, la **Honda CBR1000RR de 2005**, la **Ducati 999RS de 2006** y la **Suzuki GSX-R1000 de 2007**, y dos circuitos, el de **Almería** y el **Circuit d’Alcarràs**.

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
| Volver a la pista, un poco antes de la curva (en boxes, al garaje) | R | Select | «Volver a pista» |
| Neumáticos y suspensión | T | | |
| Línea de trazada | L | | |
| Marcador completo, esencial o ninguno | H | | |
| Silencio | M | | |
| Pausa | P o Esc | Start | «Pausa» |

Los menús también se manejan con el mando: cruceta o stick para moverse, A para aceptar, B para volver y LB y RB para cambiar de pestaña.

**Niveles.** *Fácil*: la moto sigue la trazada y frena sola si llegas pasado; es muy difícil caerse. *Normal*: llevas tú la dirección, el gas y el freno, con ayuda para mantener la línea y un margen para corregir antes de caerte. *Pro*: pides la inclinación directamente, cambias a mano y llevas poca electrónica y muy poco margen. Cada ayuda se puede poner y quitar por separado en Ajustes.

**Caídas.** El límite de inclinación está siempre puesto, así que por tumbar de más no te caes. Sí te caes por insistir con el freno o el gas con la moto tumbada, porque salen del mismo agarre que la sujeta, y en la grava, que casi no agarra, por frenar o por seguir girando. Antes, la moto aguanta un rato y avisa: en pantalla sale lo que hay que soltar, con una barra que se va acortando, y el mando vibra. Si lo sueltas a tiempo, la salvas. Pidiendo el doble de lo que cabe, ese margen es de unos cuatro segundos en *Fácil*, dos en *Normal* y menos de uno en *Pro*, y se elige en Ajustes → Conducción → «Margen antes de caerte».

Si te caes, en dos segundos (o antes, con un golpe de gas) estás otra vez rodando, un poco antes de la curva y con las gomas como las llevabas. La vuelta sigue contando. Si fallas dos veces seguidas en el mismo sitio, la segunda vez apareces justo donde te saliste.

**Salir a pista.** La primera vuelta empieza dentro del garaje, con las gomas templadas. Con dar gas basta: la moto sigue sola la calle de boxes, limitada a 60 km/h, y el tiempo empieza al pasar por meta. En la pausa están «Volver al box» y «Vuelta lanzada», que te deja en marcha a la salida de la última curva. También se entra al garaje parándose delante.

**Circuitos.** Se eligen en el menú, con su dibujo. Cada moto guarda su mejor vuelta, y el fantasma, en cada uno.

**Cámaras.** Tercera persona, dentro del casco y manillar. «Ver una vuelta» añade la de televisión.

**La moto de cerca.** En el menú, «Verla de cerca y elegir colores»: se gira, se acerca y se elige entre diez decoraciones, con piloto o sin él. Cada moto guarda la suya.

## Puesta a punto

Desde el menú o desde la pausa. En el menú y en el garaje se monta al momento; rodando, al volver al box. Cada moto guarda la suya y «Dejarlo de serie» lo deshace todo.

| | Qué se toca |
|---|---|
| **Neumáticos** | calle, pista con dibujo, slick medio (el de serie) o slick blando; presión en frío de cada rueda, de 0,05 en 0,05 bar |
| **Horquilla** y **amortiguador** | muelle, precarga, compresión, extensión y altura de cada lado |
| **Resto** | amortiguador de dirección, corona y fuerza de cada freno |

La presión sube al calentarse la goma. Si pasa de la ideal, el neumático se abomba: pisa menos, agarra menos y se calienta menos. Si no llega, se aplasta: la carcasa se mueve, la dirección se vuelve perezosa y la goma se calienta de más. Se ve en el dibujo de la puesta a punto, en el marcador y en la propia moto.

Vueltas de la ZX-6R en Almería, en modo guiado, con el gas a fondo:

| Neumático | 2.ª vuelta | 4.ª vuelta |
|---|---|---|
| Calle | 2:01,6 | 2:02,3 |
| Pista con dibujo | 1:57,2 | 1:57,2 |
| Slick medio | 1:55,0 | 1:55,0 |
| Slick blando | 1:53,7 | 1:55,6 |

| Presión, con el slick medio | −0,50 bar | −0,25 | la recomendada | +0,25 | +0,50 |
|---|---|---|---|---|---|
| Mejor vuelta de seis | 2:00,1 | 1:55,1 | 1:54,7 | 1:56,2 | 2:02,5 |

## Electrónica en marcha

Cinco ajustes que se cambian sin parar, como en una moto de carreras. Más nivel es siempre más de eso.

| | Niveles | Qué cambia |
|---|---|---|
| **TC**, control de tracción | 0 a 5 | cuánto deja patinar la trasera al abrir gas |
| **ABS** | 0 a 3 | 1 sólo delante, 2 pista, 3 calle; con 0 se puede bloquear |
| **AC**, anticaballito | 0 a 3 | cuánto deja levantar la rueda delantera |
| **FM**, freno motor | 1 a 5 | cuánto retiene al cortar gas |
| **POT**, potencia | 1 a 3 | lluvia, media y toda |

Lo que hace cada nivel, medido con `pruebas/electronica.mjs` con el margen antes de caerte en «Normal». Se cambia sólo ese ajuste; el resto se queda en su nivel normal (TC 3, ABS 2, AC 2, FM 3, POT 3):

| | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| **TC**: a fondo en 1ª a 46°, goma caliente | caída a los 0,6 s | se cruza 6° | 3° | 3° | 3°, y sale algo más lenta | 3°, y más lenta |
| **TC**: lo mismo, goma fría | caída a los 0,5 s | caída a los 2,4 s | se cruza 6° | 3° | 3° | 3° |
| **ABS**: de 200 a 0 km/h, a fondo | da la voltereta | 139 m | 140 m | 143 m | | |
| **ABS**: insistiendo con el freno a 45° | caída a los 0,5 s | caída a los 1,6 s | caída a los 2,4 s | aguanta, de 126 a 56 km/h | | |
| **AC**: rueda delantera, a fondo en 1ª | vuelca a los 1,2 s | sube 32 cm | 12 cm | 4 cm | | |
| **AC**: 0 a 100 km/h | | 4,1 s | 3,6 s | 4,0 s | | |
| **FM**: de 160 a 100 km/h sin gas, en 3ª | | 10,7 s | 8,0 s | 6,2 s | 5,4 s | 4,9 s |
| **POT**: 0 a 200 km/h | | 15,7 s | 10,6 s | 9,6 s | | |

## Qué simula

- **Chasis**: once grados de libertad resueltos mil veces por segundo. Las dos suspensiones, la dirección y cada rueda se mueven por separado, así que el peso pasa de una rueda a otra al frenar y al acelerar, la horquilla se hunde, la moto se encabrita y la rueda trasera se levanta porque lo piden las fuerzas, no porque esté animado.
- **Neumáticos**: Fórmula Mágica con agarre combinado (frenar y tumbar gastan del mismo agarre), empuje por caída, longitudes de relajación, sensibilidad a la carga, desgaste, presión del aire y temperatura en tres bandas: izquierda, centro y derecha. Cada compuesto tiene su ventana de temperatura.
- **Motor y transmisión**: curva de par de cada moto, embrague, inercia, freno motor y sus seis relaciones.
- **Electrónica**: control de tracción, ABS, anticaballito, freno motor y mapas de potencia, por niveles y en marcha, más un límite de inclinación siempre puesto, que baja cuando las gomas agarran menos.
- **Pista**: altura, peralte, pianos, tierra, grava y escapatorias, cada uno con su agarre.

Cifras medidas con `pruebas/banco.mjs`:

| | ZX-6R | ZX-6R Cup | CBR1000RR | 999RS | GSX-R1000 |
|---|---|---|---|---|---|
| 0 a 100 km/h | 3,6 s | 3,3 s | 3,2 s | 3,1 s | 3,2 s |
| 0 a 200 km/h | 9,6 s | 8,4 s | 6,7 s | 6,9 s | 6,8 s |
| Velocidad punta | 255 km/h | 265 km/h | 310 km/h | 289 km/h | 311 km/h |
| Frenada desde 100 km/h | 38,2 m | 38,3 m | 37,6 m | 37,3 m | 38,3 m |
| Horquilla hundida al frenar | 117 mm | 94 mm | 105 mm | 105 mm | 105 mm |
| Curva sostenida a 50° | 1,15 g | 1,14 g | 1,12 g | 1,12 g | 1,12 g |
| Mejor vuelta del piloto automático en Almería | 1:53,0 | 1:52,3 | 1:52,8 | 1:52,8 | 1:52,6 |

El piloto automático usa el mismo margen de agarre con todas y apenas aprovecha los casi 200 CV de las Superbikes.

De la ZX-6R, lo que Kawasaki no publica (inercias, muelles, rigidez y agarre de la goma) está **estimado** con valores habituales en una supersport de 600. Los números de las demás son los de sus mods para GP Bikes.

## Construir

Hace falta Node 20 o posterior.

```sh
npm install
node herramientas/construye.mjs      # deja el juego en dist/tandas.html
```

Deja además `dist/web/`, la versión para servir por internet: `index.html` lleva las dos Kawasaki y cada moto de más va aparte, en `motos/`, y se baja al elegirla. Esa carpeta no se guarda en el repositorio. `dist/tandas.html` lleva todo dentro.

## Probar

```sh
node pruebas/banco.mjs               # aceleración, frenada y curva
node pruebas/electronica.mjs         # qué cambia cada nivel de la electrónica
node pruebas/limites.mjs             # situaciones límite, con y sin ayudas
node pruebas/vuelta.mjs 1.0          # vueltas del piloto automático a ese ritmo
node pruebas/teclado.mjs teclas 0.75 1   # jugador simulado (teclas, guiado, unDedo o libre), nivel y semilla
node pruebas/jugador.mjs tabla       # caídas por vuelta de jugadores que se equivocan como una persona, en cada nivel
node pruebas/vuelve.mjs              # vuelta a la pista tras una caída, desde cualquier punto
node pruebas/box.mjs                 # salida del garaje hasta la primera curva, con cada moto y cada nivel
node pruebas/pista.mjs               # superficies, pianos, escapatorias y protecciones
node pruebas/malla.mjs               # geometría del circuito
node pruebas/navegador.mjs controles # el juego entero en un navegador; hace falta Playwright
node pruebas/navegador.mjs aparte    # la versión web: motos que se bajan aparte, con la red fallando a propósito
```

Las de física usan la ZX-6R en Almería; con `MOTO=zx6rcup` o `MOTO=cbr1000rr05` delante, otra moto, y con `PISTA=alcarras`, el Circuit d’Alcarràs. En `teclado.mjs` y `box.mjs`, `REG='{"goma":"blando","pd":4}'` cambia la puesta a punto, con los nombres de `src/fisica/reglaje.js`.

`navegador.mjs` tiene doce pruebas: `teclado`, `controles` (reasignar teclas y botones), `mando` (con uno simulado), `tactil`, `moto` (expositor y colores), `motos` (elegir moto), `circuitos` (cambiar de circuito), `box` (salir del garaje, vuelta lanzada y volver), `taller` (puesta a punto), `caidas` (margen, avisos y vuelta a la pista) `marco` (el juego dentro de otra página) y `aparte` (las motos que se bajan al elegirlas).

## Carpetas

| | |
|---|---|
| `src/fisica/` | moto, neumático, puesta a punto, electrónica, cambio y álgebra |
| `src/motos/` | una ficha física por moto (masas, geometría, suspensiones, goma y motor) y `catalogo.js`, con las que se pueden elegir |
| `src/circuitos/` | `catalogo.js`, con los circuitos que se pueden elegir |
| `src/pista/` | trazado, superficies, boxes, choques y piloto automático |
| `src/vista/` | escena, garaje, materiales, moto y piloto animados, neumáticos que se deforman, cámaras y efectos |
| `src/vista/paisajes/` | lo que se ve alrededor de cada circuito: edificios, muros, vallas, carteles y vegetación; `piezas.js` tiene lo que comparten |
| `src/sonido/`, `src/ui/` | motor sintetizado; marcador, menús y puesta a punto |
| `src/asistente.js` | ayudas de conducción |
| `src/controles.js`, `src/entrada.js` | qué tecla o botón hace cada cosa; lectura de teclado, mando y pantalla táctil |
| `src/descarga.js` | botón «Descargar el juego» cuando se juega como artefacto de Claude |
| `herramientas/circuito/` | descarga los datos abiertos de un circuito real y lo construye |
| `herramientas/modelos/` | modelos 3D hechos por código con Blender (`bpy`): `zx6r.py` y `zx6rcup.py` montan cada moto, con su carrocería y con la mecánica y el puesto de mando que comparten; `hojas.py` curva las chapas de la Cup a partir de sus piezas planas; `piloto.py` hace el piloto, con el dorsal de cada moto. `superbikes.py` tiene lo que comparten las Superbikes, `carena.py` sus herramientas de carrocería y `cbr1000rr.py`, `ducati999.py` y `gsxr1000.py` lo propio de cada una |
| `herramientas/adelgaza.mjs` | quita vértices repetidos y comprime los modelos |
| `herramientas/texturas/`, `herramientas/fuentes/` | suelos, vegetación y cifras del marcador |

**Otra moto** necesita una ficha como `src/motos/zx6r.js`, un modelo como el que hace `herramientas/modelos/zx6r.py` (en `datos/motos/`; en `.tnd`, ya comprimido, se baja aparte) y una línea en `src/motos/catalogo.js`. **Otro circuito** necesita una configuración como `herramientas/circuito/alcarras.json` (los pasos están al principio de `descargar.py` y `construir.py`), un paisaje como `src/vista/paisajes/alcarras.js` y una línea en `src/circuitos/catalogo.js`, en `src/vista/escenario.js` y en `herramientas/construye.mjs`.

## Datos y licencias

- **ZX-6R Cup 2004**: basada en el mod «ZX6R CUP V0.1» de X1mk_Z3 para GP Bikes. De él salen los números de su ficha y su aspecto; el modelo, los dibujos y el sonido se han hecho de nuevo, y aquí no hay ningún archivo suyo.
- **Honda CBR1000RR 2005, Ducati 999RS 2006 y Suzuki GSX-R1000 2007**: los números de sus fichas salen del mod «Superbikes v0.4» de Javiliyors para GP Bikes. Su aspecto se ha hecho midiendo fotografías de las motos reales; aquí no hay ningún archivo del mod ni ninguna foto.
- **Circuit d’Alcarràs**: los bordes de la pista, los pianos, la grava, los muros y los boxes están medidos en el mod «Circuito Alcarras V2» de JCS726 para GP Bikes. El trazado y el relieve salen de los datos abiertos de abajo, y aquí no hay ningún archivo del mod.
- **Trazado, edificios y caminos**: © colaboradores de OpenStreetMap, licencia ODbL. `datos/almeria.json` y `datos/alcarras.json` son bases de datos derivadas y se distribuyen con la misma licencia.
- **Relieve**: Copernicus DEM GLO-30, © DLR e.V. 2010-2014 y © Airbus Defence and Space GmbH 2014-2018, proporcionado en el marco de COPERNICUS por la Unión Europea y la ESA; todos los derechos reservados.
- **Color del terreno**: contiene datos modificados de Copernicus Sentinel 2024.
- **Letra**: Saira Condensed, licencia OFL 1.1 (`datos/fuentes/OFL.txt`). «Tandas Cifras» es una versión modificada, con la misma licencia.
- **Bibliotecas**: three.js (MIT), delaunator (ISC) y robust-predicates (dominio público).

En Almería, el ancho exacto de la pista, los pianos y las escapatorias son una aproximación: no salen de una medición. Los modelos, las texturas y los sonidos están hechos para este juego y los anunciantes del muro son inventados.

Proyecto de aficionado, sin relación con las marcas de las motos, con el Circuito de Almería ni con el Circuit d’Alcarràs. Las marcas pertenecen a sus dueños.
