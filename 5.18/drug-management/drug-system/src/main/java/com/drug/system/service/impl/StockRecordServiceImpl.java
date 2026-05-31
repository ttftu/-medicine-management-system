package com.drug.system.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.drug.system.dto.StockRecordPageDTO;
import com.drug.system.entity.DrugInfo;
import com.drug.system.entity.StockRecord;
import com.drug.system.mapper.DrugInfoMapper;
import com.drug.system.mapper.StockRecordMapper;
import com.drug.system.service.StockRecordService;
import com.drug.system.vo.StockRecordVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StockRecordServiceImpl implements StockRecordService {

    private final StockRecordMapper stockRecordMapper;
    private final DrugInfoMapper drugInfoMapper;

    @Override
    public IPage<StockRecordVO> page(StockRecordPageDTO dto) {
        LambdaQueryWrapper<StockRecord> wrapper = new LambdaQueryWrapper<>();

        if (dto.getDrugId() != null) {
            wrapper.eq(StockRecord::getDrugId, dto.getDrugId());
        }
        if (dto.getStockId() != null) {
            wrapper.eq(StockRecord::getStockId, dto.getStockId());
        }
        if (StrUtil.isNotBlank(dto.getChangeType())) {
            wrapper.eq(StockRecord::getChangeType, dto.getChangeType());
        }
        if (dto.getStartTime() != null) {
            wrapper.ge(StockRecord::getCreateTime, dto.getStartTime());
        }
        if (dto.getEndTime() != null) {
            wrapper.le(StockRecord::getCreateTime, dto.getEndTime());
        }
        wrapper.orderByDesc(StockRecord::getCreateTime);

        Page<StockRecord> page = new Page<>(dto.getPage(), dto.getSize());
        IPage<StockRecord> result = stockRecordMapper.selectPage(page, wrapper);

        // 批量查药品名
        List<Long> drugIds = result.getRecords().stream()
                .map(StockRecord::getDrugId).distinct().toList();
        Map<Long, String> drugNameMap = drugInfoMapper.selectBatchIds(drugIds).stream()
                .collect(Collectors.toMap(DrugInfo::getId, DrugInfo::getDrugName, (a, b) -> a));

        List<StockRecordVO> voList = result.getRecords().stream()
                .map(r -> toVO(r, drugNameMap))
                .collect(Collectors.toList());

        Page<StockRecordVO> voPage = new Page<>(result.getCurrent(), result.getSize(), result.getTotal());
        voPage.setRecords(voList);
        return voPage;
    }

    private StockRecordVO toVO(StockRecord r, Map<Long, String> drugNameMap) {
        StockRecordVO vo = new StockRecordVO();
        vo.setId(r.getId());
        vo.setStockId(r.getStockId());
        vo.setDrugId(r.getDrugId());
        vo.setDrugName(drugNameMap.getOrDefault(r.getDrugId(), "—"));
        vo.setChangeType(r.getChangeType());
        vo.setBeforeStock(r.getBeforeStock());
        vo.setChangeQty(r.getChangeQty());
        vo.setAfterStock(r.getAfterStock());
        vo.setRemark(r.getRemark());
        vo.setOperatorId(r.getOperatorId());
        vo.setOperatorName(r.getOperatorName());
        vo.setCreateTime(r.getCreateTime());
        return vo;
    }
}
