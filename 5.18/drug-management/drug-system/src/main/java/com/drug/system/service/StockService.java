package com.drug.system.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.system.dto.StockAdjustDTO;
import com.drug.system.dto.StockPageDTO;
import com.drug.system.vo.StockVO;

public interface StockService {

    IPage<StockVO> page(StockPageDTO dto);

    StockVO getById(Long id);

    StockVO adjust(Long id, StockAdjustDTO dto);

    IPage<StockVO> warning(StockPageDTO dto);
}
