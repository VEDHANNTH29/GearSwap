package com.gearswap.service;

import com.gearswap.exception.BadRequestException;
import com.gearswap.exception.UnauthorizedException;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.Collections;

@Slf4j
@Service
public class GoogleTokenVerifierService {

    public record GoogleProfile(String email, String name) {}

    private final String googleClientId;

    public GoogleTokenVerifierService(@Value("${google.client.id:}") String googleClientId) {
        this.googleClientId = googleClientId != null ? googleClientId.trim() : "";
    }

    public GoogleProfile verify(String idTokenString) {
        if (idTokenString == null || idTokenString.isBlank()) {
            throw new BadRequestException("Google credential token is required.");
        }
        if (googleClientId.isEmpty()) {
            throw new BadRequestException("Google Sign-In is not configured on the server.");
        }

        try {
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(
                new NetHttpTransport(),
                GsonFactory.getDefaultInstance()
            )
                .setAudience(Collections.singletonList(googleClientId))
                .build();

            GoogleIdToken idToken = verifier.verify(idTokenString.trim());
            if (idToken == null) {
                throw new UnauthorizedException("Invalid or expired Google credential.");
            }

            GoogleIdToken.Payload payload = idToken.getPayload();
            String email = payload.getEmail();
            Boolean emailVerified = payload.getEmailVerified();

            if (email == null || email.isBlank() || !Boolean.TRUE.equals(emailVerified)) {
                throw new UnauthorizedException("Google account email is missing or not verified.");
            }

            String name = (String) payload.get("name");
            if (name == null || name.isBlank()) {
                name = email.substring(0, email.indexOf('@'));
            }

            return new GoogleProfile(email.trim().toLowerCase(), name.trim());
        } catch (UnauthorizedException | BadRequestException ex) {
            throw ex;
        } catch (Exception ex) {
            log.warn("Google ID token verification failed: {}", ex.getMessage());
            throw new UnauthorizedException("Could not verify Google account. Please try again.");
        }
    }
}
