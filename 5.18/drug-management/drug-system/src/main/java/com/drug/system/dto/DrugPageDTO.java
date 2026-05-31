package com.drug.system.dto;

import lombok.Data;

@Data
public class DrugPageDTO {
    private Integer page = 1;
    private Integer size = 20;
    private String keyword;
    private Long categoryId;
    private Integer rxFlag;
    private Integer status;
}
