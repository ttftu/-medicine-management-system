package com.drug.system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class StockAdjustDTO {

    @NotNull(message = "调整数量不能为空")
    private Integer qty;

    @NotBlank(message = "调整原因不能为空")
    private String remark;
}
