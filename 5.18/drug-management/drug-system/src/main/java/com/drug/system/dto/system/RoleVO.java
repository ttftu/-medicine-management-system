package com.drug.system.dto.system;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class RoleVO {
    private Long id;
    private String roleName;
    private String roleCode;
    private String description;
    private List<Long> menuIds;     // 拥有的菜单权限ID列表
    private LocalDateTime createTime;
}
