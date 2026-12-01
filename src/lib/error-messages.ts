/**
 * user friendly error messages in finnish and english
 */

export const errorMessages = {
  fi: {
    // network/connection errors
    network: 'Verkkovirhe. Tarkista yhteys.',
    timeout: 'Pyyntö aikakatkaistiin. Yritä uudelleen.',
    
    // server errors
    server: 'Palvelinvirhe. Yritä myöhemmin.',
    database: 'Tietokantavirhe. Yritä myöhemmin.',
    
    // auth errors
    unauthorized: 'Kirjaudu sisään jatkaaksesi.',
    forbidden: 'Ei käyttöoikeutta.',
    sessionExpired: 'Istunto vanhentunut. Kirjaudu uudelleen.',
    invalidCredentials: 'Virheellinen sähköposti tai salasana.',
    
    // resource errors
    notFound: 'Sivua ei löytynyt.',
    resourceNotFound: 'Resurssia ei löytynyt.',
    
    // validation errors
    validation: 'Tarkista syöttämäsi tiedot.',
    requiredField: 'Tämä kenttä on pakollinen.',
    invalidEmail: 'Virheellinen sähköpostiosoite.',
    invalidPhone: 'Virheellinen puhelinnumero.',
    
    // order errors
    orderFailed: 'Tilauksen lähetys epäonnistui.',
    orderNotFound: 'Tilausta ei löytynyt.',
    cartEmpty: 'Ostoskori on tyhjä.',
    
    // generic  
    unknown: 'Tuntematon virhe. Yritä uudelleen.',
    tryAgain: 'Jokin meni pieleen. Yritä uudelleen.',
  },
  en: {
    // network/connection errors
    network: 'Network error. Check your connection.',
    timeout: 'Request timed out. Please try again.',
    
    // server errors
    server: 'Server error. Try again later.',
    database: 'Database error. Try again later.',
    
    // auth errors
    unauthorized: 'Please log in to continue.',
    forbidden: 'Access denied.',
    sessionExpired: 'Session expired. Please log in again.',
    invalidCredentials: 'Invalid email or password.',
    
    // resource errors
    notFound: 'Page not found.',
    resourceNotFound: 'Resource not found.',
    
    // validation errors
    validation: 'Please check your input.',
    requiredField: 'This field is required.',
    invalidEmail: 'Invalid email address.',
    invalidPhone: 'Invalid phone number.',
    
    // order errors
    orderFailed: 'Failed to submit order.',
    orderNotFound: 'Order not found.',
    cartEmpty: 'Your cart is empty.',
    
    // generic
    unknown: 'Unknown error. Please try again.',
    tryAgain: 'Something went wrong. Please try again.',
  },
}

export type ErrorMessageKey = keyof typeof errorMessages.fi
export type Language = 'fi' | 'en'

/**
 * get error message by key and language
 */
export function getErrorMessage(key: ErrorMessageKey, language: Language = 'fi'): string {
  return errorMessages[language][key] || errorMessages[language].unknown
}

/**
 * get error message from API error code
 */
export function getErrorMessageFromCode(code: string | undefined, language: Language = 'fi'): string {
  const codeToKey: Record<string, ErrorMessageKey> = {
    'NETWORK_ERROR': 'network',
    'TIMEOUT': 'timeout',
    'SERVER_ERROR': 'server',
    'DATABASE_ERROR': 'database',
    'UNAUTHORIZED': 'unauthorized',
    'FORBIDDEN': 'forbidden',
    'NOT_FOUND': 'notFound',
    'VALIDATION_ERROR': 'validation',
    'BAD_REQUEST': 'validation',
  }
  
  const key = code ? codeToKey[code] : undefined
  return key ? errorMessages[language][key] : errorMessages[language].unknown
}
