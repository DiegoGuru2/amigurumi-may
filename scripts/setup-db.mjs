import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mysql from 'mysql2/promise';

const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function generateStrongPassword(prefix = 'May') {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const lower = 'abcdefghijkmnopqrstuvwxyz';
  const digits = '23456789';
  const symbols = '!@#%*-_';
  const pick = (chars) => chars[crypto.randomInt(0, chars.length)];
  const raw = [
    pick(upper),
    pick(upper),
    pick(lower),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(symbols),
    pick(upper),
    pick(lower),
    pick(digits),
    pick(symbols),
  ];
  for (let i = raw.length - 1; i > 0; i--) {
    const j = crypto.randomInt(0, i + 1);
    [raw[i], raw[j]] = [raw[j], raw[i]];
  }
  return `${prefix}-${raw.join('')}`;
}

const ALL_PERMISSIONS = {
  manage_products: true,
  manage_prices: true,
  manage_categories: true,
  manage_gallery: true,
  manage_orders: true,
  manage_uploads: true,
  manage_users: true,
  view_audit_logs: true,
};

const EDITOR_PERMISSIONS = {
  manage_products: true,
  manage_prices: false,
  manage_categories: false,
  manage_gallery: true,
  manage_orders: false,
  manage_uploads: true,
  manage_users: false,
  view_audit_logs: false,
};

const SEED_CATEGORIES = [
  {
    id: 'cat-amigurumis',
    slug: 'amigurumis',
    name: 'Amigurumis',
    short_description: 'Personajes y muñequitos tejidos llenos de ternura para regalar o coleccionar.',
    image_url: '/images/products/snoopy-navideno.jpg',
    accent_label: 'Personajes & muñequitos',
    sort_order: 1,
  },
  {
    id: 'cat-flores',
    slug: 'flores-tejidas',
    name: 'Flores tejidas',
    short_description: 'Girasoles, macetitas y ramos eternos tejidos a crochet que nunca se marchitan.',
    image_url: '/images/products/conejitos-girasol.jpg',
    accent_label: 'Ramos & macetitas',
    sort_order: 2,
  },
  {
    id: 'cat-llaveros',
    slug: 'llaveros',
    name: 'Llaveros',
    short_description: 'Detalles pequeños, resistentes y adorables para llevar contigo a todas partes.',
    image_url: '/images/products/llavero-jax-morado.jpg',
    accent_label: 'Detalles para llevar',
    sort_order: 3,
  },
  {
    id: 'cat-decoraciones',
    slug: 'decoraciones',
    name: 'Decoraciones',
    short_description: 'Cuadros personalizados, macetas y detalles suaves para llenar tu espacio de calidez.',
    image_url: '/images/products/cuadro-elefantito-globos.jpg',
    accent_label: 'Hogar & recuerdos',
    sort_order: 4,
  },
];

