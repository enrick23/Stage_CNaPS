import { Component, EventEmitter, Input, OnChanges, OnDestroy, OnInit, Output, SimpleChanges } from '@angular/core';
import { Subscription } from 'rxjs';
import { ApplicationCatalogue } from '../../models/catalogue.model';
import { DicoDetailObjet, DicoFormulaireColonne, DicoFormulaireObjet, DictionnaireService } from '../../services/dictionnaire.service';

@Component({
  selector: 'app-formulaire-objet',
  templateUrl: './formulaire-objet.component.html',
  styleUrls: ['./formulaire-objet.component.scss'],
})
export class FormulaireObjetComponent implements OnChanges, OnDestroy {
  @Input() application: ApplicationCatalogue | null = null;
  @Input() objetInitial = '';
  @Input() modeEdition = false;
  @Input() objetPreRempli: DicoFormulaireObjet | null = null;
  @Output() enregistre = new EventEmitter<DicoDetailObjet>();
  @Output() annule = new EventEmitter<void>();

  etape = 2;
  schemas: string[] = [];
  chargementSchemas = true;
  chargementObjet = false;
  enregistrementEnCours = false;
  erreur: string | null = null;
  succes = false;
  detailEnregistre: DicoDetailObjet | null = null;

  readonly typesDisponibles = ['VARCHAR2', 'CHAR', 'NUMBER', 'DATE', 'TIMESTAMP', 'CLOB', 'BLOB'];
  readonly contraintesDisponibles = [
    'PK', 'FK', 'Not null', 'UK', 'PK, Not null', 'FK, Not null',
    'UK, Not null', 'PK, FK', '',
  ];
  readonly niveauxSensibilite = [
    { valeur: 1, libelle: '1 - Public' },
    { valeur: 2, libelle: '2 - Interne' },
    { valeur: 3, libelle: '3 - Confidentiel' },
    { valeur: 4, libelle: '4 - Secret / Données sensibles' },
  ];

  schemaMemorise = '';
  formulaire: DicoFormulaireObjet = this.nouveauFormulaire();
  private abonnement = new Subscription();

