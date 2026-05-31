package com.drug.system.service;

import com.drug.system.dto.PrescriptionSaveDTO;
import com.drug.system.vo.PrescriptionVO;

public interface PrescriptionService {

    PrescriptionVO submit(PrescriptionSaveDTO dto);

    PrescriptionVO approve(Long id, String remark, Long reviewerId, String reviewerName);

    PrescriptionVO reject(Long id, String remark, Long reviewerId, String reviewerName);
}
