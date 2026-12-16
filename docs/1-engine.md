# ts-cast &middot; Type Checking Engine API

- [1. CasterFn&lt;T&gt; <sup>`type`</sup>](#1-caster-fn)
- [2. Caster&lt;T&gt; <sup>`type`</sup>](#2-caster)
  - [Type Definition](#type-definition)
  - [Property `.optional`](#property-optional)
  - [Property `.nullable`](#property-nullable)
  - [Method `.default`](#method-default)
  - [Method `.restrict`](#method-restrict)
  - [Method `.map`](#method-map)
  - [Method `.validate`](#method-validate)
  - [Method `.either`](#method-either)
  - [Method `.validation`](#method-validation)
- [3. casterApi&lt;T&gt; <sup>`fn`</sup>](#3-caster-api)
- [4. createCaster&lt;T&gt; <sup>`fn`</sup>](#4-create-caster)
- [5. validate&lt;T&gt; <sup>`fn`</sup>](#5-validate)

<a name="1-caster-fn"></a>

## 1. CasterFn&lt;T&gt; <sup>`type`</sup>

A named function that accepts a value of type `unknown` and returns a value of
the target type `T` or reports a casting error:

```ts
export interface CasterFn<T> {
  (value: unknown, context?: string, reportError?: ErrorReporter): T;
  name: string;
}

export type ErrorReporter = (message: string, context?: string) => never;
```

**Arguments**

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| **value** | `unknown` | Yes | The value to cast |
| **context** | `string` | No | The casting context, such as the name of the root object being cast (for example, "SomeApiMethodResponse") |
| **reportError** | `ErrorReporter` | No | A function that receives an error message and casting context and reports a casting error |

**Returns**

- **cast value**: `T`

**Example**

```ts
import { CasterFn, ErrorReporter } from 'ts-cast';

const casterFn: CasterFn<number> = function yearOf21stCentury(
  value: unknown,
  context?: string,
  reportError: ErrorReporter = (msg: string) => { throw new TypeError(msg); }
): number {
  if (typeof value === 'number' && value > 2000 && value < 2101) {
    return value;
  }

  reportError(
    `Current Year is expected${
      context ? ` in ${context}` : ''
    } but "${value}" received.`,
    context,
  );
}
```

<a name="2-caster"></a>

## 2. Caster&lt;T&gt; <sup>`type`</sup>

An extension of `CasterFn<T>` with properties and methods for building other
types, including by transforming cast values.

`CasterFn<T>` does not have these properties and methods.

### Type Definition

```ts
export interface Caster<T> extends CasterFn<T> {
  optional: Caster<T | undefined>;
  nullable: Caster<T | null>;
  default(defaultValue: T): Caster<Exclude<T, undefined>>;
  restrict(...rules: RuleFn<Exclude<T, null | undefined>>[]): Caster<T>;
  map<D>(
    transform: (value: Exclude<T, null | undefined>) => D
  ): Caster<D | Exclude<T, Exclude<T, null | undefined>>>;
  validate(value: unknown): ValidationResult<T>;

  either<Right, Left>(
    leftFactory: (error: TypeError) => Left,
    rightFactory: (value: T) => Right,
  ): CasterFn<Left | Right>;

  validation<Valid, Invalid>(
    invalidFactory: (errors: ErrorMessage[]) => Invalid,
    validFactory: (value: T) => Valid
  ): CasterFn<Valid | Invalid>;
}
```

### Property `.optional`

```ts
Caster<T | undefined>
```

The `.optional` property provides a caster that also accepts `undefined`.

**Example**

```ts
const optNumber = number.optional;

optNumber(10); // returns 10
optNumber(undefined); // returns undefined
optNumber(null); // throws a TypeError
```

### Property `.nullable`

```ts
Caster<T | null>
```

The `.nullable` property provides a caster that also accepts `null`.

**Example**

```ts
const nullableStr = string.nullable;

nullableStr('Hello World'); // returns "Hello World"
nullableStr(null); // returns null
nullableStr(undefined); // throws a TypeError
```

### Method `.default`

```ts
(value: T) => Caster<Exclude<T, undefined>>
```

Creates a new caster that replaces `undefined` input with the supplied `value`.

**Arguments**

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| **value** | `T` | Yes | The value used to replace `undefined` input |

**Returns**

- **caster**: `Caster<Exclude<T, undefined>>`

**Example**

```ts
const someStr = string.default('no-input');

someStr('Hello World'); // returns "Hello World"
someStr(undefined); // returns "no-input"
someStr(null); // throws a TypeError
```

### Method `.restrict`

```ts
(...rules: RuleFn<Exclude<T, null | undefined>>[]) => Caster<T>

type RuleFn<T> = (value: T) => string | null;
```

Creates a new caster that checks whether the cast value satisfies the
restrictions defined by one or more rules of type `RuleFn`.

`RuleFn<T>` describes a function that accepts a `value` of type `T` and returns
`null` if the value satisfies the rule, or a string describing the rule violation.

> **Note:** If `T` allows `null` or `undefined`, those values are not checked
> against any rules.

For more information about restrictions, see [Narrowing Types](./4-restrictions.md#1-rules).

**Arguments**

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| **...rules** | `RuleFn<Exclude<T, null \| undefined>>[]` | At least one rule | Rules to narrow the type |

**Returns**

- **caster**: `Caster<T>`

### Method `.map`

```ts
<D>(transform: TransformFn<T, D>) => Caster<D | Exclude<T, Exclude<T, null | undefined>>>;

type TransformFn<T, D> = (value: Exclude<T, null | undefined>) => D;
```

Creates a caster that transforms the cast value to another type while leaving
`null` and `undefined` unchanged.

Use `.map` to normalize cast values, as shown below, or to apply other
transformations.

**Example**

```ts
import { union, string, integer } from 'ts-cast';

const ID = union(
  string.map(value => value.toUpperCase()),
  integer.map(value => value.toString()),
);

ID('abc'); // returns "ABC"
ID('ABC'); // returns "ABC"
ID(123); // returns "123"

export type TID = ReturnType<typeof ID>; // ReturnType<Caster<string>> is string
```

**Arguments**

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| **transform** | `TransformFn<T, D>` | Yes | A function that transforms a defined, non-nullable value of type `T` into a value of type `D` |

**Returns**

- **caster**: `Caster<D | Exclude<T, Exclude<T, null | undefined>>>`

### Method `.validate`

```ts
(value: unknown, context?: string) => ValidationResult<T>

type ValidationResult<T> =
  | { ok: true; result: T; errors: [] }
  | { ok: false; errors: NonEmptyArray<ErrorInContext> }

type ErrorInContext = { context: string | undefined; message: string };
```

Validates a `value` of type `unknown` and returns a validation result object.
The method reports validation failures in the result instead of throwing a
`TypeError` when the value cannot be cast to `T` or fails any configured rules.

**Example**

```ts
import { integer, toBe, gt } from 'ts-cast';

const { validate } = integer.restrict(toBe(gt(0)));

validate(1);
// { ok: true, errors: [], result: 1 }

validate(0);
/**
{
  ok: false,
  errors: [{ message: 'expected value is greater then 0 but received 0.', context: undefined }]
}
*/

validate('123', 'myValue');
/**
{
  ok: false,
  errors: [{ message: 'integer is expected in myValue but "123" received.', context: 'myValue' }]
}
*/
```

**Arguments**

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| **value** | `unknown` | Yes | The value to be validated |
| **context** | `string` | No | The validation context, such as a field or object name |

**Returns**

- **validationResult**: `ValidationResult<T>`

### Method `.either`

```ts
<Left, Right>(
  leftFactory: (error: TypeError) => Left,
  rightFactory: (value: T) => Right,
) => (value: unknown, context?: string | undefined) => Left | Right
```

Creates a function that accepts a value of type `unknown` and an optional string
context. It returns a value of type `Right` if casting succeeds, or a value of
type `Left` otherwise.

The function uses `leftFactory` and `rightFactory` to construct the result.
These factories are typically constructors for `Maybe` or `Either` variants;
`Left` and `Right` are typically generic types.

**Example**

```ts
import * as E from 'fp-ts/Either';
import { pipe } from 'fp-ts/function';
import { integer } from 'ts-cast';

const printIntOrErr = (value: unknown) => pipe(
  value,
  integer.either(E.left, E.right),
  E.map(x => x + 1),
  E.mapLeft(({ message }) => message),
  E.match(
    error => `Error: ${error}`,
    value => `Value: ${value}`
  ),
  console.log
);

printIntOrErr(10); // Value: 11
printIntOrErr(10.23); // Error: integer is expected but "10.23" received
```

**Arguments**

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| **leftFactory** | `(error: TypeError) => Left` | Yes | A factory that creates a value representing a casting failure |
| **rightFactory** | `(value: T) => Right` | Yes | A factory that creates a value representing a successful cast |

**Returns**

- **casting function**: `(value: unknown, context?: string) => Left | Right`

### Method `.validation`

```ts
<Invalid, Valid>(
  invalidFactory: (errors: NonEmptyArray<ErrorInContext>) => Invalid,
  validFactory: (value: T) => Valid,
) => (value: unknown, context?: string) => Invalid | Valid;

type ErrorInContext = { context: string | undefined; message: string };
```

Creates a function that accepts a value of type `unknown` and an optional string
context. It returns a value of type `Valid` if casting succeeds, or a value of
type `Invalid` otherwise.

The returned function uses `invalidFactory` to construct an `Invalid` result
from a non-empty array of `ErrorInContext` values.

The `.validation` method is designed for use with the `Validation` monad.

**Arguments**

| Parameter | Type | Required | Description |
| --- | --- | --- | --- |
| **invalidFactory** | `(errors: NonEmptyArray<ErrorInContext>) => Invalid` | Yes | A factory that creates a value representing validation errors |
| **validFactory** | `(value: T) => Valid` | Yes | A factory that creates a value representing a successful validation result |

**Returns**

- **casting function**: `(value: unknown, context?: string) => Invalid | Valid`

<a name="3-caster-api"></a>

## 3. casterApi&lt;T&gt; <sup>`fn`</sup>

<a name="4-create-caster"></a>

## 4. createCaster&lt;T&gt; <sup>`fn`</sup>

<a name="5-validate"></a>

## 5. validate&lt;T&gt; <sup>`fn`</sup>
