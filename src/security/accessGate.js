import { accessPartA } from './accessPartA.js';
import { accessPartB } from './accessPartB.js';

const decodeAccessCode = () => [...accessPartA, ...accessPartB]
  .map((value) => String.fromCharCode(value ^ 37))
  .join('');

export function verifyAccessCode(candidate) {
  return typeof candidate === 'string' && candidate === decodeAccessCode();
}
