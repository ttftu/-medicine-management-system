package com.drug.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.drug.common.exception.BusinessException;
import com.drug.common.util.JwtUtil;
import com.drug.common.util.PasswordUtil;
import com.drug.system.dto.LoginDTO;
import com.drug.system.dto.LoginResultVO;
import com.drug.system.dto.UserInfoVO;
import com.drug.system.entity.SysMenu;
import com.drug.system.entity.SysUser;
import com.drug.system.mapper.SysMenuMapper;
import com.drug.system.mapper.SysUserMapper;
import com.drug.system.service.AuthService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final SysUserMapper sysUserMapper;
    private final SysMenuMapper sysMenuMapper;

    @Override
    public LoginResultVO login(LoginDTO dto) {
        // 查用户
        SysUser user = sysUserMapper.selectOne(
                new LambdaQueryWrapper<SysUser>()
                        .eq(SysUser::getUsername, dto.getUsername())
        );
        if (user == null) {
            throw new BusinessException("用户名或密码错误");
        }
        // 校验状态
        if (user.getStatus() == 0) {
            throw new BusinessException("账号已被禁用，请联系管理员");
        }
        // 校验密码
        if (!PasswordUtil.matches(dto.getPassword(), user.getPassword())) {
            throw new BusinessException("用户名或密码错误");
        }
        // 签发 Token
        String token = JwtUtil.generateToken(user.getId(), user.getUsername());

        return LoginResultVO.builder()
                .token(token)
                .username(user.getUsername())
                .realName(user.getRealName())
                .build();
    }

    @Override
    public UserInfoVO getUserInfo(Long userId) {
        SysUser user = sysUserMapper.selectById(userId);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }
        List<SysMenu> menus = sysMenuMapper.selectMenusByUserId(userId);

        return UserInfoVO.builder()
                .userId(user.getId())
                .username(user.getUsername())
                .realName(user.getRealName())
                .phone(user.getPhone())
                .avatar(user.getAvatar())
                .menus(menus)
                .build();
    }
}
