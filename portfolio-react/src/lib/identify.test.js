import { describe, it, expect } from 'vitest';
import { identify, totalCount } from './identify.js';
import { demo } from '../data/portfolio.js';

const DEMO_VIN = 'VF1RJA00668512347';
const NOW = new Date(2026, 10, 18);

describe('identify', () => {
  it('default VIN gives the full demo vehicle and 46 equivalents in 4 families', () => {
    const result = identify('vin', DEMO_VIN, NOW);
    expect(result).toEqual({
      ok: true,
      kind: 'vin',
      value: DEMO_VIN,
      partial: false,
      vehicle: demo.vehicle,
      parts: demo.parts,
    });
    const equivalents = result.parts.reduce((sum, part) => sum + part.count, 0);
    expect({ families: result.parts.length, equivalents }).toEqual({ families: 4, equivalents: 46 });
  });

  it('strips spaces and hyphens before validating', () => {
    expect(identify('vin', 'VF1-RJA 00668512347', NOW)).toMatchObject({ ok: true, value: DEMO_VIN });
  });

  it('vin-length reports the cleaned length', () => {
    expect(identify('vin', 'VF1RJA0066851234', NOW)).toEqual({ ok: false, error: 'vin-length', count: 16 });
  });

  it('vin-length does not count separators', () => {
    expect(identify('vin', 'VF1-RJA-006-685-123-4', NOW)).toEqual({ ok: false, error: 'vin-length', count: 16 });
  });

  it.each(['I', 'O', 'Q'])('vin-forbidden-letter for I, O or Q: %s', (letter) => {
    expect(identify('vin', `VF1RJA0066851234${letter}`, NOW)).toEqual({ ok: false, error: 'vin-forbidden-letter' });
  });

  it('vin-invalid-char for another symbol', () => {
    expect(identify('vin', 'VF1RJA0066851234*', NOW)).toEqual({ ok: false, error: 'vin-invalid-char' });
  });

  it('partial result for another valid VIN', () => {
    expect(identify('vin', 'WVWZZZ1KZ8W000017', NOW)).toMatchObject({
      ok: true,
      kind: 'vin',
      value: 'WVWZZZ1KZ8W000017',
      partial: true,
      vehicle: { maker: 'Volkswagen', model: null, year: '2008', engine: null, body: null, zone: 'europe' },
    });
  });

  it.each([
    ['A', 'africa'],
    ['H', 'africa'],
    ['J', 'asia'],
    ['R', 'asia'],
    ['S', 'europe'],
    ['Z', 'europe'],
    ['1', 'north-america'],
    ['5', 'north-america'],
    ['6', 'oceania'],
    ['7', 'oceania'],
    ['8', 'south-america'],
    ['0', 'south-america'],
  ])('zone code follows the first character: %s', (first, zone) => {
    expect(identify('vin', `${first}VWZZZ1KZ8W000017`, NOW).vehicle.zone).toBe(zone);
  });

  it('unknown WMI gives a null maker', () => {
    expect(identify('vin', 'XXXZZZ1KZ8W000017', NOW).vehicle.maker).toBeNull();
  });

  it('year code two years ahead wraps 30 years back', () => {
    expect(identify('vin', 'WVWZZZ1KZWW000017', NOW).vehicle.year).toBe('1998');
  });

  it('year code one year ahead is kept', () => {
    expect(identify('vin', 'WVWZZZ1KZVW000017', NOW).vehicle.year).toBe('2027');
  });

  it('year code 1 is the first of the cycle', () => {
    expect(identify('vin', 'WVWZZZ1KZ1W000017', NOW).vehicle.year).toBe('2001');
  });

  it('a character outside the year codes gives a null year', () => {
    expect(identify('vin', 'WVWZZZ1KZ0W000017', NOW).vehicle.year).toBeNull();
  });

  it.each([
    ['VF1', 'Renault'],
    ['VF3', 'Peugeot'],
    ['VR3', 'Peugeot'],
    ['VF7', 'Citroën'],
    ['UU1', 'Dacia'],
    ['WVW', 'Volkswagen'],
    ['WAU', 'Audi'],
    ['WBA', 'BMW'],
    ['WDD', 'Mercedes-Benz'],
    ['TMB', 'Škoda'],
    ['VSS', 'Seat'],
    ['ZFA', 'Fiat'],
    ['YV1', 'Volvo'],
    ['SAJ', 'Jaguar'],
    ['JTD', 'Toyota'],
    ['1FA', 'Ford'],
    ['1HG', 'Honda'],
  ])('WMI %s gives maker %s', (wmi, maker) => {
    expect(identify('vin', `${wmi}ZZZ1KZ8W000017`, NOW).vehicle.maker).toBe(maker);
  });

  it('partial counts are deterministic for a VIN', () => {
    const counts = () => identify('vin', 'WVWZZZ1KZ8W000017', NOW).parts.map((part) => part.count);
    expect(counts()).toEqual(counts());
  });

  it('specimen plate in any spacing and case resolves', () => {
    const results = ['aa 123 aa', 'AA123AA'].map((raw) => identify('plate', raw, NOW));
    const expected = { ok: true, kind: 'plate', value: demo.plate, vehicle: demo.vehicle, parts: demo.parts };
    expect(results).toEqual([expect.objectContaining(expected), expect.objectContaining(expected)]);
    expect(demo.plate).toBe('AA-123-AA');
  });

  it('other plate is not resolved', () => {
    expect(identify('plate', 'AB-123-CD', NOW)).toEqual({ ok: false, error: 'plate-not-specimen' });
  });
});

describe('totalCount', () => {
  it('sums part counts', () => {
    expect(totalCount(demo.parts)).toBe(46);
  });
});
