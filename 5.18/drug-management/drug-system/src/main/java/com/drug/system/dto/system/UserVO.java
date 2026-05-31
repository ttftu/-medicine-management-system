package com.drug.system.dto.system;

import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
public class UserVO {
    private Long id;
    private String username;
    private String realName;
    private String phone;
    private String email;
    private String avatar;
    private Integer status;
    private List<String> roleNames;       // 角色名称列表
    private List<Long> roleIds;           // 角色ID列表
    private LocalDateTime createTime;
}
