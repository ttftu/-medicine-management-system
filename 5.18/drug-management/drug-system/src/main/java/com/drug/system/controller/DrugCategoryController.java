package com.drug.system.controller;

import com.drug.common.result.R;
import com.drug.system.dto.CategorySaveDTO;
import com.drug.system.dto.CategoryVO;
import com.drug.system.service.DrugCategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/category")
@RequiredArgsConstructor
public class DrugCategoryController {

    private final DrugCategoryService drugCategoryService;

    @GetMapping("/tree")
    public R<List<CategoryVO>> tree() {
        return R.ok(drugCategoryService.tree());
    }

    @PostMapping
    public R<CategoryVO> save(@Valid @RequestBody CategorySaveDTO dto) {
        return R.ok(drugCategoryService.save(dto));
    }

    @PutMapping("/{id}")
    public R<CategoryVO> update(@PathVariable("id") Long id, @Valid @RequestBody CategorySaveDTO dto) {
        return R.ok(drugCategoryService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public R<?> delete(@PathVariable("id") Long id) {
        drugCategoryService.delete(id);
        return R.ok("删除成功");
    }
}
