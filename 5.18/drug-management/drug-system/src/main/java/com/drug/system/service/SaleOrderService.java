package com.drug.system.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.system.dto.SaleOrderPageDTO;
import com.drug.system.dto.SaleOrderSaveDTO;
import com.drug.system.vo.SaleOrderVO;

public interface SaleOrderService {

    IPage<SaleOrderVO> page(SaleOrderPageDTO dto);

    SaleOrderVO getById(Long id);

    SaleOrderVO create(SaleOrderSaveDTO dto, Long operatorId, String operatorName);

    SaleOrderVO pay(Long id, Long operatorId, String operatorName);

    void cancel(Long id);
}
