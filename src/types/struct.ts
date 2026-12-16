import { createCaster } from '../engine';
import { isAnObj } from '../engine/guards';
import {
  StructSchema, TypeGuard, OptionalUndefined, ErrorReporter, StructCaster, CasterFn,
} from '../engine/types';
import optional from '../engine/optional';
import { never } from './never';

type CasterRef<S> = { caster: CasterFn<S> };

const transformStruct = <S extends {}>(schema: StructSchema<S>, ref: CasterRef<S>) => {
  const fields = (Reflect.ownKeys(schema) as Array<keyof S>)
    .map(field => [field, schema[field]] as const);
  return (
    value: unknown,
    context?: string,
    reportError?: ErrorReporter,
  ): OptionalUndefined<S> =>
    fields.reduce(
      (target, [field, caster]) => {
        if (caster === never && !(field in (value as S))) return target;

        return Object.defineProperty(target, field, {
          enumerable: true,
          writable: true,
          configurable: true,
          value: caster(
            (value as any)[field],
            context ? `${context}.${String(field)}` : `${String(field)}`,
            reportError,
          ),
        });
      },
      Object.create(ref.caster.prototype) as S,
    );
};

const partial = <S extends {}>(schema: StructSchema<S>) =>
  (Reflect.ownKeys(schema) as Array<keyof S>).reduce(
    (newSchema, field) => {
      newSchema[field] = schema[field] === never ? never : optional(schema[field]);
      return newSchema;
    },
    Object.create(null) as StructSchema<Partial<S>>,
  );

export const struct = <S extends {}>(
  schema: StructSchema<S>,
  typeName: string = 'struct',
): StructCaster<OptionalUndefined<S>> => {
  const ref: { caster: CasterFn<S> } = {} as any;
  const caster = Object.defineProperties(
    createCaster(
      typeName,
      isAnObj as TypeGuard<S>,
      transformStruct(schema, ref),
    ) as any,
    {
      name: {
        value: typeName,
      },
      partial: {
        enumerable: true,
        get: () => struct(partial(schema), `Partial<${typeName}>`),
      },
    },
  );

  ref.caster = Object.defineProperty(caster, 'prototype', {
    enumerable: false,
    configurable: false,
    writable: true,
    value: {
      constructor: caster,
    },
  });

  return caster;
};
