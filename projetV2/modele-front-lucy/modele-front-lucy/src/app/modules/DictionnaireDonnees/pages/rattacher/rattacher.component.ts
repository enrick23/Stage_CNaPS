import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { ApplicationCatalogue, ControleRattachement, ReponseCatalogue } from '../../models/catalogue.model';
import { ApplicationContextService } from '../../services/application-context.service';
import { CatalogueService } from '../../services/catalogue.service';

/**
 * Parcours de rattachement contrôlé d'une application en conception.
 */
@Component({
  selector: 'app-dictionnaire-rattacher',
  templateUrl: './rattacher.component.html',
  styleUrls: ['./rattacher.component.scss'],
})
export class RattacherComponent implements OnInit, OnDestroy {
  application: ApplicationCatalogue | null = null;
  applicationsDisponibles: ApplicationCatalogue[] = [];
  optionsCodeRef: Array<ApplicationCatalogue & { codeEtLibelle: string }> = [];
  referentielDisponible = true;
  codeRefSelectionne = '';
  etape = 1;
  controle: ControleRattachement | null = null;
  controleEnCours = false;
  controleEchoue = false;
  rattachementEnCours = false;
  confirmerForcage = false;
  erreur: string | null = null;

  private abonnement?: Subscription;
  private abonnementCatalogue?: Subscription;
  private abonnementControle?: Subscription;
  private abonnementRattachement?: Subscription;

  constructor(
    private contexte: ApplicationContextService,
    private catalogue: CatalogueService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.abonnement = this.contexte.etat$.subscribe((etat) => {
      this.application = etat.application;
      if (etat.application && etat.application.statut !== 'EN_CONCEPTION') {
        this.router.navigate(['../objets'], { relativeTo: this.route, replaceUrl: true });
      }
    });
    this.abonnementCatalogue = this.contexte.charger().subscribe({
      next: (reponse: ReponseCatalogue) => {
        this.referentielDisponible = reponse.referentielDisponible;
        this.applicationsDisponibles = (reponse.applications || [])
          .filter((application) => application.statut === 'EXISTANTE_NON_DOCUMENTEE');
        this.optionsCodeRef = this.applicationsDisponibles.map((application) => ({
          ...application,
          codeEtLibelle: `${application.code} — ${application.libelle}`,
        }));
      },
      error: () => {
        this.referentielDisponible = false;
        this.applicationsDisponibles = [];
        this.optionsCodeRef = [];
        this.erreur = 'Impossible de charger le référentiel des applications.';
      },
    });
  }

  ngOnDestroy(): void {
    if (this.abonnement) {
      this.abonnement.unsubscribe();
    }
    if (this.abonnementCatalogue) this.abonnementCatalogue.unsubscribe();
    if (this.abonnementControle) this.abonnementControle.unsubscribe();
    if (this.abonnementRattachement) this.abonnementRattachement.unsubscribe();
  }

  choisirCodeRef(code: string): void {
    this.codeRefSelectionne = (code || '').trim().toUpperCase();
    this.controle = null;
    this.controleEchoue = false;
    this.confirmerForcage = false;
    this.erreur = null;
    this.etape = 1;
  }

  controler(): void {
    if (!this.application || !this.codeRefSelectionne || !this.referentielDisponible) return;
    this.controleEnCours = true;
    this.controleEchoue = false;
    this.controle = null;
    this.erreur = null;
    if (this.abonnementControle) this.abonnementControle.unsubscribe();
    this.abonnementControle = this.catalogue
      .controlerRattachement(this.application.code, this.codeRefSelectionne)
      .subscribe({
        next: (controle) => {
          this.controleEnCours = false;
          this.controle = controle;
          this.etape = 2;
        },
        error: (erreur) => {
          this.controleEnCours = false;
          this.controleEchoue = true;
          this.erreur = this.messageErreur(erreur, 'Le contrôle Oracle a échoué.');
          this.etape = 2;
        },
      });
  }

  continuerVersConfirmation(): void {
    this.confirmerForcage = false;
    this.erreur = null;
    this.etape = 3;
  }

  precedent(): void {
    this.erreur = null;
    this.etape = Math.max(1, this.etape - 1);
  }

  get nombreAbsents(): number {
    return this.controle ? this.controle.resume.absents : 0;
  }

  get controleNonVerifiable(): boolean {
    return this.controleEchoue || (!!this.controle && !this.controle.oracleDisponible);
  }

  get confirmationForceRequise(): boolean {
    return this.nombreAbsents > 0 || this.controleNonVerifiable;
  }

  get peutRattacher(): boolean {
    return !!this.application
      && !!this.codeRefSelectionne
      && this.referentielDisponible
      && !this.rattachementEnCours
      && (!this.confirmationForceRequise || this.confirmerForcage);
  }

  rattacher(): void {
    if (!this.application || !this.peutRattacher) return;
    this.rattachementEnCours = true;
    this.erreur = null;
    if (this.abonnementRattachement) this.abonnementRattachement.unsubscribe();
    this.abonnementRattachement = this.catalogue
      .rattacherApplication(this.application.code, this.codeRefSelectionne, this.confirmerForcage)
      .subscribe({
        next: () => this.contexte.rafraichir(this.codeRefSelectionne).subscribe({
          next: () => this.router.navigate(
            ['/dictionnaire/consultation', this.codeRefSelectionne, 'objets'],
            { queryParams: { rattachement: 'ok' }, replaceUrl: true }
          ).then((navigue) => {
            this.rattachementEnCours = false;
            if (!navigue) {
              this.erreur = 'Le rattachement est effectué, mais la page des objets n’a pas pu être ouverte.';
            }
          }),
          error: () => {
            this.rattachementEnCours = false;
            this.erreur = 'Le rattachement est effectué, mais le catalogue n’a pas pu être actualisé. Rechargez la page.';
          },
        }),
        error: (erreur) => {
          this.rattachementEnCours = false;
          this.erreur = this.messageErreur(erreur, 'Le rattachement a échoué.');
        },
      });
  }

  libelleResultat(resultat: string, nombreColonnesEnEcart: number): string {
    switch (resultat) {
      case 'CONFORME': return 'Conforme';
      case 'ECART': return `Écart : ${nombreColonnesEnEcart} colonne(s)`;
      case 'ABSENT': return 'Absent d’Oracle';
      default: return 'Non vérifié';
    }
  }

  private messageErreur(erreur: any, message: string): string {
    const detail = erreur && erreur.error && erreur.error.message;
    return typeof detail === 'string' && detail.trim() ? detail : message;
  }
}
