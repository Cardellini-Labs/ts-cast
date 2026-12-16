import { throwTypeError } from '../engine/throw-type-error';
import { CasterFn, ErrorReporter } from '../engine/types';
import { withName } from '../helpers/names';

export const never: CasterFn<never> = withName(
  (value: unknown, context?: string, reportError: ErrorReporter = throwTypeError): never =>
    reportError(`No value is allowed${context ? ` in ${context}` : ''}.`, context),
  'never',
);
