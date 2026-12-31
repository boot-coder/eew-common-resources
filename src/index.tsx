import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import i18next, { type i18n as I18nInstance } from 'i18next'
import HttpBackend from 'i18next-http-backend'
import { I18nextProvider, initReactI18next, useTranslation } from 'react-i18next'

export { useTranslation }

export const DEFAULT_LOCALE = 'en'
export const LOCALE_STORAGE_KEY = 'eew.locale'
export const SUPPORTED_LOCALES = ['en', 'hi', 'en-XA'] as const

export type SupportedLocale = (typeof SUPPORTED_LOCALES)[number]

const STANDARD_LOCALES: readonly SupportedLocale[] = ['en', 'hi']

export function getSupportedLocales(
  enablePseudoLocale = false,
): readonly SupportedLocale[] {
  return enablePseudoLocale ? SUPPORTED_LOCALES : STANDARD_LOCALES
}

interface CommonLocaleContextValue {
  locale: SupportedLocale
  changeLocale: (locale: string) => Promise<void>
  supportedLocales: readonly SupportedLocale[]
}

interface CommonResourcesProviderProps {
  children: ReactNode
  resourcesBaseUrl: string
  preferredLocale?: string
  enablePseudoLocale?: boolean
}

const LocaleContext = createContext<CommonLocaleContextValue | undefined>(
  undefined,
)
const i18n: I18nInstance = i18next.createInstance()
let initializationBaseUrl: string | undefined
let initialization: Promise<unknown> | undefined

export function normalizeLocale(
  locale: string | undefined,
  supportedLocales: readonly SupportedLocale[] = SUPPORTED_LOCALES,
): SupportedLocale | undefined {
  if (!locale) {
    return undefined
  }

  const normalized = locale.replaceAll('_', '-').toLowerCase()
  const exactMatch = supportedLocales.find(
    (supported) => supported.toLowerCase() === normalized,
  )

  if (exactMatch) {
    return exactMatch
  }

  const language = normalized.split('-')[0]
  return supportedLocales.find(
    (supported) => supported.toLowerCase().split('-')[0] === language,
  )
}

export function resolveLocalePreference(
  profileLocale: string | undefined,
  savedLocale: string | undefined,
  browserLocales: readonly string[],
  supportedLocales: readonly SupportedLocale[] = SUPPORTED_LOCALES,
): SupportedLocale {
  const profileMatch = normalizeLocale(profileLocale, supportedLocales)
  if (profileMatch) {
    return profileMatch
  }

  const savedMatch = normalizeLocale(savedLocale, supportedLocales)
  if (savedMatch) {
    return savedMatch
  }

  for (const browserLocale of browserLocales) {
    const browserMatch = normalizeLocale(browserLocale, supportedLocales)
    if (browserMatch) {
      return browserMatch
    }
  }

  return DEFAULT_LOCALE
}

function readSavedLocale(): string | undefined {
  try {
    return window.localStorage.getItem(LOCALE_STORAGE_KEY) ?? undefined
  } catch (error) {
    console.warn('Could not read the saved EEW locale preference.', error)
    return undefined
  }
}

function saveLocale(locale: SupportedLocale) {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale)
  } catch (error) {
    console.warn('Could not save the EEW locale preference.', error)
  }
}

function getBrowserLocales(): string[] {
  if (typeof navigator === 'undefined') {
    return []
  }

  return [...navigator.languages, navigator.language]
}

function normalizeBaseUrl(baseUrl: string | undefined): string {
  if (typeof baseUrl !== 'string' || !baseUrl.trim()) {
    throw new Error('VITE_COMMON_RESOURCES_BASE_URL must not be empty.')
  }

  const normalized = baseUrl.trim().replace(/\/+$/, '')

  let parsed: URL
  try {
    parsed = new URL(normalized)
  } catch (error) {
    throw new Error(
      `Common resources base URL must be an absolute HTTP(S) URL: ${normalized}`,
      { cause: error },
    )
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Common resources base URL must use HTTP or HTTPS.')
  }

  return normalized
}

