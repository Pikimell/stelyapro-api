import Decimal from 'decimal.js';
import { Types } from 'mongoose';

Decimal.set({ precision: 34, rounding: Decimal.ROUND_HALF_UP });
export type DecimalInput = string | Types.Decimal128;
export function decimal(value: DecimalInput): Decimal {
  return new Decimal(value.toString());
}
export function money(value: Decimal.Value): string {
  return new Decimal(value).toFixed(2);
}
export function quantity(value: Decimal.Value): string {
  return new Decimal(value).toFixed(4);
}
export function bsonDecimal(value: Decimal.Value): Types.Decimal128 {
  return Types.Decimal128.fromString(
    typeof value === 'string' ? value : new Decimal(value).toString(),
  );
}
