/**
 * Modèles du catalogue unique des applications et de leurs objets (T3).
 * Alignés sur les DTO backend de DictionnaireDTO.java (T4).
 */

/**
 * Statut d'une application dans le catalogue unique :
 * - EXISTANTE_NON_DOCUMENTEE : présente dans le référentiel officiel CNaPS, mais aucun objet dans IAM.DICO_DATA_TABLE
 * - EXISTANTE_DOCUMENTEE     : présente dans le référentiel officiel CNaPS et au moins un objet dans IAM.DICO_DATA_TABLE
 * - EN_CONCEPTION            : absente du référentiel officiel, mais déjà documentée dans IAM.DICO_DATA_TABLE
 */
export type StatutApplication =
  | 'EXISTANTE_NON_DOCUMENTEE'
  | 'EXISTANTE_DOCUMENTEE'
  | 'EN_CONCEPTION';

/**
 * Statut individuel d'un objet documenté :
 * - CREE     : la table ou la vue existe réellement dans Oracle (ALL_OBJECTS / ALL_TABLES / ALL_VIEWS)
 * - NON_CREE : l'objet est documenté dans IAM.DICO_DATA_TABLE mais n'existe pas encore dans Oracle
 */
export type StatutObjet = 'CREE' | 'NON_CREE';

/** Résumé d'une application affiché dans le catalogue unique. */
export interface ApplicationCatalogue {
  code: string;
  libelle: string;
  statut: StatutApplication;
  schemas: string[];
  nbObjets: number;
  nbObjetsCrees: number;
}

/**
 * Réponse complète de GET /api/dictionnaire/catalogue/applications :
 * - referentielDisponible = false : le référentiel officiel est illisible, les statuts ne sont pas fiables ;
 * - catalogueOracleDisponible = false : ALL_OBJECTS est illisible, la couverture (créés / documentés) n'est pas fiable.
 */
export interface ReponseCatalogue {
  referentielDisponible: boolean;
  catalogueOracleDisponible: boolean;
  applications: ApplicationCatalogue[];
}

/** Objet (table ou vue) rattaché à une application dans la fiche application. */
export interface ObjetCatalogue {
  schema: string;
  nom: string;
  type: 'TABLE' | 'VIEW';
  statut: StatutObjet;
  description: string;
}

export type ResultatControleRattachement = 'CONFORME' | 'ECART' | 'ABSENT' | 'NON_VERIFIE';

export interface ObjetControleRattachement {
  schema: string;
  nom: string;
  type: 'TABLE' | 'VIEW';
  resultat: ResultatControleRattachement;
  differences: string[];
  nombreColonnesEnEcart: number;
}

export interface ResumeControleRattachement {
  conformes: number;
  ecarts: number;
  absents: number;
  nonVerifies: number;
}

export interface ControleRattachement {
  codeRef: string;
  libelle: string;
  objets: ObjetControleRattachement[];
  resume: ResumeControleRattachement;
  oracleDisponible: boolean;
  limiteVisibilite: string;
}

/** Libellé affiché d'un statut d'application (les codes techniques restent côté code). */
export function libelleStatutApplication(statut: StatutApplication): string {
  switch (statut) {
    case 'EXISTANTE_DOCUMENTEE':
      return 'Documentée';
    case 'EN_CONCEPTION':
      return 'En conception';
    default:
      return 'À documenter';
  }
}

/** Segments d'URL réservés sous /dictionnaire : un code d'application identique serait masqué par la route correspondante. */
export const SEGMENTS_RESERVES: string[] = ['nouvelle', 'ancien', 'catalogue', 'documenter', 'export'];
