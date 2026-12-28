import 'reflect-metadata';
import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { createApp } from '../shared/app';
import { loadConfig } from '../shared/config';
import { CustomerModule } from './customer.module';

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  const port = Number(process.env.PORT ?? config.customerPort);
  const app = await createApp(CustomerModule, config, {
    swaggerTags: ['Products (Customer)', 'Categories (Customer)'],
    publicUrl: `http://127.0.0.1:${port}`,
  });
  await app.listen(port, '0.0.0.0');

  Logger.log(
    `Customer API on http://127.0.0.1:${config.customerPort} ` +
      `(cache=${config.cache.enabled}, outboxWorker=false)`,
    'Bootstrap',
  );
}

void bootstrap().catch((error) => {
  Logger.error(error, 'Bootstrap');
  process.exit(1);
});
