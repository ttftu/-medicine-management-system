package com.drug.system.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import lombok.Data;

import java.util.List;

@Data
public class SaleOrderSaveDTO {

    @NotBlank(message = "顾客姓名不能为空")
    private String customerName;

    private String remark;

    @NotEmpty(message = "订单明细不能为空")
    @Valid
    private List<SaleOrderItemDTO> items;
}
