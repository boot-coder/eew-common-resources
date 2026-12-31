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

English (`en`) and Hindi (`hi`) are supported in every environment.
Pseudo-localization (`en-XA`) is enabled only in Vite development mode.
Unsupported locale values are ignored, and English is the fallback language.
Namespaces are `common`, `shell`, `earthquakes`, and `users`.

`en-XA` is generated from the English JSON files to help test text expansion,
layout, and interpolation without maintaining a separate translation by hand.
After changing English strings, regenerate it with:

```bash
npm run generate:pseudo-locale
```

The generator is `scripts/generate-pseudo-locale.mjs`; it keeps JSON keys and
`{{placeholders}}` intact. Do not edit the generated `public/locales/en-XA/`
files manually.

The shell and standalone MFE entry points read
`VITE_COMMON_RESOURCES_BASE_URL`; it must point to the deployed static
resources origin. The current local value is `http://localhost:5176`.
