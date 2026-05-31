package com.drug.system.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.drug.common.exception.BusinessException;
import com.drug.system.dto.StockAdjustDTO;
import com.drug.system.dto.StockPageDTO;
import com.drug.system.entity.DrugCategory;
import com.drug.system.entity.DrugInfo;
import com.drug.system.entity.Stock;
import com.drug.system.mapper.DrugCategoryMapper;
import com.drug.system.mapper.DrugInfoMapper;
import com.drug.system.mapper.StockMapper;
import com.drug.system.service.StockService;
import com.drug.system.vo.StockVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class StockServiceImpl implements StockService {

    private final StockMapper stockMapper;
    private final DrugInfoMapper drugInfoMapper;
    private final DrugCategoryMapper drugCategoryMapper;

    // ──────────────── 分页查询 ────────────────

    @Override
    public IPage<StockVO> page(StockPageDTO dto) {
        // 1. 先查药品（药品名/分类/拼音搜索）
        LambdaQueryWrapper<DrugInfo> drugWrapper = new LambdaQueryWrapper<>();
        if (StrUtil.isNotBlank(dto.getKeyword())) {
            drugWrapper.and(w -> w
                    .like(DrugInfo::getDrugName, dto.getKeyword())
                    .or()
                    .like(DrugInfo::getPinyinCode, dto.getKeyword().toUpperCase())
            );
        }
        if (dto.getCategoryId() != null) {
            drugWrapper.eq(DrugInfo::getCategoryId, dto.getCategoryId());
        }
        List<Long> drugIds = drugInfoMapper.selectList(drugWrapper)
                .stream().map(DrugInfo::getId).toList();
        if (drugIds.isEmpty()) {
            return new Page<>(dto.getPage(), dto.getSize(), 0);
        }

        // 2. 查库存（主分页）
        LambdaQueryWrapper<Stock> stockWrapper = new LambdaQueryWrapper<>();
        stockWrapper.in(Stock::getDrugId, drugIds);

        // 预警筛选
        if (dto.getWarnLevel() != null) {
            if (dto.getWarnLevel() == 1) {
                // 低库存: current_stock > 0 AND current_stock <= warning_stock
                stockWrapper.gt(Stock::getCurrentStock, 0);
                stockWrapper.apply("current_stock <= warning_stock");
            } else if (dto.getWarnLevel() == 2) {
                // 缺货: current_stock = 0
                stockWrapper.eq(Stock::getCurrentStock, 0);
            }
        }
        stockWrapper.orderByAsc(Stock::getCurrentStock);

        Page<Stock> page = new Page<>(dto.getPage(), dto.getSize());
        IPage<Stock> result = stockMapper.selectPage(page, stockWrapper);

        // 3. 组装 VO
        Map<Long, DrugInfo> drugMap = drugInfoMapper.selectBatchIds(
                result.getRecords().stream().map(Stock::getDrugId).toList()
        ).stream().collect(Collectors.toMap(DrugInfo::getId, d -> d));
        Map<Long, String> categoryMap = loadCategoryMap();

        List<StockVO> voList = result.getRecords().stream()
                .map(s -> toVO(s, drugMap.get(s.getDrugId()), categoryMap))
                .collect(Collectors.toList());

        Page<StockVO> voPage = new Page<>(result.getCurrent(), result.getSize(), result.getTotal());
        voPage.setRecords(voList);
        return voPage;
    }

    // ──────────────── 详情 ────────────────

    @Override
    public StockVO getById(Long id) {
        Stock stock = stockMapper.selectById(id);
        if (stock == null) {
            throw new BusinessException("库存记录不存在");
        }
        DrugInfo drug = drugInfoMapper.selectById(stock.getDrugId());
        return toVO(stock, drug, loadCategoryMap());
    }

    // ──────────────── 库存调整 ────────────────

    @Override
    @Transactional
    public StockVO adjust(Long id, StockAdjustDTO dto) {
        Stock stock = stockMapper.selectById(id);
        if (stock == null) {
            throw new BusinessException("库存记录不存在");
        }

        int after = stock.getCurrentStock() + dto.getQty();
        if (after < 0) {
            throw new BusinessException("库存不足，当前库存 " + stock.getCurrentStock()
                    + "，调整量 " + dto.getQty());
        }

        stock.setCurrentStock(after);
        stockMapper.updateById(stock);

        // TODO Phase 5: 写 stock_record 流水记录
        // StockRecord record = new StockRecord();
        // record.setStockId(id); record.setChangeQty(dto.getQty());
        // record.setBeforeQty(before); record.setAfterQty(after);
        // record.setRemark(dto.getRemark());
        // stockRecordMapper.insert(record);

        DrugInfo drug = drugInfoMapper.selectById(stock.getDrugId());
        return toVO(stock, drug, loadCategoryMap());
    }

    // ──────────────── 预警查询 ────────────────

    @Override
    public IPage<StockVO> warning(StockPageDTO dto) {
        dto.setWarnLevel(1);
        return page(dto);
    }

    // ──────────────── 私有方法 ────────────────

    private StockVO toVO(Stock s, DrugInfo drug, Map<Long, String> categoryMap) {
        StockVO vo = new StockVO();
        vo.setId(s.getId());
        vo.setDrugId(s.getDrugId());
        vo.setCurrentStock(s.getCurrentStock());
        vo.setLockStock(s.getLockStock());
        vo.setAvailable(Math.max(0, s.getCurrentStock() - s.getLockStock()));

        // 预警阈值：stock.warning_stock>0 使用自身，否则继承 drug_info.stock_warning
        int effectiveWarn = (s.getWarningStock() != null && s.getWarningStock() > 0)
                ? s.getWarningStock()
                : (drug != null && drug.getStockWarning() != null ? drug.getStockWarning() : 0);
        vo.setWarningStock(effectiveWarn);

        vo.setCreateTime(s.getCreateTime());
        vo.setUpdateTime(s.getUpdateTime());

        if (drug != null) {
            vo.setDrugName(drug.getDrugName());
            vo.setDrugCode(drug.getDrugCode());
            vo.setCategoryId(drug.getCategoryId());
            vo.setCategoryName(categoryMap.getOrDefault(drug.getCategoryId(), "—"));
            vo.setUnit(drug.getUnit());
            vo.setRxFlag(drug.getRxFlag());
        }
        return vo;
    }

    private Map<Long, String> loadCategoryMap() {
        return drugCategoryMapper.selectList(null).stream()
                .collect(Collectors.toMap(DrugCategory::getId, DrugCategory::getName, (a, b) -> a));
    }
}
