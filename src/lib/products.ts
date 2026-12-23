import type { Category, CategorySlug, GalleryItem, Product } from './database';

export const CATEGORIES: Category[] = [
  {
    id: 'cat-amigurumis',
    slug: 'amigurumis',
    name: 'Amigurumis',
    shortDescription: 'Personajes y muñequitos tejidos llenos de ternura para regalar o coleccionar.',
    image: '/images/products/snoopy-navideno.jpg',
    accentLabel: 'Personajes & muñequitos',
    sortOrder: 1,
  },
  {
    id: 'cat-flores',
    slug: 'flores-tejidas',
    name: 'Flores tejidas',
    shortDescription: 'Girasoles, macetitas y ramos eternos tejidos a crochet que nunca se marchitan.',
    image: '/images/products/conejitos-girasol.jpg',
    accentLabel: 'Ramos & macetitas',
    sortOrder: 2,
  },
  {
    id: 'cat-llaveros',
    slug: 'llaveros',
    name: 'Llaveros',
    shortDescription: 'Detalles pequeños, resistentes y adorables para llevar contigo a todas partes.',
    image: '/images/products/llavero-jax-morado.jpg',
    accentLabel: 'Detalles para llevar',
    sortOrder: 3,
  },
  {
    id: 'cat-decoraciones',
    slug: 'decoraciones',
    name: 'Decoraciones',
    shortDescription: 'Cuadros personalizados, macetas y detalles suaves para llenar tu espacio de calidez.',
    image: '/images/products/cuadro-elefantito-globos.jpg',
    accentLabel: 'Hogar & recuerdos',
    sortOrder: 4,
  },
];

