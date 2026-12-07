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
          ? 'integer'
          : kind === 'boolean'
            ? Boolean
            : kind === 'object'
              ? Object
              : String,
      enum: options.values ? [...options.values] : undefined,
      ...(kind === 'integer' ? { minimum: options.min ?? 0, maximum: options.max ?? 1000000 } : {}),
      ...(kind === 'id'
        ? {
            pattern: '^[a-fA-F0-9]{24}$',
            example: '507f1f77bcf86cd799439011',
            description: 'MongoDB ObjectId: 24 hexadecimal characters.',
          }
        : {}),
      ...(kind === 'money'
        ? {
            pattern: '^[0-9]{1,12}([.][0-9]{1,2})?$',
            example: '1250.50',
            description:
              'Non-negative monetary string; up to 12 integer and 2 fraction digits. JSON numbers are not accepted.',
          }
        : {}),
      ...(kind === 'decimal'
        ? {
            pattern: '^[0-9]{1,10}([.][0-9]{1,4})?$',
            example: '20.5000',
            description: 'Non-negative decimal string; up to 10 integer and 4 fraction digits.',
          }
        : {}),
      ...(kind === 'signedDecimal'
        ? {
            pattern: '^-?[0-9]{1,10}([.][0-9]{1,4})?$',
            example: '-2.5000',
            description:
              'Signed decimal string. Negative values are allowed only for adjustment movements by the business rules.',
          }
        : {}),
      ...(kind === 'date'
        ? {
            example: '2026-12-07T09:00:00.000Z',
            description:
              'Strict ISO 8601 date. Use an explicit UTC offset for moments in time; date-only values are also accepted by the validator.',
          }
        : {}),
      ...(kind === 'email'
        ? {
            format: 'email',
            maxLength: 254,
            example: 'manager@example.com',
            description: 'Email is trimmed and normalized to lowercase.',
          }
        : {}),
      ...(![
        'integer',
        'id',
        'money',
        'decimal',
        'signedDecimal',
        'date',
        'email',
        'boolean',
        'object',
        'enum',
      ].includes(kind)
        ? { minLength: 1, maxLength: options.max ?? 2000 }
        : {}),
    }),
    ...optional,
    ...validators,
  );
}
