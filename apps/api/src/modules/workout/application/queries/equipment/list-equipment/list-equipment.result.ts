import { type EquipmentDto, type PaginationMeta } from '@fitness/contracts';

export interface ListEquipmentResult {
  items: EquipmentDto[];
  meta: PaginationMeta;
}
