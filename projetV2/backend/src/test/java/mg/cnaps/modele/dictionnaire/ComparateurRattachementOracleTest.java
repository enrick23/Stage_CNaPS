package mg.cnaps.modele.dictionnaire;

import mg.cnaps.modele.dictionnaire.DictionnaireDTO.ColonneDocumentee;
import mg.cnaps.modele.dictionnaire.DictionnaireDTO.Objet;
import mg.cnaps.modele.dictionnaire.DictionnaireDTO.ObjetControleRattachement;

import org.junit.jupiter.api.Test;

import java.util.Collections;

import static org.junit.jupiter.api.Assertions.assertEquals;

class ComparateurRattachementOracleTest {

    @Test
    void objetAvecColonnesIdentiquesEstConformeYComprisUneVue() {
        ObjetControleRattachement resultat = comparer(
                "VIEW",
                Collections.singletonList(colonne("ID", "NUMBER", "PK, Not null")),
                Collections.singletonList(oracle("ID", "NUMBER", "N")),
                true);
        assertEquals("CONFORME", resultat.resultat);
    }

    @Test
    void objetNonVisibleEstSignaleAbsent() {
        Objet objet = objet("TABLE");
        ObjetControleRattachement resultat = ComparateurRattachementOracle.comparer(
                objet, true, Collections.<String>emptySet(),
                Collections.<ColonneDocumentee>emptyList(),
                Collections.<ComparateurRattachementOracle.ColonneOracle>emptyList());
        assertEquals("ABSENT", resultat.resultat);
    }

    @Test
    void colonneDocumenteeManquanteDansOracleEstUnEcart() {
        assertEquals("ECART", comparer(
                "TABLE",
                Collections.singletonList(colonne("ID", "NUMBER", "")),
                Collections.<ComparateurRattachementOracle.ColonneOracle>emptyList(),
                true).resultat);
    }

    @Test
    void colonneOracleNonDocumenteeEstUnEcart() {
        assertEquals("ECART", comparer(
                "TABLE",
                Collections.<ColonneDocumentee>emptyList(),
                Collections.singletonList(oracle("ID", "NUMBER", "Y")),
                true).resultat);
    }

    @Test
    void typeDifferentEstUnEcart() {
        assertEquals("ECART", comparer(
                "TABLE",
                Collections.singletonList(colonne("ID", "VARCHAR2", "")),
                Collections.singletonList(oracle("ID", "NUMBER", "Y")),
                true).resultat);
    }

    @Test
    void nullabiliteDifferentEstUnEcart() {
        ObjetControleRattachement resultat = comparer(
                "TABLE",
                Collections.singletonList(colonne("ID", "NUMBER", "Not null")),
                Collections.singletonList(oracle("ID", "NUMBER", "Y")),
                true);
        assertEquals("ECART", resultat.resultat);
        assertEquals(1, resultat.nombreColonnesEnEcart);
    }

    @Test
    void catalogueOracleIndisponibleNeSignalePasLesObjetsAbsents() {
        ObjetControleRattachement resultat = comparer(
                "TABLE",
                Collections.<ColonneDocumentee>emptyList(),
                Collections.<ComparateurRattachementOracle.ColonneOracle>emptyList(),
                false);
        assertEquals("NON_VERIFIE", resultat.resultat);
    }

    private static ObjetControleRattachement comparer(
            String typeObjet,
            java.util.List<ColonneDocumentee> documentees,
            java.util.List<ComparateurRattachementOracle.ColonneOracle> oracle,
            boolean oracleDisponible) {
        Objet objet = objet(typeObjet);
        return ComparateurRattachementOracle.comparer(
                objet,
                oracleDisponible,
                Collections.singleton(ComparateurRattachementOracle.cle(objet.schema, objet.nom)),
                documentees,
                oracle);
    }

    private static Objet objet(String type) {
        return new Objet("DRH", "AGENT", type, null, 0);
    }

    private static ColonneDocumentee colonne(String nom, String type, String contrainte) {
        ColonneDocumentee colonne = new ColonneDocumentee();
        colonne.schema = "DRH";
        colonne.objet = "AGENT";
        colonne.nom = nom;
        colonne.typeBase = type;
        colonne.contrainte = contrainte;
        return colonne;
    }

    private static ComparateurRattachementOracle.ColonneOracle oracle(String nom, String type, String nullable) {
        return new ComparateurRattachementOracle.ColonneOracle(nom, type, nullable);
    }
}
