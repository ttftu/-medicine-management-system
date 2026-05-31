package com.drug.system.service;

import com.drug.system.dto.system.RoleSaveDTO;
import com.drug.system.dto.system.RoleVO;

import java.util.List;

public interface SysRoleService {

    List<RoleVO> listAll();

    RoleVO getById(Long id);

    RoleVO create(RoleSaveDTO dto);

    RoleVO update(Long id, RoleSaveDTO dto);

    void delete(Long id);

    void assignMenus(Long id, List<Long> menuIds);

    List<Long> getMenuIds(Long id);
}
