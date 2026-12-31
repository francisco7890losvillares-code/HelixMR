/** Motos que se pueden elegir, en el orden del menú. Para añadir una: su ficha, su modelo en datos/motos y una línea aquí. */
import { ZX6R } from './zx6r.js';
import { ZX6RCUP } from './zx6rcup.js';
import { CBR1000RR05 } from './cbr1000rr05.js';
import { DUCATI999RS } from './ducati999rs.js';
import { GSXR1000K7 } from './gsxr1000k7.js';

export const MOTOS = Object.fromEntries([ZX6R, ZX6RCUP, CBR1000RR05, DUCATI999RS, GSXR1000K7].map(f => [f.id, f]));
export const DE_SERIE = ZX6R.id;
/** Las que vendrán. */
export const PROXIMAS = [{ marca: 'Yamaha', modelo: 'YZF-R1 2008' }, { marca: 'Kawasaki', modelo: 'ZX-10R 2008' }, { marca: 'Honda', modelo: 'CBR600RR' }, { marca: 'Ducati', modelo: 'Panigale V4 S' }, { marca: 'BMW', modelo: 'S 1000 RR' }, { marca: 'BMW', modelo: 'M 1000 RR' }];
