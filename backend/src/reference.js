// reference.js
// Creates booking references such as LH-8F3K2Q.
// We skip 0, O, 1 and I because they are easy to confuse on the phone.
import { randomInt } from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateReference() {
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += ALPHABET[randomInt(ALPHABET.length)];
  }
  return `LH-${code}`;
}