export const PRODUCTS: Product[] = [
  {
    id: 'prod-1',
    slug: 'conejitos-girasol-en-maceta',
    name: 'Conejito Girasol en Maceta',
    shortDescription: 'Tierna macetita tejida con rostro de conejito rodeado de pétalos de girasol y mini zanahoria.',
    description:
      'Una de las creaciones más queridas de Amigurumi May. Combina la dulzura de un conejito amigurumi con la alegría de un girasol eterno en maceta tejida. Ideal para decorar escritorios, regalar en cumpleaños o sorprender con un detalle hecho completamente a mano.',
    price: null,
    category: 'flores-tejidas',
    available: true,
    featured: true,
    customizable: true,
    badge: 'Favorito',
    size: '15 cm aprox.',
    productionTime: '2 a 4 días hábiles',
    materials: 'Hilo de algodón mercerizado, ojos de seguridad y relleno hipoalergénico',
    images: [
      {
        url: '/images/products/conejitos-girasol.jpg',
        alt: 'Trío de conejitos girasol tejidos a crochet en maceta hechos a mano con amor',
        isPrimary: true,
      },
      {
        url: '/images/editorial/ramo-flores-tejidas.jpg',
        alt: 'Detalle de flores tejidas artesanales',
      },
    ],
    tags: ['girasol', 'conejito', 'maceta', 'regalo', 'escritorio'],
  },
  {
    id: 'prod-2',
    slug: 'snoopy-navideno-amigurumi',
    name: 'Snoopy Navideño y Arbolito',
    shortDescription: 'Adorable perrito amigurumi con gorrito y bufanda festiva, ideal para regalar o coleccionar.',
    description:
      'Tejido puntada a puntada con hilo suave y acabados delicados. Incluye gorro navideño con pompón y bufanda roja, disponible solo o acompañado de su arbolito tejido con lazo rojo. Podemos adaptarlo en otros colores o temáticas según la ocasión.',
    price: null,
    category: 'amigurumis',
    available: true,
    featured: true,
    customizable: true,
    badge: 'Edición especial',
    size: '12 cm aprox.',
    productionTime: '3 a 5 días hábiles',
    materials: 'Hilo de algodón suave, relleno siliconado hipoalergénico',
    images: [
      {
        url: '/images/products/snoopy-navideno.jpg',
        alt: 'Amigurumi Snoopy navideño tejido a crochet junto a arbolito con lazo rojo',
        isPrimary: true,
      },
    ],
    tags: ['snoopy', 'navidad', 'personaje', 'perrito', 'arbolito', 'regalo'],
  },
  {
    id: 'prod-10',
    slug: 'serpiente-amarilla-amigurumi',
    name: 'Serpiente Amarilla Amigurumi',
    shortDescription: 'Original serpiente tejida a crochet en amarillo vibrante con detalle negro y ojitos brillantes.',
    description:
      'Una pieza artesanal con textura súper pareja y cuerpo moldeable que luce increíble en escritorios, repisas o colecciones de animalitos tejidos. Podemos elaborarla en los tonos que prefieras.',
    price: null,
    category: 'amigurumis',
    available: true,
    featured: true,
    customizable: true,
    badge: 'Hecho con amor',
    size: '28 cm de largo aprox.',
    productionTime: '2 a 4 días hábiles',
    materials: 'Hilo de algodón suave, ojos de seguridad, relleno hipoalergénico',
    images: [
      {
        url: '/images/products/serpiente-amarilla.jpg',
        alt: 'Serpiente amarilla amigurumi tejida a crochet sobre rodaja de madera',
        isPrimary: true,
      },
    ],
    tags: ['serpiente', 'animalito', 'amarillo', 'amigurumi', 'personalizado'],
  },
  {
    id: 'prod-11',
    slug: 'cuadro-elefantito-con-globos',
    name: 'Cuadro Elefantito con Globos',
    shortDescription: 'Cuadro decorativo personalizado con elefantito tejido a crochet, globos en relieve e inicial.',
    description:
      'Un recuerdo inolvidable para habitaciones infantiles, nacimientos o baby showers. Incluye un tierno elefantito tejido con moño, ramillete de globos a crochet y la inicial personalizada en colores a tu elección.',
    price: null,
    category: 'decoraciones',
    available: true,
    featured: true,
    customizable: true,
    badge: 'Personalizable',
    size: '25 x 25 cm aprox.',
    productionTime: '4 a 6 días hábiles',
    materials: 'Marco profundo decorativo, hilo de algodón, relleno hipoalergénico y detalles con brillo',
    images: [
      {
        url: '/images/products/cuadro-elefantito-globos.jpg',
        alt: 'Cuadro decorativo con elefantito tejido a crochet sosteniendo globos e inicial B',
        isPrimary: true,
      },
    ],
    tags: ['cuadro', 'elefante', 'bebe', 'baby shower', 'globos', 'inicial', 'decoracion'],
  },
  {
    id: 'prod-12',
    slug: 'iron-man-amigurumi-con-girasol',
    name: 'Iron Man con Girasol',
    shortDescription: 'Amigurumi de superhéroe en base de madera sosteniendo un girasol eterno tejido a mano.',
    description:
      'El regalo perfecto para fans de los superhéroes con un toque tierno y romántico. Tejido a mano en rojo y dorado con reactor bordado, montado sobre una base rústica de madera y acompañado de un girasol a crochet.',
    price: null,
    category: 'amigurumis',
    available: true,
    featured: false,
    customizable: true,
    badge: 'Súper pedido',
    size: '18 cm aprox.',
    productionTime: '4 a 6 días hábiles',
    materials: 'Hilo de algodón, base de madera natural, relleno hipoalergénico',
    images: [
      {
        url: '/images/products/ironman-girasol.jpg',
        alt: 'Amigurumi de Iron Man tejido a crochet sobre base de madera sosteniendo un girasol',
        isPrimary: true,
      },
    ],
    tags: ['iron man', 'superheroe', 'marvel', 'girasol', 'base madera', 'regalo'],
  },
  {
    id: 'prod-13',
    slug: 'chucky-amigurumi-coleccion',
    name: 'Chucky Amigurumi',
    shortDescription: 'Muñequito tejido de personaje clásico con suéter a rayas, overol azul y detalles bordados.',
    description:
      'Elaborado con gran atención al detalle: cabello tejido mechón por mechón, suéter multicolor a rayas, overol tejido y expresión icónica. Ideal para coleccionistas o regalos originales.',
    price: null,
    category: 'amigurumis',
    available: true,
    featured: false,
    customizable: true,
    badge: 'Colección',
    size: '18 cm aprox.',
    productionTime: '4 a 6 días hábiles',
    materials: 'Hilo de algodón mercerizado, ojos de seguridad, relleno hipoalergénico',
    images: [
      {
        url: '/images/products/chucky-amigurumi.jpg',
        alt: 'Muñeco amigurumi de Chucky tejido a crochet con overol azul y suéter a rayas',
        isPrimary: true,
      },
    ],
    tags: ['chucky', 'personaje', 'pelicula', 'muneco', 'coleccion', 'amigurumi'],
  },
  {
    id: 'prod-14',
    slug: 'llavero-jax-conejito-morado',
    name: 'Llavero Conejito Morado (Jax)',
    shortDescription: 'Llavero tejido de personaje morado con overol rosa y cadena metálica lista para colgar.',
    description:
      'Un llavero súper llamativo y ligero, tejido con puntada firme para resistir el uso diario en mochilas, llaves o bolsos. Podemos tejer otros personajes animados bajo pedido.',
    price: null,
    category: 'llaveros',
    available: true,
    featured: false,
    customizable: true,
    badge: 'Personaje',
    size: '11 cm aprox.',
    productionTime: '2 a 3 días hábiles',
    materials: 'Hilo de algodón, detalles en fieltro, relleno hipoalergénico y cadena metálica',
    images: [
      {
        url: '/images/products/llavero-jax-morado.jpg',
        alt: 'Llavero amigurumi de conejito morado Jax con overol rosa tejido a crochet',
        isPrimary: true,
      },
    ],
    tags: ['jax', 'digital circus', 'llavero', 'morado', 'conejito', 'personaje'],
  },
  {
    id: 'prod-3',
    slug: 'llavero-arbolito-lazo-rojo',
    name: 'Llavero Arbolito con Lazo Rojo',
    shortDescription: 'Llavero tejido de arbolito con estrella dorada, bordes blancos y lazo rojo artesanal.',
    description:
      'Un detalle festivo encantador para llaves, mochilas o carteras. Elaborado en capas de punto abanico con ribete blanco, estrella tejida en la punta y moño rojo hecho a mano.',
    price: null,
    category: 'llaveros',
    available: true,
    featured: false,
    customizable: true,
    badge: 'Hecho a mano',
    size: '9 cm aprox.',
    productionTime: '1 a 2 días hábiles',
    materials: 'Hilo de algodón, argolla metálica resistente',
    images: [
      {
        url: '/images/products/arbolito-lazo.jpg',
        alt: 'Llavero de arbolito navideño a crochet con estrella amarilla y lazo rojo',
        isPrimary: true,
      },
      {
        url: '/images/products/arbolito-perlitas.jpg',
        alt: 'Versión de arbolito navideño con perlitas doradas',
      },
    ],
    tags: ['llavero', 'arbolito', 'navidad', 'lazo', 'detalle'],
  },
  {
    id: 'prod-4',
    slug: 'girasol-tejido-con-medusita',
    name: 'Girasol Eterno con Medusita',
    shortDescription: 'Girasol grande a crochet acompañado de una mini medusita en tonos rosa y lavanda.',
    description:
      'Una dupla adorable y original: girasol de pétalos estructurados que conserva su forma siempre, acompañado de una pequeña medusa tejida en tonos pastel. Perfecto como obsequio romántico o detalle especial.',
    price: null,
    category: 'flores-tejidas',
    available: true,
    featured: false,
    customizable: true,
    badge: 'Más pedido',
    size: '28 cm de alto aprox.',
    productionTime: '2 a 3 días hábiles',
    materials: 'Hilo de algodón, tallo reforzado forrado a crochet',
    images: [
      {
        url: '/images/products/girasol-medusita.jpg',
        alt: 'Girasol tejido a crochet con mini medusa rosa y lila',
        isPrimary: true,
      },
      {
        url: '/images/editorial/ramo-flores-tejidas.jpg',
        alt: 'Detalle de girasoles tejidos a crochet en ramo artesanal',
      },
    ],
    tags: ['girasol', 'flor', 'medusa', 'ramo', 'eterno'],
  },
  {
    id: 'prod-5',
    slug: 'llavero-gatito-negro-brotecito',
    name: 'Llavero Gatito con Brotecito',
    shortDescription: 'Pequeño gatito negro tejido a crochet con ojitos bordados y una hojita verde en la cabeza.',
    description:
      'Tierno, ligero y lleno de personalidad. Este gatito negro con brotecito verde es uno de los favoritos para mochilas y llaveros. Podemos personalizar el color del gatito o cambiar el brote por una florecita.',
    price: null,
    category: 'llaveros',
    available: true,
    featured: false,
    customizable: true,
    size: '7 cm aprox.',
    productionTime: '1 a 2 días hábiles',
    materials: 'Hilo de algodón, relleno hipoalergénico, argolla de llavero',
    images: [
      {
        url: '/images/products/gatito-brotecito.jpg',
        alt: 'Llavero amigurumi de gatito negro con brote verde',
        isPrimary: true,
      },
    ],
    tags: ['gatito', 'gato', 'llavero', 'brote', 'cute'],
  },
  {
    id: 'prod-6',
    slug: 'llavero-arbolito-perlitas',
    name: 'Llavero Arbolito con Perlitas',
    shortDescription: 'Arbolito navideño tejido a mano decorado con estrella amarilla y delicadas perlitas.',
    description:
      'Versión clásica y elegante de nuestro arbolito a crochet, con pequeñas perlas cosidas a mano en cada nivel y bordes nevados. Ideal como recuerdo navideño o detalle corporativo artesanal.',
    price: null,
    category: 'llaveros',
    available: true,
    featured: false,
    customizable: true,
    size: '9 cm aprox.',
    productionTime: '1 a 2 días hábiles',
    materials: 'Hilo de algodón, perlas decorativas, herraje de llavero',
    images: [
      {
        url: '/images/products/arbolito-perlitas.jpg',
        alt: 'Llavero arbolito tejido a crochet con perlitas y estrella',
        isPrimary: true,
      },
      {
        url: '/images/products/arbolito-lazo.jpg',
        alt: 'Versión con lazo rojo',
      },
    ],
    tags: ['arbolito', 'perlitas', 'llavero', 'navidad'],
  },
  {
    id: 'prod-7',
    slug: 'ramo-girasoles-y-lavanda',
    name: 'Ramo Girasoles y Lavanda',
    shortDescription: 'Ramo artesanal de girasoles y ramitas de lavanda tejidos a crochet con cinta lila.',
    description:
      'Nuestro ramo insignia inspirado en la esencia floral de Amigurumi May. Combina girasoles radiantes, espigas de lavanda en tonos morado pastel y hojas verdes, envuelto en papel natural con lazo satinado lila.',
    price: null,
    category: 'flores-tejidas',
    available: true,
    featured: false,
    customizable: true,
    badge: 'Personalizable',
    size: '32 cm aprox.',
    productionTime: '4 a 6 días hábiles',
    materials: 'Hilo de algodón premium, tallos moldeables, envoltura artesanal',
    images: [
      {
        url: '/images/editorial/ramo-flores-tejidas.jpg',
        alt: 'Ramo tejido a crochet de girasoles y lavandas con cinta lila',
        isPrimary: true,
      },
    ],
    tags: ['ramo', 'girasoles', 'lavanda', 'flores', 'aniversario'],
  },
  {
    id: 'prod-9',
    slug: 'set-decoracion-botanica-crochet',
    name: 'Set Decoración Botánica',
    shortDescription: 'Macetita colgante lila y crema, posavasos floral pastel y mini cestita tejida a mano.',
    description:
      'Transforma tu escritorio o mesa de noche con textura artesanal. Incluye plantita colgante tejida que no necesita riego, posavasos con borde festoneado en rosa pastel y cestita organizadora en algodón natural.',
    price: null,
    category: 'decoraciones',
    available: true,
    featured: false,
    customizable: true,
    size: 'Maceta 10 cm · Posavasos 12 cm',
    productionTime: '3 a 5 días hábiles',
    materials: 'Hilo de algodón grueso y trapillo ligero en tonos pastel',
    images: [
      {
        url: '/images/editorial/decoracion-tejida.jpg',
        alt: 'Set de decoración tejida a crochet con macetita colgante, posavasos y cesta',
        isPrimary: true,
      },
    ],
    tags: ['decoracion', 'maceta', 'posavasos', 'hogar', 'cesta'],
  },
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'gal-1',
    title: 'Trío de Conejitos Girasol',
    category: 'flores-tejidas',
    image: '/images/products/conejitos-girasol.jpg',
    caption: 'Pedido especial de macetitas conejito-girasol con mini zanahorias tejidas.',
    size: '15 cm',
  },
  {
    id: 'gal-2',
    title: 'Serpiente Amarilla Amigurumi',
    category: 'amigurumis',
    image: '/images/products/serpiente-amarilla.jpg',
    caption: 'Creación artesanal en hilo amarillo con detalle negro, hecha con amor.',
    size: '28 cm',
  },
  {
    id: 'gal-3',
    title: 'Cuadro Elefantito con Globos',
    category: 'decoraciones',
    image: '/images/products/cuadro-elefantito-globos.jpg',
    caption: 'Cuadro personalizado con inicial y globos tejidos a crochet para habitación infantil.',
    size: '25 x 25 cm',
  },
  {
    id: 'gal-4',
    title: 'Snoopy Navideño & Arbolito',
    category: 'amigurumis',
    image: '/images/products/snoopy-navideno.jpg',
    caption: 'Set festivo tejido puntada a puntada para regalo navideño.',
    size: '12 cm',
  },
  {
    id: 'gal-5',
    title: 'Iron Man con Girasol',
    category: 'amigurumis',
    image: '/images/products/ironman-girasol.jpg',
    caption: 'Pedido personalizado sobre base de madera sosteniendo un girasol eterno.',
    size: '18 cm',
  },
  {
    id: 'gal-6',
    title: 'Chucky Amigurumi',
    category: 'amigurumis',
    image: '/images/products/chucky-amigurumi.jpg',
    caption: 'Muñeco de colección con suéter multicolor, overol azul y detalles bordados.',
    size: '18 cm',
  },
  {
    id: 'gal-7',
    title: 'Llavero Conejito Morado (Jax)',
    category: 'llaveros',
    image: '/images/products/llavero-jax-morado.jpg',
    caption: 'Llavero tejido a pedido en tonos morado y rosa pastel.',
    size: '11 cm',
  },
  {
    id: 'gal-8',
    title: 'Girasol Eterno + Medusita',
    category: 'flores-tejidas',
    image: '/images/products/girasol-medusita.jpg',
    caption: 'Girasol tejido al aire libre acompañado de medusa pastel.',
    size: '28 cm',
  },
  {
    id: 'gal-9',
    title: 'Llavero Arbolito con Lazo',
    category: 'llaveros',
    image: '/images/products/arbolito-lazo.jpg',
    caption: 'Detalle navideño con moño rojo tejido y estrella dorada.',
    size: '9 cm',
  },
  {
    id: 'gal-10',
    title: 'Gatito Negro con Brotecito',
    category: 'llaveros',
    image: '/images/products/gatito-brotecito.jpg',
    caption: 'Llavero personalizado con ojitos bordados y hojitas verdes.',
    size: '7 cm',
  },
  {
    id: 'gal-11',
    title: 'Arbolito Clásico con Perlitas',
    category: 'llaveros',
    image: '/images/products/arbolito-perlitas.jpg',
    caption: 'Llavero navideño con perlas doradas cosidas a mano.',
    size: '9 cm',
  },
  {
    id: 'gal-12',
    title: 'Ramo Girasoles y Lavanda',
    category: 'flores-tejidas',
    image: '/images/editorial/ramo-flores-tejidas.jpg',
    caption: 'Ramo eterno con envoltura natural y lazo satinado lila.',
    size: '32 cm',
  },
];

