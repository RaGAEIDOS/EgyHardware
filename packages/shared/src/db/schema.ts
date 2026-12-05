import { boolean, index, integer, jsonb, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const sources = pgTable('sources', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull(),
  type: text('type').notNull(),
  condition: text('condition').notNull().default('mixed'),
  rateLimitMs: integer('rate_limit_ms').notNull().default(1000),
  enabled: boolean('enabled').notNull().default(true),
  status: text('status').notNull().default('pending'),
  lastSuccessAt: timestamp('last_success_at', { withTimezone: true }),
  lastFailureAt: timestamp('last_failure_at', { withTimezone: true }),
  failureCount: integer('failure_count').notNull().default(0),
  listingCount: integer('listing_count').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const listings = pgTable(
  'listings',
  {
    id: serial('id').primaryKey(),
    sourceId: integer('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    externalId: text('external_id'),
    url: text('url').notNull(),
    title: text('title').notNull(),
    normalizedTitle: text('normalized_title'),
    category: text('category'),
    brand: text('brand'),
    model: text('model'),
    capacityGb: integer('capacity_gb'),
    speedMhz: integer('speed_mhz'),
    generation: text('generation'),
    condition: text('condition').notNull().default('new'),
    priceEgp: integer('price_egp'),
    currency: text('currency'),
    city: text('city'),
    governororate: text('governorate'),
    thumbnailUrl: text('thumbnail_url'),
    firstSeen: timestamp('first_seen', { withTimezone: true }).notNull().defaultNow(),
    lastSeen: timestamp('last_seen', { withTimezone: true }).notNull().defaultNow(),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index('listings_source_external_idx').on(table.sourceId, table.externalId),
    index('listings_city_idx').on(table.city),
    index('listings_category_idx').on(table.category),
  ],
);

export const priceHistory = pgTable(
  'price_history',
  {
    id: serial('id').primaryKey(),
    productId: text('product_id').notNull(),
    priceEgp: integer('price_egp').notNull(),
    condition: text('condition').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index('price_history_product_recorded_idx').on(table.productId, table.recordedAt)],
);

export const products = pgTable('products', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  category: text('category').notNull(),
  brand: text('brand'),
  model: text('model'),
  minPrice: integer('min_price'),
  medianPrice: integer('median_price'),
  maxPrice: integer('max_price'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const savedSearches = pgTable('saved_searches', {
  id: serial('id').primaryKey(),
  userId: text('user_id').notNull(),
  query: text('query').notNull(),
  category: text('category'),
  maxPrice: integer('max_price'),
  notifyVia: text('notify_via').notNull().default('email'),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const scrapeRuns = pgTable(
  'scrape_runs',
  {
    id: serial('id').primaryKey(),
    sourceId: integer('source_id')
      .notNull()
      .references(() => sources.id, { onDelete: 'cascade' }),
    status: text('status').notNull().default('running'),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    listingsSeen: integer('listings_seen').notNull().default(0),
    listingsNew: integer('listings_new').notNull().default(0),
    errors: jsonb('errors'),
  },
  (table) => [index('scrape_runs_source_started_idx').on(table.sourceId, table.startedAt)],
);
