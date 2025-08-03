package com.projects.service;

import com.projects.dto.auth.*;
import com.projects.entity.User;
import com.projects.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthService {
    
    private final UserRepository userRepository;
    
    public JwtResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("User not found"));
        
        return JwtResponse.builder()
                .token("dummy-jwt-token")
                .id(user.getId())
                .email(user.getEmail())
                .name(user.getFullName())
                .build();
    }
    
    public JwtResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already exists");
        }
        
        User user = User.builder()
                .email(request.getEmail())
                .password(request.getPassword())
                .fullName(request.getName())
                .username(request.getEmail()) // 임시로 이메일을 username으로 사용
                .build();
        
        User savedUser = userRepository.save(user);
        
        return JwtResponse.builder()
                .token("dummy-jwt-token")
                .id(savedUser.getId())
                .email(savedUser.getEmail())
                .name(savedUser.getFullName())
                .build();
    }
}