package com.drug.system.controller;

import com.drug.common.result.R;
import com.drug.system.dto.LoginDTO;
import com.drug.system.dto.LoginResultVO;
import com.drug.system.dto.UserInfoVO;
import com.drug.system.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public R<LoginResultVO> login(@RequestBody LoginDTO dto) {
        LoginResultVO result = authService.login(dto);
        return R.ok(result);
    }

    @GetMapping("/info")
    public R<UserInfoVO> info(@RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        Long userId = com.drug.common.util.JwtUtil.getUserId(token);
        UserInfoVO info = authService.getUserInfo(userId);
        return R.ok(info);
    }

    @PostMapping("/logout")
    public R<?> logout() {
        return R.ok("退出成功");
    }
}