const SEED_PRODUCTS = [
  {
    id: 'prod-1',
    slug: 'conejitos-girasol-en-maceta',
    name: 'Conejito Girasol en Maceta',
    short_description: 'Tierna macetita tejida con rostro de conejito rodeado de pétalos de girasol y mini zanahoria.',
    description:
      'Una de las creaciones más queridas de Amigurumi May. Combina la dulzura de un conejito amigurumi con la alegría de un girasol eterno en maceta tejida. Ideal para decorar escritorios, regalar en cumpleaños o sorprender con un detalle hecho completamente a mano.',
    price: null,
    category_id: 'cat-flores',
    available: 1,
    featured: 1,
    customizable: 1,
    badge: 'Favorito',
    size: '15 cm aprox.',
    production_time: '2 a 4 días hábiles',
    materials: 'Hilo de algodón mercerizado, ojos de seguridad y relleno hipoalergénico',
    tags: ['girasol', 'conejito', 'maceta', 'regalo', 'escritorio'],
    images: [
      { url: '/images/products/conejitos-girasol.jpg', alt: 'Trío de conejitos girasol tejidos a crochet en maceta hechos a mano con amor', is_primary: 1 },
      { url: '/images/editorial/ramo-flores-tejidas.jpg', alt: 'Detalle de flores tejidas artesanales', is_primary: 0 },
    ],
  },
  {
    id: 'prod-2',
    slug: 'snoopy-navideno-amigurumi',
    name: 'Snoopy Navideño y Arbolito',
    short_description: 'Adorable perrito amigurumi con gorrito y bufanda festiva, ideal para regalar o coleccionar.',
    description:
      'Tejido puntada a puntada con hilo suave y acabados delicados. Incluye gorro navideño con pompón y bufanda roja, disponible solo o acompañado de su arbolito tejido con lazo rojo. Podemos adaptarlo en otros colores o temáticas según la ocasión.',
    price: null,
    category_id: 'cat-amigurumis',
    available: 1,
    featured: 1,
    customizable: 1,
    badge: 'Edición especial',
    size: '12 cm aprox.',
    production_time: '3 a 5 días hábiles',
    materials: 'Hilo de algodón suave, relleno siliconado hipoalergénico',
    tags: ['snoopy', 'navidad', 'personaje', 'perrito', 'arbolito', 'regalo'],
    images: [{ url: '/images/products/snoopy-navideno.jpg', alt: 'Amigurumi Snoopy navideño tejido a crochet junto a arbolito con lazo rojo', is_primary: 1 }],
  },
  {
    id: 'prod-10',
    slug: 'serpiente-amarilla-amigurumi',
    name: 'Serpiente Amarilla Amigurumi',
    short_description: 'Original serpiente tejida a crochet en amarillo vibrante con detalle negro y ojitos brillantes.',
    description:
      'Una pieza artesanal con textura súper pareja y cuerpo moldeable que luce increíble en escritorios, repisas o colecciones de animalitos tejidos. Podemos elaborarla en los tonos que prefieras.',
    price: null,
    category_id: 'cat-amigurumis',
    available: 1,
    featured: 1,
    customizable: 1,
    badge: 'Hecho con amor',
    size: '28 cm de largo aprox.',
    production_time: '2 a 4 días hábiles',
    materials: 'Hilo de algodón suave, ojos de seguridad, relleno hipoalergénico',
    tags: ['serpiente', 'animalito', 'amarillo', 'amigurumi', 'personalizado'],
    images: [{ url: '/images/products/serpiente-amarilla.jpg', alt: 'Serpiente amarilla amigurumi tejida a crochet sobre rodaja de madera', is_primary: 1 }],
  },
  {
    id: 'prod-11',
    slug: 'cuadro-elefantito-con-globos',
    name: 'Cuadro Elefantito con Globos',
    short_description: 'Cuadro decorativo personalizado con elefantito tejido a crochet, globos en relieve e inicial.',
    description:
      'Un recuerdo inolvidable para habitaciones infantiles, nacimientos o baby showers. Incluye un tierno elefantito tejido con moño, ramillete de globos a crochet y la inicial personalizada en colores a tu elección.',
    price: null,
    category_id: 'cat-decoraciones',
    available: 1,
    featured: 1,
    customizable: 1,
    badge: 'Personalizable',
    size: '25 x 25 cm aprox.',
    production_time: '4 a 6 días hábiles',
    materials: 'Marco profundo decorativo, hilo de algodón, relleno hipoalergénico y detalles con brillo',
    tags: ['cuadro', 'elefante', 'bebe', 'baby shower', 'globos', 'inicial', 'decoracion'],
    images: [{ url: '/images/products/cuadro-elefantito-globos.jpg', alt: 'Cuadro decorativo con elefantito tejido a crochet sosteniendo globos e inicial B', is_primary: 1 }],
  },
  {
    id: 'prod-12',
    slug: 'iron-man-amigurumi-con-girasol',
    name: 'Iron Man con Girasol',
    short_description: 'Amigurumi de superhéroe en base de madera sosteniendo un girasol eterno tejido a mano.',
    description:
      'El regalo perfecto para fans de los superhéroes con un toque tierno y romántico. Tejido a mano en rojo y dorado con reactor bordado, montado sobre una base rústica de madera y acompañado de un girasol a crochet.',
    price: null,
    category_id: 'cat-amigurumis',
    available: 1,
    featured: 0,
    customizable: 1,
    badge: 'Súper pedido',
    size: '18 cm aprox.',
    production_time: '4 a 6 días hábiles',
    materials: 'Hilo de algodón, base de madera natural, relleno hipoalergénico',
    tags: ['iron man', 'superheroe', 'marvel', 'girasol', 'base madera', 'regalo'],
    images: [{ url: '/images/products/ironman-girasol.jpg', alt: 'Amigurumi de Iron Man tejido a crochet sobre base de madera sosteniendo un girasol', is_primary: 1 }],
  },
  {
    id: 'prod-13',
    slug: 'chucky-amigurumi-coleccion',
    name: 'Chucky Amigurumi',
    short_description: 'Muñequito tejido de personaje clásico con suéter a rayas, overol azul y detalles bordados.',
    description:
      'Elaborado con gran atención al detalle: cabello tejido mechón por mechón, suéter multicolor a rayas, overol tejido y expresión icónica. Ideal para coleccionistas o regalos originales.',
    price: null,
    category_id: 'cat-amigurumis',
    available: 1,
    featured: 0,
    customizable: 1,
    badge: 'Colección',
    size: '18 cm aprox.',
    production_time: '4 a 6 días hábiles',
    materials: 'Hilo de algodón mercerizado, ojos de seguridad, relleno hipoalergénico',
    tags: ['chucky', 'personaje', 'pelicula', 'muneco', 'coleccion', 'amigurumi'],
    images: [{ url: '/images/products/chucky-amigurumi.jpg', alt: 'Muñeco amigurumi de Chucky tejido a crochet con overol azul y suéter a rayas', is_primary: 1 }],
  },
  {
    id: 'prod-14',
    slug: 'llavero-jax-conejito-morado',
    name: 'Llavero Conejito Morado (Jax)',
    short_description: 'Llavero tejido de personaje morado con overol rosa y cadena metálica lista para colgar.',
    description:
      'Un llavero súper llamativo y ligero, tejido con puntada firme para resistir el uso diario en mochilas, llaves o bolsos. Podemos tejer otros personajes animados bajo pedido.',
    price: null,
    category_id: 'cat-llaveros',
    available: 1,
    featured: 0,
    customizable: 1,
    badge: 'Personaje',
    size: '11 cm aprox.',
    production_time: '2 a 3 días hábiles',
    materials: 'Hilo de algodón, detalles en fieltro, relleno hipoalergénico y cadena metálica',
    tags: ['jax', 'digital circus', 'llavero', 'morado', 'conejito', 'personaje'],
    images: [{ url: '/images/products/llavero-jax-morado.jpg', alt: 'Llavero amigurumi de conejito morado Jax con overol rosa tejido a crochet', is_primary: 1 }],
  },
  {
    id: 'prod-3',
    slug: 'llavero-arbolito-lazo-rojo',
    name: 'Llavero Arbolito con Lazo Rojo',
    short_description: 'Llavero tejido de arbolito con estrella dorada, bordes blancos y lazo rojo artesanal.',
    description:
      'Un detalle festivo encantador para llaves, mochilas o carteras. Elaborado en capas de punto abanico con ribete blanco, estrella tejida en la punta y moño rojo hecho a mano.',
    price: null,
    category_id: 'cat-llaveros',
    available: 1,
    featured: 0,
    customizable: 1,
    badge: 'Hecho a mano',
    size: '9 cm aprox.',
    production_time: '1 a 2 días hábiles',
    materials: 'Hilo de algodón, argolla metálica resistente',
    tags: ['llavero', 'arbolito', 'navidad', 'lazo', 'detalle'],
    images: [
      { url: '/images/products/arbolito-lazo.jpg', alt: 'Llavero de arbolito navideño a crochet con estrella amarilla y lazo rojo', is_primary: 1 },
      { url: '/images/products/arbolito-perlitas.jpg', alt: 'Versión de arbolito navideño con perlitas doradas', is_primary: 0 },
    ],
  },
  {
    id: 'prod-4',
    slug: 'girasol-tejido-con-medusita',
    name: 'Girasol Eterno con Medusita',
    short_description: 'Girasol grande a crochet acompañado de una mini medusita en tonos rosa y lavanda.',
    description:
      'Una dupla adorable y original: girasol de pétalos estructurados que conserva su forma siempre, acompañado de una pequeña medusa tejida en tonos pastel. Perfecto como obsequio romántico o detalle especial.',
    price: null,
    category_id: 'cat-flores',
    available: 1,
    featured: 0,
    customizable: 1,
    badge: 'Más pedido',
    size: '28 cm de alto aprox.',
    production_time: '2 a 3 días hábiles',
    materials: 'Hilo de algodón, tallo reforzado forrado a crochet',
    tags: ['girasol', 'flor', 'medusa', 'ramo', 'eterno'],
    images: [
      { url: '/images/products/girasol-medusita.jpg', alt: 'Girasol tejido a crochet con mini medusa rosa y lila', is_primary: 1 },
      { url: '/images/editorial/ramo-flores-tejidas.jpg', alt: 'Detalle de girasoles tejidos a crochet en ramo artesanal', is_primary: 0 },
    ],
  },
  {
    id: 'prod-5',
    slug: 'llavero-gatito-negro-brotecito',
    name: 'Llavero Gatito con Brotecito',
    short_description: 'Pequeño gatito negro tejido a crochet con ojitos bordados y una hojita verde en la cabeza.',
    description:
      'Tierno, ligero y lleno de personalidad. Este gatito negro con brotecito verde es uno de los favoritos para mochilas y llaveros. Podemos personalizar el color del gatito o cambiar el brote por una florecita.',
    price: null,
    category_id: 'cat-llaveros',
    available: 1,
    featured: 0,
    customizable: 1,
    badge: null,
    size: '7 cm aprox.',
    production_time: '1 a 2 días hábiles',
    materials: 'Hilo de algodón, relleno hipoalergénico, argolla de llavero',
    tags: ['gatito', 'gato', 'llavero', 'brote', 'cute'],
    images: [{ url: '/images/products/gatito-brotecito.jpg', alt: 'Llavero amigurumi de gatito negro con brote verde', is_primary: 1 }],
  },
  {
    id: 'prod-6',
    slug: 'llavero-arbolito-perlitas',
    name: 'Llavero Arbolito con Perlitas',
    short_description: 'Arbolito navideño tejido a mano decorado con estrella amarilla y delicadas perlitas.',
    description:
      'Versión clásica y elegante de nuestro arbolito a crochet, con pequeñas perlas cosidas a mano en cada nivel y bordes nevados. Ideal como recuerdo navideño o detalle corporativo artesanal.',
    price: null,
    category_id: 'cat-llaveros',
    available: 1,
    featured: 0,
    customizable: 1,
    badge: null,
    size: '9 cm aprox.',
    production_time: '1 a 2 días hábiles',
    materials: 'Hilo de algodón, perlas decorativas, herraje de llavero',
    tags: ['arbolito', 'perlitas', 'llavero', 'navidad'],
    images: [
      { url: '/images/products/arbolito-perlitas.jpg', alt: 'Llavero arbolito tejido a crochet con perlitas y estrella', is_primary: 1 },
      { url: '/images/products/arbolito-lazo.jpg', alt: 'Versión con lazo rojo', is_primary: 0 },
    ],
  },
  {
    id: 'prod-7',
    slug: 'ramo-girasoles-y-lavanda',
    name: 'Ramo Girasoles y Lavanda',
    short_description: 'Ramo artesanal de girasoles y ramitas de lavanda tejidos a crochet con cinta lila.',
    description:
      'Nuestro ramo insignia inspirado en la esencia floral de Amigurumi May. Combina girasoles radiantes, espigas de lavanda en tonos morado pastel y hojas verdes, envuelto en papel natural con lazo satinado lila.',
    price: null,
    category_id: 'cat-flores',
    available: 1,
    featured: 0,
    customizable: 1,
    badge: 'Personalizable',
    size: '32 cm aprox.',
    production_time: '4 a 6 días hábiles',
    materials: 'Hilo de algodón premium, tallos moldeables, envoltura artesanal',
    tags: ['ramo', 'girasoles', 'lavanda', 'flores', 'aniversario'],
    images: [{ url: '/images/editorial/ramo-flores-tejidas.jpg', alt: 'Ramo tejido a crochet de girasoles y lavandas con cinta lila', is_primary: 1 }],
  },
  {
    id: 'prod-9',
    slug: 'set-decoracion-botanica-crochet',
    name: 'Set Decoración Botánica',
    short_description: 'Macetita colgante lila y crema, posavasos floral pastel y mini cestita tejida a mano.',
    description:
      'Transforma tu escritorio o mesa de noche con textura artesanal. Incluye plantita colgante tejida que no necesita riego, posavasos con borde festoneado en rosa pastel y cestita organizadora en algodón natural.',
    price: null,
    category_id: 'cat-decoraciones',
    available: 1,
    featured: 0,
    customizable: 1,
    badge: null,
    size: 'Maceta 10 cm · Posavasos 12 cm',
    production_time: '3 a 5 días hábiles',
    materials: 'Hilo de algodón grueso y trapillo ligero en tonos pastel',
    tags: ['decoracion', 'maceta', 'posavasos', 'hogar', 'cesta'],
    images: [{ url: '/images/editorial/decoracion-tejida.jpg', alt: 'Set de decoración tejida a crochet con macetita colgante, posavasos y cesta', is_primary: 1 }],
  },
];

