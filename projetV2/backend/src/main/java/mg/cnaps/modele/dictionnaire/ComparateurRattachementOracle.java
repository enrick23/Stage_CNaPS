package mg.cnaps.modele.dictionnaire;

import mg.cnaps.modele.dictionnaire.DictionnaireDTO.ColonneDocumentee;
import mg.cnaps.modele.dictionnaire.DictionnaireDTO.Objet;
import mg.cnaps.modele.dictionnaire.DictionnaireDTO.ObjetControleRattachement;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/** Comparaison pure entre la documentation et les métadonnées Oracle. */
public final class ComparateurRattachementOracle {

    private ComparateurRattachementOracle() { }

    public static ObjetControleRattachement comparer(
            Objet objet,
            boolean oracleDisponible,
            Set<String> objetsOracle,
            List<ColonneDocumentee> colonnesDocumentees,
            List<ColonneOracle> colonnesOracle) {
        ObjetControleRattachement resultat = new ObjetControleRattachement();
        resultat.schema = objet.schema;
        resultat.nom = objet.nom;
        resultat.type = objet.type;

        if (!oracleDisponible) {
            resultat.resultat = "NON_VERIFIE";
            return resultat;
        }

        String cleObjet = cle(objet.schema, objet.nom);
        if (!objetsOracle.contains(cleObjet)) {
            resultat.resultat = "ABSENT";
            return resultat;
        }

        Map<String, ColonneOracle> colonnesOracleParNom = new HashMap<>();
        for (ColonneOracle colonne : colonnesOracle) {
            colonnesOracleParNom.put(normaliser(colonne.nom), colonne);
        }
        Set<String> colonnesDocumenteesNoms = new HashSet<>();
        Set<String> colonnesEnEcart = new HashSet<>();

        for (ColonneDocumentee documentee : colonnesDocumentees) {
            String nom = normaliser(documentee.nom);
            colonnesDocumenteesNoms.add(nom);
            ColonneOracle oracle = colonnesOracleParNom.get(nom);
            if (oracle == null) {
                resultat.differences.add("Colonne « " + documentee.nom + " » documentée mais absente d’Oracle.");
                colonnesEnEcart.add(nom);
                continue;
            }
            if (!normaliser(documentee.typeBase).equals(normaliser(oracle.typeBase))) {
                resultat.differences.add("Type différent pour « " + documentee.nom + " » : documenté "
                        + documentee.typeBase + ", Oracle " + oracle.typeBase + ".");
                colonnesEnEcart.add(nom);
            }
            boolean documenteeNonNullable = contrainteNonNullable(documentee.contrainte);
            boolean oracleNullable = "Y".equalsIgnoreCase(oracle.nullable);
            if (documenteeNonNullable == oracleNullable) {
                resultat.differences.add("Nullabilité différente pour « " + documentee.nom
                        + " » : documentée " + (documenteeNonNullable ? "NOT NULL" : "NULL")
                        + ", Oracle " + (oracleNullable ? "NULLABLE" : "NOT NULL") + ".");
                colonnesEnEcart.add(nom);
            }
        }

        for (ColonneOracle oracle : colonnesOracle) {
            if (!colonnesDocumenteesNoms.contains(normaliser(oracle.nom))) {
                resultat.differences.add("Colonne « " + oracle.nom + " » présente dans Oracle mais non documentée.");
                colonnesEnEcart.add(normaliser(oracle.nom));
            }
        }
        resultat.nombreColonnesEnEcart = colonnesEnEcart.size();
        resultat.resultat = resultat.differences.isEmpty() ? "CONFORME" : "ECART";
        return resultat;
    }

    public static String cle(String schema, String objet) {
        return normaliser(schema) + "." + normaliser(objet);
    }

    private static boolean contrainteNonNullable(String contrainte) {
        String valeur = normaliser(contrainte);
        return valeur.contains("NOT NULL") || valeur.contains("PK") || valeur.contains("PRIMARY KEY");
    }

    private static String normaliser(String valeur) {
        return valeur == null ? "" : valeur.trim().toUpperCase(Locale.ROOT);
    }

    public static final class ColonneOracle {
        public final String nom;
        public final String typeBase;
        public final String nullable;

        public ColonneOracle(String nom, String typeBase, String nullable) {
            this.nom = nom;
            this.typeBase = typeBase;
            this.nullable = nullable;
        }
    }
}
