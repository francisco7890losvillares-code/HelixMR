/** Motos que se pueden elegir, en el orden del menú. Para añadir una: su ficha, su modelo en datos/motos y una línea aquí. */
import { ZX6R } from './zx6r.js';
import { ZX6RCUP } from './zx6rcup.js';

export const MOTOS = { [ZX6R.id]: ZX6R, [ZX6RCUP.id]: ZX6RCUP };
export const DE_SERIE = ZX6R.id;
/** Las que vendrán. */
export const PROXIMAS = [{ marca: 'Honda', modelo: 'CBR600RR' }, { marca: 'Ducati', modelo: 'Panigale V4 S' }, { marca: 'BMW', modelo: 'S 1000 RR' }, { marca: 'BMW', modelo: 'M 1000 RR' }];
