package com.drug.system.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;

import java.time.LocalDateTime;

@Data
public class PurchaseOrderPageDTO {

    @Min(value = 1, message = "页码最小为1")
    private Integer page = 1;

    @Min(value = 1, message = "每页最少1条")
    @Max(value = 100, message = "每页最多100条")
    private Integer size = 20;

    /** 采购单号模糊搜索 */
    private String orderNo;

    /** 供应商名称模糊搜索 */
    private String supplier;

    /** 状态筛选：PENDING/APPROVED/REJECTED */
    private String status;

    /** 创建时间范围-起始 */
    private LocalDateTime startTime;

    /** 创建时间范围-结束 */
    private LocalDateTime endTime;
}
