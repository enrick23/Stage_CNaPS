package mg.cnaps.modele.dictionnaire;

import mg.cnaps.modele.dictionnaire.DictionnaireDTO.ControleRattachement;
import mg.cnaps.modele.dictionnaire.DictionnaireDTO.Objet;
import mg.cnaps.modele.dictionnaire.ResolutionApplication.Reference;

import org.junit.jupiter.api.Test;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowCallbackHandler;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.mockingDetails;
import static org.mockito.Mockito.when;

class ControleRattachementServiceTest {

    @Test
    void catalogueOracleIllisibleRetourneDesObjetsNonVerifiesSansLesCompterAbsents() {
        DictionnaireRepository repository = mock(DictionnaireRepository.class);
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        preparerRepository(repository, Collections.singletonList(objet("T1")));
        doThrow(new DataAccessResourceFailureException("Oracle indisponible"))
                .when(jdbc).query(anyString(), any(RowCallbackHandler.class), any(), any());

        ControleRattachement resultat = new ControleRattachementService(repository, jdbc)
                .controler("APP_TEST", "REF_TEST");

        assertFalse(resultat.oracleDisponible);
        assertEquals(1, resultat.resume.nonVerifies);
        assertEquals(0, resultat.resume.absents);
        assertEquals("NON_VERIFIE", resultat.objets.get(0).resultat);
    }

    @Test
    void dixObjetsOracleSontLusEnLotsEtNonParUneRequeteParObjet() {
        DictionnaireRepository repository = mock(DictionnaireRepository.class);
        JdbcTemplate jdbc = mock(JdbcTemplate.class);
        List<Objet> objets = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            objets.add(objet("T" + i));
        }
        preparerRepository(repository, objets);

        ControleRattachement resultat = new ControleRattachementService(repository, jdbc)
                .controler("APP_TEST", "REF_TEST");

        assertEquals(10, resultat.objets.size());
        long requetesJdbc = mockingDetails(jdbc).getInvocations().stream()
                .filter(invocation -> invocation.getMethod().getName().equals("query"))
                .count();
        assertEquals(2L, requetesJdbc);
        assertTrue(mockingDetails(jdbc).getInvocations().stream()
                .filter(invocation -> invocation.getMethod().getName().equals("query"))
                .anyMatch(invocation -> invocation.getArgument(0, String.class).contains("FROM ALL_TAB_COLUMNS")
                        && invocation.getArgument(0, String.class).contains("table_name = ?")));
    }

    private static void preparerRepository(DictionnaireRepository repository, List<Objet> objets) {
        Reference reference = ResolutionApplication.validerCodeRef(
                "REF_TEST", Collections.singletonMap("REF_TEST", "Application test"));
        when(repository.validerCibleRattachement("APP_TEST", "REF_TEST")).thenReturn(reference);
        when(repository.objetsParAppId("APP_TEST")).thenReturn(objets);
        when(repository.colonnesDocumenteesParAppId("APP_TEST")).thenReturn(Collections.emptyList());
    }

    private static Objet objet(String nom) {
        return new Objet("TEST_SCHEMA", nom, "TABLE", null, 0);
    }
}
