package com.drug.system.vo;

import lombok.Data;

import java.time.LocalDateTime;

@Data
public class PrescriptionVO {
    private Long id;
    private Long orderId;
    private Long orderItemId;
    private String patientName;
    private String doctorName;
    private String hospitalName;
    private String status;
    private String reviewRemark;
    private Long reviewerId;
    private String reviewerName;
    private LocalDateTime reviewTime;
    private LocalDateTime createTime;
}
