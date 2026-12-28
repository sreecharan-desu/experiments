import 'dotenv/config';
import { runConsistency } from './bench-lib';

/**
 * Standalone consistency check. Start both apps first:
 *   npm run dev:vendor
 *   npm run dev:customer
 *   npm run demo:consistency
 */
async function main(): Promise<void> {
  const vendor = process.env.VENDOR_URL ?? 'http://127.0.0.1:3001';
  const customer = process.env.CUSTOMER_URL ?? 'http://127.0.0.1:3002';

  console.log(`Vendor:   ${vendor}`);
  console.log(`Customer: ${customer}`);
  const result = await runConsistency(vendor, customer);

  console.log('\nCross-app consistency (App A write -> App B observes):');
  console.log(`  CREATE: ${result.createMs.toFixed(2)} ms (write ${result.createWriteMs.toFixed(2)} ms)`);
  console.log(`  UPDATE: ${result.updateMs.toFixed(2)} ms (write ${result.updateWriteMs.toFixed(2)} ms)`);
  console.log(`  DELETE: ${result.deleteMs.toFixed(2)} ms (write ${result.deleteWriteMs.toFixed(2)} ms)`);
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
