import {
  categoriesKey,
  listKey,
  productKey,
  queryHash,
  versionKey,
} from '../../src/shared/cache/cache.keys';

describe('cache keys', () => {
  it('builds versioned product and category keys', () => {
    expect(versionKey('demo', 'products')).toBe('demo:version:products');
    expect(productKey('demo', 3, 42)).toBe('demo:product:v3:42');
    expect(categoriesKey('demo', 7)).toBe('demo:categories:v7');
  });

  it('normalizes search text before hashing', () => {
    expect(queryHash('  Wireless   Headphones ')).toBe(
      queryHash('wireless headphones'),
    );
    expect(queryHash('wireless headphones')).toHaveLength(16);
  });

  it('keeps pages, limits, categories and searches distinct', () => {
    const base = { version: 1, categoryId: 1, q: 'phone', limit: 20 };
    const keys = new Set([
      listKey('demo', { ...base, page: 1 }),
      listKey('demo', { ...base, page: 2 }),
      listKey('demo', { ...base, page: 1, limit: 50 }),
      listKey('demo', { ...base, page: 1, categoryId: 2 }),
      listKey('demo', { ...base, page: 1, q: 'tablet' }),
    ]);
    expect(keys.size).toBe(5);
  });

  it('uses the same key for equivalent search whitespace', () => {
    const a = listKey('demo', {
      version: 2,
      categoryId: 7,
      q: '  Wireless   Headphones ',
      page: 1,
      limit: 20,
    });
    const b = listKey('demo', {
      version: 2,
      categoryId: 7,
      q: 'wireless headphones',
      page: 1,
      limit: 20,
    });
    expect(a).toBe(b);
    expect(a).toContain('demo:list:v2:cat:7:q:');
  });
});
