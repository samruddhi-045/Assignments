package com.example.jwtsecurity.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.security.Principal;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class AccessController {
    @GetMapping("/public")
    public Map<String, String> publicEndpoint() {
        return Map.of("message", "Public endpoint");
    }

    @GetMapping("/user")
    public Map<String, String> userEndpoint(Principal principal) {
        return Map.of("message", "Protected endpoint", "username", principal.getName());
    }

    @GetMapping("/admin")
    public Map<String, String> adminEndpoint(Principal principal) {
        return Map.of("message", "Admin endpoint", "username", principal.getName());
    }
}
