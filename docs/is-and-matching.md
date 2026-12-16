# Issues with `is` and `matching`

Status: documentation of current behavior and possible fixes. No implementation changes have been made.

## `is`: successful casting does not establish the original value's type

Implementation: [src/engine/is.ts](../src/engine/is.ts).

`is(caster)` calls the caster, discards its result, and returns `true` if casting
completes without an exception. This checks whether casting is possible. However,
the signature `(value: unknown) => value is T` tells TypeScript that the original
value already has the caster's output type.

For casters that transform their input, this claim is incorrect:

```ts
function example(value: unknown) {
  if (is(text.integer)(value)) {
    value.toFixed(2); // TypeScript allows this call.
  }
}

example('42'); // TypeError: the original value is still a string.
```

Other affected scenarios:

| Caster and input | TypeScript type after `is` | Actual original input |
| --- | --- | --- |
| `text.integer`, `'42'` | `number` | String `'42'` |
| `text.number`, `'3.5'` | `number` | String `'3.5'` |
| `isoDate`, `'2026-12-11T00:00:00.000Z'` | `Date` | Date string |
| `string.map(value => value.length)`, `'hello'` | `number` | String `'hello'` |
| `struct({ age: text.integer })`, `{ age: '42' }` | `{ age: number }` | Object with a string `age` |

In all these cases, `true` correctly indicates successful casting. The defect is
the narrowing of the original value's type. Expecting `false` would replace the
casting success contract with a different contract.

### Possible fixes

The recommended local fix is to preserve runtime behavior and change the return
type of `is` to plain `boolean`. This removes unsound narrowing without redesigning
the casters. It is a breaking TypeScript change: code that relies on narrowing
through `is` will need migration. Obtain the typed, transformed value by calling
the caster directly or using the result of a successful `.validate()` call.

If compatibility must be preserved for now, `is` can be deprecated with its
limitations documented, deferring the change to a release that allows breaking
changes. This leaves the typing defect unresolved.

Preserving a sound type guard requires a separate model of acceptable input types,
such as a second type parameter, `AcceptableInput`, propagated consistently through
transformations, modifiers, and composite casters. The input type cannot simply be
equated with the output type. This is a separate architectural task rather than
a local fix to `is`.

### Future verification criteria

Verify TypeScript behavior: after `is` with a transforming caster, the compiler
must not allow the original value to be used as the transformation result. For
example, `.toFixed()` or `.getTime()` on the original `unknown` must be rejected.
These checks should fail until typing is fixed; a runtime test expecting
`TypeError` merely confirms the existing defect.

## `matching`: the `g` and `y` flags make the rule stateful

Implementation: [src/rules/matching.ts](../src/rules/matching.ts).

`matching` stores the supplied `RegExp` and calls its `.test(value)` method.
Regular expressions with the `g` or `y` flag read and modify `lastIndex`, so the
result depends on previous calls and external use of the same RegExp.

```ts
const matches = matching(/hello/g);

matches('hello'); // true
matches('hello'); // false
matches('hello'); // true
```

The same sequence occurs with `/hello/y`. With `y`, a match must start exactly at
`lastIndex`; with `g`, the search can continue beyond that position. Both flags
conflict with the expectation that repeated `matching` checks are independent.

### Agreed behavior for the fix

`matching` should throw `TypeError` immediately when constructing the rule if the
RegExp has `g` or `y`, including combinations such as `gi`, `iy`, and `gy`. The
message should explicitly state that these flags are unsupported. Flags should
not be silently removed, and `lastIndex` should not be reset.

This changes behavior for consumers that supply such RegExp objects. String
patterns and RegExp objects without `g` or `y` retain their existing contract.

Future tests should expect an exception from `matching(pattern)` itself, rather
than from invoking the resulting rule. These checks should fail until the fix
is implemented.
