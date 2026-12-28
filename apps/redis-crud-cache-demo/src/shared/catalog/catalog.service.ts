import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import type { AppConfig } from '../config';
import { APP_CONFIG } from '../config';
import { categoriesKey, listKey, productKey } from '../cache/cache.keys';
import { CacheService } from '../cache/cache.service';
import { OutboxService } from '../outbox/outbox.service';
import { Category, Product } from '../database/entities';
import type {
  CategoryView,
  NormalizedQuery,
  PagedProducts,
  ProductList,
  ProductRow,
  ProductView,
} from './catalog.types';
import type {
  CreateCategoryDto,
  CreateProductDto,
  ProductQueryDto,
  UpdateCategoryDto,
  UpdateProductDto,
} from './catalog.dto';

@Injectable()
export class CatalogService {
  constructor(
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly dataSource: DataSource,
    private readonly cache: CacheService,
    private readonly outbox: OutboxService,
    @InjectRepository(Product)
    private readonly products: Repository<Product>,
    @InjectRepository(Category)
    private readonly categories: Repository<Category>,
  ) {}

  async getProduct(id: number): Promise<ProductView | null> {
    const [productVersion, categoryVersion] = await this.cache.getVersions([
      'products',
      'categories',
    ]);
    const row = await this.cache.getOrLoad<ProductRow | null>(
      productKey(this.config.redis.prefix, productVersion, id),
      this.config.cache.productTtl,
      () => this.findProductRow(id),
      this.config.cache.negativeTtl,
    );
    if (!row) return null;

    const categories = await this.getCategories(categoryVersion);
    return this.compose(row, categories);
  }

  async listProducts(query: ProductQueryDto): Promise<PagedProducts> {
    const filter = this.normalize(query);
    const [productVersion, categoryVersion] = await this.cache.getVersions([
      'products',
      'categories',
    ]);
    const key = listKey(this.config.redis.prefix, {
      version: productVersion,
      ...filter,
    });
    const ttl = filter.q
      ? this.config.cache.searchTtl
      : this.config.cache.listTtl;

    const payload = await this.cache.getOrLoad<ProductList>(key, ttl, () =>
      this.findProducts(filter),
    );
    const categories = await this.getCategories(categoryVersion);
    const byId = new Map(categories.map((category) => [category.id, category]));

    return {
      items: payload.items.map((row) => this.compose(row, categories, byId)),
      total: payload.total,
      page: filter.page,
      limit: filter.limit,
      pages:
        payload.total === 0 ? 0 : Math.ceil(payload.total / filter.limit),
    };
  }

  async listCategories(): Promise<{ items: CategoryView[] }> {
    return { items: await this.getCategories() };
  }

  async getCategory(id: number): Promise<CategoryView | null> {
    const categories = await this.getCategories();
    return categories.find((category) => category.id === id) ?? null;
  }

  async createProduct(dto: CreateProductDto): Promise<ProductView> {
    const name = requireText(dto.name, 'name');
    await this.requireCategory(dto.categoryId);

    try {
      const { product, event } = await this.dataSource.transaction(
        async (manager) => {
          const repository = manager.getRepository(Product);
          const saved = await repository.save(
            repository.create({
              name,
              description: clean(dto.description),
              priceCents: dto.priceCents,
              currency: dto.currency ?? 'INR',
              stock: dto.stock,
              imageUrl: clean(dto.imageUrl),
              categoryId: dto.categoryId,
            }),
          );
          const outboxEvent = await this.outbox.enqueue(manager, 'products');
          return { product: saved, event: outboxEvent };
        },
      );

      await this.outbox.deliverSafely(event);
      return this.compose(this.toProductRow(product), await this.getCategories());
    } catch (error) {
      throw translate(error);
    }
  }

  async updateProduct(
    id: number,
    dto: UpdateProductDto,
  ): Promise<ProductView> {
    if (dto.categoryId !== undefined) await this.requireCategory(dto.categoryId);
    if (dto.name !== undefined && !dto.name.trim()) {
      throw new BadRequestException('name must not be blank');
    }

    try {
      const { product, event } = await this.dataSource.transaction(
        async (manager) => {
          const repository = manager.getRepository(Product);
          const product = await repository.findOne({
            where: { id },
            lock: { mode: 'pessimistic_write' },
          });
          if (!product) throw new NotFoundException(`Product ${id} not found`);

          if (dto.name !== undefined) product.name = dto.name.trim();
          if (dto.description !== undefined) {
            product.description = clean(dto.description);
          }
          if (dto.priceCents !== undefined) product.priceCents = dto.priceCents;
          if (dto.currency !== undefined) product.currency = dto.currency;
          if (dto.stock !== undefined) product.stock = dto.stock;
          if (dto.imageUrl !== undefined) product.imageUrl = clean(dto.imageUrl);
          if (dto.categoryId !== undefined) product.categoryId = dto.categoryId;

          const saved = await repository.save(product);
          const outboxEvent = await this.outbox.enqueue(manager, 'products');
          return { product: saved, event: outboxEvent };
        },
      );

      await this.outbox.deliverSafely(event);
      return this.compose(this.toProductRow(product), await this.getCategories());
    } catch (error) {
      throw translate(error);
    }
  }

