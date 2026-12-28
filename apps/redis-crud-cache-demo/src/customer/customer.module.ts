import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { loadConfig } from '../shared/config';
import { createTypeOrmOptions } from '../shared/database/database';
import { SharedModule } from '../shared/shared.module';
import { CustomerCategoriesController } from './customer-categories.controller';
import { CustomerProductsController } from './customer-products.controller';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => createTypeOrmOptions(loadConfig()),
    }),
    SharedModule.forRoot({ outboxWorker: false }),
  ],
  controllers: [CustomerProductsController, CustomerCategoriesController],
})
export class CustomerModule {}
