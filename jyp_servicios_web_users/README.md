# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Tienda oficial en `/shop`

El módulo usa el estilo normal de la app: `PageShell`, clases `jyp-card` /
`jyp-btn-primary`, utilidades de Tailwind e íconos `lucide-react`. No usa MUI.

La URL de la tienda oficial se configura en `.env` (copiar `.env.example`):

```env
VITE_OFFICIAL_STORE_URL=https://tienda.jyp.com
```

Mientras esté vacía, el botón aparece deshabilitado.

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
