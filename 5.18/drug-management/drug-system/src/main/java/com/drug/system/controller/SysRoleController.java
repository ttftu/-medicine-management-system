package com.drug.system.controller;

import com.drug.common.result.R;
import com.drug.system.dto.system.AssignMenusDTO;
import com.drug.system.dto.system.RoleSaveDTO;
import com.drug.system.dto.system.RoleVO;
import com.drug.system.service.SysRoleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/system/role")
@RequiredArgsConstructor
@Validated
public class SysRoleController {

    private final SysRoleService sysRoleService;

    /** 获取所有角色列表 */
    @GetMapping("/list")
    public R<List<RoleVO>> list() {
        return R.ok(sysRoleService.listAll());
    }

    /** 获取角色详情 */
    @GetMapping("/{id}")
    public R<RoleVO> getById(@PathVariable("id") Long id) {
        return R.ok(sysRoleService.getById(id));
    }

    /** 新增角色 */
    @PostMapping
    public R<RoleVO> create(@Valid @RequestBody RoleSaveDTO dto) {
        return R.ok(sysRoleService.create(dto));
    }

    /** 编辑角色 */
    @PutMapping("/{id}")
    public R<RoleVO> update(@PathVariable("id") Long id, @Valid @RequestBody RoleSaveDTO dto) {
        return R.ok(sysRoleService.update(id, dto));
    }

    /** 删除角色 */
    @DeleteMapping("/{id}")
    public R<?> delete(@PathVariable("id") Long id) {
        sysRoleService.delete(id);
        return R.ok("删除成功");
    }

    /** 获取角色的菜单权限ID列表 */
    @GetMapping("/{id}/menus")
    public R<List<Long>> getMenus(@PathVariable("id") Long id) {
        return R.ok(sysRoleService.getMenuIds(id));
    }

    /** 分配菜单权限 */
    @PutMapping("/{id}/menus")
    public R<?> assignMenus(@PathVariable("id") Long id, @Valid @RequestBody AssignMenusDTO dto) {
        sysRoleService.assignMenus(id, dto.getMenuIds());
        return R.ok("权限分配成功");
    }
}
