import 'reflect-metadata';
import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { createApp } from '../shared/app';
import { loadConfig } from '../shared/config';
import { VendorModule } from './vendor.module';

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  const port = Number(process.env.PORT ?? config.vendorPort);
  const app = await createApp(VendorModule, config, {
    swaggerTags: ['Products (Vendor)', 'Categories (Vendor)'],
    publicUrl: `http://127.0.0.1:${port}`,
  });
  await app.listen(port, '0.0.0.0');

  Logger.log(
    `Vendor/Admin API on http://127.0.0.1:${config.vendorPort} ` +
      `(cache=${config.cache.enabled}, outboxWorker=true)`,
    'Bootstrap',
  );
}

void bootstrap().catch((error) => {
  Logger.error(error, 'Bootstrap');
  process.exit(1);
});
