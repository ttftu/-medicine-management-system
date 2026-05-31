package com.drug.system.service;

import com.drug.system.dto.CategorySaveDTO;
import com.drug.system.dto.CategoryVO;

import java.util.List;

public interface DrugCategoryService {

    List<CategoryVO> tree();

    CategoryVO save(CategorySaveDTO dto);

    CategoryVO update(Long id, CategorySaveDTO dto);

    void delete(Long id);
}
