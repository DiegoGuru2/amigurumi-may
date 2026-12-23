export const SITE = {
  name: 'Amigurumi May',
  tagline: 'Tejidos con amor',
  announcement: 'Creaciones hechas a mano con amor ♡ · Envíos y pedidos personalizados',
  description:
    'Tienda artesanal de amigurumis, flores tejidas, llaveros y decoraciones hechas a mano a crochet con dedicación y amor.',
  /**
   * Reemplaza este número con el WhatsApp real de Amigurumi May
   * en formato internacional sin signos ni espacios (ej. 593991234567).
   */
  whatsappNumber: '593999999999',
  whatsappDisplay: '+593 99 999 9999',
  instagramHandle: '@tejidos_.may',
  instagramUrl: 'https://www.instagram.com/tejidos_.may/',
  facebookName: 'Amigurumi May',
  facebookUrl: 'https://facebook.com/',
  email: 'hola@amigurumimay.com',
  location: 'Hecho a mano con amor · Pedidos a todo el país',
  schedule: 'Lunes a Sábado · 9:00 a 19:00',
  currency: 'USD',
  currencySymbol: '$',
} as const;

export function buildWhatsAppUrl(message: string): string {
  const encoded = encodeURIComponent(message.trim());
  return `https://wa.me/${SITE.whatsappNumber}?text=${encoded}`;
}

export function formatPrice(price: number | null): string {
  if (price === null) {
    return 'Consultar precio';
  }
  return `${SITE.currencySymbol}${price.toFixed(2)}`;
}
