package com.drug.system.vo;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
public class SaleOrderVO {
    private Long id;
    private String orderNo;
    private String customerName;
    private String status;
    private BigDecimal totalAmount;
    private String remark;
    private Long operatorId;
    private String operatorName;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;

    private List<SaleOrderItemVO> items;
    private PrescriptionVO prescription;
}
