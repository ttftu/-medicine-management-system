package com.drug.system.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class LoginResultVO {
    private String token;
    private String username;
    private String realName;
}
