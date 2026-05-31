package com.drug.system.service;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.system.dto.DrugPageDTO;
import com.drug.system.dto.DrugSaveDTO;
import com.drug.system.vo.DrugVO;

public interface DrugInfoService {

    IPage<DrugVO> page(DrugPageDTO dto);

    DrugVO getById(Long id);

    DrugVO save(DrugSaveDTO dto);

    DrugVO update(Long id, DrugSaveDTO dto);

    void delete(Long id);
}
