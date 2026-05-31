package com.drug.system.service.impl;

import cn.hutool.core.util.StrUtil;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.drug.common.exception.BusinessException;
import com.drug.system.dto.SaleOrderItemDTO;
import com.drug.system.dto.SaleOrderPageDTO;
import com.drug.system.dto.SaleOrderSaveDTO;
import com.drug.system.entity.*;
import com.drug.system.mapper.*;
import com.drug.system.service.SaleOrderService;
import com.drug.system.vo.PrescriptionVO;
import com.drug.system.vo.SaleOrderItemVO;
import com.drug.system.vo.SaleOrderVO;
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
public class SaleOrderServiceImpl implements SaleOrderService {

    private final SaleOrderMapper saleOrderMapper;
    private final SaleOrderItemMapper saleOrderItemMapper;
    private final PrescriptionMapper prescriptionMapper;
    private final DrugInfoMapper drugInfoMapper;
    private final StockMapper stockMapper;
    private final StockRecordMapper stockRecordMapper;

    // ──────────────── 分页 ────────────────

    @Override
    public IPage<SaleOrderVO> page(SaleOrderPageDTO dto) {
        LambdaQueryWrapper<SaleOrder> wrapper = new LambdaQueryWrapper<>();
        if (StrUtil.isNotBlank(dto.getOrderNo())) {
            wrapper.like(SaleOrder::getOrderNo, dto.getOrderNo());
        }
        if (StrUtil.isNotBlank(dto.getCustomerName())) {
            wrapper.like(SaleOrder::getCustomerName, dto.getCustomerName());
        }
        if (StrUtil.isNotBlank(dto.getStatus())) {
            wrapper.eq(SaleOrder::getStatus, dto.getStatus());
        }
        if (dto.getStartTime() != null) {
            wrapper.ge(SaleOrder::getCreateTime, dto.getStartTime());
        }
        if (dto.getEndTime() != null) {
            wrapper.le(SaleOrder::getCreateTime, dto.getEndTime());
        }
        wrapper.orderByDesc(SaleOrder::getCreateTime);

        Page<SaleOrder> page = new Page<>(dto.getPage(), dto.getSize());
        IPage<SaleOrder> result = saleOrderMapper.selectPage(page, wrapper);

        List<SaleOrderVO> voList = result.getRecords().stream().map(this::toVO).collect(Collectors.toList());
        Page<SaleOrderVO> voPage = new Page<>(result.getCurrent(), result.getSize(), result.getTotal());
        voPage.setRecords(voList);
        return voPage;
    }

    // ──────────────── 详情 ────────────────

    @Override
    public SaleOrderVO getById(Long id) {
        SaleOrder order = saleOrderMapper.selectById(id);
        if (order == null) {
            throw new BusinessException("订单不存在");
        }
        SaleOrderVO vo = toVO(order);

        // 明细
        List<SaleOrderItem> items = saleOrderItemMapper.selectList(
                new LambdaQueryWrapper<SaleOrderItem>().eq(SaleOrderItem::getOrderId, id));
        vo.setItems(items.stream().map(this::toItemVO).collect(Collectors.toList()));

        // 处方
        Prescription rx = prescriptionMapper.selectOne(
                new LambdaQueryWrapper<Prescription>().eq(Prescription::getOrderId, id));
        if (rx != null) {
            vo.setPrescription(toRxVO(rx));
        }
        return vo;
    }

    // ──────────────── 创建 ────────────────

    @Override
    @Transactional
    public SaleOrderVO create(SaleOrderSaveDTO dto, Long operatorId, String operatorName) {
        Map<Long, DrugInfo> drugMap = validateDrugs(dto.getItems());

        String orderNo = generateOrderNo();

        SaleOrder order = new SaleOrder();
        order.setOrderNo(orderNo);
        order.setCustomerName(dto.getCustomerName());
        order.setStatus("PENDING");
        order.setRemark(dto.getRemark());
        order.setOperatorId(operatorId);
        order.setOperatorName(operatorName);
        order.setTotalAmount(BigDecimal.ZERO);
        saleOrderMapper.insert(order);

        BigDecimal totalAmount = BigDecimal.ZERO;
        List<SaleOrderItem> savedItems = new ArrayList<>();

        for (SaleOrderItemDTO itemDto : dto.getItems()) {
            DrugInfo drug = drugMap.get(itemDto.getDrugId());
            BigDecimal totalPrice = itemDto.getUnitPrice().multiply(BigDecimal.valueOf(itemDto.getQuantity()));

            SaleOrderItem item = new SaleOrderItem();
            item.setOrderId(order.getId());
            item.setDrugId(itemDto.getDrugId());
            item.setDrugName(drug.getDrugName());
            item.setQuantity(itemDto.getQuantity());
            item.setUnitPrice(itemDto.getUnitPrice());
            item.setTotalPrice(totalPrice);
            item.setRxFlag(drug.getRxFlag());  // 冗余快照

            saleOrderItemMapper.insert(item);
            savedItems.add(item);
            totalAmount = totalAmount.add(totalPrice);
        }

        order.setTotalAmount(totalAmount);
        saleOrderMapper.updateById(order);

        SaleOrderVO vo = toVO(saleOrderMapper.selectById(order.getId()));
        vo.setItems(savedItems.stream().map(this::toItemVO).collect(Collectors.toList()));
        return vo;
    }

    // ──────────────── 支付 → 库存扣减 + 流水 ────────────────

