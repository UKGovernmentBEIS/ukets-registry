import { Injectable } from '@angular/core';
import { environment } from 'src/environments/environment';
import { CookieService } from '@shared/services/cookie.service';

export type DataLayerEvent = { [key: string]: unknown };

/**
 * Google Tag Manager for the registry web application.
 *
 * The container is loaded only after the user has accepted cookies that measure
 * website use (see GoogleAnalyticsEffects). Events can be pushed before that:
 * they wait in the page's data layer array and are processed by Tag Manager
 * when it starts. Nothing leaves the browser until then, and nothing is kept
 * between pages.
 */
@Injectable({
  providedIn: 'root',
})
export class GaFactoryService {
  static readonly SIGN_IN_STARTED_KEY = 'uk_ets_sign_in_started';

  private loaded = false;

  constructor(private cookieService: CookieService) {}

  isLoaded(): boolean {
    return this.loaded;
  }

  /**
   * Installs the Tag Manager container script (gtm.js), once per page load.
   * @param containerId the container id (GTM-XXXXXXX) from the registry configuration
   */
  initTagManager(containerId: string): void {
    if (!containerId || this.loaded) {
      return;
    }
    this.loaded = true;
    this.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
    const script = document.createElement('script');
    script.async = true;
    script.src = environment.gtm + containerId;
    document.head.appendChild(script);
  }

  /**
   * Pushes an event to the data layer. Values must come from fixed lists or be
   * counts: never names, email addresses, account, request or user identifiers,
   * quantities or free text.
   */
  push(event: DataLayerEvent): void {
    const w = window as unknown as { dataLayer?: DataLayerEvent[] };
    w.dataLayer = w.dataLayer || [];
    w.dataLayer.push(event);
  }

  /**
   * Records that the user started a sign-in (sign-in link, timed-out page,
   * registration confirmation or a protected route). It is read once on the
   * page load that completes the sign-in. The flag exists only for analytics,
   * so it is set only when analytics cookies have been accepted.
   */
  markSignInStarted(): void {
    if (!this.cookieService.analyticsAccepted()) {
      return;
    }
    try {
      sessionStorage.setItem(GaFactoryService.SIGN_IN_STARTED_KEY, '1');
    } catch {
      // storage unavailable: the sign-in still works, it is just not counted
    }
  }

  /**
   * True once, on the page load that completed a sign-in the user started.
   */
  consumeSignInStarted(): boolean {
    try {
      const started =
        sessionStorage.getItem(GaFactoryService.SIGN_IN_STARTED_KEY) === '1';
      sessionStorage.removeItem(GaFactoryService.SIGN_IN_STARTED_KEY);
      return started;
    } catch {
      return false;
    }
  }
}
