package com.drug.system.dto.system;

import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
public class MenuVO {
    private Long id;
    private Long parentId;
    private String name;
    private Integer type;
    private String path;
    private String component;
    private String icon;
    private String perms;
    private Integer sortOrder;
    private Integer visible;
    private LocalDateTime createTime;
    private List<MenuVO> children;
}
