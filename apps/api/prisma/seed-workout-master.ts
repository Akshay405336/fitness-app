import 'dotenv/config';

import { randomUUID } from 'node:crypto';

import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';

import { BodyRegion, MasterDataStatus, PrismaClient } from '../src/generated/prisma/client';

const CATEGORIES = [
  {
    name: 'Strength Training',
    slug: 'strength-training',
    description:
      'Progressive resistance training focused on maximal force and foundational strength.',
    displayOrder: 1,
  },
  {
    name: 'Hypertrophy',
    slug: 'hypertrophy',
    description: 'Structured volume and controlled tempo focused on lean muscle growth.',
    displayOrder: 2,
  },
  {
    name: 'Cardio & Conditioning',
    slug: 'cardio-conditioning',
    description: 'Aerobic and anaerobic conditioning workouts for stamina and caloric output.',
    displayOrder: 3,
  },
  {
    name: 'HIIT',
    slug: 'hiit',
    description: 'High-intensity interval training alternating effort and recovery.',
    displayOrder: 4,
  },
  {
    name: 'Core & Stability',
    slug: 'core-stability',
    description: 'Trunk bracing, anti-rotation, and postural control exercises.',
    displayOrder: 5,
  },
  {
    name: 'Mobility & Recovery',
    slug: 'mobility-recovery',
    description: 'Joint range-of-motion, stretching, and active recovery sessions.',
    displayOrder: 6,
  },
];

const MUSCLE_GROUPS: Array<{
  name: string;
  slug: string;
  bodyRegion: BodyRegion;
  displayOrder: number;
}> = [
  { name: 'Chest', slug: 'chest', bodyRegion: BodyRegion.UPPER_BODY, displayOrder: 1 },
  { name: 'Back', slug: 'back', bodyRegion: BodyRegion.UPPER_BODY, displayOrder: 2 },
  { name: 'Shoulders', slug: 'shoulders', bodyRegion: BodyRegion.UPPER_BODY, displayOrder: 3 },
  { name: 'Biceps', slug: 'biceps', bodyRegion: BodyRegion.UPPER_BODY, displayOrder: 4 },
  { name: 'Triceps', slug: 'triceps', bodyRegion: BodyRegion.UPPER_BODY, displayOrder: 5 },
  { name: 'Quadriceps', slug: 'quadriceps', bodyRegion: BodyRegion.LOWER_BODY, displayOrder: 6 },
  { name: 'Hamstrings', slug: 'hamstrings', bodyRegion: BodyRegion.LOWER_BODY, displayOrder: 7 },
  { name: 'Glutes', slug: 'glutes', bodyRegion: BodyRegion.LOWER_BODY, displayOrder: 8 },
  { name: 'Calves', slug: 'calves', bodyRegion: BodyRegion.LOWER_BODY, displayOrder: 9 },
  { name: 'Abs & Obliques', slug: 'abs-obliques', bodyRegion: BodyRegion.CORE, displayOrder: 10 },
  { name: 'Lower Back', slug: 'lower-back', bodyRegion: BodyRegion.CORE, displayOrder: 11 },
  { name: 'Full Body', slug: 'full-body', bodyRegion: BodyRegion.FULL_BODY, displayOrder: 12 },
];

const EQUIPMENT = [
  { name: 'Dumbbells', slug: 'dumbbells', displayOrder: 1 },
  { name: 'Barbell', slug: 'barbell', displayOrder: 2 },
  { name: 'Kettlebell', slug: 'kettlebell', displayOrder: 3 },
  { name: 'Resistance Bands', slug: 'resistance-bands', displayOrder: 4 },
  { name: 'Pull-up Bar', slug: 'pull-up-bar', displayOrder: 5 },
  { name: 'Bench', slug: 'bench', displayOrder: 6 },
  { name: 'Cable Machine', slug: 'cable-machine', displayOrder: 7 },
  { name: 'Yoga Mat', slug: 'yoga-mat', displayOrder: 8 },
  { name: 'Jump Rope', slug: 'jump-rope', displayOrder: 9 },
  { name: 'Treadmill', slug: 'treadmill', displayOrder: 10 },
];

async function main() {
  const databaseUrl = process.env['DATABASE_URL'];
  if (!databaseUrl) {
    throw new Error('DATABASE_URL environment variable is required.');
  }

  const pool = new Pool({ connectionString: databaseUrl });
  const adapter = new PrismaPg(pool);
  const prisma = new PrismaClient({ adapter });

  try {
    for (const item of CATEGORIES) {
      await prisma.workoutCategory.upsert({
        where: { slug: item.slug },
        create: {
          id: randomUUID(),
          name: item.name,
          slug: item.slug,
          description: item.description,
          displayOrder: item.displayOrder,
          status: MasterDataStatus.ACTIVE,
        },
        update: {
          description: item.description,
          displayOrder: item.displayOrder,
        },
      });
    }

    for (const item of MUSCLE_GROUPS) {
      await prisma.muscleGroup.upsert({
        where: { slug: item.slug },
        create: {
          id: randomUUID(),
          name: item.name,
          slug: item.slug,
          bodyRegion: item.bodyRegion,
          displayOrder: item.displayOrder,
          status: MasterDataStatus.ACTIVE,
        },
        update: {
          bodyRegion: item.bodyRegion,
          displayOrder: item.displayOrder,
        },
      });
    }

    for (const item of EQUIPMENT) {
      await prisma.equipment.upsert({
        where: { slug: item.slug },
        create: {
          id: randomUUID(),
          name: item.name,
          slug: item.slug,
          displayOrder: item.displayOrder,
          status: MasterDataStatus.ACTIVE,
        },
        update: {
          displayOrder: item.displayOrder,
        },
      });
    }

    process.stdout.write(
      `Seeded ${CATEGORIES.length} categories, ${MUSCLE_GROUPS.length} muscle groups, ${EQUIPMENT.length} equipment items.\n`,
    );
  } finally {
    await prisma.$disconnect();
    await pool.end();
  }
}

void main();
