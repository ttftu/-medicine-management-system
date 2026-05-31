package com.drug.system.controller;

import com.drug.common.result.R;
import com.drug.common.util.JwtUtil;
import com.drug.system.dto.PrescriptionSaveDTO;
import com.drug.system.service.PrescriptionService;
import com.drug.system.vo.PrescriptionVO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/prescription")
@RequiredArgsConstructor
@Validated
public class PrescriptionController {

    private final PrescriptionService prescriptionService;

    // @PreAuthorize("hasAuthority('prescription:submit')")
    @PostMapping
    public R<PrescriptionVO> submit(@Valid @RequestBody PrescriptionSaveDTO dto) {
        return R.ok(prescriptionService.submit(dto));
    }

    // @PreAuthorize("hasAuthority('prescription:review')")
    @PutMapping("/{id}/approve")
    public R<PrescriptionVO> approve(@PathVariable("id") Long id,
                                     @RequestParam(name = "remark", required = false) String remark,
                                     @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        Long userId = JwtUtil.getUserId(token);
        String userName = JwtUtil.getUsername(token);
        return R.ok(prescriptionService.approve(id, remark, userId, userName));
    }

    // @PreAuthorize("hasAuthority('prescription:review')")
    @PutMapping("/{id}/reject")
    public R<PrescriptionVO> reject(@PathVariable("id") Long id,
                                    @RequestParam("remark") String remark,
                                    @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        Long userId = JwtUtil.getUserId(token);
        String userName = JwtUtil.getUsername(token);
        return R.ok(prescriptionService.reject(id, remark, userId, userName));
    }
}
