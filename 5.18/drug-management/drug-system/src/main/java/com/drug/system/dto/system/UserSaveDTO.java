package com.drug.system.dto.system;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.List;

@Data
public class UserSaveDTO {

    @NotBlank(message = "用户名不能为空")
    private String username;

    /** 新增时必填，编辑时可不传 */
    private String password;

    @NotBlank(message = "真实姓名不能为空")
    private String realName;

    private String phone;
    private String email;
    private Integer status;

    /** 分配的角色ID列表 */
    private List<Long> roleIds;
}
