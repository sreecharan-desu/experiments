export interface CategoryView {
  id: number;
  name: string;
  slug: string;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface ProductRow {
  id: number;
  name: string;
  description: string | null;
  priceCents: number;
  currency: string;
  stock: number;
  imageUrl: string | null;
  categoryId: number;
  createdAt: string | Date;
  updatedAt: string | Date;
}

export interface ProductView extends ProductRow {
  category: CategoryView | null;
}

export interface ProductList {
  items: ProductRow[];
  total: number;
}

export interface PagedProducts {
  items: ProductView[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface NormalizedQuery {
  categoryId?: number;
  q?: string;
  page: number;
  limit: number;
}
