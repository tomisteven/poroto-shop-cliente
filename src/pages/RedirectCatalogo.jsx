import { useEffect } from 'react';
import { STORE_URL, isCatalogoPath } from '../utils/storeUrl';

const RedirectCatalogo = () => {
  useEffect(() => {
    if (isCatalogoPath(window.location.pathname)) {
      window.location.replace(STORE_URL);
    }
  }, []);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3 p-6 text-center">
      <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      <p className="text-sm text-textMuted">Redirigiendo a la nueva tienda online...</p>
      <a
        href={STORE_URL}
        className="text-sm font-bold text-primary hover:underline"
      >
        www.porotopetshop.com.ar
      </a>
    </div>
  );
};

export default RedirectCatalogo;
