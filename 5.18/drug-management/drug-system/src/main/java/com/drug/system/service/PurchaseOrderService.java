package com.drug.system.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.system.dto.PurchaseOrderPageDTO;
import com.drug.system.dto.PurchaseOrderSaveDTO;
import com.drug.system.vo.PurchaseOrderVO;

public interface PurchaseOrderService {

    IPage<PurchaseOrderVO> page(PurchaseOrderPageDTO dto);

    PurchaseOrderVO getById(Long id);

    PurchaseOrderVO create(PurchaseOrderSaveDTO dto, Long operatorId, String operatorName);

    PurchaseOrderVO approve(Long id, Long operatorId, String operatorName);

    void reject(Long id);
}