const SEED_GALLERY = [
  { id: 'gal-1', title: 'Trío de Conejitos Girasol', category_id: 'cat-flores', image_url: '/images/products/conejitos-girasol.jpg', caption: 'Pedido especial de macetitas conejito-girasol con mini zanahorias tejidas.', size: '15 cm', sort_order: 1 },
  { id: 'gal-2', title: 'Serpiente Amarilla Amigurumi', category_id: 'cat-amigurumis', image_url: '/images/products/serpiente-amarilla.jpg', caption: 'Creación artesanal en hilo amarillo con detalle negro, hecha con amor.', size: '28 cm', sort_order: 2 },
  { id: 'gal-3', title: 'Cuadro Elefantito con Globos', category_id: 'cat-decoraciones', image_url: '/images/products/cuadro-elefantito-globos.jpg', caption: 'Cuadro personalizado con inicial y globos tejidos a crochet para habitación infantil.', size: '25 x 25 cm', sort_order: 3 },
  { id: 'gal-4', title: 'Snoopy Navideño & Arbolito', category_id: 'cat-amigurumis', image_url: '/images/products/snoopy-navideno.jpg', caption: 'Set festivo tejido puntada a puntada para regalo navideño.', size: '12 cm', sort_order: 4 },
  { id: 'gal-5', title: 'Iron Man con Girasol', category_id: 'cat-amigurumis', image_url: '/images/products/ironman-girasol.jpg', caption: 'Pedido personalizado sobre base de madera sosteniendo un girasol eterno.', size: '18 cm', sort_order: 5 },
  { id: 'gal-6', title: 'Chucky Amigurumi', category_id: 'cat-amigurumis', image_url: '/images/products/chucky-amigurumi.jpg', caption: 'Muñeco de colección con suéter multicolor, overol azul y detalles bordados.', size: '18 cm', sort_order: 6 },
  { id: 'gal-7', title: 'Llavero Conejito Morado (Jax)', category_id: 'cat-llaveros', image_url: '/images/products/llavero-jax-morado.jpg', caption: 'Llavero tejido a pedido en tonos morado y rosa pastel.', size: '11 cm', sort_order: 7 },
  { id: 'gal-8', title: 'Girasol Eterno + Medusita', category_id: 'cat-flores', image_url: '/images/products/girasol-medusita.jpg', caption: 'Girasol tejido al aire libre acompañado de medusa pastel.', size: '28 cm', sort_order: 8 },
  { id: 'gal-9', title: 'Llavero Arbolito con Lazo', category_id: 'cat-llaveros', image_url: '/images/products/arbolito-lazo.jpg', caption: 'Detalle navideño con moño rojo tejido y estrella dorada.', size: '9 cm', sort_order: 9 },
  { id: 'gal-10', title: 'Gatito Negro con Brotecito', category_id: 'cat-llaveros', image_url: '/images/products/gatito-brotecito.jpg', caption: 'Llavero personalizado con ojitos bordados y hojitas verdes.', size: '7 cm', sort_order: 10 },
  { id: 'gal-11', title: 'Arbolito Clásico con Perlitas', category_id: 'cat-llaveros', image_url: '/images/products/arbolito-perlitas.jpg', caption: 'Llavero navideño con perlas doradas cosidas a mano.', size: '9 cm', sort_order: 11 },
  { id: 'gal-12', title: 'Ramo Girasoles y Lavanda', category_id: 'cat-flores', image_url: '/images/editorial/ramo-flores-tejidas.jpg', caption: 'Ramo eterno con envoltura natural y lazo satinado lila.', size: '32 cm', sort_order: 12 },
];

