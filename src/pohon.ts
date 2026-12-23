import type { T } from './content';
/** Pohon ID3 persis seperti hasil program di repo tugas_decision_tree. */
export interface Simpul { id: string; x: number; y: number; tanya?: 'hipertensi' | 'umur' | 'diabetes'; hasil?: boolean; n: string; cabang?: [string, string][] }
export const SIMPUL: Simpul[] = [
  { id: 'N1', x: 50, y: 9, tanya: 'hipertensi', n: '15', cabang: [['ya', 'N2'], ['tidak', 'N8']] },
  { id: 'N2', x: 28, y: 35, tanya: 'umur', n: '8', cabang: [['dewasa', 'N3'], ['tua', 'N4'], ['muda', 'N7']] },
  { id: 'N3', x: 9, y: 63, hasil: false, n: '1' },
  { id: 'N4', x: 29, y: 63, tanya: 'diabetes', n: '6', cabang: [['positif', 'N5'], ['negatif', 'N6']] },
  { id: 'N7', x: 47, y: 63, hasil: false, n: '1' },
  { id: 'N5', x: 18, y: 91, hasil: true, n: '3' },
  { id: 'N6', x: 38, y: 91, hasil: false, n: '3' },
  { id: 'N8', x: 75, y: 35, tanya: 'umur', n: '7', cabang: [['tua', 'N9'], ['dewasa', 'N12']] },
  { id: 'N9', x: 71, y: 63, tanya: 'diabetes', n: '6', cabang: [['negatif', 'N10'], ['positif', 'N11']] },
  { id: 'N12', x: 91, y: 63, hasil: true, n: '1' },
  { id: 'N10', x: 61, y: 91, hasil: true, n: '2' },
  { id: 'N11', x: 82, y: 91, hasil: true, n: '4' },
];
export const NAMA: Record<string, T> = {
  hipertensi: { id: 'Hipertensi', en: 'Hypertension' }, umur: { id: 'Umur', en: 'Age' }, diabetes: { id: 'Diabetes', en: 'Diabetes' },
  ya: { id: 'Ya', en: 'Yes' }, tidak: { id: 'Tidak', en: 'No' },
  muda: { id: 'Muda', en: 'Young' }, dewasa: { id: 'Dewasa', en: 'Adult' }, tua: { id: 'Tua', en: 'Old' },
  positif: { id: 'Positif', en: 'Positive' }, negatif: { id: 'Negatif', en: 'Negative' },
};
export function telusur(j: Record<string, string>): { jalur: string[]; hasil: boolean | null } {
  const jalur: string[] = [];
  let s: Simpul | undefined = SIMPUL[0];
  while (s) {
    jalur.push(s.id);
    if (s.hasil !== undefined) return { jalur, hasil: s.hasil };
    const lanjut: string | undefined = s.cabang!.find(([k]) => k === j[s!.tanya!])?.[1];
    s = SIMPUL.find((q) => q.id === lanjut);
  }
  return { jalur, hasil: null };
}
