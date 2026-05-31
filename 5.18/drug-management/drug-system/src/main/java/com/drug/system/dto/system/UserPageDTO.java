package com.drug.system.dto.system;

import lombok.Data;

@Data
public class UserPageDTO {
    private Integer page = 1;
    private Integer size = 20;
    private String keyword;        // 用户名/真实姓名模糊搜索
    private Integer status;        // null=全部, 1=启用, 0=禁用
}
