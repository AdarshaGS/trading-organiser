package com.trading_organiser.service;

import com.trading_organiser.model.Trade;
import com.trading_organiser.repository.TradeRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class TradeService {

    private final TradeRepository tradeRepository;
    private final RuleEngineService ruleEngineService;

    @Autowired
    public TradeService(TradeRepository tradeRepository, RuleEngineService ruleEngineService) {
        this.tradeRepository = tradeRepository;
        this.ruleEngineService = ruleEngineService;
    }

    public Trade createTrade(Trade trade) {
        RuleEngineService.ValidationResult result = ruleEngineService.validateTrade(trade);

        if (!result.isValid()) {
            trade.setStatus("REJECTED");
            trade.setRejectionReason(result.getMessage());
        } else {
            if (!"PLANNED".equals(trade.getStatus())) {
                trade.setStatus("OPEN");
            }
        }

        trade.setEntryTime(LocalDateTime.now());
        return tradeRepository.save(trade);
    }

    public List<Trade> getAllTrades() {
        return tradeRepository.findAll();
    }

    public Trade closeTrade(Long id, Trade closeDetails) {
        Trade trade = tradeRepository.findById(id).orElseThrow(() -> new RuntimeException("Trade not found"));
        trade.setStatus("CLOSED");
        trade.setExitTime(LocalDateTime.now());
        trade.setPnl(closeDetails.getPnl());
        trade.setLearningOutcome(closeDetails.getLearningOutcome());
        return tradeRepository.save(trade);
    }

    public Trade activateTrade(Long id) {
        Trade trade = tradeRepository.findById(id).orElseThrow(() -> new RuntimeException("Trade not found"));
        trade.setStatus("OPEN");
        trade.setEntryTime(LocalDateTime.now());
        return tradeRepository.save(trade);
    }
}
