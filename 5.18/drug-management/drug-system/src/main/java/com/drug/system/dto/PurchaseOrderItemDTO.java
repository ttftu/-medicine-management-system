package com.drug.system.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class PurchaseOrderItemDTO {

    @NotNull(message = "药品ID不能为空")
    private Long drugId;

    @Min(value = 1, message = "采购数量至少为1")
    private Integer quantity;

    @NotNull(message = "采购单价不能为空")
    @DecimalMin(value = "0.01", message = "采购单价必须大于0")
    private BigDecimal unitPrice;
}
