package com.drug.system.service.impl;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.drug.common.exception.BusinessException;
import com.drug.system.dto.PrescriptionSaveDTO;
import com.drug.system.entity.Prescription;
import com.drug.system.entity.SaleOrder;
import com.drug.system.entity.SaleOrderItem;
import com.drug.system.mapper.PrescriptionMapper;
import com.drug.system.mapper.SaleOrderItemMapper;
import com.drug.system.mapper.SaleOrderMapper;
import com.drug.system.service.PrescriptionService;
import com.drug.system.vo.PrescriptionVO;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class PrescriptionServiceImpl implements PrescriptionService {

    private final PrescriptionMapper prescriptionMapper;
    private final SaleOrderMapper saleOrderMapper;
    private final SaleOrderItemMapper saleOrderItemMapper;

    @Override
    @Transactional
    public PrescriptionVO submit(PrescriptionSaveDTO dto) {
        // 校验订单存在
        SaleOrder order = saleOrderMapper.selectById(dto.getOrderId());
        if (order == null) {
            throw new BusinessException("订单不存在");
        }

        // 校验明细存在且为 Rx 药品
        SaleOrderItem item = saleOrderItemMapper.selectById(dto.getOrderItemId());
        if (item == null) {
            throw new BusinessException("订单明细不存在");
        }
        if (item.getRxFlag() == null || item.getRxFlag() != 1) {
            throw new BusinessException("该药品为非处方药，无需提交处方");
        }
        if (!item.getOrderId().equals(dto.getOrderId())) {
            throw new BusinessException("该明细不属于此订单");
        }

        // 防重复提交
        Long existCount = prescriptionMapper.selectCount(
                new LambdaQueryWrapper<Prescription>()
                        .eq(Prescription::getOrderItemId, dto.getOrderItemId())
        );
        if (existCount > 0) {
            throw new BusinessException("该药品已提交处方，请勿重复提交");
        }

        Prescription rx = new Prescription();
        rx.setOrderId(dto.getOrderId());
        rx.setOrderItemId(dto.getOrderItemId());
        rx.setPatientName(dto.getPatientName());
        rx.setDoctorName(dto.getDoctorName());
        rx.setHospitalName(dto.getHospitalName());
        rx.setStatus("PENDING");
        prescriptionMapper.insert(rx);

        return toVO(rx);
    }

    @Override
    @Transactional
    public PrescriptionVO approve(Long id, String remark, Long reviewerId, String reviewerName) {
        Prescription rx = prescriptionMapper.selectById(id);
        if (rx == null) {
            throw new BusinessException("处方不存在");
        }
        if (!"PENDING".equals(rx.getStatus())) {
            throw new BusinessException("只有待审核状态的处方才能审核");
        }

        rx.setStatus("APPROVED");
        rx.setReviewRemark(remark);
        rx.setReviewerId(reviewerId);
        rx.setReviewerName(reviewerName);
        rx.setReviewTime(LocalDateTime.now());
        prescriptionMapper.updateById(rx);

        return toVO(prescriptionMapper.selectById(id));
    }

    @Override
    @Transactional
    public PrescriptionVO reject(Long id, String remark, Long reviewerId, String reviewerName) {
        Prescription rx = prescriptionMapper.selectById(id);
        if (rx == null) {
            throw new BusinessException("处方不存在");
        }
        if (!"PENDING".equals(rx.getStatus())) {
            throw new BusinessException("只有待审核状态的处方才能审核");
        }

        rx.setStatus("REJECTED");
        rx.setReviewRemark(remark);
        rx.setReviewerId(reviewerId);
        rx.setReviewerName(reviewerName);
        rx.setReviewTime(LocalDateTime.now());
        prescriptionMapper.updateById(rx);

        return toVO(prescriptionMapper.selectById(id));
    }

    private PrescriptionVO toVO(Prescription rx) {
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
