/**
 * Contratos de datos preparados para la Fase 3 (Cloudflare D1 + Cloudinary).
 *
 * Tablas planificadas en Cloudflare D1:
 *  - categories (id, slug, name, description, image_url, sort_order)
 *  - products (id, slug, name, short_description, description, price, category_id,
 *              available, featured, customizable, size_cm, production_time, materials, created_at)
 *  - product_images (id, product_id, url, public_id, alt_text, is_primary, sort_order)
 *  - gallery_items (id, title, category_slug, image_url, caption, featured, created_at)
 *  - orders / custom_requests (id, customer_name, customer_phone, category_slug, details, status, created_at)
 *  - order_items (id, order_id, product_id, quantity, unit_price)
 *  - admins (id, email, password_hash, role, created_at)
 */

export type CategorySlug = 'llaveros' | 'flores-tejidas' | 'amigurumis' | 'decoraciones';

export interface Category {
  id: string;
  slug: CategorySlug;
  name: string;
  shortDescription: string;
  image: string;
  accentLabel: string;
  sortOrder: number;
}

export interface ProductImage {
  url: string;
  alt: string;
  /** Reservado para Cloudinary en Fase 3 */
  publicId?: string;
  isPrimary?: boolean;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  /** null permite mostrar "Consultar precio" para piezas bajo cotización */
  price: number | null;
  category: CategorySlug;
  available: boolean;
  featured: boolean;
  customizable: boolean;
  badge?: string;
  size: string;
  productionTime: string;
  materials: string;
  images: ProductImage[];
  tags: string[];
}

export interface GalleryItem {
  id: string;
  title: string;
  category: CategorySlug;
  image: string;
  caption: string;
  size?: string;
}

export interface CatalogRepository {
  getCategories(): Promise<Category[]>;
  getProducts(): Promise<Product[]>;
  getFeaturedProducts(): Promise<Product[]>;
  getProductBySlug(slug: string): Promise<Product | undefined>;
  getProductsByCategory(category: CategorySlug): Promise<Product[]>;
  getGalleryItems(): Promise<GalleryItem[]>;
}
