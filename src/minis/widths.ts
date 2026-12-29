// Copyright (c) 2026 Abhishek Tripathi. MIT License.
// Advance widths of Instrument Sans for ASCII 32 to 126, in hundredths of an em.
// Measured once in Chrome so the build and the browser wrap text identically.
const medium = [20,28,42,72,62,79,76,24,42,42,42,54,27,50,27,44,67,39,55,58,61,58,61,55,59,62,27,27,54,54,54,57,86,73,64,74,75,63,60,76,73,25,44,70,59,90,73,79,66,80,66,62,66,71,73,109,70,69,63,42,44,42,54,45,35,55,61,54,61,57,36,61,61,25,25,55,25,93,61,59,61,61,38,48,39,60,53,78,57,53,51,42,24,42,54];
const bold = [19,31,48,73,65,79,77,27,46,46,44,55,29,49,29,45,68,39,56,58,62,59,62,58,61,62,29,29,55,55,55,59,87,74,65,75,76,63,59,76,72,25,41,72,59,89,72,80,67,82,67,65,67,70,74,109,72,71,64,46,45,46,55,49,35,57,63,56,63,57,38,63,62,27,27,57,27,95,62,60,63,63,40,50,42,61,54,82,61,54,52,46,23,46,55];

export function textWidth(text: string, size: number, heavy = false): number {
  const table = heavy ? bold : medium;
  let sum = 0;
  for (let i = 0; i < text.length; i++) sum += table[text.charCodeAt(i) - 32] ?? 55;
  return (sum * size) / 100;
}
