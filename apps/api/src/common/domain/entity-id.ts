export type EntityId = string & { readonly __brand?: unique symbol };

export function asEntityId(value: string): EntityId {
  return value as EntityId;
}
