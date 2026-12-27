import { z } from 'zod';
import { isSafeImageUrl } from './security';

const safeImageUrlSchema = z
  .string()
  .trim()
  .min(1, 'La imagen es obligatoria')
  .max(500)
  .refine(isSafeImageUrl, 'URL de imagen no permitida (usa Cloudinary o una ruta local válida)');

export const loginSchema = z.object({
  email: z.email('Correo electrónico inválido').trim().toLowerCase().max(190),
  password: z.string().min(6, 'Contraseña inválida').max(128),
});

export const productImageInputSchema = z.object({
  url: safeImageUrlSchema,
  publicId: z.string().trim().max(255).nullable().optional(),
  alt: z.string().trim().max(200).default('Producto tejido a mano'),
  isPrimary: z.boolean().optional(),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, 'Nombre demasiado corto').max(140),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'El slug solo puede contener letras minúsculas, números y guiones')
    .max(120)
    .optional()
    .or(z.literal('')),
  shortDescription: z.string().trim().min(5, 'Descripción corta obligatoria').max(300),
  description: z.string().trim().min(10, 'Descripción detallada obligatoria').max(4000),
  price: z
    .union([z.number().min(0, 'El precio no puede ser negativo').max(9999.99), z.null()])
    .optional()
    .default(null),
  categoryId: z.string().trim().min(1, 'Selecciona una categoría').max(36),
  available: z.boolean().default(true),
  featured: z.boolean().default(false),
  customizable: z.boolean().default(true),
  badge: z.string().trim().max(50).nullable().optional(),
  size: z.string().trim().min(1).max(80).default('Por definir'),
  productionTime: z.string().trim().min(1).max(80).default('2 a 5 días hábiles'),
  materials: z.string().trim().min(1).max(255).default('Hilo de algodón hipoalergénico'),
  tags: z.array(z.string().trim().min(1).max(40)).max(15).default([]),
  images: z.array(productImageInputSchema).min(1, 'Agrega al menos una fotografía').max(8),
});

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .max(80)
    .optional()
    .or(z.literal('')),
  shortDescription: z.string().trim().min(3).max(300),
  accentLabel: z.string().trim().min(2).max(80),
  imageUrl: safeImageUrlSchema,
  imagePublicId: z.string().trim().max(255).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).default(10),
});

export const galleryItemSchema = z.object({
  title: z.string().trim().min(2, 'Título obligatorio').max(140),
  categoryId: z.string().trim().min(1, 'Categoría obligatoria').max(36),
  imageUrl: safeImageUrlSchema,
  imagePublicId: z.string().trim().max(255).nullable().optional(),
  caption: z.string().trim().min(2, 'Descripción obligatoria').max(300),
  size: z.string().trim().max(60).nullable().optional(),
  sortOrder: z.number().int().min(0).max(999).default(0),
});

export const publicOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Ingresa tu nombre').max(120),
  customerPhone: z.string().trim().max(40).optional().default(''),
  source: z.enum(['personalizados', 'contacto', 'catalogo']).default('personalizados'),
  requestType: z.string().trim().min(2).max(80),
  referenceProduct: z.string().trim().max(160).optional().default(''),
  sizePreference: z.string().trim().max(80).optional().default(''),
  colors: z.string().trim().max(255).optional().default(''),
  desiredDate: z.string().trim().max(30).optional().default(''),
  notes: z.string().trim().max(1500).optional().default(''),
  // Anti-bot honeypot: must always remain empty
  website: z.string().max(0).optional().default(''),
});

export const orderUpdateSchema = z.object({
  status: z.enum(['pendiente', 'cotizado', 'en_proceso', 'entregado', 'cancelado']),
  totalPrice: z.union([z.number().min(0).max(99999.99), z.null()]).optional(),
  notes: z.string().trim().max(1500).optional(),
});

export const createAdminSchema = z.object({
  fullName: z.string().trim().min(2, 'Nombre completo obligatorio').max(120),
  email: z.email('Correo inválido').trim().toLowerCase().max(190),
  password: z
    .string()
    .min(10, 'La contraseña debe tener al menos 10 caracteres')
    .max(128)
    .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula')
    .regex(/[a-z]/, 'Debe incluir al menos una minúscula')
    .regex(/[0-9]/, 'Debe incluir al menos un número'),
  roleCode: z.enum(['superadmin', 'owner', 'editor']),
});

export const updateAdminSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  email: z.email('Correo inválido').trim().toLowerCase().max(190).optional(),
  roleCode: z.enum(['superadmin', 'owner', 'editor']).optional(),
  isActive: z.boolean().optional(),
  newPassword: z
    .string()
    .min(10, 'La contraseña debe tener al menos 10 caracteres')
    .max(128)
    .regex(/[A-Z]/, 'Debe incluir al menos una mayúscula')
    .regex(/[a-z]/, 'Debe incluir al menos una minúscula')
    .regex(/[0-9]/, 'Debe incluir al menos un número')
    .optional()
    .or(z.literal('')),
});
