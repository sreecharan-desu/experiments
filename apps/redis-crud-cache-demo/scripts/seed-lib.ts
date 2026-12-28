import Redis from 'ioredis';
import { DataSource } from 'typeorm';
import type { AppConfig } from '../src/shared/config';
import { loadConfig } from '../src/shared/config';
import { createDataSourceOptions } from '../src/shared/database/database';
import { upsertDemoUser } from '../src/shared/auth/demo-account';
import { Category, Product } from '../src/shared/database/entities';

const CATEGORIES: Array<[string, string]> = [
  ['desk', 'desk'],
  ['paper', 'paper'],
  ['tools', 'tools'],
  ['light', 'light'],
  ['storage', 'storage'],
  ['textiles', 'textiles'],
  ['care', 'care'],
  ['prints', 'prints'],
];

interface SeedProduct {
  name: string;
  description: string;
  priceCents: number;
  stock: number;
  category: string;
}

const PRODUCTS: SeedProduct[] = [
  {
    name: 'ash desk tray',
    description: "a shallow tray in smoked ash for keys, cards and the day's small debris",
    priceCents: 248_000,
    stock: 14,
    category: 'desk',
  },
  {
    name: 'oak monitor stand',
    description: 'solid oak riser with a cable channel and a cork foot',
    priceCents: 520_000,
    stock: 9,
    category: 'desk',
  },
  {
    name: 'felt desk mat',
    description: 'pressed wool felt mat, 900 by 400 mm, with a stitched edge',
    priceCents: 360_000,
    stock: 21,
    category: 'desk',
  },
  {
    name: 'linen notebook',
    description: '96 pages of 100 gsm cream paper, sewn flat and wrapped in linen',
    priceCents: 124_000,
    stock: 38,
    category: 'paper',
  },
  {
    name: 'grid writing pad',
    description: 'glued pad of 80 sheets with a 5 mm grid and a board back',
    priceCents: 68_000,
    stock: 44,
    category: 'paper',
  },
  {
    name: 'index card set',
    description: '100 ruled cards in a kraft slip, cut to 125 by 75 mm',
    priceCents: 42_000,
    stock: 56,
    category: 'paper',
  },
  {
    name: 'brass ruler',
    description: '300 mm ruler in solid brass with etched metric and imperial scales',
    priceCents: 189_000,
    stock: 12,
    category: 'tools',
  },
  {
    name: 'walnut pen',
    description: 'refillable ballpoint turned from walnut, balanced for a light grip',
    priceCents: 215_000,
    stock: 17,
    category: 'tools',
  },
  {
    name: 'steel scissors',
    description: 'forged steel scissors with a matte black handle and a 70 mm cut',
    priceCents: 145_000,
    stock: 23,
    category: 'tools',
  },
  {
    name: 'task lamp',
    description: 'a counterweighted desk lamp with a warm dimmable led and a cast iron base',
    priceCents: 890_000,
    stock: 7,
    category: 'light',
  },
  {
    name: 'paper shade lamp',
    description: 'a small table lamp with a folded paper shade and a dimmable bulb',
    priceCents: 430_000,
    stock: 11,
    category: 'light',
  },
  {
    name: 'pocket torch',
    description: 'machined aluminium torch with two brightness levels and a pocket clip',
    priceCents: 298_000,
    stock: 19,
    category: 'light',
  },
  {
    name: 'canvas tool roll',
    description: 'heavy cotton roll with eight pockets and a leather tie',
    priceCents: 226_000,
    stock: 15,
    category: 'storage',
  },
  {
    name: 'tin pencil case',
    description: 'hinged steel case with a powder-coated finish and a cork insert',
    priceCents: 112_000,
    stock: 31,
    category: 'storage',
  },
  {
    name: 'stacking box',
    description: 'a modular birch box that stacks two high and nests when empty',
    priceCents: 348_000,
    stock: 8,
    category: 'storage',
  },
  {
    name: 'linen cloth',
    description: 'washed linen cloth for cleaning screens and lenses, 400 by 400 mm',
    priceCents: 54_000,
    stock: 62,
    category: 'textiles',
  },
  {
    name: 'wool coaster set',
    description: 'four pressed wool coasters with a cork backing, in a paper sleeve',
    priceCents: 89_000,
    stock: 27,
    category: 'textiles',
  },
  {
    name: 'canvas tote',
    description: 'a flat cotton tote with a boxed base and a small interior pocket',
    priceCents: 168_000,
    stock: 33,
    category: 'textiles',
  },
  {
    name: 'brush set',
    description: 'three nylon brushes for keyboards, lenses and seams, in a tin',
    priceCents: 96_000,
    stock: 25,
    category: 'care',
  },
  {
    name: 'brass sharpener',
    description: 'a solid brass sharpener for standard and jumbo pencils',
    priceCents: 64_000,
    stock: 41,
    category: 'care',
  },
  {
    name: 'ink bottle',
    description: '30 ml of pigmented black ink, water-resistant when dry',
    priceCents: 78_000,
    stock: 18,
    category: 'care',
  },
  {
    name: 'grid print',
    description: 'a two-colour grid printed on 300 gsm cotton rag, 500 by 700 mm',
    priceCents: 280_000,
    stock: 6,
    category: 'prints',
  },
  {
    name: 'index print',
    description: 'a numbered index of marks, printed on cream stock and shipped flat',
    priceCents: 240_000,
    stock: 10,
    category: 'prints',
  },
  {
    name: 'folio print',
    description: 'a folio-sized print of the catalog cover, numbered and stamped',
    priceCents: 320_000,
    stock: 5,
    category: 'prints',
  },
];

