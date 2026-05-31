package com.drug.system.service;

import com.drug.system.dto.LoginDTO;
import com.drug.system.dto.LoginResultVO;
import com.drug.system.dto.UserInfoVO;

public interface AuthService {

    LoginResultVO login(LoginDTO dto);

    UserInfoVO getUserInfo(Long userId);
}
