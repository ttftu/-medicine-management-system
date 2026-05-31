package com.drug.system.dto.system;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class MenuSaveDTO {

    @NotNull(message = "父级ID不能为空")
    private Long parentId;

    @NotBlank(message = "菜单名称不能为空")
    private String name;

    @NotNull(message = "类型不能为空")
    private Integer type;           // 0=目录, 1=菜单, 2=按钮

    private String path;
    private String component;
    private String icon;
    private String perms;
    private Integer sortOrder;
    private Integer visible;
}