const ADJECTIVES = [
  'wireless',
  'ergonomic',
  'premium',
  'compact',
  'smart',
  'eco',
  'pro',
  'ultra',
  'classic',
  'modern',
];
const NOUNS = [
  'headphones',
  'keyboard',
  'lamp',
  'backpack',
  'bottle',
  'speaker',
  'chair',
  'desk',
  'watch',
  'camera',
];
export const DEFAULT_SEED_PRODUCTS = 24;

function titleCase(value: string): string {
  return value.replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function imagePath(name: string): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `/images/${slug}.svg`;
}

export async function syncDemoAccess(): Promise<void> {
  const config = loadConfig();
  const dataSource = new DataSource(createDataSourceOptions(config));
  await dataSource.initialize();
  try {
    await dataSource.runMigrations();
    await upsertDemoUser(dataSource);
    for (const product of PRODUCTS) {
      await dataSource.query(
        `UPDATE products
         SET name = $1, image_url = $2
         WHERE lower(name) = lower($3)`,
        [titleCase(product.name), imagePath(product.name), product.name],
      );
    }
  } finally {
    await dataSource.destroy();
  }
}

export interface SeedResult {
  categories: number;
  products: number;
}

export async function seedDatabase(
  options: { reset?: boolean; products?: number } = {},
): Promise<SeedResult> {
  const config = loadConfig();
  const reset = options.reset ?? true;
  const productCount = options.products ?? DEFAULT_SEED_PRODUCTS;
  const dataSource = new DataSource(createDataSourceOptions(config));

  await dataSource.initialize();
  try {
    await dataSource.runMigrations();

    if (reset) {
      await dataSource.query('DELETE FROM sessions');
      await dataSource.query(
        'TRUNCATE TABLE cache_outbox, products, categories RESTART IDENTITY CASCADE',
      );
    }

    await upsertDemoUser(dataSource);

    const categories = await dataSource.getRepository(Category).save(
      CATEGORIES.map(([name, slug]) => ({ name, slug })),
    );
    const categoryIdBySlug = new Map(categories.map((category) => [category.slug, category.id]));

    const products = dataSource.getRepository(Product);
    const batchSize = 500;
    for (let start = 0; start < productCount; start += batchSize) {
      const batch: Array<Partial<Product>> = [];
      for (let i = start; i < Math.min(start + batchSize, productCount); i += 1) {
        const curated = PRODUCTS[i];
        if (curated) {
          batch.push({
            name: titleCase(curated.name),
            description: curated.description,
            priceCents: curated.priceCents,
            currency: 'INR',
            stock: curated.stock,
            imageUrl: imagePath(curated.name),
            categoryId: categoryIdBySlug.get(curated.category),
          });
          continue;
        }

        const adjective = ADJECTIVES[i % ADJECTIVES.length];
        const noun = NOUNS[i % NOUNS.length];
        batch.push({
          name: `${adjective} ${noun} ${i + 1}`,
          description: `${adjective} ${noun} for the catalog, item ${i + 1}`,
          priceCents: 49_900 + (i % 50) * 1_000,
          currency: 'INR',
          stock: 5 + (i % 100),
          imageUrl: '/images/catalog-item.svg',
          categoryId: categories[i % categories.length].id,
        });
      }
      await products.insert(batch);
    }

    return { categories: categories.length, products: productCount };
  } finally {
    await dataSource.destroy();
  }
}

export async function clearDemoCache(config: AppConfig = loadConfig()): Promise<number> {
  const redis = new Redis({
    host: config.redis.host,
    port: config.redis.port,
    password: config.redis.password || undefined,
    db: config.redis.db,
    tls: config.redis.tls ? {} : undefined,
    maxRetriesPerRequest: 1,
    enableOfflineQueue: true,
  });

  try {
    let cursor = '0';
    let removed = 0;
    do {
      const [next, keys] = await redis.scan(
        cursor,
        'MATCH',
        `${config.redis.prefix}:*`,
        'COUNT',
        500,
      );
      cursor = next;
      if (keys.length > 0) {
        await redis.unlink(...keys);
        removed += keys.length;
      }
    } while (cursor !== '0');
    return removed;
  } finally {
    redis.disconnect();
  }
}
