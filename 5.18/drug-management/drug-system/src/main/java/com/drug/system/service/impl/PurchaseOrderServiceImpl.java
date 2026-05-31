package com.drug.system.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.drug.common.exception.BusinessException;
import com.drug.system.dto.PurchaseOrderItemDTO;
import com.drug.system.dto.PurchaseOrderPageDTO;
import com.drug.system.dto.PurchaseOrderSaveDTO;
import com.drug.system.entity.*;
import com.drug.system.mapper.*;
import com.drug.system.service.PurchaseOrderService;
import com.drug.system.vo.PurchaseOrderItemVO;
import com.drug.system.vo.PurchaseOrderVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class PurchaseOrderServiceImpl implements PurchaseOrderService {

    private final PurchaseOrderMapper purchaseOrderMapper;
    private final PurchaseOrderItemMapper purchaseOrderItemMapper;
    private final DrugInfoMapper drugInfoMapper;
    private final StockMapper stockMapper;
    private final StockRecordMapper stockRecordMapper;

    // ──────────────── 分页查询 ────────────────

    @Override
    public IPage<PurchaseOrderVO> page(PurchaseOrderPageDTO dto) {
        LambdaQueryWrapper<PurchaseOrder> wrapper = new LambdaQueryWrapper<>();
        if (StrUtil.isNotBlank(dto.getOrderNo())) {
            wrapper.like(PurchaseOrder::getOrderNo, dto.getOrderNo());
        }
        if (StrUtil.isNotBlank(dto.getSupplier())) {
            wrapper.like(PurchaseOrder::getSupplier, dto.getSupplier());
        }
        if (StrUtil.isNotBlank(dto.getStatus())) {
            wrapper.eq(PurchaseOrder::getStatus, dto.getStatus());
        }
        if (dto.getStartTime() != null) {
            wrapper.ge(PurchaseOrder::getCreateTime, dto.getStartTime());
        }
        if (dto.getEndTime() != null) {
            wrapper.le(PurchaseOrder::getCreateTime, dto.getEndTime());
        }
        wrapper.orderByDesc(PurchaseOrder::getCreateTime);

        Page<PurchaseOrder> page = new Page<>(dto.getPage(), dto.getSize());
        IPage<PurchaseOrder> result = purchaseOrderMapper.selectPage(page, wrapper);

        List<PurchaseOrderVO> voList = result.getRecords().stream()
                .map(this::toVO)
                .collect(Collectors.toList());

        Page<PurchaseOrderVO> voPage = new Page<>(result.getCurrent(), result.getSize(), result.getTotal());
        voPage.setRecords(voList);
        return voPage;
    }

    // ──────────────── 详情 ────────────────

    @Override
    public PurchaseOrderVO getById(Long id) {
        PurchaseOrder order = purchaseOrderMapper.selectById(id);
        if (order == null) {
            throw new BusinessException("采购单不存在");
        }
        PurchaseOrderVO vo = toVO(order);

        List<PurchaseOrderItem> items = purchaseOrderItemMapper.selectList(
                new LambdaQueryWrapper<PurchaseOrderItem>()
                        .eq(PurchaseOrderItem::getOrderId, id)
        );
        vo.setItems(items.stream().map(this::toItemVO).collect(Collectors.toList()));
        return vo;
    }

    // ──────────────── 新建 ────────────────

    @Override
    @Transactional
    public PurchaseOrderVO create(PurchaseOrderSaveDTO dto, Long operatorId, String operatorName) {
        // 1. 校验药品
        Map<Long, DrugInfo> drugMap = validateDrugs(dto.getItems());

        // 2. 生成单号
        String orderNo = generateOrderNo();

        // 3. 保存采购单头
        PurchaseOrder order = new PurchaseOrder();
        order.setOrderNo(orderNo);
        order.setSupplier(dto.getSupplier());
        order.setStatus("PENDING");
        order.setRemark(dto.getRemark());
        order.setOperatorId(operatorId);
        order.setOperatorName(operatorName);
        order.setTotalAmount(BigDecimal.ZERO);

        purchaseOrderMapper.insert(order);

        // 4. 保存明细 + 计算总金额
        BigDecimal totalAmount = BigDecimal.ZERO;
        List<PurchaseOrderItem> savedItems = new ArrayList<>();

        for (PurchaseOrderItemDTO itemDto : dto.getItems()) {
            DrugInfo drug = drugMap.get(itemDto.getDrugId());
            BigDecimal totalPrice = itemDto.getUnitPrice()
                    .multiply(BigDecimal.valueOf(itemDto.getQuantity()));

            PurchaseOrderItem item = new PurchaseOrderItem();
            item.setOrderId(order.getId());
            item.setDrugId(itemDto.getDrugId());
            item.setDrugName(drug.getDrugName());
            item.setQuantity(itemDto.getQuantity());
            item.setUnitPrice(itemDto.getUnitPrice());
            item.setTotalPrice(totalPrice);

            purchaseOrderItemMapper.insert(item);
            savedItems.add(item);
            totalAmount = totalAmount.add(totalPrice);
        }

        // 5. 更新总金额
        order.setTotalAmount(totalAmount);
        purchaseOrderMapper.updateById(order);

        // 6. 组装 VO
        PurchaseOrderVO vo = toVO(purchaseOrderMapper.selectById(order.getId()));
        vo.setItems(savedItems.stream().map(this::toItemVO).collect(Collectors.toList()));
        return vo;
    }

    // ──────────────── 审核通过 → 入库 + 流水 ────────────────

    @Override
    @Transactional
    public PurchaseOrderVO approve(Long id, Long operatorId, String operatorName) {
        PurchaseOrder order = purchaseOrderMapper.selectById(id);
        if (order == null) {
            throw new BusinessException("采购单不存在");
        }
        if (!"PENDING".equals(order.getStatus())) {
            throw new BusinessException("只有待审核状态的采购单才能审核通过");
        }

        List<PurchaseOrderItem> items = purchaseOrderItemMapper.selectList(
                new LambdaQueryWrapper<PurchaseOrderItem>()
                        .eq(PurchaseOrderItem::getOrderId, id)
        );

        // 遍历明细 → 入库 + 写流水
        for (PurchaseOrderItem item : items) {
            Stock stock = stockMapper.selectOne(
                    new LambdaQueryWrapper<Stock>().eq(Stock::getDrugId, item.getDrugId())
            );
            if (stock == null) {
                throw new BusinessException("药品「" + item.getDrugName() + "」无库存记录，请先初始化库存");
            }

            int before = stock.getCurrentStock();
            int after = before + item.getQuantity();

            stock.setCurrentStock(after);
            stockMapper.updateById(stock);

            StockRecord record = new StockRecord();
            record.setStockId(stock.getId());
            record.setDrugId(item.getDrugId());
            record.setChangeType("PURCHASE_IN");
            record.setBeforeStock(before);
            record.setChangeQty(item.getQuantity());
            record.setAfterStock(after);
            record.setRemark("采购入库, 单号: " + order.getOrderNo());
            record.setOperatorId(operatorId);
            record.setOperatorName(operatorName);
            stockRecordMapper.insert(record);
        }

        order.setStatus("APPROVED");
        purchaseOrderMapper.updateById(order);

        PurchaseOrderVO vo = toVO(purchaseOrderMapper.selectById(id));
        vo.setItems(items.stream().map(this::toItemVO).collect(Collectors.toList()));
        return vo;
    }

    // ──────────────── 驳回 ────────────────

    @Override
    @Transactional
    public void reject(Long id) {
        PurchaseOrder order = purchaseOrderMapper.selectById(id);
        if (order == null) {
            throw new BusinessException("采购单不存在");
        }
        if (!"PENDING".equals(order.getStatus())) {
            throw new BusinessException("只有待审核状态的采购单才能驳回");
        }

        order.setStatus("REJECTED");
        purchaseOrderMapper.updateById(order);
    }

    // ──────────────── 私有方法 ────────────────

    private String generateOrderNo() {
        String prefix = "PO" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        LambdaQueryWrapper<PurchaseOrder> wrapper = new LambdaQueryWrapper<PurchaseOrder>()
                .likeRight(PurchaseOrder::getOrderNo, prefix)
                .orderByDesc(PurchaseOrder::getOrderNo)
                .last("LIMIT 1");
        PurchaseOrder last = purchaseOrderMapper.selectOne(wrapper);
        if (last == null || last.getOrderNo().length() < prefix.length()) {
            return prefix + "0001";
        }
        String seq = last.getOrderNo().substring(prefix.length());
        int next = Integer.parseInt(seq) + 1;
        return prefix + String.format("%04d", next);
    }

    private Map<Long, DrugInfo> validateDrugs(List<PurchaseOrderItemDTO> items) {
        List<Long> drugIds = items.stream().map(PurchaseOrderItemDTO::getDrugId).distinct().toList();
        List<DrugInfo> drugs = drugInfoMapper.selectBatchIds(drugIds);
        if (drugs.size() != drugIds.size()) {
            throw new BusinessException("存在无效的药品ID");
        }
        return drugs.stream().collect(Collectors.toMap(DrugInfo::getId, d -> d));
    }

    private PurchaseOrderVO toVO(PurchaseOrder order) {
        PurchaseOrderVO vo = new PurchaseOrderVO();
        vo.setId(order.getId());
        vo.setOrderNo(order.getOrderNo());
        vo.setSupplier(order.getSupplier());
        vo.setStatus(order.getStatus());
        vo.setTotalAmount(order.getTotalAmount());
        vo.setRemark(order.getRemark());
        vo.setOperatorId(order.getOperatorId());
        vo.setOperatorName(order.getOperatorName());
        vo.setCreateTime(order.getCreateTime());
        vo.setUpdateTime(order.getUpdateTime());
        vo.setItems(new ArrayList<>());
        return vo;
    }

    private PurchaseOrderItemVO toItemVO(PurchaseOrderItem item) {
        PurchaseOrderItemVO vo = new PurchaseOrderItemVO();
        vo.setId(item.getId());
        vo.setOrderId(item.getOrderId());
        vo.setDrugId(item.getDrugId());
        vo.setDrugName(item.getDrugName());
        vo.setQuantity(item.getQuantity());
        vo.setUnitPrice(item.getUnitPrice());
        vo.setTotalPrice(item.getTotalPrice());
        return vo;
    }
}
