package com.drug.system.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.common.result.R;
import com.drug.system.dto.system.AssignRolesDTO;
import com.drug.system.dto.system.ResetPwdDTO;
import com.drug.system.dto.system.UserPageDTO;
import com.drug.system.dto.system.UserSaveDTO;
import com.drug.system.dto.system.UserVO;
import com.drug.system.service.SysUserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/system/user")
@RequiredArgsConstructor
@Validated
public class SysUserController {

    private final SysUserService sysUserService;

    /** 分页查询用户列表 */
    @GetMapping("/page")
    public R<IPage<UserVO>> page(@Validated UserPageDTO dto) {
        return R.ok(sysUserService.page(dto));
    }

    /** 获取用户详情 */
    @GetMapping("/{id}")
    public R<UserVO> getById(@PathVariable("id") Long id) {
        return R.ok(sysUserService.getById(id));
    }

    /** 新增用户 */
    @PostMapping
    public R<UserVO> create(@Valid @RequestBody UserSaveDTO dto) {
        return R.ok(sysUserService.create(dto));
    }

    /** 编辑用户 */
    @PutMapping("/{id}")
    public R<UserVO> update(@PathVariable("id") Long id, @Valid @RequestBody UserSaveDTO dto) {
        return R.ok(sysUserService.update(id, dto));
    }

    /** 删除用户 */
    @DeleteMapping("/{id}")
    public R<?> delete(@PathVariable("id") Long id) {
        sysUserService.delete(id);
        return R.ok("删除成功");
    }

    /** 重置密码 */
    @PutMapping("/{id}/reset-pwd")
    public R<?> resetPwd(@PathVariable("id") Long id, @Valid @RequestBody ResetPwdDTO dto) {
        sysUserService.resetPwd(id, dto);
        return R.ok("密码重置成功");
    }

    /** 切换启用/禁用状态 */
    @PutMapping("/{id}/toggle-status")
    public R<?> toggleStatus(@PathVariable("id") Long id) {
        sysUserService.toggleStatus(id);
        return R.ok("状态已更新");
    }

    /** 分配角色 */
    @PutMapping("/{id}/roles")
    public R<?> assignRoles(@PathVariable("id") Long id, @Valid @RequestBody AssignRolesDTO dto) {
        sysUserService.assignRoles(id, dto.getRoleIds());
        return R.ok("角色分配成功");
    }
}
