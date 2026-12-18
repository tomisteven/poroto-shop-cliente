export const DEMO_MASK = '*****';

let demoMode = false;
try {
  const info = JSON.parse(localStorage.getItem('userInfo') || 'null');
  demoMode = info?.rol === 'demo';
} catch {
  demoMode = false;
}

export const setDemoMode = (value) => {
  demoMode = !!value;
};

export const isDemoMode = () => demoMode;

let installed = false;

/**
 * Hace que cualquier Intl.NumberFormat del sistema muestre "*****" cuando
 * recibe el valor enmascarado por el servidor (o un cálculo NaN en modo demo).
 */
export const installDemoFormatters = () => {
  if (installed || typeof Intl === 'undefined') return;
  installed = true;

  const desc = Object.getOwnPropertyDescriptor(Intl.NumberFormat.prototype, 'format');
  if (!desc || typeof desc.get !== 'function') return;

  Object.defineProperty(Intl.NumberFormat.prototype, 'format', {
    configurable: true,
    enumerable: desc.enumerable,
    get() {
      const bound = desc.get.call(this);
      return function demoAwareFormat(value) {
        if (value === DEMO_MASK) return DEMO_MASK;
        if (demoMode && typeof value === 'number' && !Number.isFinite(value)) return DEMO_MASK;
        return bound(value);
      };
    },
  });
};
