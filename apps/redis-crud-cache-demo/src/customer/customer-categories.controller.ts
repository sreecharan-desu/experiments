import {
  Controller,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CatalogService } from '../shared/catalog/catalog.service';

@Controller('api/v1/categories')
@ApiTags('Categories (Customer)')
export class CustomerCategoriesController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  listCategories() {
    return this.catalog.listCategories();
  }

  @Get(':id')
  async getCategory(@Param('id', ParseIntPipe) id: number) {
    const category = await this.catalog.getCategory(id);
    if (!category) throw new NotFoundException(`Category ${id} not found`);
    return category;
  }
}
