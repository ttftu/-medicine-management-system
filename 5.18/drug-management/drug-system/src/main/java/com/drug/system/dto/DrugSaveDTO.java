package com.drug.system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.math.BigDecimal;

@Data
public class DrugSaveDTO {

    @NotBlank(message = "药品名称不能为空")
    private String drugName;

    private String genericName;

    @NotNull(message = "分类不能为空")
    private Long categoryId;

    @NotNull(message = "请选择药品类型")
    private Integer rxFlag;

    @NotBlank(message = "规格不能为空")
    private String specification;

    @NotBlank(message = "生产企业不能为空")
    private String manufacturer;

    @NotBlank(message = "批准文号不能为空")
    private String approvalNum;

    @NotBlank(message = "单位不能为空")
    private String unit;

    @NotNull(message = "零售价不能为空")
    private BigDecimal price;

    private Integer stockWarning;
    private Integer status;
    private String remark;
}
