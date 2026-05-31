package com.drug.system.entity;

import com.baomidou.mybatisplus.annotation.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@TableName("drug_info")
public class DrugInfo {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String drugCode;
    private String drugName;
    private String genericName;
    private String pinyinCode;
    private Long categoryId;
    private Integer rxFlag;
    private String specification;
    private String manufacturer;
    private String approvalNum;
    private String unit;
    private BigDecimal price;
    private Integer stockWarning;
    private Integer status;
    private String remark;

    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createTime;

    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updateTime;

    @TableLogic
    private Integer deleted;
}
