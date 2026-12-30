/** Todo lo que va incrustado en el HTML final (esbuild lo convierte en base64). */
import almeria from '../datos/almeria.json';
import cerca from '../datos/almeria-cerca.jpg';
import lejos from '../datos/almeria-lejos.jpg';
import asfalto from '../datos/tex/asfalto.jpg';
import asfaltoN from '../datos/tex/asfalto_n.jpg';
import tierra from '../datos/tex/tierra.jpg';
import tierraN from '../datos/tex/tierra_n.jpg';
import grava from '../datos/tex/grava.jpg';
import gravaN from '../datos/tex/grava_n.jpg';
import plantas from '../datos/tex/plantas.webp';
export const circuitos = { almeria: { datos: almeria, img: { cerca, lejos } } };
export const comunes = { asfalto, asfaltoN, tierra, tierraN, grava, gravaN, plantas };
