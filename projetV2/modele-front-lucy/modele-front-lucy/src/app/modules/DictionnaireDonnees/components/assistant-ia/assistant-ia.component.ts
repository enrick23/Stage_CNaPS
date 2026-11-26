import { Component, EventEmitter, Input, OnChanges, OnDestroy, Output, SimpleChanges } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApplicationCatalogue } from '../../models/catalogue.model';
import {
  DicoAnalyseResultat,
  DicoObjetPropose,
  DicoFormulaireObjet,
  DicoDetailObjet,
  DicoStatutIa,
  DictionnaireService,
} from '../../services/dictionnaire.service';

@Component({
  selector: 'app-assistant-ia',
  templateUrl: './assistant-ia.component.html',
  styleUrls: ['./assistant-ia.component.scss'],
})
export class AssistantIaComponent implements OnChanges, OnDestroy {
  @Input() application: ApplicationCatalogue | null = null;
  @Output() enregistre = new EventEmitter<DicoDetailObjet[]>();
  @Output() annule = new EventEmitter<void>();

  etape = 1;
  modeSource: 'fichiers' | 'code' | 'oracle' = 'fichiers';
  fichiers: File[] = [];
  codeSource = '';
  nomFichierCode = '';
  schemas: string[] = [];
  schemaOracle = '';
  nomObjetOracle = '';
  schemaDefaut = '';
  statutIa: DicoStatutIa | null = null;

  chargement = false;
  enregistrementEnCours = false;
  erreur: string | null = null;
  analyse: DicoAnalyseResultat | null = null;
  selectionnes = new Set<DicoObjetPropose>();
  reussite = false;
  sauvegardes: DicoDetailObjet[] = [];

  completerObjet: DicoFormulaireObjet | null = null;

  private abonnement = new Subscription();

  constructor(private dico: DictionnaireService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.application && this.application) {
      this.schemaDefaut = this.application.schemas && this.application.schemas.length
        ? this.application.schemas[0]
        : '';
      this.schemaOracle = this.schemaDefaut;
      this.chargerSchemas();
      this.chargerStatutIa();
    }
  }

  ngOnDestroy(): void {
    this.abonnement.unsubscribe();
  }

  choisirSource(source: 'fichiers' | 'code' | 'oracle'): void {
    this.modeSource = source;
    this.erreur = null;
  }

  selectionnerFichiers(event: Event): void {
    const input = event.target as HTMLInputElement;
    const fichiers = input.files ? Array.from(input.files) : [];
    input.value = '';
    const acceptes = fichiers.filter((fichier) =>
      /\.(java|sql|pls|pks|pkb|trg|ddl|txt|zip)$/i.test(fichier.name)
      && fichier.size <= 15 * 1024 * 1024
    );
    if (acceptes.length !== fichiers.length) {
      this.erreur = 'Formats acceptés : Java, SQL, PL/SQL, DDL, TXT ou ZIP (15 Mo maximum par fichier).';
      return;
    }
    this.fichiers = [...this.fichiers, ...acceptes];
  }

  retirerFichier(index: number): void {
    this.fichiers = this.fichiers.filter((_, i) => i !== index);
  }

  lancerAnalyse(): void {
    if (!this.application) {
      this.erreur = 'Application courante introuvable.';
      return;
    }
    this.chargement = true;
    this.erreur = null;
    this.analyse = null;
    this.selectionnes.clear();

    const observable = this.modeSource === 'fichiers'
      ? this.dico.analyserFichiers(
          this.fichiers, undefined, this.application.libelle, undefined, this.schemaDefaut || undefined
        )
      : this.modeSource === 'code'
        ? this.dico.analyserCode({
            code: this.codeSource,
            nomFichier: this.nomFichierCode.trim() || undefined,
            appLibelle: this.application.libelle,
            schemaDefaut: this.schemaDefaut || undefined,
          })
        : this.dico.enrichirTableOracle({
            schema: this.schemaOracle,
            nom: this.nomObjetOracle.trim().toUpperCase(),
            appLibelle: this.application.libelle,
          });

    this.abonnement.add(observable.subscribe({
      next: (analyse) => {
        this.chargement = false;
        this.analyse = analyse;
        this.selectionnes = new Set(
          analyse.objets.filter((objet) => !objet.dejaDocumente)
        );
        this.etape = 2;
      },
      error: (erreur) => {
        this.chargement = false;
        this.erreur = erreur?.error?.message || 'L’analyse IA a échoué.';
      },
    }));
  }

  basculerSelection(objet: DicoObjetPropose, event: Event): void {
    const coche = (event.target as HTMLInputElement).checked;
    if (coche) this.selectionnes.add(objet);
    else this.selectionnes.delete(objet);
  }

  completer(propose: DicoObjetPropose): void {
    this.completerObjet = {
      ...propose.formulaire,
      appCode: undefined,
      appCodeRef: this.application ? this.application.code : undefined,
      appLibelle: this.application ? this.application.libelle : propose.formulaire.appLibelle,
      colonnes: propose.formulaire.colonnes.map((colonne) => ({ ...colonne })),
    };
  }

  formulaireComplet(_detail: DicoDetailObjet): void {
    this.completerObjet = null;
  }

  formulaireAnnule(): void {
    this.completerObjet = null;
  }

  enregistrerLot(): void {
    if (!this.application || !this.analyse) return;
    const objets = this.analyse.objets.filter((objet) => this.selectionnes.has(objet));
    if (!objets.length) {
      this.erreur = 'Sélectionnez au moins un objet à enregistrer.';
      return;
    }
    const lot = objets.map((propose) => ({
      ...propose.formulaire,
      appCode: undefined,
      appCodeRef: this.application!.code,
      appLibelle: this.application!.libelle,
      schema: propose.formulaire.schema.trim().toUpperCase(),
      nomObjet: propose.formulaire.nomObjet.trim().toUpperCase(),
      colonnes: propose.formulaire.colonnes.map((colonne) => ({
        ...colonne,
        nom: colonne.nom.trim().toUpperCase(),
      })),
    }));

    this.enregistrementEnCours = true;
    this.erreur = null;
    this.abonnement.add(this.dico.enregistrerLot(lot).subscribe({
      next: (sauvegardes) => {
        this.enregistrementEnCours = false;
        if (sauvegardes.length !== lot.length) {
          this.erreur = `L’API a retourné ${sauvegardes.length} objet(s) sur ${lot.length}.`;
          return;
        }
        this.sauvegardes = sauvegardes;
        this.reussite = true;
        this.enregistre.emit(sauvegardes);
      },
      error: (erreur) => {
        this.enregistrementEnCours = false;
        this.erreur = erreur?.error?.message || 'L’enregistrement du lot a échoué.';
      },
    }));
  }

  precedent(): void {
    this.etape = Math.max(1, this.etape - 1);
  }

  voirObjets(): void {
    this.annule.emit();
  }

  documenterAutres(): void {
    this.reussite = false;
    this.sauvegardes = [];
    this.analyse = null;
    this.selectionnes.clear();
    this.etape = 1;
  }

  private chargerSchemas(): void {
    this.abonnement.add(this.dico.schemas().subscribe({
      next: (schemas) => (this.schemas = schemas || []),
      error: () => (this.schemas = []),
    }));
  }

  private chargerStatutIa(): void {
    this.abonnement.add(this.dico.statutIa().subscribe({
      next: (statut) => (this.statutIa = statut),
      error: () => (this.statutIa = null),
    }));
  }
}
