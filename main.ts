// Fastest Bulk IBAN Checksum Validator in Node.
//
// One pass over the input bytes. Spaces are skipped and a-z is folded to
// A-Z through a 256-entry table that maps a byte to its IBAN numeric value
// (digit 0-9, letter 10-35, anything else -1); a second byte-indexed table
// gives the checksum multiplier for that byte. The first four characters
// are held back and applied at end of line, which is exactly the brief's
// "move the first 4 characters to the end" rearrangement, without ever
// building a rearranged string.
//
// Checksum: appending a digit d is r = r*10 + d; appending a letter with
// value v (two decimal digits) is r = r*100 + v, and 100 mod 97 = 3, so
// r = r*3 + v is equivalent modulo 97. The remainder is reduced only when
// it passes 8e14: the next step is then at most 8e15 + 35 < 2^53, so every
// intermediate is an exact integer and the deferred reduction is exact.
// No BigInt, no regex, no per-line string allocation; answers are written
// straight into a growing Buffer.
//
// A line that is already certainly INVALID (bad leading letters, a letter
// in the check digits, punctuation / non-ASCII inside, or a 35th character)
// is answered immediately and the rest of the line is skipped with the
// native Buffer.indexOf memchr instead of a byte-by-byte scan.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const names = readdirSync(inDir);
let name = names[0];
for (let i = 0; i < names.length; i++) {
  if (names[i].endsWith('.in')) { name = names[i]; break; }
}
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

const table = new Int8Array(256).fill(-1);
const mult = new Uint8Array(256).fill(10);
for (let i = 0; i < 10; i++) table[48 + i] = i;          // 0-9, multiplier 10
for (let i = 0; i < 26; i++) {                            // A-Z, a-z: value 10-35, multiplier 3
  table[65 + i] = 10 + i; mult[65 + i] = 3;
  table[97 + i] = 10 + i; mult[97 + i] = 3;
}

let cap = n > 131072 ? n >> 1 : 65536;
let out = Buffer.allocUnsafe(cap);
let o = 0;

// Emit "CC VALID\n" (9 bytes) or "CC INVALID\n" (11 bytes).
function emit(cc0, cc1, valid) {
  if (o + 11 > cap) {
    const bigger = Buffer.allocUnsafe(cap * 2);
    out.copy(bigger, 0, 0, o);
    out = bigger;
    cap *= 2;
  }
  out[o] = cc0;
  out[o + 1] = cc1;
  out[o + 2] = 32; // space
  if (valid) {
    out[o + 3] = 86; out[o + 4] = 65; out[o + 5] = 76; out[o + 6] = 73; out[o + 7] = 68; out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; out[o + 4] = 78; out[o + 5] = 86; out[o + 6] = 65;
    out[o + 7] = 76; out[o + 8] = 73; out[o + 9] = 68; out[o + 10] = 10;
    o += 11;
  }
}

let pos = 0;      // stripped characters seen on this line
let cc0 = 88, cc1 = 88; // 'X', 'X'
let f0 = 0, f1 = 0, f2 = 0, f3 = 0; // values of the first four characters
let r = 0;        // running checksum of the body (characters from pos 4)

let i = 0;
while (i < n) {
  const b = buf[i++];
  if (b > 32) { // the common case: a character of the line itself
    const v = table[b];
    if (pos >= 4) {
      if (v < 0 || pos === 34) {
        // Certainly invalid: answer now, skip the rest of the line natively.
        emit(cc0, cc1, false);
        const nl = buf.indexOf(10, i);
        i = nl === -1 ? n : nl + 1;
        pos = 0; r = 0;
        continue;
      }
      r = r * mult[b] + v;
      if (r > 800000000000000) r %= 97;
      pos++;
    } else if (pos < 2) {
      if (v < 10) { // not an ASCII letter: XX INVALID whatever follows
        emit(88, 88, false);
        const nl = buf.indexOf(10, i);
        i = nl === -1 ? n : nl + 1;
        pos = 0; r = 0;
        continue;
      }
      if (pos === 0) { cc0 = v + 55; f0 = v; } else { cc1 = v + 55; f1 = v; }
      pos++;
    } else { // pos 2 or 3: check digits
      if (v < 0 || v > 9) {
        emit(cc0, cc1, false);
        const nl = buf.indexOf(10, i);
        i = nl === -1 ? n : nl + 1;
        pos = 0; r = 0;
        continue;
      }
      if (pos === 2) f2 = v; else f3 = v;
      pos++;
    }
  } else if (b === 32) {
    continue; // space: stripped
  } else if (b === 10) { // end of line
    if (pos < 2) {
      emit(88, 88, false);
    } else if (pos < 15) {
      emit(cc0, cc1, false);
    } else {
      // Apply the held-back first four characters, in order.
      r %= 97;
      r = (r * 3 + f0) * 3 + f1;
      r = (r * 10 + f2) * 10 + f3;
      emit(cc0, cc1, r % 97 === 1);
    }
    pos = 0; r = 0;
  } else { // any other control byte: certainly invalid
    emit(pos < 2 ? 88 : cc0, pos < 2 ? 88 : cc1, false);
    const nl = buf.indexOf(10, i);
    i = nl === -1 ? n : nl + 1;
    pos = 0; r = 0;
  }
}
// Spec: every line ends with LF, so nothing is pending here. If a final
// line somehow lacks its LF, answer it rather than dropping it.
if (pos > 0) {
  if (pos < 2) emit(88, 88, false);
  else if (pos < 15) emit(cc0, cc1, false);
  else {
    r %= 97;
    r = (r * 3 + f0) * 3 + f1;
    r = (r * 10 + f2) * 10 + f3;
    emit(cc0, cc1, r % 97 === 1);
  }
}

writeFileSync(outDir + '/' + name.slice(0, -3) + '.out', out.subarray(0, o));
