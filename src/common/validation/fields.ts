import { applyDecorators } from '@nestjs/common';
import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsIn,
  IsInt,
  IsMongoId,
  IsNotEmpty,
  IsObject,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export function Field(
  kind: string,
  options: { optional?: boolean; values?: readonly string[]; max?: number; min?: number } = {},
) {
  // Undefined is allowed only on optional fields. Null never bypasses validation.
  const optional = options.optional ? [ValidateIf((_object, value) => value !== undefined)] : [];
  const validators =
    kind === 'id'
      ? [IsMongoId()]
      : kind === 'date'
        ? [IsDateString({ strict: true })]
        : kind === 'boolean'
          ? [IsBoolean()]
          : kind === 'integer'
            ? [IsInt(), Min(options.min ?? 0), Max(options.max ?? 1000000)]
            : kind === 'decimal'
              ? [
                  IsString(),
                  Matches(/^\d{1,10}(\.\d{1,4})?$/, {
                    message:
                      'Use a non-negative decimal string with up to 10 integer and 4 fraction digits',
                  }),
                ]
              : kind === 'money'
                ? [
                    IsString(),
                    Matches(/^\d{1,12}(\.\d{1,2})?$/, {
                      message:
                        'Use a non-negative monetary string with up to 12 integer and 2 fraction digits',
                    }),
                  ]
                : kind === 'signedDecimal'
                  ? [IsString(), Matches(/^-?\d{1,10}(\.\d{1,4})?$/)]
                  : kind === 'email'
                    ? [
                        IsEmail(),
                        MaxLength(254),
                        Transform(({ value }) =>
                          typeof value === 'string' ? value.trim().toLowerCase() : value,
                        ),
                      ]
                    : kind === 'object'
                      ? [IsObject()]
                      : kind === 'enum'
                        ? [IsIn(options.values ?? [])]
                        : [IsString(), IsNotEmpty(), MaxLength(options.max ?? 2000)];
  return applyDecorators(
    ApiProperty({
      required: !options.optional,
      type:
        kind === 'integer'
          ? Number
          : kind === 'boolean'
            ? Boolean
            : kind === 'object'
              ? Object
              : String,
      enum: options.values ? [...options.values] : undefined,
    }),
    ...optional,
    ...validators,
  );
}
