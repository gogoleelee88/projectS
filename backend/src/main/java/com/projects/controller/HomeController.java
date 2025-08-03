package com.projects.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.ResponseBody;

@Controller
public class HomeController {
    
    @GetMapping("/api-status")
    @ResponseBody
    public String home() {
        return """
            <h1>🎉 ProjectS API Server</h1>
            <p>서버가 성공적으로 실행되고 있습니다!</p>
            
            <h2>📋 API 엔드포인트</h2>
            <ul>
                <li><a href="/api/tasks/test">📝 Tasks Test</a></li>
                <li><a href="/api/projects/test">📂 Projects Test</a></li>
                <li><a href="/api/meetings/test">🤝 Meetings Test</a></li>
                <li><a href="/api/auth/test">🔐 Auth Test</a></li>
            </ul>
            
            <h2>🗄️ 데이터베이스</h2>
            <ul>
                <li><a href="/h2-console">H2 Database Console</a></li>
            </ul>
            
            <hr>
            <p><small>Spring Boot + H2 Database + JPA</small></p>
            """;
    }
    
    @GetMapping("/api-info")
    @ResponseBody
    public String apiInfo() {
        return """
            {
                "name": "ProjectS API",
                "version": "1.0.0",
                "status": "running",
                "endpoints": {
                    "tasks": "/tasks",
                    "projects": "/projects", 
                    "meetings": "/meetings",
                    "auth": "/auth"
                },
                "database": "H2 In-Memory",
                "security": "Spring Security (Basic Auth)"
            }
            """;
    }
}