    @Override
    @Transactional
    public SaleOrderVO pay(Long id, Long operatorId, String operatorName) {
        SaleOrder order = saleOrderMapper.selectById(id);
        if (order == null) {
            throw new BusinessException("订单不存在");
        }
        if (!"PENDING".equals(order.getStatus())) {
            throw new BusinessException("只有待支付状态的订单才能支付");
        }

        List<SaleOrderItem> items = saleOrderItemMapper.selectList(
                new LambdaQueryWrapper<SaleOrderItem>().eq(SaleOrderItem::getOrderId, id));

        // 校验 Rx 药品处方审核状态
        for (SaleOrderItem item : items) {
            if (item.getRxFlag() != null && item.getRxFlag() == 1) {
                Prescription rx = prescriptionMapper.selectOne(
                        new LambdaQueryWrapper<Prescription>()
                                .eq(Prescription::getOrderItemId, item.getId())
                );
                if (rx == null || !"APPROVED".equals(rx.getStatus())) {
                    throw new BusinessException("药品「" + item.getDrugName() + "」为处方药，请先完成处方审核");
                }
            }
        }

        // 扣库存 + 写流水
        for (SaleOrderItem item : items) {
            Stock stock = stockMapper.selectOne(
                    new LambdaQueryWrapper<Stock>().eq(Stock::getDrugId, item.getDrugId()));
            if (stock == null) {
                throw new BusinessException("药品「" + item.getDrugName() + "」无库存记录");
            }
            if (stock.getCurrentStock() < item.getQuantity()) {
                throw new BusinessException("药品「" + item.getDrugName() + "」库存不足，当前库存 "
                        + stock.getCurrentStock() + "，需要 " + item.getQuantity());
            }

            int before = stock.getCurrentStock();
            int after = before - item.getQuantity();
            stock.setCurrentStock(after);
            stockMapper.updateById(stock);

            StockRecord record = new StockRecord();
            record.setStockId(stock.getId());
            record.setDrugId(item.getDrugId());
            record.setChangeType("SALE_OUT");
            record.setBeforeStock(before);
            record.setChangeQty(-item.getQuantity());
            record.setAfterStock(after);
            record.setRemark("销售出库, 单号: " + order.getOrderNo());
            record.setOperatorId(operatorId);
            record.setOperatorName(operatorName);
            stockRecordMapper.insert(record);
        }

        order.setStatus("PAID");
        saleOrderMapper.updateById(order);
        return getById(id);
    }

    // ──────────────── 取消 ────────────────

    @Override
    @Transactional
    public void cancel(Long id) {
        SaleOrder order = saleOrderMapper.selectById(id);
        if (order == null) {
            throw new BusinessException("订单不存在");
        }
        if (!"PENDING".equals(order.getStatus())) {
            throw new BusinessException("只有待支付状态的订单才能取消");
        }
        order.setStatus("CANCELLED");
        saleOrderMapper.updateById(order);
    }

    // ──────────────── 私有方法 ────────────────

    private String generateOrderNo() {
        String prefix = "SO" + LocalDate.now().format(DateTimeFormatter.ofPattern("yyyyMMdd"));
        LambdaQueryWrapper<SaleOrder> wrapper = new LambdaQueryWrapper<SaleOrder>()
                .likeRight(SaleOrder::getOrderNo, prefix)
                .orderByDesc(SaleOrder::getOrderNo)
                .last("LIMIT 1");
        SaleOrder last = saleOrderMapper.selectOne(wrapper);
        if (last == null || last.getOrderNo().length() < prefix.length()) {
            return prefix + "0001";
        }
        String seq = last.getOrderNo().substring(prefix.length());
        int next = Integer.parseInt(seq) + 1;
        return prefix + String.format("%04d", next);
    }

    private Map<Long, DrugInfo> validateDrugs(List<SaleOrderItemDTO> items) {
        List<Long> drugIds = items.stream().map(SaleOrderItemDTO::getDrugId).distinct().toList();
        List<DrugInfo> drugs = drugInfoMapper.selectBatchIds(drugIds);
        if (drugs.size() != drugIds.size()) {
            throw new BusinessException("存在无效的药品ID");
        }
        return drugs.stream().collect(Collectors.toMap(DrugInfo::getId, d -> d));
    }

    private SaleOrderVO toVO(SaleOrder order) {
        SaleOrderVO vo = new SaleOrderVO();
        vo.setId(order.getId());
        vo.setOrderNo(order.getOrderNo());
        vo.setCustomerName(order.getCustomerName());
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

    private SaleOrderItemVO toItemVO(SaleOrderItem item) {
        SaleOrderItemVO vo = new SaleOrderItemVO();
        vo.setId(item.getId());
        vo.setOrderId(item.getOrderId());
        vo.setDrugId(item.getDrugId());
        vo.setDrugName(item.getDrugName());
        vo.setQuantity(item.getQuantity());
        vo.setUnitPrice(item.getUnitPrice());
        vo.setTotalPrice(item.getTotalPrice());
        vo.setRxFlag(item.getRxFlag());
        return vo;
    }

    private PrescriptionVO toRxVO(Prescription rx) {
        PrescriptionVO vo = new PrescriptionVO();
        vo.setId(rx.getId());
        vo.setOrderId(rx.getOrderId());
        vo.setOrderItemId(rx.getOrderItemId());
        vo.setPatientName(rx.getPatientName());
        vo.setDoctorName(rx.getDoctorName());
        vo.setHospitalName(rx.getHospitalName());
        vo.setStatus(rx.getStatus());
        vo.setReviewRemark(rx.getReviewRemark());
        vo.setReviewerId(rx.getReviewerId());
        vo.setReviewerName(rx.getReviewerName());
        vo.setReviewTime(rx.getReviewTime());
        vo.setCreateTime(rx.getCreateTime());
        return vo;
    }
}
