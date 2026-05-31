package com.drug.system.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.system.dto.StockRecordPageDTO;
import com.drug.system.vo.StockRecordVO;

public interface StockRecordService {

    IPage<StockRecordVO> page(StockRecordPageDTO dto);
}
