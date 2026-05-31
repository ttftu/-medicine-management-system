package com.drug.system.vo;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class StockRecordVO {
    private Long id;
    private Long stockId;
    private Long drugId;
    private String drugName;
    private String changeType;
    private Integer beforeStock;
    private Integer changeQty;
    private Integer afterStock;
    private String remark;
    private Long operatorId;
    private String operatorName;
    private LocalDateTime createTime;
}
