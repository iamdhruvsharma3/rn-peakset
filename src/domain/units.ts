import type { WeightUnit } from './models';

const POUNDS_PER_KILOGRAM = 2.2046226218;

export function toKilograms(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value / POUNDS_PER_KILOGRAM;
}

export function fromKilograms(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value * POUNDS_PER_KILOGRAM;
}

export function roundDisplayWeight(value: number): number {
  return Math.round(value * 10) / 10;
}

export function formatWeight(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '');
}

export function convertForDisplay(valueKg: number, unit: WeightUnit): number {
  return roundDisplayWeight(fromKilograms(valueKg, unit));
}
