package mg.cnaps.modele.dictionnaire;

import mg.cnaps.modele.dictionnaire.DictionnaireDTO.ColonneDocumentee;
import mg.cnaps.modele.dictionnaire.DictionnaireDTO.ControleRattachement;
import mg.cnaps.modele.dictionnaire.DictionnaireDTO.Objet;
import mg.cnaps.modele.dictionnaire.DictionnaireDTO.ObjetControleRattachement;
import mg.cnaps.modele.dictionnaire.DictionnaireDTO.ResumeControleRattachement;
import mg.cnaps.modele.dictionnaire.ResolutionApplication.Reference;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** Contrôle Oracle en lecture seule, avec requêtes groupées et comparateur indépendant de la base. */
@Service
public class ControleRattachementService {

    private static final Logger LOG = LoggerFactory.getLogger(ControleRattachementService.class);
    private static final int TAILLE_LOT = 400;
    private static final String LIMITE_VISIBILITE =
            "ALL_OBJECTS et ALL_TAB_COLUMNS ne montrent que les objets visibles par DEV_DEPL. "
          + "Un objet invisible est donc signalé ABSENT ou NON_VERIFIE selon la disponibilité du catalogue.";

    private final DictionnaireRepository repository;
    private final JdbcTemplate jdbc;

    public ControleRattachementService(DictionnaireRepository repository, JdbcTemplate jdbc) {
        this.repository = repository;
        this.jdbc = jdbc;
    }

    public ControleRattachement controler(String appId, String codeRef) {
        long debutControle = System.nanoTime();
        Reference reference = repository.validerCibleRattachement(appId, codeRef);
        List<Objet> objets = repository.objetsParAppId(appId);
        List<ColonneDocumentee> documentees = repository.colonnesDocumenteesParAppId(appId);
        Map<String, List<ColonneDocumentee>> colonnesDocumentees = new HashMap<>();
        for (ColonneDocumentee colonne : documentees) {
            colonnesDocumentees.computeIfAbsent(
                    ComparateurRattachementOracle.cle(colonne.schema, colonne.objet),
                    cle -> new ArrayList<>()).add(colonne);
        }

        ControleRattachement resultat = new ControleRattachement();
        resultat.codeRef = reference.code;
        resultat.libelle = ResolutionApplication.libelleParDefaut(null, reference);
        resultat.limiteVisibilite = LIMITE_VISIBILITE;

        Set<String> objetsOracle = new HashSet<>();
        Map<String, List<ComparateurRattachementOracle.ColonneOracle>> colonnesOracle = new HashMap<>();
        boolean oracleDisponible;
        try {
            lireMetadonneesOracle(objets, objetsOracle, colonnesOracle);
            oracleDisponible = true;
        } catch (DataAccessException e) {
            LOG.warn("Contrôle Oracle du rattachement indisponible ; les objets restent NON_VERIFIE.");
            oracleDisponible = false;
        }

        resultat.oracleDisponible = oracleDisponible;
        ResumeControleRattachement resume = new ResumeControleRattachement();
        for (Objet objet : objets) {
            String cle = ComparateurRattachementOracle.cle(objet.schema, objet.nom);
            ObjetControleRattachement controle = ComparateurRattachementOracle.comparer(
                    objet,
                    oracleDisponible,
                    objetsOracle,
                    colonnesDocumentees.getOrDefault(cle, Collections.<ColonneDocumentee>emptyList()),
                    colonnesOracle.getOrDefault(cle, Collections.<ComparateurRattachementOracle.ColonneOracle>emptyList()));
            resultat.objets.add(controle);
            compter(resume, controle.resultat);
        }
        resultat.resume = resume;
        LOG.info("Contrôle Oracle du rattachement terminé en {} ms pour {} objet(s).",
                (System.nanoTime() - debutControle) / 1_000_000L, objets.size());
        return resultat;
    }

    private void lireMetadonneesOracle(
            List<Objet> objets,
            Set<String> objetsOracle,
            Map<String, List<ComparateurRattachementOracle.ColonneOracle>> colonnesOracle) {
        for (int debut = 0; debut < objets.size(); debut += TAILLE_LOT) {
            List<Objet> lot = objets.subList(debut, Math.min(debut + TAILLE_LOT, objets.size()));
            String filtreObjets = filtreObjets(lot, "object_name");
            String filtreColonnes = filtreObjets(lot, "table_name");
            Object[] parametres = parametresObjets(lot);

            jdbc.query(
                    "SELECT owner, object_name FROM ALL_OBJECTS WHERE object_type IN ('TABLE','VIEW') AND (" + filtreObjets + ")",
                    (RowCallbackHandler) rs -> {
                        objetsOracle.add(ComparateurRattachementOracle.cle(rs.getString(1), rs.getString(2)));
                    },
                    parametres);

            jdbc.query(
                    "SELECT owner, table_name, column_name, data_type, nullable "
                  + "FROM ALL_TAB_COLUMNS WHERE " + filtreColonnes + " ORDER BY owner, table_name, column_id",
                    (RowCallbackHandler) rs -> {
                        String schema = rs.getString(1);
                        String objet = rs.getString(2);
                        String cle = ComparateurRattachementOracle.cle(schema, objet);
                        colonnesOracle.computeIfAbsent(cle, k -> new ArrayList<>()).add(
                                new ComparateurRattachementOracle.ColonneOracle(
                                        rs.getString(3), rs.getString(4), rs.getString(5)));
                    },
                    parametres);
        }
    }

    private static String filtreObjets(List<Objet> objets, String colonneNomObjet) {
        List<String> conditions = new ArrayList<>();
        for (int i = 0; i < objets.size(); i++) {
            conditions.add("(owner = ? AND " + colonneNomObjet + " = ?)");
        }
        return String.join(" OR ", conditions);
    }

    private static Object[] parametresObjets(List<Objet> objets) {
        List<Object> valeurs = new ArrayList<>(objets.size() * 2);
        for (Objet objet : objets) {
            valeurs.add(objet.schema);
            valeurs.add(objet.nom);
        }
        return valeurs.toArray();
    }

    private static void compter(ResumeControleRattachement resume, String resultat) {
        switch (resultat) {
            case "CONFORME":
                resume.conformes++;
                break;
            case "ECART":
                resume.ecarts++;
                break;
            case "ABSENT":
                resume.absents++;
                break;
            case "NON_VERIFIE":
                resume.nonVerifies++;
                break;
            default:
                throw new IllegalStateException("Résultat de contrôle inattendu : " + resultat);
        }
    }
}