  constructor(private dico: DictionnaireService) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.objetPreRempli && this.objetPreRempli) {
      this.appliquerFormulaire(this.objetPreRempli);
      this.etape = 2;
    }
    if (changes.application) {
      this.chargerSchemas();
    }
    if (changes.objetInitial && this.objetInitial) {
      this.chargerObjet(this.objetInitial);
    } else if (changes.application && this.application) {
      this.initialiserContext();
    }
  }

  ngOnDestroy(): void {
    this.abonnement.unsubscribe();
  }

  get enConception(): boolean {
    return !!this.application && this.application.statut === 'EN_CONCEPTION';
  }

  allerA(etape: number): void {
    if (etape < 1 || etape > 4) return;
    this.etape = etape;
    this.erreur = null;
  }

  suivante(): void {
    if (this.etape === 2) {
      if (!this.formulaire.schema) {
        this.erreur = 'Sélectionnez un schéma.';
        return;
      }
      if (!this.formulaire.nomObjet.trim()) {
        this.erreur = 'Renseignez le nom de l’objet.';
        return;
      }
    } else if (this.etape === 3) {
      if (!this.formulaire.colonnes.some((colonne) => colonne.nom.trim())) {
        this.erreur = 'Renseignez au moins une colonne.';
        return;
      }
    }
    this.schemaMemorise = this.formulaire.schema;
    this.allerA(this.etape + 1);
  }

  ajouterColonne(): void {
    this.formulaire.colonnes = [...this.formulaire.colonnes, this.nouvelleColonne()];
  }

  supprimerColonne(index: number): void {
    if (this.formulaire.colonnes.length > 1) {
      this.formulaire.colonnes = this.formulaire.colonnes.filter((_, i) => i !== index);
    }
  }

  enregistrer(): void {
    if (this.enregistrementEnCours) return;
    const colonnes = this.formulaire.colonnes
      .filter((colonne) => colonne.nom.trim())
      .map((colonne) => ({ ...colonne, nom: colonne.nom.trim().toUpperCase() }));
    if (!colonnes.length) {
      this.erreur = 'Renseignez au moins une colonne.';
      return;
    }

    const payload: DicoFormulaireObjet = {
      appCode: this.enConception ? (this.application?.code || undefined) : undefined,
      appCodeRef: this.enConception ? undefined : (this.application?.code || undefined),
      appLibelle: this.application?.libelle,
      appDescription: this.formulaire.appDescription,
      schema: this.formulaire.schema.trim().toUpperCase(),
      nomObjet: this.formulaire.nomObjet.trim().toUpperCase(),
      typeObjet: this.formulaire.typeObjet,
      flagRef: this.formulaire.typeObjet === 'TABLE' && this.formulaire.flagRef,
      description: this.formulaire.description.trim(),
      sequences: this.formulaire.sequences.trim(),
      triggers: this.formulaire.triggers.trim(),
      viewScript: this.formulaire.typeObjet === 'VIEW' ? this.formulaire.viewScript.trim() : '',
      colonnes,
    };

    this.enregistrementEnCours = true;
    this.erreur = null;
    this.abonnement.add(this.dico.enregistrer(payload).subscribe({
      next: (detail) => {
        this.enregistrementEnCours = false;
        this.detailEnregistre = detail;
        this.succes = true;
        this.enregistre.emit(detail);
      },
      error: (erreur) => {
        this.enregistrementEnCours = false;
        this.erreur = erreur?.error?.message || 'L’enregistrement de l’objet a échoué.';
      },
    }));
  }

  documenterAutre(): void {
    this.succes = false;
    this.detailEnregistre = null;
    this.initialiserContext();
  }

  voirObjets(): void {
    this.annule.emit();
  }

  annuler(): void {
    this.annule.emit();
  }

  private chargerSchemas(): void {
    this.abonnement.add(this.dico.schemas().subscribe({
      next: (schemas) => {
        this.schemas = schemas || [];
        this.chargementSchemas = false;
        if (!this.formulaire.schema) {
          this.formulaire.schema = this.schemaMemorise
            || (this.application && this.application.schemas.length ? this.application.schemas[0] : this.schemas[0] || '');
        }
      },
      error: () => {
        this.chargementSchemas = false;
        this.erreur = 'Impossible de charger les schémas disponibles.';
      },
    }));
  }

  private chargerObjet(reference: string): void {
    const pieces = reference.trim().split('.');
    if (pieces.length !== 2) return;
    this.chargementObjet = true;
    this.abonnement.add(this.dico.detail(pieces[0], pieces[1]).subscribe({
      next: (detail) => {
        this.chargementObjet = false;
        this.appliquerDetail(detail);
        this.etape = 2;
      },
      error: () => {
        this.chargementObjet = false;
        this.erreur = 'Impossible de charger l’objet à modifier.';
      },
    }));
  }

  private appliquerDetail(detail: DicoDetailObjet): void {
    this.formulaire = {
      appCode: detail.objet.appCode || undefined,
      appCodeRef: detail.objet.appCodeRef || undefined,
      appLibelle: detail.objet.appLibelle || this.application?.libelle,
      appDescription: undefined,
      schema: detail.objet.schema,
      nomObjet: detail.objet.nom,
      typeObjet: detail.objet.type,
      flagRef: !!detail.objet.referentiel,
      description: detail.objet.description || '',
      sequences: detail.sequences.map((s) => s.nom).join(', '),
      triggers: detail.triggers.map((t) => {
        const nom = t.nom.includes('.') ? t.nom : `${detail.objet.schema}.${t.nom}`;
        return `${nom}${t.description ? ' : ' + t.description : ''}`;
      }).join('\n'),
      viewScript: detail.script || '',
      colonnes: detail.colonnes.length ? detail.colonnes.map((c) => ({
        nom: c.nom,
        typeBase: c.typeBase || 'VARCHAR2',
        taille: c.taille || '',
        contrainte: c.contrainte || '',
        niveauSensibilite: c.niveauSensibilite ?? 1,
        defaut: c.defaut || '',
        description: c.description || '',
        index: c.index ? c.index.join(', ') : '',
        observation: c.observation || '',
      })) : [this.nouvelleColonne()],
    };
  }

  private appliquerFormulaire(formulaire: DicoFormulaireObjet): void {
    this.formulaire = {
      ...formulaire,
      appCode: undefined,
      appCodeRef: this.application?.code,
      appLibelle: this.application?.libelle,
      schema: formulaire.schema || '',
      nomObjet: formulaire.nomObjet || '',
      typeObjet: formulaire.typeObjet === 'VIEW' ? 'VIEW' : 'TABLE',
      colonnes: formulaire.colonnes && formulaire.colonnes.length
        ? formulaire.colonnes.map((colonne) => ({ ...colonne }))
        : [this.nouvelleColonne()],
    };
  }

  private initialiserContext(): void {
    if (this.modeEdition && this.objetInitial) return;
    this.schemaMemorise = this.formulaire.schema || this.schemaMemorise;
    this.formulaire = this.nouveauFormulaire();
    this.formulaire.schema = this.schemaMemorise
      || (this.application && this.application.schemas.length ? this.application.schemas[0] : '');
    this.etape = 2;
  }

  private nouveauFormulaire(): DicoFormulaireObjet {
    return {
      appCode: undefined,
      appCodeRef: undefined,
      appLibelle: this.application?.libelle,
      appDescription: undefined,
      schema: '',
      nomObjet: '',
      typeObjet: 'TABLE',
      flagRef: false,
      description: '',
      sequences: '',
      triggers: '',
      viewScript: '',
      colonnes: [this.nouvelleColonne()],
    };
  }

  private nouvelleColonne(): DicoFormulaireColonne {
    return {
      nom: '', typeBase: 'VARCHAR2', taille: '50', contrainte: '',
      niveauSensibilite: 1, defaut: '', description: '', index: '', observation: '',
    };
  }
}
