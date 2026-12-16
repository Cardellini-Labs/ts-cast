import { Expect, Equal } from '@type-challenges/utils';
import {
  allOf, prod, never, struct, record, number, string, CasterFn,
} from '../..';
import { any } from '../any';

describe('prod', () => {
  const Point = struct({
    x: number,
    y: number,
  }, 'Point');

  const Address = struct({
    city: string,
    street: string,
    zip: string,
  }, 'Address');

  const AnyRecord = record(string, any);

  const Geo = allOf(Point, Address);

  const GeoExt = allOf(AnyRecord, Geo);

  it('Geo.name === "Point & Address"', () => {
    expect(Geo.name).toBe('Point & Address');
  });

  it('GeoExt.name = Record<string, any> & Point & Address', () => {
    expect(GeoExt.name).toBe('Record<string, any> & Point & Address');
  });

  describe('::never', () => {
    it.each([
      ['allOf', allOf],
      ['prod', prod],
    ] as const)('%s returns never regardless of its position', (name, product) => {
      expect(product(never, Point)).toBe(never);
      expect(product(Point, never, Address)).toBe(never);
      expect(product(Point, never)).toBe(never);
      expect(product(never, never)).toBe(never);
      expect(product(Point, product(Address, never))).toBe(never);
    });

    it('fails without evaluating the other casters', () => {
      const pointSpy = jest.fn(Point);
      const Impossible = prod(pointSpy, never);

      expect(() => Impossible({ x: 1, y: 2 })).toThrow(TypeError);
      expect(pointSpy).not.toHaveBeenCalled();
    });

    it('infers a never caster without modifiers', () => {
      const Impossible = prod(Point, never);
      const check: Expect<Equal<typeof Impossible, CasterFn<never>>> = true;

      expect(check).toBe(true);
      expect(Impossible).not.toHaveProperty('optional');
      expect(Impossible).not.toHaveProperty('nullable');
      expect(Impossible).not.toHaveProperty('default');
    });

    it('forbids a struct field when used as its caster', () => {
      const Shape = struct({ x: prod(Point, never), y: number });
      const result = Shape({ y: 1 });

      expect(result).toEqual({ y: 1 });
      expect(result).not.toHaveProperty('x');
      expect(() => Shape({ x: 1, y: 2 })).toThrow(TypeError);
      expect(() => Shape({ x: undefined, y: 2 })).toThrow(TypeError);
    });
  });

  describe('Caster Interface', () => {
    it.each([
      ['optional'],
      ['nullable'],
      ['restrict'],
      ['map'],
      ['default'],
      ['either'],
      ['validation'],
      ['validate'],
    ])('Geo.%s is a Function', methodName => {
      expect((Geo as any)[methodName]).toBeInstanceOf(Function);
    });
  });

  it.each([
    [{
      x: 1, y: 2, city: 'Kyiv', street: 'Khreshchatyk', zip: '01000',
    },
    {
      city: 'Kyiv', street: 'Khreshchatyk', zip: '01000', x: 1, y: 2,
    }],
  ])('Geo bypasses %j', value => {
    expect(Geo(value)).toEqual(value);
  });

  it.each([
    [{
      x: 1, y: 2, city: 'Kyiv', street: 'Khreshchatyk', zip: '01000', tag: 1,
    },
    {
      city: 'Kyiv', street: 'Khreshchatyk', zip: '01000', x: 1, y: 2, tag: Symbol('1'),
    }],
  ])('GeoExt bypasses %j', value => {
    expect(GeoExt(value)).toEqual(value);
  });

  it.each([
    ['string is expected in city but "undefined" received.', { x: 1, y: 1 }],
    ['number is expected in x but "undefined" received.', { city: 'Moscow', street: 'Arbat', zip: '01000' }],
    ['string is expected in street but "undefined" received.', { x: 1, y: 1, city: 'Moscow' }],
    ['number is expected in y but "undefined" received.', {
      city: 'Moscow', street: 'Arbat', zip: '01000', x: 4,
    }],
  ])('Geo throws a TypeError with message "%s" for %j', (message, value) => {
    expect(() => Geo(value)).toThrow(new TypeError(message));
  });

  it.each([
    ['string is expected in data.city but "undefined" received.', { x: 1, y: 1 }],
    ['number is expected in data.x but "undefined" received.', { city: 'Moscow', street: 'Arbat', zip: '01000' }],
    ['string is expected in data.street but "undefined" received.', { x: 1, y: 1, city: 'Moscow' }],
    ['number is expected in data.y but "undefined" received.', {
      city: 'Moscow', street: 'Arbat', zip: '01000', x: 4,
    }],
  ])('Geo throws a TypeError with message "%s" for %j (with context)', (message, value) => {
    expect(() => Geo(value, 'data')).toThrow(new TypeError(message));
  });
});
