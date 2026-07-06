package com.jobtracker.config;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.io.Decoders;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.math.BigInteger;
import java.security.AlgorithmParameters;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPublicKeySpec;
import java.util.Collections;

@Component
public class JwtAuthFilter extends OncePerRequestFilter {

    private PublicKey publicKey;

    public JwtAuthFilter() {
        try {
            // Base64URL encoded coordinates provided by Supabase for ES256
            String xBase64URL = "9KYDUUOEGxzvEJ6V4mZnmauNTAMRvmhe7QSUIKWARrU";
            String yBase64URL = "gMUX8IdNkuDhqwwiu7G0xV7lpvV7q3GHaBMBlbkTEIc";

            // Decode Base64URL using jjwt's Decoders
            byte[] xBytes = Decoders.BASE64URL.decode(xBase64URL);
            byte[] yBytes = Decoders.BASE64URL.decode(yBase64URL);

            // Create BigIntegers from the decoded bytes (1 indicates positive sign)
            BigInteger x = new BigInteger(1, xBytes);
            BigInteger y = new BigInteger(1, yBytes);
            ECPoint ecPoint = new ECPoint(x, y);

            // Retrieve P-256 (secp256r1) EC parameters
            AlgorithmParameters parameters = AlgorithmParameters.getInstance("EC");
            parameters.init(new ECGenParameterSpec("secp256r1"));
            ECParameterSpec ecParameterSpec = parameters.getParameterSpec(ECParameterSpec.class);

            // Reconstruct the Public Key
            ECPublicKeySpec pubKeySpec = new ECPublicKeySpec(ecPoint, ecParameterSpec);
            KeyFactory keyFactory = KeyFactory.getInstance("EC");
            this.publicKey = keyFactory.generatePublic(pubKeySpec);
        } catch (Exception e) {
            throw new RuntimeException("Failed to initialize EC Public Key", e);
        }
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
            throws ServletException, IOException {

        // Exclude Preflight (OPTIONS) requests from authentication
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        final String authHeader = request.getHeader("Authorization");

        // Proceed without auth if no Bearer token is found
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            filterChain.doFilter(request, response);
            return;
        }

        try {
            final String jwt = authHeader.substring(7);

            // Verify with the reconstructed EC Public Key
            Claims claims = Jwts.parser()
                    .verifyWith(this.publicKey)
                    .build()
                    .parseSignedClaims(jwt)
                    .getPayload();

            // Supabase stores the User's UUID in the "sub" (subject) claim
            String userId = claims.getSubject();

            if (userId != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                // Create an Authentication object containing only the userId as principal
                UsernamePasswordAuthenticationToken authToken = new UsernamePasswordAuthenticationToken(
                        userId, null, Collections.emptyList());

                authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                // Set the Authentication in Spring Security context for this request
                SecurityContextHolder.getContext().setAuthentication(authToken);
            }

        } catch (Exception e) {
            System.err.println("JWT Validation failed: " + e.getMessage());
        }

        filterChain.doFilter(request, response);
    }
}
