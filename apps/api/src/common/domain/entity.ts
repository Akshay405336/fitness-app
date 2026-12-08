export abstract class Entity<TProps, TId extends string = string> {
  protected readonly _id: TId;
  protected readonly props: TProps;

  protected constructor(id: TId, props: TProps) {
    this._id = id;
    this.props = props;
  }

  get id(): TId {
    return this._id;
  }

  public equals(other?: Entity<TProps, TId> | null): boolean {
    if (other === null || other === undefined) {
      return false;
    }
    if (this === other) {
      return true;
    }
    if (other.constructor !== this.constructor) {
      return false;
    }
    return this._id === other._id;
  }
}
