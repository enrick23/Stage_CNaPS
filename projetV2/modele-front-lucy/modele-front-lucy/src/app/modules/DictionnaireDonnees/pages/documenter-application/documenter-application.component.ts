import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { combineLatest, Subscription } from 'rxjs';
import { ApplicationContextService } from '../../services/application-context.service';

@Component({
  selector: 'app-dictionnaire-documenter-application',
  template: `
    <app-formulaire-objet
      *ngIf="pret && (enConception || objetInitial)"
      [application]="etatApplication"
      [objetInitial]="objetInitial"
      [modeEdition]="!!objetInitial"
      (enregistre)="surEnregistre($event)"
      (annule)="surAnnule()">
    </app-formulaire-objet>
    <app-assistant-ia
      *ngIf="pret && !enConception && !objetInitial"
      [application]="etatApplication"
      (enregistre)="surEnregistre($event)"
      (annule)="surAnnule()">
    </app-assistant-ia>
  `,
})
export class DocumenterApplicationComponent implements OnInit, OnDestroy {
  pret = false;
  enConception = false;
  objetInitial = '';
  etatApplication: any = null;
  private abonnement?: Subscription;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private contexte: ApplicationContextService
  ) {}

  ngOnInit(): void {
    this.abonnement = combineLatest([this.contexte.etat$, this.route.queryParamMap]).subscribe(
      ([etat, params]) => {
        if (!etat.application) {
          this.pret = false;
          return;
        }
        this.etatApplication = etat.application;
        this.enConception = etat.application.statut === 'EN_CONCEPTION';
        this.objetInitial = params.get('objet') || '';
        this.pret = true;
      }
    );
  }

  surEnregistre(_detail: any): void {
    this.contexte.rafraichir(this.etatApplication ? this.etatApplication.code : undefined);
  }

  surAnnule(): void {
    this.router.navigate(['../objets'], { relativeTo: this.route });
  }

  ngOnDestroy(): void {
    if (this.abonnement) {
      this.abonnement.unsubscribe();
    }
  }
}
