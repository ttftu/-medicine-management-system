package com.drug.system.vo;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class SaleOrderItemVO {
    private Long id;
    private Long orderId;
    private Long drugId;
    private String drugName;
    private Integer quantity;
    private BigDecimal unitPrice;
    private BigDecimal totalPrice;
    private Integer rxFlag;
}