function initializeI18n(
  resourcesBaseUrl: string,
  locale: SupportedLocale,
  supportedLocales: readonly SupportedLocale[],
): Promise<unknown> {
  if (initialization && initializationBaseUrl !== resourcesBaseUrl) {
    return Promise.reject(
      new Error(
        `The common resources provider was already initialized with ${initializationBaseUrl}.`,
      ),
    )
  }

  if (!initialization) {
    initializationBaseUrl = resourcesBaseUrl
    initialization = i18n
      .use(HttpBackend)
      .use(initReactI18next)
      .init({
        lng: locale,
        fallbackLng: DEFAULT_LOCALE,
        supportedLngs: [...supportedLocales],
        ns: ['common', 'shell', 'earthquakes', 'users'],
        defaultNS: 'common',
        backend: {
          loadPath: `${resourcesBaseUrl}/locales/{{lng}}/{{ns}}.json`,
        },
        interpolation: {
          escapeValue: false,
        },
        react: {
          useSuspense: true,
        },
      })
  }

  return initialization.then(() => {
    if (i18n.language !== locale) {
      return i18n.changeLanguage(locale)
    }
  })
}

export function CommonResourcesProvider({
  children,
  resourcesBaseUrl,
  preferredLocale,
  enablePseudoLocale = false,
}: CommonResourcesProviderProps) {
  const supportedLocales = getSupportedLocales(enablePseudoLocale)
  const [locale, setLocale] = useState<SupportedLocale>(DEFAULT_LOCALE)
  const [ready, setReady] = useState(false)
  const [loadError, setLoadError] = useState<Error | undefined>()

  useEffect(() => {
    let cancelled = false

    const browserLocale = resolveLocalePreference(
      preferredLocale,
      readSavedLocale(),
      getBrowserLocales(),
      supportedLocales,
    )

    let normalizedBaseUrl: string
    try {
      normalizedBaseUrl = normalizeBaseUrl(resourcesBaseUrl)
    } catch (error) {
      const initializationError =
        error instanceof Error ? error : new Error(String(error))
      setLoadError(initializationError)
      console.error('Could not initialize common resources.', initializationError)
      return () => {
        cancelled = true
      }
    }

    initializeI18n(normalizedBaseUrl, browserLocale, supportedLocales)
      .then(() => {
        if (!cancelled) {
          setLocale(
            normalizeLocale(i18n.language, supportedLocales) ?? DEFAULT_LOCALE,
          )
          setReady(true)
        }
      })
      .catch((error: unknown) => {
        const initializationError =
          error instanceof Error ? error : new Error(String(error))
        console.error('Could not load common locale resources.', {
          baseUrl: normalizedBaseUrl,
          error: initializationError,
        })
        if (!cancelled) {
          setLoadError(initializationError)
        }
      })

    return () => {
      cancelled = true
    }
  }, [preferredLocale, resourcesBaseUrl, supportedLocales])

  useEffect(() => {
    function updateLocale(language: string) {
      setLocale(normalizeLocale(language, supportedLocales) ?? DEFAULT_LOCALE)
    }

    i18n.on('languageChanged', updateLocale)
    return () => {
      i18n.off('languageChanged', updateLocale)
    }
  }, [supportedLocales])

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  const changeLocale = useCallback(async (requestedLocale: string) => {
    const supportedLocale = normalizeLocale(requestedLocale, supportedLocales)
    if (!supportedLocale) {
      throw new Error(`Unsupported EEW locale: ${requestedLocale}`)
    }

    await i18n.changeLanguage(supportedLocale)
    saveLocale(supportedLocale)
  }, [supportedLocales])

  if (loadError) {
    return (
      <div className="common-resources-error" role="alert">
        <h1>Localization resources could not be loaded</h1>
        <p>{loadError.message}</p>
        <p>
          Check that the common-resources server is available at{' '}
          <code>{resourcesBaseUrl}</code>.
        </p>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="common-resources-loading" role="status">
        Loading language resources…
      </div>
    )
  }

  return (
    <I18nextProvider i18n={i18n}>
      <LocaleContext.Provider
        value={{
          locale,
          changeLocale,
          supportedLocales,
        }}
      >
        {children}
      </LocaleContext.Provider>
    </I18nextProvider>
  )
}

export function useCommonLocale(): CommonLocaleContextValue {
  const context = useContext(LocaleContext)
  if (!context) {
    throw new Error(
      'useCommonLocale must be used within CommonResourcesProvider.',
    )
  }

  return context
}
