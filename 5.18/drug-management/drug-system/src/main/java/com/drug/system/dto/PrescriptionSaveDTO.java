package com.drug.system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class PrescriptionSaveDTO {

    @NotNull(message = "订单ID不能为空")
    private Long orderId;

    @NotNull(message = "明细ID不能为空")
    private Long orderItemId;

    @NotBlank(message = "患者姓名不能为空")
    private String patientName;

    @NotBlank(message = "开方医生不能为空")
    private String doctorName;

    @NotBlank(message = "医院名称不能为空")
    private String hospitalName;
}
