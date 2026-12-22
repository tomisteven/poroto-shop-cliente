export const STORE_URL = 'https://www.porotopetshop.com.ar';

export const isCatalogoPath = (pathname = '') => {
  const normalized = String(pathname).replace(/\/+$/, '').toLowerCase();
  return normalized === '/catalogo';
};
