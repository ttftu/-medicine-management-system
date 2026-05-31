package com.drug.system.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.system.dto.system.ResetPwdDTO;
import com.drug.system.dto.system.UserPageDTO;
import com.drug.system.dto.system.UserSaveDTO;
import com.drug.system.dto.system.UserVO;

public interface SysUserService {

    IPage<UserVO> page(UserPageDTO dto);

    UserVO getById(Long id);

    UserVO create(UserSaveDTO dto);

    UserVO update(Long id, UserSaveDTO dto);

    void delete(Long id);

    void resetPwd(Long id, ResetPwdDTO dto);

    void toggleStatus(Long id);

    void assignRoles(Long id, java.util.List<Long> roleIds);
}