async function main() {
  const host = (process.env.TIDB_HOST || '').trim();
  const port = Number(process.env.TIDB_PORT || 4000);
  const user = (process.env.TIDB_USER || '').trim();
  const password = (process.env.TIDB_PASSWORD || '').trim();
  const database = (process.env.TIDB_DATABASE || 'amigurumi_may').trim();

  if (!host || !user || !password) {
    console.error('Missing TIDB_HOST, TIDB_USER, or TIDB_PASSWORD in .env');
    process.exit(1);
  }
  if (!/^[a-zA-Z0-9_]+$/.test(database)) {
    console.error('Invalid TIDB_DATABASE identifier');
    process.exit(1);
  }

  console.log(`Connecting to TiDB Cloud at ${host}:${port}...`);
  const conn = await mysql.createConnection({
    host,
    port,
    user,
    password,
    ssl: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    multipleStatements: false,
  });

  try {
    await conn.query(`CREATE DATABASE IF NOT EXISTS \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
    await conn.changeUser({ database });
    console.log(`Using database "${database}".`);

    // 1. Execute schema statements one by one (strip SQL comment lines first)
    const schemaPath = path.resolve(process.cwd(), 'db/schema.sql');
    const schemaSql = fs
      .readFileSync(schemaPath, 'utf8')
      .split(/\r?\n/)
      .filter((line) => !line.trim().startsWith('--'))
      .join('\n');
    const statements = schemaSql
      .split(/;\s*\n/)
      .map((s) => s.trim().replace(/;$/, ''))
      .filter((s) => s.length > 0);

    for (const stmt of statements) {
      await conn.query(stmt);
    }
    console.log(`Verified ${statements.length} schema tables.`);

    // 2. Seed Roles
    const roles = [
      {
        id: 'role-superadmin',
        code: 'superadmin',
        name: 'Super Administrador',
        description: 'Control total del sistema, seguridad, usuarios, catálogo y auditoría.',
        permissions: ALL_PERMISSIONS,
      },
      {
        id: 'role-owner',
        code: 'owner',
        name: 'Propietaria',
        description: 'Propietaria de Amigurumi May con todos los permisos de administración.',
        permissions: ALL_PERMISSIONS,
      },
      {
        id: 'role-editor',
        code: 'editor',
        name: 'Editor de Catálogo',
        description: 'Puede cargar fotografías, productos y galería sin modificar usuarios ni precios.',
        permissions: EDITOR_PERMISSIONS,
      },
    ];

    for (const role of roles) {
      await conn.execute(
        `INSERT INTO roles (id, code, name, description, permissions_json)
         VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           description = VALUES(description),
           permissions_json = VALUES(permissions_json)`,
        [role.id, role.code, role.name, role.description, JSON.stringify(role.permissions)],
      );
    }
    console.log('Seeded roles: superadmin, owner (Propietaria), editor.');

    // 3. Seed Superadmin (dismardxy@gmail.com) and Owner (Maybelline)
    const generatedCreds = [];
    const accounts = [
      {
        id: 'admin-superadmin',
        fullName: 'Diego (Superadmin)',
        email: 'dismardxy@gmail.com',
        roleId: 'role-superadmin',
        prefix: 'SuperMay',
      },
      {
        id: 'admin-maybelline',
        fullName: 'Maybelline',
        email: 'maybelline@amigurumimay.com',
        roleId: 'role-owner',
        prefix: 'MayOwner',
      },
    ];

    for (const acc of accounts) {
      const [existing] = await conn.execute('SELECT id FROM admins WHERE email = ? LIMIT 1', [acc.email]);
      if (Array.isArray(existing) && existing.length === 0) {
        const plainPassword = generateStrongPassword(acc.prefix);
        const hashed = hashPassword(plainPassword);
        await conn.execute(
          `INSERT INTO admins (id, full_name, email, password_hash, role_id, is_active)
           VALUES (?, ?, ?, ?, ?, 1)`,
          [acc.id, acc.fullName, acc.email, hashed, acc.roleId],
        );
        generatedCreds.push({
          fullName: acc.fullName,
          email: acc.email,
          roleId: acc.roleId,
          password: plainPassword,
        });
      } else {
        await conn.execute('UPDATE admins SET role_id = ?, is_active = 1 WHERE email = ?', [
          acc.roleId,
          acc.email,
        ]);
      }
    }

    // 4. Seed Categories
    for (const cat of SEED_CATEGORIES) {
      await conn.execute(
        `INSERT INTO categories (id, slug, name, short_description, image_url, accent_label, sort_order, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
           name = VALUES(name),
           short_description = VALUES(short_description),
           accent_label = VALUES(accent_label),
           sort_order = VALUES(sort_order)`,
        [cat.id, cat.slug, cat.name, cat.short_description, cat.image_url, cat.accent_label, cat.sort_order],
      );
    }

    // 5. Seed Products + Images (only insert if missing so admin edits aren't overwritten!)
    for (const prod of SEED_PRODUCTS) {
      const [exists] = await conn.execute('SELECT id FROM products WHERE slug = ? LIMIT 1', [prod.slug]);
      if (Array.isArray(exists) && exists.length === 0) {
        await conn.execute(
          `INSERT INTO products (
             id, slug, name, short_description, description, price, category_id,
             available, featured, customizable, badge, size, production_time, materials, tags_json
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            prod.id,
            prod.slug,
            prod.name,
            prod.short_description,
            prod.description,
            prod.price,
            prod.category_id,
            prod.available,
            prod.featured,
            prod.customizable,
            prod.badge,
            prod.size,
            prod.production_time,
            prod.materials,
            JSON.stringify(prod.tags),
          ],
        );

        for (let idx = 0; idx < prod.images.length; idx++) {
          const img = prod.images[idx];
          await conn.execute(
            `INSERT INTO product_images (id, product_id, url, alt_text, is_primary, sort_order)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [`${prod.id}-img-${idx + 1}`, prod.id, img.url, img.alt, img.is_primary, idx],
          );
        }
      }
    }

    // 6. Seed Gallery Items (only insert if missing)
    for (const item of SEED_GALLERY) {
      await conn.execute(
        `INSERT IGNORE INTO gallery_items (id, title, category_id, image_url, caption, size, sort_order)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [item.id, item.title, item.category_id, item.image_url, item.caption, item.size, item.sort_order],
      );
    }

    console.log('Seeded categories, products, product_images, and gallery_items cleanly.');
    if (generatedCreds.length > 0) {
      console.log('--- NEWLY CREATED CREDENTIALS ---');
      for (const cred of generatedCreds) {
        console.log(`${cred.fullName} | ${cred.email} | ${cred.roleId} | PASSWORD=${cred.password}`);
      }
      console.log('---------------------------------');
    } else {
      console.log('Admin accounts already exist (passwords preserved).');
    }
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error('Database setup failed:', err);
  process.exit(1);
});
