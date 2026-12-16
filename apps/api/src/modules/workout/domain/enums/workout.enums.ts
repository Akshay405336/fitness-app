export enum MasterDataStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  ARCHIVED = 'ARCHIVED',
}

export enum BodyRegion {
  UPPER_BODY = 'UPPER_BODY',
  LOWER_BODY = 'LOWER_BODY',
  CORE = 'CORE',
  FULL_BODY = 'FULL_BODY',
}

export enum MuscleGroupRole {
  PRIMARY = 'PRIMARY',
  SECONDARY = 'SECONDARY',
}

export enum WorkoutDifficulty {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
}

export enum WorkoutLocation {
  HOME = 'HOME',
  GYM = 'GYM',
  OUTDOOR = 'OUTDOOR',
}

export enum ExerciseTrackingMode {
  REPS = 'REPS',
  WEIGHT_AND_REPS = 'WEIGHT_AND_REPS',
  DURATION = 'DURATION',
  DISTANCE = 'DISTANCE',
  DISTANCE_AND_DURATION = 'DISTANCE_AND_DURATION',
}

export enum ContentPublishStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum MediaAssetKind {
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
}

export enum MediaAssetPurpose {
  EXERCISE_THUMBNAIL = 'EXERCISE_THUMBNAIL',
  EXERCISE_VIDEO = 'EXERCISE_VIDEO',
  PACKAGE_COVER = 'PACKAGE_COVER',
  PACKAGE_BANNER = 'PACKAGE_BANNER',
  GENERAL = 'GENERAL',
}

export enum WorkoutGoal {
  STRENGTH = 'STRENGTH',
  HYPERTROPHY = 'HYPERTROPHY',
  FAT_LOSS = 'FAT_LOSS',
  ENDURANCE = 'ENDURANCE',
  MOBILITY = 'MOBILITY',
  GENERAL_FITNESS = 'GENERAL_FITNESS',
  ATHLETIC_PERFORMANCE = 'ATHLETIC_PERFORMANCE',
}

export enum PackageAccessType {
  FREE = 'FREE',
  PREMIUM = 'PREMIUM',
}

export enum PackageRevisionStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  SUPERSEDED = 'SUPERSEDED',
}

export enum WorkoutDayType {
  UNCONFIGURED = 'UNCONFIGURED',
  WORKOUT = 'WORKOUT',
  REST = 'REST',
  ACTIVE_RECOVERY = 'ACTIVE_RECOVERY',
  ASSESSMENT = 'ASSESSMENT',
}

export enum WorkoutPhase {
  WARM_UP = 'WARM_UP',
  MAIN_WORKOUT = 'MAIN_WORKOUT',
  COOL_DOWN = 'COOL_DOWN',
}
