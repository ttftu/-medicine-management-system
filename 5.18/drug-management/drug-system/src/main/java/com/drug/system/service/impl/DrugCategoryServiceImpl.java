package com.drug.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.drug.common.exception.BusinessException;
import com.drug.system.dto.CategorySaveDTO;
import com.drug.system.dto.CategoryVO;
import com.drug.system.entity.DrugCategory;
import com.drug.system.mapper.DrugCategoryMapper;
import com.drug.system.service.DrugCategoryService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class DrugCategoryServiceImpl implements DrugCategoryService {

    private final DrugCategoryMapper drugCategoryMapper;

    @Override
    public List<CategoryVO> tree() {
        // 查全部启用的分类
        List<DrugCategory> all = drugCategoryMapper.selectList(
                new LambdaQueryWrapper<DrugCategory>()
                        .eq(DrugCategory::getStatus, 1)
                        .orderByAsc(DrugCategory::getSortOrder)
        );
        // 转为 VO 列表
        List<CategoryVO> voList = all.stream().map(this::toVO).collect(Collectors.toList());
        // 按 parentId 分组
        Map<Long, List<CategoryVO>> parentMap = voList.stream()
                .collect(Collectors.groupingBy(CategoryVO::getParentId));
        // 填充 children
        for (CategoryVO vo : voList) {
            vo.setChildren(parentMap.getOrDefault(vo.getId(), new ArrayList<>()));
        }
        // 返回顶级节点 (parentId == 0)
        return parentMap.getOrDefault(0L, new ArrayList<>());
    }

    @Override
    @Transactional
    public CategoryVO save(CategorySaveDTO dto) {
        // 校验父分类存在
        int level = 1;
        if (dto.getParentId() != null && dto.getParentId() != 0) {
            DrugCategory parent = drugCategoryMapper.selectById(dto.getParentId());
            if (parent == null) {
                throw new BusinessException("父分类不存在");
            }
            level = parent.getLevel() + 1;
        }

        DrugCategory entity = new DrugCategory();
        entity.setName(dto.getName());
        entity.setParentId(dto.getParentId() != null ? dto.getParentId() : 0);
        entity.setLevel(level);
        entity.setSortOrder(dto.getSortOrder() != null ? dto.getSortOrder() : 0);
        entity.setStatus(1);

        drugCategoryMapper.insert(entity);
        return toVO(entity);
    }

    @Override
    @Transactional
    public CategoryVO update(Long id, CategorySaveDTO dto) {
        DrugCategory entity = drugCategoryMapper.selectById(id);
        if (entity == null) {
            throw new BusinessException("分类不存在");
        }

        Long newParentId = dto.getParentId() != null ? dto.getParentId() : 0;

        // 防止循环引用：父分类不能是自己或自己的后代
        if (!newParentId.equals(entity.getParentId()) && newParentId != 0) {
            List<DrugCategory> all = drugCategoryMapper.selectList(null);
            if (isDescendant(all, id, newParentId)) {
                throw new BusinessException("不能将分类移动到自身或子分类下");
            }
            // 校验新父分类存在
            DrugCategory newParent = drugCategoryMapper.selectById(newParentId);
            if (newParent == null) {
                throw new BusinessException("目标父分类不存在");
            }
            entity.setParentId(newParentId);
            entity.setLevel(newParent.getLevel() + 1);
        }

        entity.setName(dto.getName());
        if (dto.getSortOrder() != null) {
            entity.setSortOrder(dto.getSortOrder());
        }

        drugCategoryMapper.updateById(entity);
        return toVO(entity);
    }

    @Override
    @Transactional
    public void delete(Long id) {
        DrugCategory entity = drugCategoryMapper.selectById(id);
        if (entity == null) {
            throw new BusinessException("分类不存在");
        }

        // 校验子分类
        Long childCount = drugCategoryMapper.selectCount(
                new LambdaQueryWrapper<DrugCategory>()
                        .eq(DrugCategory::getParentId, id)
        );
        if (childCount > 0) {
            throw new BusinessException("存在子分类，请先删除子分类");
        }

        // TODO：Phase 2 后续 — 校验该分类下是否有药品引用
        // if (drugInfoMapper.selectCount(new LambdaQueryWrapper<DrugInfo>().eq(DrugInfo::getCategoryId, id)) > 0) {
        //     throw new BusinessException("该分类下有药品，无法删除");
        // }

        drugCategoryMapper.deleteById(id);
    }

    // ──────────────── 私有方法 ────────────────

    private CategoryVO toVO(DrugCategory entity) {
        CategoryVO vo = new CategoryVO();
        vo.setId(entity.getId());
        vo.setName(entity.getName());
        vo.setParentId(entity.getParentId());
        vo.setLevel(entity.getLevel());
        vo.setSortOrder(entity.getSortOrder());
        vo.setStatus(entity.getStatus());
        vo.setCreateTime(entity.getCreateTime());
        vo.setChildren(new ArrayList<>());
        return vo;
    }

    /**
     * 判断 targetId 是否是 rootId 的后代
     */
    private boolean isDescendant(List<DrugCategory> all, Long rootId, Long targetId) {
        if (targetId.equals(rootId)) {
            return true;
        }
        Map<Long, List<DrugCategory>> parentMap = all.stream()
                .collect(Collectors.groupingBy(DrugCategory::getParentId));
        List<Long> children = parentMap.getOrDefault(rootId, List.of())
                .stream().map(DrugCategory::getId).toList();
        for (Long childId : children) {
            if (isDescendant(all, childId, targetId)) {
                return true;
            }
        }
        return false;
    }
}
