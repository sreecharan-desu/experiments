import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { loadConfig } from '../shared/config';
import { createTypeOrmOptions } from '../shared/database/database';
import { SharedModule } from '../shared/shared.module';
import { AuthController } from './auth.controller';
import { VendorCategoriesController } from './vendor-categories.controller';
import { VendorProductsController } from './vendor-products.controller';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => createTypeOrmOptions(loadConfig()),
    }),
    SharedModule.forRoot({ outboxWorker: true }),
  ],
  controllers: [AuthController, VendorProductsController, VendorCategoriesController],
})
export class VendorModule {}
