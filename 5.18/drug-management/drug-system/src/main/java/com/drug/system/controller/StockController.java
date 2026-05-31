package com.drug.system.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.common.result.R;
import com.drug.system.dto.StockAdjustDTO;
import com.drug.system.dto.StockPageDTO;
import com.drug.system.service.StockService;
import com.drug.system.vo.StockVO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/stock")
@RequiredArgsConstructor
@Validated
public class StockController {

    private final StockService stockService;

    @GetMapping("/page")
    public R<IPage<StockVO>> page(@Validated StockPageDTO dto) {
        return R.ok(stockService.page(dto));
    }

    @GetMapping("/{id}")
    public R<StockVO> getById(@PathVariable("id") Long id) {
        return R.ok(stockService.getById(id));
    }

    @PutMapping("/{id}/adjust")
    public R<StockVO> adjust(@PathVariable("id") Long id, @Valid @RequestBody StockAdjustDTO dto) {
        return R.ok(stockService.adjust(id, dto));
    }

    @GetMapping("/warning")
    public R<IPage<StockVO>> warning(@Validated StockPageDTO dto) {
        return R.ok(stockService.warning(dto));
    }
}
