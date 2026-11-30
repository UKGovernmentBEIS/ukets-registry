import { Injectable } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  Router,
} from '@angular/router';
import { KeycloakAuthGuard, KeycloakService } from 'keycloak-angular';
import { KeycloakLoginOptions } from 'keycloak-js';
import { GaFactoryService } from '@google-analytics/services/ga-factory.service';

@Injectable()
export class LoginGuard extends KeycloakAuthGuard {
  constructor(
    protected router: Router,
    protected keycloakAngular: KeycloakService,
    private gaFactoryService: GaFactoryService
  ) {
    super(router, keycloakAngular);
  }

  isAccessAllowed(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Promise<boolean> {
    return new Promise((resolve, reject) => {
      if (!this.authenticated) {
        // A sign-in forced by a reload is not one the user chose: on production
        // every full page load ends the Keycloak session (AppComponent's
        // beforeunload handler), so only a fresh navigation sets the flag.
        const navigation = performance.getEntriesByType('navigation')[0] as
          | PerformanceNavigationTiming
          | undefined;
        if (navigation?.type !== 'reload') {
          this.gaFactoryService.markSignInStarted();
        }
        this.keycloakAngular
          .login({
            redirectUri: location.origin + '/dashboard/recovery',
          } as KeycloakLoginOptions)
          .catch((e) => console.error(e));
        return reject(false);
      }
      resolve(true);
    });
  }
}
