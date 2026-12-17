package com.example.jwtsecurity.controller;

import com.example.jwtsecurity.entity.Role;
import com.example.jwtsecurity.entity.User;
import com.example.jwtsecurity.service.AuthService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final AuthService service;

    public AuthController(AuthService service) {
        this.service = service;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public RegisteredUser register(@Valid @RequestBody Registration request) {
        User user = service.register(request.username(), request.email(), request.password());
        return new RegisteredUser(user.getId(), user.getUsername(), user.getEmail(), user.getRole());
    }

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody Login request) {
        String token = service.login(request.username(), request.password());
        return new LoginResponse(token, "Bearer", AuthService.TOKEN_LIFETIME_SECONDS);
    }

    public record Registration(
            @NotBlank @Pattern(regexp = "[A-Za-z0-9._-]{3,50}") String username,
            @NotBlank @Email @Size(max = 254) String email,
            @NotBlank @Size(min = 8, max = 72) String password) {
    }

    public record Login(@NotBlank @Size(max = 50) String username,
                        @NotBlank @Size(max = 72) String password) {
    }

    public record RegisteredUser(Long id, String username, String email, Role role) {
    }

    public record LoginResponse(String accessToken, String tokenType, long expiresIn) {
    }
}
