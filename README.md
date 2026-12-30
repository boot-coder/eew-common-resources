# EEW Common Resources

This package shares the React localization provider and theme with the shell and
micro-frontends. Translation JSON files are served as static assets from this
repository so that applications do not maintain separate copies.

## Run locally

```bash
npm install
npm run build
npm run dev:resources
```

The development resource server listens on `http://localhost:5176`. Verify an
English namespace is available at
`http://localhost:5176/locales/en/shell.json`.

## Locale preference

`CommonResourcesProvider` selects the first supported locale in this order:

1. The `preferredLocale` prop, for a locale loaded from the signed-in profile.
2. The saved browser preference in `localStorage` (`eew.locale`).
3. The browser's preferred languages.
4. English (`en`).

Supported locales are English (`en`) and Hindi (`hi`). Unsupported locale
values are ignored, and English is the fallback language. Add a locale to
`SUPPORTED_LOCALES` and add matching files under
`public/locales/<locale>/` when translations are introduced. Namespaces are
`common`, `shell`, `earthquakes`, and `users`.

The shell and standalone MFE entry points read
`VITE_COMMON_RESOURCES_BASE_URL`; it must point to the deployed static
resources origin. The current local value is `http://localhost:5176`.
