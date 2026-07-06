import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import io.jsonwebtoken.security.Keys;
import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;

public class JwtTest {
    public static void main(String[] args) {
        String token = args[0];
        String jwtSecret = getJwtSecret();
        if (jwtSecret == null || jwtSecret.isEmpty()) {
            System.err.println("Error: SUPABASE_JWT_SECRET is missing! Please set it in your environment or in a .env file (e.g. backend/.env).");
            System.exit(1);
        }
        
        try {
            System.out.println("Trying UTF-8 Bytes...");
            SecretKey key1 = Keys.hmacShaKeyFor(jwtSecret.getBytes(StandardCharsets.UTF_8));
            Claims c1 = Jwts.parser().verifyWith(key1).build().parseSignedClaims(token).getPayload();
            System.out.println("UTF-8 works! Subject: " + c1.getSubject());
        } catch (Exception e) {
            System.out.println("UTF-8 failed: " + e.getMessage());
        }

        try {
            System.out.println("Trying Base64 Decoding...");
            SecretKey key2 = Keys.hmacShaKeyFor(Decoders.BASE64.decode(jwtSecret));
            Claims c2 = Jwts.parser().verifyWith(key2).build().parseSignedClaims(token).getPayload();
            System.out.println("Base64 works! Subject: " + c2.getSubject());
        } catch (Exception e) {
            System.out.println("Base64 failed: " + e.getMessage());
        }
    }

    private static String getJwtSecret() {
        String secret = System.getenv("SUPABASE_JWT_SECRET");
        if (secret != null && !secret.isEmpty()) {
            return secret;
        }

        String[] paths = {".env", "backend/.env"};
        for (String path : paths) {
            java.io.File file = new java.io.File(path);
            if (file.exists()) {
                try (java.io.BufferedReader reader = new java.io.BufferedReader(new java.io.FileReader(file))) {
                    String line;
                    while ((line = reader.readLine()) != null) {
                        line = line.trim();
                        if (!line.isEmpty() && !line.startsWith("#") && line.contains("=")) {
                            String[] parts = line.split("=", 2);
                            if ("SUPABASE_JWT_SECRET".equals(parts[0].trim())) {
                                return parts[1].trim();
                            }
                        }
                    }
                } catch (Exception ignored) {
                }
            }
        }
        return null;
    }
}