export function getCategories(): Category[] {
  return [...CATEGORIES].sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getCategoryBySlug(slug: CategorySlug): Category | undefined {
  return CATEGORIES.find((cat) => cat.slug === slug);
}

export function getProducts(): Product[] {
  return PRODUCTS;
}

export function getFeaturedProducts(): Product[] {
  return PRODUCTS.filter((product) => product.featured);
}

export function getProductBySlug(slug: string): Product | undefined {
  return PRODUCTS.find((product) => product.slug === slug);
}

export function getProductsByCategory(category: CategorySlug): Product[] {
  return PRODUCTS.filter((product) => product.category === category);
}

export function getRelatedProducts(product: Product, limit = 3): Product[] {
  const sameCategory = PRODUCTS.filter(
    (p) => p.category === product.category && p.id !== product.id,
  );
  const others = PRODUCTS.filter(
    (p) => p.category !== product.category && p.id !== product.id,
  );
  return [...sameCategory, ...others].slice(0, limit);
}

export function getCategoryCounts(): Record<CategorySlug, number> {
  return PRODUCTS.reduce(
    (acc, product) => {
      acc[product.category] = (acc[product.category] || 0) + 1;
      return acc;
    },
    {
      llaveros: 0,
      'flores-tejidas': 0,
      amigurumis: 0,
      decoraciones: 0,
    } as Record<CategorySlug, number>,
  );
}

export function getGalleryItems(): GalleryItem[] {
  return GALLERY_ITEMS;
}
