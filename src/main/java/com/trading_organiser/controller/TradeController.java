package com.trading_organiser.controller;

import com.trading_organiser.model.Trade;
import com.trading_organiser.service.TradeService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/trades")
@CrossOrigin(origins = "*") // For development
public class TradeController {

    private final TradeService tradeService;

    @Autowired
    public TradeController(TradeService tradeService) {
        this.tradeService = tradeService;
    }

    @PostMapping
    public Trade createTrade(@RequestBody Trade trade) {
        return tradeService.createTrade(trade);
    }

    @GetMapping
    public List<Trade> getAllTrades() {
        return tradeService.getAllTrades();
    }

    @PutMapping("/{id}/close")
    public Trade closeTrade(@PathVariable Long id, @RequestBody Trade closeDetails) {
        return tradeService.closeTrade(id, closeDetails);
    }

    @PutMapping("/{id}/activate")
    public Trade activateTrade(@PathVariable Long id) {
        return tradeService.activateTrade(id);
    }
}
