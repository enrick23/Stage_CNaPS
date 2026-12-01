import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';

/**
 * Création d'une application en conception (version provisoire de T16, remplacée en T23).
 * Héberge l'ancien formulaire (mode formulaire, sans application imposée).
 */
@Component({
  selector: 'app-dictionnaire-nouvelle-application',
  template: `
    <section class="nouvelle-application">
      <app-dictionnaire-documenter *ngIf="pret"></app-dictionnaire-documenter>
    </section>
  `,
})
export class NouvelleApplicationComponent implements OnInit, OnDestroy {
  pret = false;
  private abonnement?: Subscription;

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    this.abonnement = this.route.queryParamMap.subscribe((params) => {
      const modeRoute = this.route.snapshot.data.mode as 'ia' | 'formulaire' | undefined;
      const mode: 'ia' | 'formulaire' = modeRoute
        || (params.get('mode') === 'ia' ? 'ia' : 'formulaire');

      if (params.get('mode') !== mode) {
        this.pret = false;
        this.router.navigate([], {
          relativeTo: this.route,
          queryParams: { mode },
          queryParamsHandling: 'merge',
          replaceUrl: true,
        });
        return;
      }
      this.pret = true;
    });
  }

  ngOnDestroy(): void {
    if (this.abonnement) {
      this.abonnement.unsubscribe();
    }
  }
}
