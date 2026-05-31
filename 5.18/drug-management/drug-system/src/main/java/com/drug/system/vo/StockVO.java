package com.drug.system.vo;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class StockVO {
    private Long id;
    private Long drugId;
    private String drugName;
    private String drugCode;
    private Long categoryId;
    private String categoryName;
    private String unit;
    private Integer currentStock;
    private Integer lockStock;

    /** 可用库存 = currentStock - lockStock（动态计算） */
    private Integer available;

    private Integer warningStock;
    private Integer rxFlag;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
