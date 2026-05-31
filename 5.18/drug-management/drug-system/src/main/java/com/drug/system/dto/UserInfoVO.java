package com.drug.system.dto;

import com.drug.system.entity.SysMenu;
import lombok.Builder;
import lombok.Data;

import java.util.List;

@Data
@Builder
public class UserInfoVO {
    private Long userId;
    private String username;
    private String realName;
    private String phone;
    private String avatar;
    private List<SysMenu> menus;
}
