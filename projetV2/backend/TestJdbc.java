import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.PreparedStatement;
import java.sql.ResultSet;

public class TestJdbc {
  public static void main(String[] args) throws Exception {
    String url = requireEnv("DB_URL");
    String user = requireEnv("DB_USERNAME");
    String password = requireEnv("DB_PASSWORD");

    try (Connection connection = DriverManager.getConnection(url, user, password);
         PreparedStatement statement = connection.prepareStatement("SELECT 1 FROM DUAL");
         ResultSet results = statement.executeQuery()) {
      while (results.next()) {
        System.out.println(results.getInt(1));
      }
    }
  }

  private static String requireEnv(String name) {
    String value = System.getenv(name);
    if (value == null || value.isBlank()) {
      throw new IllegalStateException("Set the " + name + " environment variable before running this utility.");
    }
    return value;
  }
}
