package com.drug.system.service.impl;

import com.drug.common.exception.BusinessException;
import com.drug.system.dto.system.MenuSaveDTO;
import com.drug.system.dto.system.MenuVO;
import com.drug.system.entity.SysMenu;
import com.drug.system.mapper.SysMenuMapper;
import com.drug.system.service.SysMenuService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class SysMenuServiceImpl implements SysMenuService {

    private final SysMenuMapper sysMenuMapper;

    @Override
    public List<MenuVO> tree() {
        List<SysMenu> all = sysMenuMapper.selectList(null);
        List<MenuVO> vos = all.stream().map(this::toVO).collect(Collectors.toList());
        // 构建树：parentId=0 的是一级节点
        Map<Long, List<MenuVO>> childrenMap = vos.stream()
                .filter(m -> m.getParentId() != 0)
                .collect(Collectors.groupingBy(MenuVO::getParentId));
        return vos.stream()
                .filter(m -> m.getParentId() == 0)
                .peek(m -> buildChildren(m, childrenMap))
                .sorted(Comparator.comparing(MenuVO::getSortOrder))
                .collect(Collectors.toList());
    }

    private void buildChildren(MenuVO parent, Map<Long, List<MenuVO>> childrenMap) {
        List<MenuVO> children = childrenMap.get(parent.getId());
        if (children != null) {
            children.sort(Comparator.comparing(MenuVO::getSortOrder));
            parent.setChildren(children);
            children.forEach(c -> buildChildren(c, childrenMap));
        }
    }

    @Override
    public MenuVO getById(Long id) {
        SysMenu menu = sysMenuMapper.selectById(id);
        if (menu == null) {
            throw new BusinessException("菜单不存在");
        }
        return toVO(menu);
    }

    @Override
    @Transactional
    public MenuVO create(MenuSaveDTO dto) {
        SysMenu menu = toEntity(dto);
        sysMenuMapper.insert(menu);
        return getById(menu.getId());
    }

    @Override
    @Transactional
    public MenuVO update(Long id, MenuSaveDTO dto) {
        SysMenu menu = sysMenuMapper.selectById(id);
        if (menu == null) {
            throw new BusinessException("菜单不存在");
        }
        SysMenu updated = toEntity(dto);
        updated.setId(id);
        sysMenuMapper.updateById(updated);
        return getById(id);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        SysMenu menu = sysMenuMapper.selectById(id);
        if (menu == null) {
            throw new BusinessException("菜单不存在");
        }
        // 检查是否有子菜单
        Long childCount = sysMenuMapper.selectCount(
                new com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper<SysMenu>()
                        .eq(SysMenu::getParentId, id));
        if (childCount > 0) {
            throw new BusinessException("存在子菜单，请先删除子菜单");
        }
        // 删除菜单（物理删除）
        sysMenuMapper.deleteById(id);
    }

    // ===== 工具方法 =====

    private MenuVO toVO(SysMenu menu) {
        MenuVO vo = new MenuVO();
        vo.setId(menu.getId());
        vo.setParentId(menu.getParentId());
        vo.setName(menu.getName());
        vo.setType(menu.getType());
        vo.setPath(menu.getPath());
        vo.setComponent(menu.getComponent());
        vo.setIcon(menu.getIcon());
        vo.setPerms(menu.getPerms());
        vo.setSortOrder(menu.getSortOrder());
        vo.setVisible(menu.getVisible());
        vo.setCreateTime(menu.getCreateTime());
        return vo;
    }

    private SysMenu toEntity(MenuSaveDTO dto) {
        SysMenu menu = new SysMenu();
        menu.setParentId(dto.getParentId() != null ? dto.getParentId() : 0L);
        menu.setName(dto.getName());
        menu.setType(dto.getType());
        menu.setPath(dto.getPath());
        menu.setComponent(dto.getComponent());
        menu.setIcon(dto.getIcon());
        menu.setPerms(dto.getPerms());
        menu.setSortOrder(dto.getSortOrder() != null ? dto.getSortOrder() : 0);
        menu.setVisible(dto.getVisible() != null ? dto.getVisible() : 1);
        return menu;
    }
}
