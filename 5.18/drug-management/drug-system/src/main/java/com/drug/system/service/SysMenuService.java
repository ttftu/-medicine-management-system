package com.drug.system.service;

import com.drug.system.dto.system.MenuSaveDTO;
import com.drug.system.dto.system.MenuVO;

import java.util.List;

public interface SysMenuService {

    List<MenuVO> tree();

    MenuVO getById(Long id);

    MenuVO create(MenuSaveDTO dto);

    MenuVO update(Long id, MenuSaveDTO dto);

    void delete(Long id);
}
