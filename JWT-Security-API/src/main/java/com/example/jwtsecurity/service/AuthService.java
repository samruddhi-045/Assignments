package com.example.jwtsecurity.service;

import com.example.jwtsecurity.config.SecurityConfig;
import com.example.jwtsecurity.entity.User;
import com.example.jwtsecurity.repository.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Locale;

@Service
public class AuthService {
    public static final long TOKEN_LIFETIME_SECONDS = 900;
    private static final int BCRYPT_PASSWORD_LIMIT = 72;

    private final UserRepository users;
    private final BCryptPasswordEncoder passwordEncoder;
    private final JwtEncoder jwtEncoder;
    private final String dummyPasswordHash;

    public AuthService(UserRepository users, BCryptPasswordEncoder passwordEncoder, JwtEncoder jwtEncoder) {
        this.users = users;
        this.passwordEncoder = passwordEncoder;
        this.jwtEncoder = jwtEncoder;
        this.dummyPasswordHash = passwordEncoder.encode("unused-login-check");
    }

    public User register(String username, String email, String password) {
        if (password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_PASSWORD_LIMIT) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Password must be at most 72 UTF-8 bytes");
        }
        User user = new User(username.toLowerCase(Locale.ROOT), email.toLowerCase(Locale.ROOT),
                passwordEncoder.encode(password));
        try {
            return users.save(user);
        } catch (DataIntegrityViolationException exception) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Username or email is already registered");
        }
    }

    public String login(String username, String password) {
        User user = users.findByUsername(username.toLowerCase(Locale.ROOT)).orElse(null);
        String hash = user == null ? dummyPasswordHash : user.getPassword();
        if (password.getBytes(StandardCharsets.UTF_8).length > BCRYPT_PASSWORD_LIMIT
                || !passwordEncoder.matches(password, hash) || user == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid username or password");
        }

        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(SecurityConfig.JWT_ISSUER)
                .subject(user.getUsername())
                .issuedAt(now)
                .expiresAt(now.plusSeconds(TOKEN_LIFETIME_SECONDS))
                .claim("roles", List.of(user.getRole().name()))
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return jwtEncoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }
}
