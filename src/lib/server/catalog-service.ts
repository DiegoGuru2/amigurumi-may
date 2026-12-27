import type { RowDataPacket } from 'mysql2/promise';
import type { Category, CategorySlug, GalleryItem, Product, ProductImage } from '../database';
import {
  CATEGORIES as STATIC_CATEGORIES,
  GALLERY_ITEMS as STATIC_GALLERY,
  PRODUCTS as STATIC_PRODUCTS,
} from '../products';
import { dbQuery, isDatabaseConfigured } from './db';

interface CategoryRow extends RowDataPacket {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  image_url: string;
  image_public_id: string | null;
  accent_label: string;
  sort_order: number;
}

interface ProductRow extends RowDataPacket {
  id: string;
  slug: string;
  name: string;
  short_description: string;
  description: string;
  price: string | number | null;
  category_id: string;
  category_slug: string;
  available: number;
  featured: number;
  customizable: number;
  badge: string | null;
  size: string;
  production_time: string;
  materials: string;
  tags_json: string | string[];
}

interface ImageRow extends RowDataPacket {
  id: string;
  product_id: string;
  url: string;
  public_id: string | null;
  alt_text: string;
  is_primary: number;
  sort_order: number;
}

interface GalleryRow extends RowDataPacket {
  id: string;
  title: string;
  category_id: string;
  category_slug: string;
  image_url: string;
  image_public_id: string | null;
  caption: string;
  size: string | null;
  sort_order: number;
}

function parseTags(raw: string | string[]): string[] {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export async function fetchCategories(): Promise<Category[]> {
  if (!isDatabaseConfigured()) {
    return [...STATIC_CATEGORIES].sort((a, b) => a.sortOrder - b.sortOrder);
  }
  try {
    const rows = await dbQuery<CategoryRow>(
      `SELECT id, slug, name, short_description, image_url, image_public_id, accent_label, sort_order
       FROM categories
       WHERE is_active = 1
       ORDER BY sort_order ASC, name ASC`,
    );
    return rows.map((r) => ({
      id: r.id,
      slug: r.slug as CategorySlug,
      name: r.name,
      shortDescription: r.short_description,
      image: r.image_url,
      accentLabel: r.accent_label,
      sortOrder: r.sort_order,
    }));
  } catch {
    return [...STATIC_CATEGORIES].sort((a, b) => a.sortOrder - b.sortOrder);
  }
}

export async function fetchProducts(): Promise<Product[]> {
  if (!isDatabaseConfigured()) {
    return STATIC_PRODUCTS;
  }
  try {
    const [prodRows, imgRows] = await Promise.all([
      dbQuery<ProductRow>(
        `SELECT p.id, p.slug, p.name, p.short_description, p.description, p.price,
                p.category_id, c.slug AS category_slug, p.available, p.featured,
                p.customizable, p.badge, p.size, p.production_time, p.materials, p.tags_json
         FROM products p
         INNER JOIN categories c ON c.id = p.category_id
         ORDER BY p.featured DESC, p.created_at DESC`,
      ),
      dbQuery<ImageRow>(
        `SELECT id, product_id, url, public_id, alt_text, is_primary, sort_order
         FROM product_images
         ORDER BY is_primary DESC, sort_order ASC, created_at ASC`,
      ),
    ]);

    const imagesByProduct = new Map<string, ProductImage[]>();
    for (const img of imgRows) {
      const list = imagesByProduct.get(img.product_id) ?? [];
      list.push({
        url: img.url,
        alt: img.alt_text || 'Creación artesanal de Amigurumi May',
        publicId: img.public_id ?? undefined,
        isPrimary: Boolean(img.is_primary),
      });
      imagesByProduct.set(img.product_id, list);
    }

    return prodRows.map((row) => {
      const imgs = imagesByProduct.get(row.id) ?? [
        { url: '/images/products/conejitos-girasol.jpg', alt: row.name, isPrimary: true },
      ];
      return {
        id: row.id,
        slug: row.slug,
        name: row.name,
        shortDescription: row.short_description,
        description: row.description,
        price: row.price === null ? null : Number(row.price),
        category: row.category_slug as CategorySlug,
        available: Boolean(row.available),
        featured: Boolean(row.featured),
        customizable: Boolean(row.customizable),
        badge: row.badge ?? undefined,
        size: row.size,
        productionTime: row.production_time,
        materials: row.materials,
        images: imgs,
        tags: parseTags(row.tags_json),
      };
    });
  } catch {
    return STATIC_PRODUCTS;
  }
}

export async function fetchFeaturedProducts(): Promise<Product[]> {
  const all = await fetchProducts();
  const featured = all.filter((p) => p.featured);
  return featured.length > 0 ? featured.slice(0, 8) : all.slice(0, 4);
}

export async function fetchProductBySlug(slug: string): Promise<Product | undefined> {
  const all = await fetchProducts();
  return all.find((p) => p.slug === slug);
}

export async function fetchGalleryItems(): Promise<GalleryItem[]> {
  if (!isDatabaseConfigured()) {
    return STATIC_GALLERY;
  }
  try {
    const rows = await dbQuery<GalleryRow>(
      `SELECT g.id, g.title, g.category_id, c.slug AS category_slug,
              g.image_url, g.image_public_id, g.caption, g.size, g.sort_order
       FROM gallery_items g
       INNER JOIN categories c ON c.id = g.category_id
       ORDER BY g.sort_order ASC, g.created_at DESC`,
    );
    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category_slug as CategorySlug,
      image: r.image_url,
      caption: r.caption,
      size: r.size ?? undefined,
    }));
  } catch {
    return STATIC_GALLERY;
  }
}

export function computeCategoryCounts(
  products: Product[],
  categories: Category[],
): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const cat of categories) {
    counts[cat.slug] = 0;
  }
  for (const product of products) {
    counts[product.category] = (counts[product.category] ?? 0) + 1;
  }
  return counts;
}
