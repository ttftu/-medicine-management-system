package com.drug.system.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.drug.system.entity.DrugInfo;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;

@Mapper
public interface DrugInfoMapper extends BaseMapper<DrugInfo> {

    /** 查全局最大 drug_code（含已删除，确保编码不重复） */
    @Select("SELECT MAX(drug_code) FROM drug_info WHERE drug_code LIKE CONCAT(#{prefix},'%')")
    String selectMaxDrugCode(String prefix);
}
