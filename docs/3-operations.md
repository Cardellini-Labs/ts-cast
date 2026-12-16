# ts-cast &middot; Type Composition

<a name="1-prod"></a>

## 1. prod <sup>`fn`</sup>

`prod` (also exported as `allOf`) combines casters as an intersection. If any
argument is `never`, it returns the `never` caster itself, without modifiers.

```ts
import { never, prod, string, struct } from 'ts-cast';

const Person = struct({ name: string });
prod(Person, never) === never; // true
prod(never, Person) === never; // true
```

<a name="2-union"></a>

## 2. union <sup>`fn`</sup>

`union` (also exported as `firstOf` and `oneOf`) combines casters as a union.
It ignores `never` arguments, including in its name and error messages. If every
argument is `never`, it returns the `never` caster itself, without modifiers.
At least two arguments must still be supplied.

```ts
import { never, number, string, union } from 'ts-cast';

const NumberOrString = union(number, never, string);
NumberOrString.name; // 'number|string'
NumberOrString(1); // 1
NumberOrString('text'); // 'text'

const Number = union(never, number);
Number(1); // 1

union(never, never) === never; // true
```
