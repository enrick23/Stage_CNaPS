import { Component, OnDestroy, OnInit } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApplicationCatalogue, ObjetCatalogue } from '../../models/catalogue.model';
import { ApplicationContextService } from '../../services/application-context.service';
import { CatalogueService } from '../../services/catalogue.service';
import { DictionnaireService } from '../../services/dictionnaire.service';

type PorteeExport = 'APPLICATION' | 'SCHEMA' | 'OBJET';

@Component({
  selector: 'app-dictionnaire-export-application',
  templateUrl: './export-application.component.html',
  styleUrls: ['./export-application.component.scss'],
})
export class ExportApplicationComponent implements OnInit, OnDestroy {
  application: ApplicationCatalogue | null = null;
  objets: ObjetCatalogue[] = [];
  portee: PorteeExport = 'APPLICATION';
  schema = '';
  objet = '';
  chargement = false;
  exportEnCours = false;
  erreur: string | null = null;
  succes: string | null = null;

  private abonnement?: Subscription;
  private exportAbonnement?: Subscription;

  constructor(
    private contexte: ApplicationContextService,
    private catalogue: CatalogueService,
    private dico: DictionnaireService
  ) {}

  ngOnInit(): void {
    this.abonnement = this.contexte.etat$.subscribe((etat) => {
      this.application = etat.application;
      if (!etat.application) {
        this.objets = [];
        return;
      }
      this.chargement = true;
      this.catalogue.listerObjets(etat.application.code).subscribe({
        next: (objets) => {
          this.objets = objets || [];
          this.chargement = false;
        },
        error: () => {
          this.objets = [];
          this.chargement = false;
          this.erreur = 'Impossible de charger les objets à exporter.';
        },
      });
    });
  }

  ngOnDestroy(): void {
    if (this.abonnement) this.abonnement.unsubscribe();
    if (this.exportAbonnement) this.exportAbonnement.unsubscribe();
  }

  get schemasDisponibles(): string[] {
    const ensemble: { [schema: string]: boolean } = {};
    this.objets.forEach((objet) => (ensemble[objet.schema] = true));
    if (!this.schema && this.application && this.application.schemas) {
      this.application.schemas.forEach((schema) => (ensemble[schema] = true));
    }
    return Object.keys(ensemble).sort();
  }

  get objetsDuSchema(): ObjetCatalogue[] {
    if (!this.schema) return [];
    return this.objets.filter((objet) => objet.schema === this.schema);
  }

  get nombreObjets(): number {
    if (this.portee === 'OBJET') return this.objet ? 1 : 0;
    if (this.portee === 'SCHEMA') {
      return this.objetsDuSchema.length;
    }
    return this.application ? this.application.nbObjets : this.objets.length;
  }

  changerPortee(portee: PorteeExport): void {
    this.portee = portee;
    this.erreur = null;
    this.succes = null;
  }

  changerSchema(schema: string): void {
    this.schema = schema;
    this.objet = '';
  }

  telecharger(): void {
    if (!this.application || this.exportEnCours) return;
    if (this.portee === 'SCHEMA' && !this.schema) {
      this.erreur = 'Sélectionnez un schéma.';
      return;
    }
    if (this.portee === 'OBJET' && (!this.schema || !this.objet)) {
      this.erreur = 'Sélectionnez un schéma puis un objet.';
      return;
    }

    this.exportEnCours = true;
    this.erreur = null;
    this.succes = null;
    const code = this.application.code;
    const observable = this.portee === 'APPLICATION'
      ? this.dico.exporterApplication(code)
      : this.dico.exporter(
          this.schema,
          this.portee === 'OBJET' ? this.objet : undefined,
          code
        );

    if (this.exportAbonnement) this.exportAbonnement.unsubscribe();
    this.exportAbonnement = observable.subscribe({
      next: (res) => {
        this.exportEnCours = false;
        this.dico.declencherTelechargement(res, `dictionnaire_${code}.xlsx`);
        this.succes = 'Le fichier Excel a été téléchargé.';
      },
      error: () => {
        this.exportEnCours = false;
        this.erreur = 'L’export Excel a échoué.';
      },
    });
  }
}
