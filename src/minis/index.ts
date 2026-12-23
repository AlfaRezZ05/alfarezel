import type { Id } from '../content';
import type { Ruang } from '../ruang';
import { aspects } from './aspects';
import { cephalo } from './cephalo';
import { oralytic } from './oralytic';
import { morgue } from './morgue';
import { neon } from './neon';
import { medidoc, tunanetra, tumor, pohon, jam } from './kecil';

/** Tiap mini mengembalikan fungsi pembersih. ruang bisa null kalau WebGL tidak tersedia. */
export type Mini = (wadah: HTMLElement, ruang: Ruang | null) => (() => void) | void;
export const MINI: Partial<Record<Id, Mini>> = { aspects, cephalo, oralytic, morgue, neon, medidoc, tunanetra, tumor, pohon, jam };
