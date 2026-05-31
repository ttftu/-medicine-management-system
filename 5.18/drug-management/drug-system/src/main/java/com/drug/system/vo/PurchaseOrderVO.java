package com.drug.system.vo;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class PurchaseOrderVO {
    private Long id;
    private String orderNo;
    private String supplier;
    private String status;
    private BigDecimal totalAmount;
    private String remark;
    private Long operatorId;
    private String operatorName;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;

    /** 明细列表：详情时填充，列表时可为空 */
    private List<PurchaseOrderItemVO> items;
}
