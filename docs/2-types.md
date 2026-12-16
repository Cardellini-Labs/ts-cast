# ts-cast &middot; Type Casters

<a name="1-primitives"></a>

## 1. Primitive Type Casters

<a name="1-1-boolean"></a>

### `boolean`

<a name="1-2-integer"></a>

### `integer`

<a name="1-3-number"></a>

### `number`

<a name="1-4-string"></a>

### `string`

<a name="1-5-text.integer"></a>

### `text.integer`

<a name="1-6-text.number"></a>

### `text.number`

<a name="2-literals"></a>

## 2. Literal Type Casters

<a name="2-1-value"></a>

### `value`

<a name="2-2-values"></a>

### `values`

<a name="3-special"></a>

## 3. Special Type Casters

<a name="3-1-any"></a>

### `any`

<a name="3-2-nil"></a>

### `nil`

<a name="3-3-undef"></a>

### `undef`

<a name="3-4-never"></a>

### `never`

Always reports a type error when called. Its return type is TypeScript's `never`.
It has no caster modifiers such as `.optional`, `.nullable`, `.default`, or `.map`.

In a `struct` schema, `never` forbids a field: the field must be absent, and it is
omitted from the result. A present field fails even if its value is `undefined`
or `null`, including inherited fields. The same restriction applies to `.partial`.
The inferred result type marks the field as optional with type `never`.

```ts
import { never, string, struct } from 'ts-cast';

const Person = struct({ name: string, password: never });

Person({ name: 'John' }); // { name: 'John' }
Person({ name: 'John', password: undefined }); // throws TypeError
Person.partial({ password: null }); // throws TypeError
never(undefined); // throws TypeError
```

<a name="4-complex"></a>

## 4. Complex Type Casters

<a name="4-1-array"></a>

### `array`

<a name="4-2-record"></a>

### `record`

<a name="4-3-struct"></a>

### `struct`

<a name="4-4-tuple"></a>

### `tuple`

<a name="5-recursive"></a>

## 5. Recursive Type Casters
