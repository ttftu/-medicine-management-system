package com.drug.system.controller;

import com.baomidou.mybatisplus.core.metadata.IPage;
import com.drug.common.result.R;
import com.drug.common.util.JwtUtil;
import com.drug.system.dto.SaleOrderPageDTO;
import com.drug.system.dto.SaleOrderSaveDTO;
import com.drug.system.service.SaleOrderService;
import com.drug.system.vo.SaleOrderVO;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/sale/order")
@RequiredArgsConstructor
@Validated
public class SaleOrderController {

    private final SaleOrderService saleOrderService;

    // @PreAuthorize("hasAuthority('sale:order:add')")
    @PostMapping
    public R<SaleOrderVO> create(@Valid @RequestBody SaleOrderSaveDTO dto,
                                 @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        Long userId = JwtUtil.getUserId(token);
        String userName = JwtUtil.getUsername(token);
        return R.ok(saleOrderService.create(dto, userId, userName));
    }

    // @PreAuthorize("hasAuthority('sale:order:list')")
    @GetMapping("/page")
    public R<IPage<SaleOrderVO>> page(@Validated SaleOrderPageDTO dto) {
        return R.ok(saleOrderService.page(dto));
    }

    // @PreAuthorize("hasAuthority('sale:order:list')")
    @GetMapping("/{id}")
    public R<SaleOrderVO> getById(@PathVariable("id") Long id) {
        return R.ok(saleOrderService.getById(id));
    }

    // @PreAuthorize("hasAuthority('sale:order:pay')")
    @PutMapping("/{id}/pay")
    public R<SaleOrderVO> pay(@PathVariable("id") Long id,
                              @RequestHeader("Authorization") String authHeader) {
        String token = authHeader.replace("Bearer ", "");
        Long userId = JwtUtil.getUserId(token);
        String userName = JwtUtil.getUsername(token);
        return R.ok(saleOrderService.pay(id, userId, userName));
    }

    // @PreAuthorize("hasAuthority('sale:order:cancel')")
    @PutMapping("/{id}/cancel")
    public R<?> cancel(@PathVariable("id") Long id) {
        saleOrderService.cancel(id);
        return R.ok("取消成功");
    }
}
