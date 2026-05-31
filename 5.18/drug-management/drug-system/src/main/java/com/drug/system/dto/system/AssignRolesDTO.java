package com.drug.system.dto.system;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

@Data
public class AssignRolesDTO {
    @NotNull(message = "角色ID列表不能为空")
    private List<Long> roleIds;
}
