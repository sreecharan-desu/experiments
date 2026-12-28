import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogService } from '../shared/catalog/catalog.service';
import { ProductQueryDto } from '../shared/catalog/catalog.dto';

@Controller('api/v1/products')
@ApiTags('Products (Customer)')
export class CustomerProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  listProducts(@Query() query: ProductQueryDto) {
    return this.catalog.listProducts(query);
  }

  @Get(':id')
  async getProduct(@Param('id', ParseIntPipe) id: number) {
    const product = await this.catalog.getProduct(id);
    if (!product) throw new NotFoundException(`Product ${id} not found`);
    return product;
  }
}
