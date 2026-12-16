export class GetCatalogMediaQuery {
  constructor(
    public readonly id: string,
    public readonly hasPremiumEntitlement = false,
  ) {}
}
