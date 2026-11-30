import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Params, Router } from '@angular/router';
import { of, Subscription } from 'rxjs';
import { distinctUntilChanged, map, switchMap, tap } from 'rxjs/operators';
import { ObjetCatalogue, StatutApplication } from '../../models/catalogue.model';
import { ApplicationContextService } from '../../services/application-context.service';
import { CatalogueService } from '../../services/catalogue.service';

@Component({
  selector: 'app-dictionnaire-objets-application',
  templateUrl: './objets-application.component.html',
  styleUrls: ['./objets-application.component.scss'],
})
export class ObjetsApplicationComponent implements OnInit, OnDestroy {
  code = '';
  statut: StatutApplication | null = null;
  objets: ObjetCatalogue[] = [];
  chargement = false;
  erreur: string | null = null;
  messageRattachement: string | null = null;
  recherche = '';
  typeFiltre: '' | 'TABLE' | 'VIEW' = '';
  oracleFiltre: '' | 'CREE' | 'NON_CREE' = '';

  private abonnement?: Subscription;
  private abonnementRoute?: Subscription;

  constructor(
    private contexte: ApplicationContextService,
    private catalogue: CatalogueService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.abonnementRoute = this.route.queryParamMap.subscribe((params) => {
      this.recherche = params.get('q') || '';
      this.messageRattachement = params.get('rattachement') === 'ok'
        ? 'Application rattachée au référentiel.'
        : null;
      const type = (params.get('type') || '').trim().toUpperCase();
      this.typeFiltre = type === 'TABLE' || type === 'VIEW' ? type as 'TABLE' | 'VIEW' : '';
      const oracle = (params.get('oracle') || '').trim().toUpperCase();
      this.oracleFiltre = oracle === 'CREE' || oracle === 'NON_CREE'
        ? oracle as 'CREE' | 'NON_CREE'
        : '';
    });

    this.abonnement = this.contexte.etat$
      .pipe(
        map((etat) => ({
          code: etat.application ? etat.application.code : '',
          statut: etat.application ? etat.application.statut : null,
        })),
        distinctUntilChanged(),
        tap((etat) => {
          this.code = etat.code;
          this.statut = etat.statut;
          this.objets = [];
          this.erreur = null;
          this.chargement = !!etat.code;
        }),
        switchMap((etat) => (etat.code ? this.catalogue.listerObjets(etat.code) : of([] as ObjetCatalogue[])))
      )
      .subscribe({
        next: (objets) => {
          this.objets = objets || [];
          this.chargement = false;
        },
        error: () => {
          this.chargement = false;
          this.erreur = 'Impossible de charger les objets de l’application.';
        },
      });
  }

  ngOnDestroy(): void {
    if (this.abonnement) {
      this.abonnement.unsubscribe();
    }
    if (this.abonnementRoute) {
      this.abonnementRoute.unsubscribe();
    }
  }

  get objetsFiltres(): ObjetCatalogue[] {
    const terme = this.normaliser(this.recherche);
    return this.objets.filter((objet) => {
      if (this.typeFiltre && objet.type !== this.typeFiltre) {
        return false;
      }
      if (this.oracleFiltre && objet.statut !== this.oracleFiltre) {
        return false;
      }
      return !terme || this.normaliser(`${objet.schema}.${objet.nom} ${objet.description || ''}`).includes(terme);
    });
  }

  surRecherche(valeur: string): void {
    this.recherche = valeur;
    this.synchroniserUrl();
  }

  surType(valeur: '' | 'TABLE' | 'VIEW'): void {
    this.typeFiltre = valeur;
    this.synchroniserUrl();
  }

  surOracle(valeur: '' | 'CREE' | 'NON_CREE'): void {
    this.oracleFiltre = valeur;
    this.synchroniserUrl();
  }

  reinitialiser(): void {
    this.recherche = '';
    this.typeFiltre = '';
    this.oracleFiltre = '';
    this.synchroniserUrl();
  }

  recharger(): void {
    if (this.code) {
      this.contexte.selectionner(this.code);
    }
  }

  get filtreActif(): boolean {
    return !!(this.recherche.trim() || this.typeFiltre || this.oracleFiltre);
  }

  private synchroniserUrl(): void {
    const queryParams: Params = {};
    if (this.recherche.trim()) queryParams.q = this.recherche.trim();
    if (this.typeFiltre) queryParams.type = this.typeFiltre;
    if (this.oracleFiltre) queryParams.oracle = this.oracleFiltre;
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      replaceUrl: true,
    });
  }

  private normaliser(valeur: string): string {
    return (valeur || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }
}
