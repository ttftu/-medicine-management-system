package com.drug.system.service.impl;

import cn.hutool.core.util.StrUtil;
import cn.hutool.extra.pinyin.PinyinUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.drug.common.exception.BusinessException;
import com.drug.system.dto.DrugPageDTO;
import com.drug.system.dto.DrugSaveDTO;
import com.drug.system.entity.DrugCategory;
import com.drug.system.entity.DrugInfo;
import com.drug.system.mapper.DrugCategoryMapper;
import com.drug.system.mapper.DrugInfoMapper;
import com.drug.system.service.DrugInfoService;
import com.drug.system.vo.DrugVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DrugInfoServiceImpl implements DrugInfoService {

    private final DrugInfoMapper drugInfoMapper;
    private final DrugCategoryMapper drugCategoryMapper;

    // ──────────────── 分页查询 ────────────────

    @Override
    public IPage<DrugVO> page(DrugPageDTO dto) {
        LambdaQueryWrapper<DrugInfo> wrapper = new LambdaQueryWrapper<>();

        // 关键词搜索：药品名称 / 拼音码
        if (StrUtil.isNotBlank(dto.getKeyword())) {
            wrapper.and(w -> w
                    .like(DrugInfo::getDrugName, dto.getKeyword())
                    .or()
                    .like(DrugInfo::getPinyinCode, dto.getKeyword().toUpperCase())
            );
        }
        if (dto.getCategoryId() != null) {
            wrapper.eq(DrugInfo::getCategoryId, dto.getCategoryId());
        }
        if (dto.getRxFlag() != null) {
            wrapper.eq(DrugInfo::getRxFlag, dto.getRxFlag());
        }
        if (dto.getStatus() != null) {
            wrapper.eq(DrugInfo::getStatus, dto.getStatus());
        }
        wrapper.orderByDesc(DrugInfo::getCreateTime);

        Page<DrugInfo> page = new Page<>(dto.getPage(), dto.getSize());
        IPage<DrugInfo> result = drugInfoMapper.selectPage(page, wrapper);

        Map<Long, String> categoryMap = loadCategoryMap();

        List<DrugVO> voList = result.getRecords().stream()
                .map(entity -> toVO(entity, categoryMap))
                .collect(Collectors.toList());

        Page<DrugVO> voPage = new Page<>(result.getCurrent(), result.getSize(), result.getTotal());
        voPage.setRecords(voList);
        return voPage;
    }

    // ──────────────── 详情 ────────────────

    @Override
    public DrugVO getById(Long id) {
        DrugInfo entity = drugInfoMapper.selectById(id);
        if (entity == null) {
            throw new BusinessException("药品不存在");
        }
        return toVO(entity, loadCategoryMap());
    }

    // ──────────────── 新增 ────────────────

    @Override
    @Transactional
    public DrugVO save(DrugSaveDTO dto) {
        // 校验分类存在
        if (dto.getCategoryId() != null && drugCategoryMapper.selectById(dto.getCategoryId()) == null) {
            throw new BusinessException("所选分类不存在");
        }

        DrugInfo entity = new DrugInfo();
        fillEntity(entity, dto);
        entity.setDrugCode(generateDrugCode());
        entity.setPinyinCode(generatePinyinCode(dto.getDrugName()));
        entity.setStatus(dto.getStatus() != null ? dto.getStatus() : 1);

        drugInfoMapper.insert(entity);
        return toVO(entity, loadCategoryMap());
    }

    // ──────────────── 修改 ────────────────

    @Override
    @Transactional
    public DrugVO update(Long id, DrugSaveDTO dto) {
        DrugInfo entity = drugInfoMapper.selectById(id);
        if (entity == null) {
            throw new BusinessException("药品不存在");
        }
        // 校验分类
        if (dto.getCategoryId() != null && drugCategoryMapper.selectById(dto.getCategoryId()) == null) {
            throw new BusinessException("所选分类不存在");
        }

        // 药品名变更时同步更新拼音码（必须在 fillEntity 之前比较）
        boolean nameChanged = !dto.getDrugName().equals(entity.getDrugName());
        fillEntity(entity, dto);
        if (nameChanged) {
            entity.setPinyinCode(generatePinyinCode(dto.getDrugName()));
        }
        entity.setId(id);

        drugInfoMapper.updateById(entity);
        return toVO(entity, loadCategoryMap());
    }

    // ──────────────── 逻辑删除 ────────────────

    @Override
    @Transactional
    public void delete(Long id) {
        DrugInfo entity = drugInfoMapper.selectById(id);
        if (entity == null) {
            throw new BusinessException("药品不存在");
        }

        // TODO Phase 5: 校验库存关联 — 若 stock 表有此 drug_id 的库存记录，禁止删除
        // if (stockMapper.selectCount(new LambdaQueryWrapper<Stock>().eq(Stock::getDrugId, id)) > 0) {
        //     throw new BusinessException("该药品存在库存记录，请先清空库存");
        // }

        drugInfoMapper.deleteById(id);
    }

    // ──────────────── 私有工具方法 ────────────────

    /**
     * 药品编码生成：D + yyyyMMdd + 4位流水号
     * 示例：D202605250001
     */
    private String generateDrugCode() {
        String prefix = "D" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        // 查全量最大编码（含已删除记录），避免 @TableLogic 过滤导致编码重复
        String maxCode = drugInfoMapper.selectMaxDrugCode(prefix);
        if (maxCode == null || maxCode.length() < prefix.length()) {
            return prefix + "0001";
        }
        String seq = maxCode.substring(prefix.length());
        int next = Integer.parseInt(seq) + 1;
        return prefix + String.format("%04d", next);
    }

    /**
     * 拼音首字母生成：阿莫西林胶囊 → AMXLJN
     */
    private String generatePinyinCode(String drugName) {
        if (StrUtil.isBlank(drugName)) {
            return null;
        }
        try {
            return PinyinUtil.getFirstLetter(drugName, "").toUpperCase();
        } catch (Exception e) {
            return null;
        }
    }

    /**
     * 加载分类 ID → 分类名称 映射
     */
    private Map<Long, String> loadCategoryMap() {
        List<DrugCategory> categories = drugCategoryMapper.selectList(null);
        return categories.stream()
                .collect(Collectors.toMap(DrugCategory::getId, DrugCategory::getName, (a, b) -> a));
    }

    /**
     * Entity → VO
     */
    private DrugVO toVO(DrugInfo entity, Map<Long, String> categoryMap) {
        DrugVO vo = new DrugVO();
        vo.setId(entity.getId());
        vo.setDrugCode(entity.getDrugCode());
        vo.setDrugName(entity.getDrugName());
        vo.setGenericName(entity.getGenericName());
        vo.setPinyinCode(entity.getPinyinCode());
        vo.setCategoryId(entity.getCategoryId());
        vo.setCategoryName(categoryMap.getOrDefault(entity.getCategoryId(), "—"));
        vo.setRxFlag(entity.getRxFlag());
        vo.setSpecification(entity.getSpecification());
        vo.setManufacturer(entity.getManufacturer());
        vo.setApprovalNum(entity.getApprovalNum());
        vo.setUnit(entity.getUnit());
        vo.setPrice(entity.getPrice());
        vo.setStockWarning(entity.getStockWarning());
        vo.setStatus(entity.getStatus());
        vo.setRemark(entity.getRemark());
        vo.setCreateTime(entity.getCreateTime());
        vo.setUpdateTime(entity.getUpdateTime());
        return vo;
    }

    /**
     * DTO → Entity 字段填充
     */
    private void fillEntity(DrugInfo entity, DrugSaveDTO dto) {
        entity.setDrugName(dto.getDrugName());
        entity.setGenericName(dto.getGenericName());
        entity.setCategoryId(dto.getCategoryId());
        entity.setRxFlag(dto.getRxFlag());
        entity.setSpecification(dto.getSpecification());
        entity.setManufacturer(dto.getManufacturer());
        entity.setApprovalNum(dto.getApprovalNum());
        entity.setUnit(dto.getUnit());
        entity.setPrice(dto.getPrice());
        entity.setStockWarning(dto.getStockWarning() != null ? dto.getStockWarning() : 0);
        entity.setRemark(dto.getRemark());
    }
}
