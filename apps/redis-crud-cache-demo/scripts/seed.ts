import 'dotenv/config';
import {
  clearDemoCache,
  DEFAULT_SEED_PRODUCTS,
  seedDatabase,
} from './seed-lib';

async function main(): Promise<void> {
  const products = Number(process.env.SEED_PRODUCTS ?? DEFAULT_SEED_PRODUCTS);
  if (!Number.isInteger(products) || products < 1) {
    throw new Error('SEED_PRODUCTS must be a positive integer');
  }
  const reset = process.env.SEED_RESET !== 'false';

  console.log(`Seeding ${products} products (reset=${reset})...`);
  const result = await seedDatabase({ reset, products });
  const removed = await clearDemoCache().catch((error) => {
    console.warn(`Could not clear Redis demo keys: ${String(error)}`);
    return 0;
  });

  console.log(
    `Seeded ${result.categories} categories and ${result.products} products; ` +
      `removed ${removed} Redis keys.`,
  );
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
