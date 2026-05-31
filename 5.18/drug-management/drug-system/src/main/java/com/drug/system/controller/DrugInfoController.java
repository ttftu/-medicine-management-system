package com.drug.system.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.common.result.R;
import com.drug.system.dto.DrugPageDTO;
import com.drug.system.dto.DrugSaveDTO;
import com.drug.system.service.DrugInfoService;
import com.drug.system.vo.DrugVO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/drug")
@RequiredArgsConstructor
@Validated
public class DrugInfoController {

    private final DrugInfoService drugInfoService;

    @GetMapping("/page")
    public R<IPage<DrugVO>> page(@Validated DrugPageDTO dto) {
        return R.ok(drugInfoService.page(dto));
    }

    @GetMapping("/{id}")
    public R<DrugVO> getById(@PathVariable("id") Long id) {
        return R.ok(drugInfoService.getById(id));
    }

    @PostMapping
    public R<DrugVO> save(@Valid @RequestBody DrugSaveDTO dto) {
        return R.ok(drugInfoService.save(dto));
    }

    @PutMapping("/{id}")
    public R<DrugVO> update(@PathVariable("id") Long id, @Valid @RequestBody DrugSaveDTO dto) {
        return R.ok(drugInfoService.update(id, dto));
    }

    @DeleteMapping("/{id}")
    public R<?> delete(@PathVariable("id") Long id) {
        drugInfoService.delete(id);
        return R.ok("删除成功");
    }
}
