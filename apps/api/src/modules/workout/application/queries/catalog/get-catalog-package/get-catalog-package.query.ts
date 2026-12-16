export class GetCatalogPackageQuery {
  constructor(
    public readonly idOrSlug: string,
    public readonly hasPremiumEntitlement = false,
  ) {}
}
