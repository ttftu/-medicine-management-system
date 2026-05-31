package com.drug.system.vo;

import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
public class DrugVO {
    private Long id;
    private String drugCode;
    private String drugName;
    private String genericName;
    private String pinyinCode;
    private Long categoryId;
    private String categoryName;
    private Integer rxFlag;
    private String specification;
    private String manufacturer;
    private String approvalNum;
    private String unit;
    private BigDecimal price;
    private Integer stockWarning;
    private Integer status;
    private String remark;
    private LocalDateTime createTime;
    private LocalDateTime updateTime;
}
