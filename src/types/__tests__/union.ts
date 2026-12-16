import { Expect, Equal } from '@type-challenges/utils';
import {
  union, firstOf, oneOf, never, struct, Caster, CasterFn,
} from '../..';
import { integer } from '../integer';
import { string } from '../string';

describe('union', () => {
  describe('::never', () => {
    describe.each([
      ['union', union],
      ['firstOf', firstOf],
      ['oneOf', oneOf],
    ] as const)('%s', (name, sum) => {
      it('ignores never in accepted values, its name, and errors', () => {
        const IntOrString = sum(never, integer, never, string, never);
        const WithoutNever = union(integer, string);

        expect(IntOrString(1)).toBe(1);
        expect(IntOrString('text')).toBe('text');
        expect(IntOrString.name).toBe(WithoutNever.name);
        expect(IntOrString.validate(false)).toEqual(WithoutNever.validate(false));
        expect(() => IntOrString(false, 'field')).toThrow(
          new TypeError('integer|string is expected in field but no matching type was found:\n' +
          '  - integer: integer is expected in field but "false" received.\n' +
          '  - string: string is expected in field but "false" received.'),
        );
      });

      it('returns never when every argument is never', () => {
        expect(sum(never, never)).toBe(never);
        expect(sum(never, never, never)).toBe(never);
      });
    });

    it('accepts a single remaining type and preserves its modifiers', () => {
      const Int = union(never, integer, never);

      expect(Int.name).toBe('integer');
      expect(Int(1)).toBe(1);
      expect(() => Int('text')).toThrow(TypeError);
      expect(() => Int(undefined)).toThrow(TypeError);
      expect(Int.optional(undefined)).toBeUndefined();
      expect(Int.nullable(null)).toBeNull();
    });

    it('preserves optional and nullable alternatives', () => {
      const IntOrString = union(never, integer.optional, string.nullable);

      expect(IntOrString(undefined)).toBeUndefined();
      expect(IntOrString(null)).toBeNull();
      expect(IntOrString(1)).toBe(1);
      expect(IntOrString('text')).toBe('text');
      expect(() => IntOrString(false)).toThrow(TypeError);
    });

    it('infers the remaining types and a never caster without modifiers', () => {
      const IntOrString = union(never, integer, string);
      const Int = union(never, integer);
      const Impossible = union(never, never);
      const checks: [
        Expect<Equal<typeof IntOrString, Caster<number | string>>>,
        Expect<Equal<typeof Int, Caster<number>>>,
        Expect<Equal<typeof Impossible, CasterFn<never>>>,
      ] = [true, true, true];

      expect(checks).toEqual([true, true, true]);
      expect(Impossible).not.toHaveProperty('optional');
      expect(Impossible).not.toHaveProperty('nullable');
      expect(Impossible).not.toHaveProperty('default');
    });

    it('forbids a struct field when every alternative is never', () => {
      const Shape = struct({ x: union(never, never), y: integer });
      const result = Shape({ y: 1 });

      expect(result).toEqual({ y: 1 });
      expect(result).not.toHaveProperty('x');
      expect(() => Shape({ x: 1, y: 2 })).toThrow(TypeError);
      expect(() => Shape({ x: undefined, y: 2 })).toThrow(TypeError);
    });
  });

  describe('Caster Interface', () => {
    it('union(int, str).name === "integer|string"', () => {
      expect(union(integer, string).name).toBe('integer|string');
    });

    it.each([
      ['optional'],
      ['nullable'],
      ['restrict'],
      ['map'],
      ['default'],
      ['either'],
      ['validation'],
      ['validate'],
    ])('union(int, str).%s is a Function', methodName => {
      expect((union(integer, string) as any)[methodName]).toBeInstanceOf(Function);
    });
  });

  describe('specific', () => {
    it('throws error if no caster is specified', () => {
      expect(() => (union as any)()).toThrow(new Error('At least two types should be specified.'));
    });

    it('throws error if one caster is specified', () => {
      expect(() => (union as any)(integer)).toThrow(new Error('At least two types should be specified.'));
    });

    it('doesn\'t call the second type caster if value matches the first one ', () => {
      const intSpy = jest.fn(integer);
      const strSpy = jest.fn(string);
      const intOrStr = union(intSpy, strSpy);

      expect(intOrStr(1)).toBe(1);

      expect(intSpy).toHaveBeenCalledWith(1, undefined);
      expect(strSpy).not.toHaveBeenCalled();
    });
  });

  describe('::required', () => {
    const intOrStr = union(integer, string);

    it.each([
      [Number.MIN_SAFE_INTEGER],
      [Number.MAX_SAFE_INTEGER],
      [-100],
      [0],
      [100],
      [''],
      ['hello world'],
    ])('bypasses %s', value => {
      expect(intOrStr(value)).toBe(value);
    });

    it.each([
      [null],
      [undefined],
      [Number.NEGATIVE_INFINITY],
      [Number.POSITIVE_INFINITY],
      [-Math.PI],
      [Math.PI],
      [false],
      [true],
      [{}],
      [{ value: 1 }],
      [[]],
      [[1, 2, 3]],
    ])('throws TypeError for %s', value => {
      expect(() => intOrStr(value)).toThrow(
        new TypeError('integer|string is expected but no matching type was found:\n' +
        `  - integer: integer is expected but "${value}" received.\n` +
        `  - string: string is expected but "${value}" received.`),
      );
    });

    it.each([
      [null],
      [undefined],
      [Number.NEGATIVE_INFINITY],
      [Number.POSITIVE_INFINITY],
      [-Math.PI],
      [Math.PI],
      [false],
      [true],
      [{}],
      [{ value: 1 }],
      [[]],
      [[1, 2, 3]],
    ])('throws TypeError for %s (with context)', value => {
      expect(() => intOrStr(value, 'field')).toThrow(
        new TypeError('integer|string is expected in field but no matching type was found:\n' +
        `  - integer: integer is expected in field but "${value}" received.\n` +
        `  - string: string is expected in field but "${value}" received.`),
      );
    });
  });

  describe('::with optional type', () => {
    const intOrStr = union(integer, string.optional);

    it.each([
      [Number.MIN_SAFE_INTEGER],
      [Number.MAX_SAFE_INTEGER],
      [-100],
      [0],
      [100],
      [''],
      ['hello world'],
      [undefined],
    ])('bypasses %s', value => {
      expect(intOrStr(value)).toBe(value);
    });

    it.each([
      [null],
      [Number.NEGATIVE_INFINITY],
      [Number.POSITIVE_INFINITY],
      [-Math.PI],
      [Math.PI],
      [false],
      [true],
      [{}],
      [{ value: 1 }],
      [[]],
      [[1, 2, 3]],
    ])('throws TypeError for %s', value => {
      expect(() => intOrStr(value)).toThrow(
        new TypeError('integer|string | undefined is expected but no matching type was found:\n' +
        `  - integer: integer is expected but "${value}" received.\n` +
        `  - string | undefined: string is expected but "${value}" received.`),
      );
    });

    it.each([
      [null],
      [Number.NEGATIVE_INFINITY],
      [Number.POSITIVE_INFINITY],
      [-Math.PI],
      [Math.PI],
      [false],
      [true],
      [{}],
      [{ value: 1 }],
      [[]],
      [[1, 2, 3]],
    ])('throws TypeError for %s (with context)', value => {
      expect(() => intOrStr(value, 'field')).toThrow(
        new TypeError('integer|string | undefined is expected in field but no matching type was found:\n' +
        `  - integer: integer is expected in field but "${value}" received.\n` +
        `  - string | undefined: string is expected in field but "${value}" received.`),
      );
    });
  });
});
