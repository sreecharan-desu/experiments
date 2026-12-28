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
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../shared/auth/auth.guard';
import { CatalogService } from '../shared/catalog/catalog.service';
import {
  CreateProductDto,
  ProductQueryDto,
  UpdateProductDto,
} from '../shared/catalog/catalog.dto';

@Controller('api/v1/products')
@ApiTags('Products (Vendor)')
@ApiBearerAuth()
@UseGuards(AuthGuard)
export class VendorProductsController {
  constructor(private readonly catalog: CatalogService) {}

  @Post()
  createProduct(@Body() dto: CreateProductDto) {
    return this.catalog.createProduct(dto);
  }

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

  @Patch(':id')
  updateProduct(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
  ) {
    return this.catalog.updateProduct(id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  async deleteProduct(@Param('id', ParseIntPipe) id: number): Promise<void> {
    await this.catalog.deleteProduct(id);
  }
}
