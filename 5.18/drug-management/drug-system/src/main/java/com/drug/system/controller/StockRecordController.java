package com.drug.system.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.common.result.R;
import com.drug.system.dto.StockRecordPageDTO;
import com.drug.system.service.StockRecordService;
import com.drug.system.vo.StockRecordVO;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/stock-record")
@RequiredArgsConstructor
@Validated
public class StockRecordController {

    private final StockRecordService stockRecordService;

    @GetMapping("/page")
    public R<IPage<StockRecordVO>> page(@Validated StockRecordPageDTO dto) {
        return R.ok(stockRecordService.page(dto));
    }

    @GetMapping("/drug/{drugId}")
    public R<IPage<StockRecordVO>> byDrug(@PathVariable("drugId") Long drugId) {
        StockRecordPageDTO dto = new StockRecordPageDTO();
        dto.setDrugId(drugId);
        return R.ok(stockRecordService.page(dto));
    }

    @GetMapping("/stock/{stockId}")
    public R<IPage<StockRecordVO>> byStock(@PathVariable("stockId") Long stockId) {
        StockRecordPageDTO dto = new StockRecordPageDTO();
        dto.setStockId(stockId);
        return R.ok(stockRecordService.page(dto));
    }
}
