import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

const CODE_REGEX = /^[A-Z0-9][A-Z0-9_-]{1,62}$/;

export class CodeVo {
  private constructor(public readonly value: string) {}

  static fromRaw(rawCode: string, fieldName = 'code'): CodeVo {
    const normalized = rawCode.trim().toUpperCase();
    if (!CODE_REGEX.test(normalized)) {
      throw new DomainValidationException(
        'Code must be 2-63 characters using uppercase letters, digits, hyphens, or underscores.',
        [{ field: fieldName, message: 'Invalid code format.' }],
      );
    }
    return new CodeVo(normalized);
  }

  static generate(prefix: 'EX' | 'PKG', name: string): CodeVo {
    const stem = name
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .replace(/[^A-Z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 24);
    const suffix = Math.random().toString(36).slice(2, 6).toUpperCase();
    const candidate = stem.length > 0 ? `${prefix}-${stem}-${suffix}` : `${prefix}-${suffix}`;
    return new CodeVo(candidate.slice(0, 60));
  }
}
