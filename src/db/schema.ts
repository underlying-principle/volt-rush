import { pgTable, integer, uuid, primaryKey } from 'drizzle-orm/pg-core';
export const trials = pgTable('trials', {
  driver: uuid().notNull(), circuit: integer().notNull(), difficulty: integer().notNull(),
  ms: integer().notNull(), vehicle: integer().notNull()
}, t => [primaryKey({columns:[t.circuit,t.difficulty,t.driver]})]);