  async deleteProduct(id: number): Promise<void> {
    const event = await this.dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Product);
      const product = await repository.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!product) throw new NotFoundException(`Product ${id} not found`);
      await repository.remove(product);
      return this.outbox.enqueue(manager, 'products');
    });

    await this.outbox.deliverSafely(event);
  }

  async createCategory(dto: CreateCategoryDto): Promise<CategoryView> {
    const name = requireText(dto.name, 'name');
    const slug = dto.slug.trim().toLowerCase();
    if (await this.categories.findOne({ where: { slug } })) {
      throw new ConflictException(`Category slug ${slug} already exists`);
    }

    try {
      const { category, event } = await this.dataSource.transaction(
        async (manager) => {
          const repository = manager.getRepository(Category);
          const saved = await repository.save(
            repository.create({ name, slug }),
          );
          const outboxEvent = await this.outbox.enqueue(manager, 'categories');
          return { category: saved, event: outboxEvent };
        },
      );
      await this.outbox.deliverSafely(event);
      return this.toCategoryView(category);
    } catch (error) {
      throw translate(error);
    }
  }

  async updateCategory(
    id: number,
    dto: UpdateCategoryDto,
  ): Promise<CategoryView> {
    if (dto.name !== undefined && !dto.name.trim()) {
      throw new BadRequestException('name must not be blank');
    }

    try {
      const { category, event } = await this.dataSource.transaction(
        async (manager) => {
          const repository = manager.getRepository(Category);
          const category = await repository.findOne({
            where: { id },
            lock: { mode: 'pessimistic_write' },
          });
          if (!category) throw new NotFoundException(`Category ${id} not found`);

          if (dto.slug !== undefined) {
            const slug = dto.slug.trim().toLowerCase();
            const owner = await repository.findOne({ where: { slug } });
            if (owner && owner.id !== id) {
              throw new ConflictException(
                `Category slug ${slug} already exists`,
              );
            }
            category.slug = slug;
          }
          if (dto.name !== undefined) category.name = dto.name.trim();

          const saved = await repository.save(category);
          const outboxEvent = await this.outbox.enqueue(manager, 'categories');
          return { category: saved, event: outboxEvent };
        },
      );
      await this.outbox.deliverSafely(event);
      return this.toCategoryView(category);
    } catch (error) {
      throw translate(error);
    }
  }

  async deleteCategory(id: number): Promise<void> {
    const events = await this.dataSource.transaction(async (manager) => {
      const categoryRepository = manager.getRepository(Category);
      const category = await categoryRepository.findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!category) throw new NotFoundException(`Category ${id} not found`);

      await manager.getRepository(Product).delete({ categoryId: id });
      await categoryRepository.remove(category);

      const categoryEvent = await this.outbox.enqueue(manager, 'categories');
      const productEvent = await this.outbox.enqueue(manager, 'products');
      return [categoryEvent, productEvent];
    });

    await Promise.all(events.map((event) => this.outbox.deliverSafely(event)));
  }

  private async getCategories(version?: number): Promise<CategoryView[]> {
    const categoryVersion =
      version ?? (await this.cache.getVersion('categories'));
    return this.cache.getOrLoad<CategoryView[]>(
      categoriesKey(this.config.redis.prefix, categoryVersion),
      this.config.cache.categoryTtl,
      async () => {
        const categories = await this.categories.find({
          order: { name: 'ASC' },
        });
        return categories.map((category) => this.toCategoryView(category));
      },
    );
  }

  private async findProductRow(id: number): Promise<ProductRow | null> {
    const product = await this.products.findOne({ where: { id } });
    return product ? this.toProductRow(product) : null;
  }

  private async findProducts(filter: NormalizedQuery): Promise<ProductList> {
    const query = this.products.createQueryBuilder('product');

    if (filter.categoryId !== undefined) {
      query.andWhere('product.category_id = :categoryId', {
        categoryId: filter.categoryId,
      });
    }
    if (filter.q) {
      query.andWhere(
        '(product.name ILIKE :q OR product.description ILIKE :q)',
        { q: `%${filter.q}%` },
      );
    }

    const [items, total] = await query
      .orderBy('product.updatedAt', 'DESC')
      .addOrderBy('product.id', 'DESC')
      .skip((filter.page - 1) * filter.limit)
      .take(filter.limit)
      .getManyAndCount();

    return { items: items.map((product) => this.toProductRow(product)), total };
  }

  private async requireCategory(categoryId: number): Promise<Category> {
    const category = await this.categories.findOne({
      where: { id: categoryId },
    });
    if (!category) {
      throw new BadRequestException(`Unknown categoryId ${categoryId}`);
    }
    return category;
  }

  private normalize(query: ProductQueryDto): NormalizedQuery {
    const q = query.q?.trim().replace(/\s+/g, ' ');
    return {
      categoryId: query.categoryId,
      q: q || undefined,
      page: query.page,
      limit: query.limit,
    };
  }

  private compose(
    row: ProductRow,
    categories: CategoryView[],
    byId?: Map<number, CategoryView>,
  ): ProductView {
    const lookup =
      byId ?? new Map(categories.map((category) => [category.id, category]));
    return {
      ...row,
      category: lookup.get(row.categoryId) ?? null,
    };
  }

  private toProductRow(product: Product): ProductRow {
    return {
      id: product.id,
      name: product.name,
      description: product.description,
      priceCents: product.priceCents,
      currency: product.currency,
      stock: product.stock,
      imageUrl: product.imageUrl,
      categoryId: product.categoryId,
      createdAt: product.createdAt,
      updatedAt: product.updatedAt,
    };
  }

  private toCategoryView(category: Category): CategoryView {
    return {
      id: category.id,
      name: category.name,
      slug: category.slug,
      createdAt: category.createdAt,
      updatedAt: category.updatedAt,
    };
  }
}

function requireText(value: string, field: string): string {
  const trimmed = value.trim();
  if (!trimmed) throw new BadRequestException(`${field} must not be blank`);
  return trimmed;
}

function clean(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function translate(error: unknown): unknown {
  const code = (error as { code?: string } | undefined)?.code;
  if (code === '23505') return new ConflictException('A unique value already exists');
  if (code === '23503') {
    return new BadRequestException('Referenced category does not exist');
  }
  return error;
}
