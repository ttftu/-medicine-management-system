package com.drug.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.drug.common.exception.BusinessException;
import com.drug.common.util.PasswordUtil;
import com.drug.system.dto.system.ResetPwdDTO;
import com.drug.system.dto.system.UserPageDTO;
import com.drug.system.dto.system.UserSaveDTO;
import com.drug.system.dto.system.UserVO;
import com.drug.system.entity.SysRole;
import com.drug.system.entity.SysUser;
import com.drug.system.mapper.SysRoleMapper;
import com.drug.system.mapper.SysUserMapper;
import com.drug.system.service.SysUserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SysUserServiceImpl implements SysUserService {

    private final SysUserMapper sysUserMapper;
    private final SysRoleMapper sysRoleMapper;

    @Override
    public IPage<UserVO> page(UserPageDTO dto) {
        LambdaQueryWrapper<SysUser> wrapper = new LambdaQueryWrapper<>();
        if (StringUtils.hasText(dto.getKeyword())) {
            wrapper.and(w -> w
                    .like(SysUser::getUsername, dto.getKeyword())
                    .or()
                    .like(SysUser::getRealName, dto.getKeyword())
                    .or()
                    .like(SysUser::getPhone, dto.getKeyword()));
        }
        if (dto.getStatus() != null) {
            wrapper.eq(SysUser::getStatus, dto.getStatus());
        }
        wrapper.orderByDesc(SysUser::getCreateTime);

        Page<SysUser> page = new Page<>(dto.getPage(), dto.getSize());
        IPage<SysUser> userPage = sysUserMapper.selectPage(page, wrapper);

        return userPage.convert(user -> {
            List<SysRole> roles = sysRoleMapper.selectRolesByUserId(user.getId());
            return UserVO.builder()
                    .id(user.getId())
                    .username(user.getUsername())
                    .realName(user.getRealName())
                    .phone(user.getPhone())
                    .email(user.getEmail())
                    .avatar(user.getAvatar())
                    .status(user.getStatus())
                    .roleIds(roles.stream().map(SysRole::getId).collect(Collectors.toList()))
                    .roleNames(roles.stream().map(SysRole::getRoleName).collect(Collectors.toList()))
                    .createTime(user.getCreateTime())
                    .build();
        });
    }

    @Override
    public UserVO getById(Long id) {
        SysUser user = sysUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }
        List<SysRole> roles = sysRoleMapper.selectRolesByUserId(id);
        return UserVO.builder()
                .id(user.getId())
                .username(user.getUsername())
                .realName(user.getRealName())
                .phone(user.getPhone())
                .email(user.getEmail())
                .avatar(user.getAvatar())
                .status(user.getStatus())
                .roleIds(roles.stream().map(SysRole::getId).collect(Collectors.toList()))
                .roleNames(roles.stream().map(SysRole::getRoleName).collect(Collectors.toList()))
                .createTime(user.getCreateTime())
                .build();
    }

    @Override
    @Transactional
    public UserVO create(UserSaveDTO dto) {
        // 检查用户名唯一性
        Long count = sysUserMapper.selectCount(
                new LambdaQueryWrapper<SysUser>().eq(SysUser::getUsername, dto.getUsername()));
        if (count > 0) {
            throw new BusinessException("用户名已存在");
        }

        SysUser user = new SysUser();
        user.setUsername(dto.getUsername());
        user.setPassword(PasswordUtil.encode(
                StringUtils.hasText(dto.getPassword()) ? dto.getPassword() : "123456"));
        user.setRealName(dto.getRealName());
        user.setPhone(dto.getPhone());
        user.setEmail(dto.getEmail());
        user.setStatus(dto.getStatus() != null ? dto.getStatus() : 1);
        sysUserMapper.insert(user);

        // 分配角色
        if (dto.getRoleIds() != null && !dto.getRoleIds().isEmpty()) {
            sysRoleMapper.insertUserRoles(user.getId(), dto.getRoleIds());
        }

        return getById(user.getId());
    }

    @Override
    @Transactional
    public UserVO update(Long id, UserSaveDTO dto) {
        SysUser user = sysUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }

        // 用户名唯一性检查
        if (!user.getUsername().equals(dto.getUsername())) {
            Long count = sysUserMapper.selectCount(
                    new LambdaQueryWrapper<SysUser>().eq(SysUser::getUsername, dto.getUsername()));
            if (count > 0) {
                throw new BusinessException("用户名已存在");
            }
        }

        user.setUsername(dto.getUsername());
        user.setRealName(dto.getRealName());
        user.setPhone(dto.getPhone());
        user.setEmail(dto.getEmail());
        if (dto.getStatus() != null) {
            user.setStatus(dto.getStatus());
        }
        sysUserMapper.updateById(user);

        // 更新角色
        if (dto.getRoleIds() != null) {
            sysRoleMapper.deleteUserRoles(id);
            if (!dto.getRoleIds().isEmpty()) {
                sysRoleMapper.insertUserRoles(id, dto.getRoleIds());
            }
        }

        return getById(id);
    }

    @Override
    public void delete(Long id) {
        SysUser user = sysUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }
        // 不允许删除自己
        // 逻辑删除
        sysUserMapper.deleteById(id);
        // 清理角色关联
        sysRoleMapper.deleteUserRoles(id);
    }

    @Override
    public void resetPwd(Long id, ResetPwdDTO dto) {
        SysUser user = sysUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }
        user.setPassword(PasswordUtil.encode(dto.getNewPassword()));
        sysUserMapper.updateById(user);
    }

    @Override
    public void toggleStatus(Long id) {
        SysUser user = sysUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }
        user.setStatus(user.getStatus() == 1 ? 0 : 1);
        sysUserMapper.updateById(user);
    }

    @Override
    @Transactional
    public void assignRoles(Long id, List<Long> roleIds) {
        SysUser user = sysUserMapper.selectById(id);
        if (user == null) {
            throw new BusinessException("用户不存在");
        }
        sysRoleMapper.deleteUserRoles(id);
        if (roleIds != null && !roleIds.isEmpty()) {
            sysRoleMapper.insertUserRoles(id, roleIds);
        }
    }
}
