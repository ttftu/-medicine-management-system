package com.drug.system.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class SaleOrderPageDTO {

    @Min(value = 1, message = "页码最小为1")
    private Integer page = 1;

    @Min(value = 1, message = "每页最少1条")
    @Max(value = 100, message = "每页最多100条")
    private Integer size = 20;

    private String orderNo;
    private String customerName;
    private String status;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
}
