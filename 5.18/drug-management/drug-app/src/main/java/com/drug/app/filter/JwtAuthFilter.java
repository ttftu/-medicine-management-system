package com.drug.app.filter;

import com.drug.app.context.UserContext;
import com.drug.common.util.JwtUtil;
import jakarta.servlet.*;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.io.IOException;

@Component
@Order(1)
public class JwtAuthFilter implements Filter {

    // 放行路径
    private static final String[] EXCLUDE_PATHS = {"/auth/login", "/doc.html", "/swagger", "/v3/api-docs", "/webjars"};

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {

        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse resp = (HttpServletResponse) response;

        String path = req.getRequestURI();

        // 放行 OPTIONS 预检请求（CORS）
        if ("OPTIONS".equalsIgnoreCase(req.getMethod())) {
            chain.doFilter(request, response);
            return;
        }

        // 放行不需要认证的路径
        for (String exclude : EXCLUDE_PATHS) {
            if (path.startsWith(exclude)) {
                chain.doFilter(request, response);
                return;
            }
        }

        // 提取并校验 Token
        String authHeader = req.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            resp.setStatus(401);
            resp.setContentType("application/json;charset=UTF-8");
            resp.getWriter().write("{\"code\":401,\"msg\":\"未登录或 Token 已过期\"}");
            return;
        }

        String token = authHeader.substring(7);
        if (!JwtUtil.validateToken(token)) {
            resp.setStatus(401);
            resp.setContentType("application/json;charset=UTF-8");
            resp.getWriter().write("{\"code\":401,\"msg\":\"Token 无效或已过期\"}");
            return;
        }

        // 存入上下文
        UserContext.setUserId(JwtUtil.getUserId(token));
        try {
            chain.doFilter(request, response);
        } finally {
            UserContext.clear();
        }
    }
}
