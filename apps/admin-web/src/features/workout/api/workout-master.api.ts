import {
  type ChangeMasterStatusRequest,
  type CreateEquipmentRequest,
  type CreateMuscleGroupRequest,
  type CreateWorkoutCategoryRequest,
  type EquipmentDto,
  type ListEquipmentQuery,
  type ListMuscleGroupsQuery,
  type ListWorkoutCategoriesQuery,
  type MuscleGroupDto,
  type PaginatedResponse,
  type UpdateEquipmentRequest,
  type UpdateMuscleGroupRequest,
  type UpdateWorkoutCategoryRequest,
  type WorkoutCategoryDto,
} from '@fitness/contracts';

import { bffClient } from '@/lib/api/client';
import { type QueryParams } from '@/lib/api/query-string';

const BASE = '/admin/workouts';

export const workoutMasterApi = {
  listCategories: (params: Partial<ListWorkoutCategoriesQuery>) =>
    bffClient.get<PaginatedResponse<WorkoutCategoryDto>>(`${BASE}/categories`, {
      params: params as QueryParams,
    }),
  createCategory: (body: CreateWorkoutCategoryRequest) =>
    bffClient.post<WorkoutCategoryDto>(`${BASE}/categories`, body),
  updateCategory: (id: string, body: UpdateWorkoutCategoryRequest) =>
    bffClient.patch<WorkoutCategoryDto>(`${BASE}/categories/${id}`, body),
  changeCategoryStatus: (id: string, body: ChangeMasterStatusRequest) =>
    bffClient.patch<WorkoutCategoryDto>(`${BASE}/categories/${id}/status`, body),
  archiveCategory: (id: string) =>
    bffClient.post<WorkoutCategoryDto>(`${BASE}/categories/${id}/archive`),
  restoreCategory: (id: string) =>
    bffClient.post<WorkoutCategoryDto>(`${BASE}/categories/${id}/restore`),
  deleteCategory: (id: string) =>
    bffClient.delete<{ deleted: true; id: string }>(`${BASE}/categories/${id}`),

  listMuscleGroups: (params: Partial<ListMuscleGroupsQuery>) =>
    bffClient.get<PaginatedResponse<MuscleGroupDto>>(`${BASE}/muscle-groups`, {
      params: params as QueryParams,
    }),
  createMuscleGroup: (body: CreateMuscleGroupRequest) =>
    bffClient.post<MuscleGroupDto>(`${BASE}/muscle-groups`, body),
  updateMuscleGroup: (id: string, body: UpdateMuscleGroupRequest) =>
    bffClient.patch<MuscleGroupDto>(`${BASE}/muscle-groups/${id}`, body),
  changeMuscleGroupStatus: (id: string, body: ChangeMasterStatusRequest) =>
    bffClient.patch<MuscleGroupDto>(`${BASE}/muscle-groups/${id}/status`, body),
  archiveMuscleGroup: (id: string) =>
    bffClient.post<MuscleGroupDto>(`${BASE}/muscle-groups/${id}/archive`),
  restoreMuscleGroup: (id: string) =>
    bffClient.post<MuscleGroupDto>(`${BASE}/muscle-groups/${id}/restore`),
  deleteMuscleGroup: (id: string) =>
    bffClient.delete<{ deleted: true; id: string }>(`${BASE}/muscle-groups/${id}`),

  listEquipment: (params: Partial<ListEquipmentQuery>) =>
    bffClient.get<PaginatedResponse<EquipmentDto>>(`${BASE}/equipment`, {
      params: params as QueryParams,
    }),
  createEquipment: (body: CreateEquipmentRequest) =>
    bffClient.post<EquipmentDto>(`${BASE}/equipment`, body),
  updateEquipment: (id: string, body: UpdateEquipmentRequest) =>
    bffClient.patch<EquipmentDto>(`${BASE}/equipment/${id}`, body),
  changeEquipmentStatus: (id: string, body: ChangeMasterStatusRequest) =>
    bffClient.patch<EquipmentDto>(`${BASE}/equipment/${id}/status`, body),
  archiveEquipment: (id: string) => bffClient.post<EquipmentDto>(`${BASE}/equipment/${id}/archive`),
  restoreEquipment: (id: string) => bffClient.post<EquipmentDto>(`${BASE}/equipment/${id}/restore`),
  deleteEquipment: (id: string) =>
    bffClient.delete<{ deleted: true; id: string }>(`${BASE}/equipment/${id}`),
};
