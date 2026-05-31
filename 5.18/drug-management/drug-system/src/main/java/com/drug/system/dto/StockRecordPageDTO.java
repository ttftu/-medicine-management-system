package com.drug.system.dto;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class StockRecordPageDTO {
    private Integer page = 1;
    private Integer size = 20;
    private Long drugId;
    private Long stockId;
    private String changeType;
    private LocalDateTime startTime;
    private LocalDateTime endTime;
}
