package com.drug.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.drug.common.exception.BusinessException;
import com.drug.system.dto.system.RoleSaveDTO;
import com.drug.system.dto.system.RoleVO;
import com.drug.system.entity.SysRole;
import com.drug.system.mapper.SysRoleMapper;
import com.drug.system.service.SysRoleService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SysRoleServiceImpl implements SysRoleService {

    private final SysRoleMapper sysRoleMapper;

    @Override
    public List<RoleVO> listAll() {
        List<SysRole> roles = sysRoleMapper.selectAll();
        return roles.stream().map(role -> RoleVO.builder()
                .id(role.getId())
                .roleName(role.getRoleName())
                .roleCode(role.getRoleCode())
                .description(role.getDescription())
                .menuIds(sysRoleMapper.selectMenuIdsByRoleId(role.getId()))
                .createTime(role.getCreateTime())
                .build()).collect(Collectors.toList());
    }

    @Override
    public RoleVO getById(Long id) {
        SysRole role = sysRoleMapper.selectById(id);
        if (role == null) {
            throw new BusinessException("角色不存在");
        }
        return RoleVO.builder()
                .id(role.getId())
                .roleName(role.getRoleName())
                .roleCode(role.getRoleCode())
                .description(role.getDescription())
                .menuIds(sysRoleMapper.selectMenuIdsByRoleId(id))
                .createTime(role.getCreateTime())
                .build();
    }

    @Override
    @Transactional
    public RoleVO create(RoleSaveDTO dto) {
        // 检查编码唯一性
        Long count = sysRoleMapper.selectCount(
                new LambdaQueryWrapper<SysRole>().eq(SysRole::getRoleCode, dto.getRoleCode()));
        if (count > 0) {
            throw new BusinessException("角色编码已存在");
        }

        SysRole role = new SysRole();
        role.setRoleName(dto.getRoleName());
        role.setRoleCode(dto.getRoleCode());
        role.setDescription(dto.getDescription());
        sysRoleMapper.insert(role);

        return getById(role.getId());
    }

    @Override
    @Transactional
    public RoleVO update(Long id, RoleSaveDTO dto) {
        SysRole role = sysRoleMapper.selectById(id);
        if (role == null) {
            throw new BusinessException("角色不存在");
        }

        // 编码唯一性
        if (!role.getRoleCode().equals(dto.getRoleCode())) {
            Long count = sysRoleMapper.selectCount(
                    new LambdaQueryWrapper<SysRole>().eq(SysRole::getRoleCode, dto.getRoleCode()));
            if (count > 0) {
                throw new BusinessException("角色编码已存在");
            }
        }

        role.setRoleName(dto.getRoleName());
        role.setRoleCode(dto.getRoleCode());
        role.setDescription(dto.getDescription());
        sysRoleMapper.updateById(role);

        return getById(id);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        SysRole role = sysRoleMapper.selectById(id);
        if (role == null) {
            throw new BusinessException("角色不存在");
        }
        // 清理角色-菜单关联
        sysRoleMapper.deleteRoleMenus(id);
        // 删除角色（物理删除，因为没有逻辑删除字段）
        // 注意：由于外键原因，也需要清理 sys_user_role 中的记录
        sysRoleMapper.deleteById(id);
    }

    @Override
    @Transactional
    public void assignMenus(Long id, List<Long> menuIds) {
        SysRole role = sysRoleMapper.selectById(id);
        if (role == null) {
            throw new BusinessException("角色不存在");
        }
        sysRoleMapper.deleteRoleMenus(id);
        if (menuIds != null && !menuIds.isEmpty()) {
            sysRoleMapper.insertRoleMenus(id, menuIds);
        }
    }

    @Override
    public List<Long> getMenuIds(Long id) {
        SysRole role = sysRoleMapper.selectById(id);
        if (role == null) {
            throw new BusinessException("角色不存在");
        }
        return sysRoleMapper.selectMenuIdsByRoleId(id);
    }
}
