package com.drug.system.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.drug.system.entity.Stock;
import org.apache.ibatis.annotations.Mapper;

@Mapper
public interface StockMapper extends BaseMapper<Stock> {
}
