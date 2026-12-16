import { DomainValidationException } from '@/common/domain/exceptions/domain-validation.exception';

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class SlugVo {
  private constructor(public readonly value: string) {}

  static fromRaw(rawSlug: string, fieldName = 'slug'): SlugVo {
    const normalized = rawSlug.trim().toLowerCase();
    if (normalized.length < 2 || normalized.length > 180 || !SLUG_REGEX.test(normalized)) {
      throw new DomainValidationException(
        'Slug must be 2-180 characters using lowercase letters, numbers, and hyphens only.',
        [{ field: fieldName, message: 'Invalid slug format.' }],
      );
    }
    return new SlugVo(normalized);
  }

  static generateFromText(text: string, fallbackPrefix = 'item'): SlugVo {
    const ascii = text
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 160)
      .replace(/-+$/g, '');

    if (ascii.length >= 2) {
      return new SlugVo(ascii);
    }

    return new SlugVo(`${fallbackPrefix}-${Date.now().toString(36)}`);
  }
}
