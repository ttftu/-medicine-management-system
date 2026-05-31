package com.drug.system.dto;

import lombok.Data;

@Data
public class StockPageDTO {
    private Integer page = 1;
    private Integer size = 20;
    private String keyword;

    /** 分类ID筛选 */
    private Long categoryId;

    /** 预警筛选: null=全部, 1=低库存, 2=缺货 */
    private Integer warnLevel;
}
