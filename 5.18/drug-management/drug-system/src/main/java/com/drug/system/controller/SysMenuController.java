package com.drug.system.controller;

import com.drug.common.result.R;
import com.drug.system.dto.system.MenuSaveDTO;
import com.drug.system.dto.system.MenuVO;
import com.drug.system.service.SysMenuService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/system/menu")
@RequiredArgsConstructor
@Validated
public class SysMenuController {

    private final SysMenuService sysMenuService;

    /** 获取菜单树 */
    @GetMapping("/tree")
    public R<List<MenuVO>> tree() {
        return R.ok(sysMenuService.tree());
    }

    /** 获取菜单详情 */
    @GetMapping("/{id}")
    public R<MenuVO> getById(@PathVariable("id") Long id) {
        return R.ok(sysMenuService.getById(id));
    }

    /** 新增菜单 */
    @PostMapping
    public R<MenuVO> create(@Valid @RequestBody MenuSaveDTO dto) {
        return R.ok(sysMenuService.create(dto));
    }

    /** 编辑菜单 */
    @PutMapping("/{id}")
    public R<MenuVO> update(@PathVariable("id") Long id, @Valid @RequestBody MenuSaveDTO dto) {
        return R.ok(sysMenuService.update(id, dto));
    }

    /** 删除菜单 */
    @DeleteMapping("/{id}")
    public R<?> delete(@PathVariable("id") Long id) {
        sysMenuService.delete(id);
        return R.ok("删除成功");
    }
}
