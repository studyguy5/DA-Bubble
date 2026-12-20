import { ApplicationConfig, provideBrowserGlobalErrorListeners, LOCALE_ID } from '@angular/core';
import localeDeAt from '@angular/common/locales/de-AT';
import { registerLocaleData } from '@angular/common';
import { provideRouter, withHashLocation } from '@angular/router';   // withHashLocation ergänzen
registerLocaleData(localeDeAt);

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes, withHashLocation()),                           // Zeile 12
    { provide: LOCALE_ID, useValue: 'de-AT' }
  ]
};
