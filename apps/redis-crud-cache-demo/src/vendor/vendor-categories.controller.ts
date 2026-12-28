import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../shared/auth/auth.guard';
import { CatalogService } from '../shared/catalog/catalog.service';
import {
  CreateCategoryDto,
  UpdateCategoryDto,
} from '../shared/catalog/catalog.dto';

@Controller('api/v1/categories')
@ApiTags('Categories (Vendor)')
@ApiBearerAuth()
@UseGuards(AuthGuard)
export class VendorCategoriesController {
  constructor(private readonly catalog: CatalogService) {}

  @Post()
  createCategory(@Body() dto: CreateCategoryDto) {
    return this.catalog.createCategory(dto);
  }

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

  @Patch(':id')
  updateCategory(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateCategoryDto,
  ) {
    return this.catalog.updateCategory(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async deleteCategory(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.catalog.deleteCategory(id);
  }
}
