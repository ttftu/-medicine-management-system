package com.drug.system.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.common.result.R;
import com.drug.common.util.JwtUtil;
import com.drug.system.dto.PurchaseOrderPageDTO;
import com.drug.system.dto.PurchaseOrderSaveDTO;
import com.drug.system.service.PurchaseOrderService;
import com.drug.system.vo.PurchaseOrderVO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/purchase/order")
@RequiredArgsConstructor
@Validated
public class PurchaseOrderController {

    private final PurchaseOrderService purchaseOrderService;

    // ──────────────── 新建采购单 ────────────────
    // @PreAuthorize("hasAuthority('purchase:order:add')")
    @PostMapping
    public R<PurchaseOrderVO> create(@Valid @RequestBody PurchaseOrderSaveDTO dto,
                                     @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        Long userId = JwtUtil.getUserId(token);
        String userName = JwtUtil.getUsername(token);
        return R.ok(purchaseOrderService.create(dto, userId, userName));
    }

    // ──────────────── 分页查询 ────────────────
    // @PreAuthorize("hasAuthority('purchase:order:list')")
    @GetMapping("/page")
    public R<IPage<PurchaseOrderVO>> page(@Validated PurchaseOrderPageDTO dto) {
        return R.ok(purchaseOrderService.page(dto));
    }

    // ──────────────── 详情 ────────────────
    // @PreAuthorize("hasAuthority('purchase:order:list')")
    @GetMapping("/{id}")
    public R<PurchaseOrderVO> getById(@PathVariable("id") Long id) {
        return R.ok(purchaseOrderService.getById(id));
    }

    // ──────────────── 审核通过 ────────────────
    // @PreAuthorize("hasAuthority('purchase:order:approve')")
    @PutMapping("/{id}/approve")
    public R<PurchaseOrderVO> approve(@PathVariable("id") Long id,
                                      @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        Long userId = JwtUtil.getUserId(token);
        String userName = JwtUtil.getUsername(token);
        return R.ok(purchaseOrderService.approve(id, userId, userName));
    }

    // ──────────────── 驳回 ────────────────
    // @PreAuthorize("hasAuthority('purchase:order:approve')")
    @PutMapping("/{id}/reject")
    public R<?> reject(@PathVariable("id") Long id) {
        purchaseOrderService.reject(id);
        return R.ok("驳回成功");
    }
}
