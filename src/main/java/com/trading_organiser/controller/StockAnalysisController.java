package com.trading_organiser.controller;

import com.trading_organiser.model.StockAnalysis;
import com.trading_organiser.repository.StockAnalysisRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/stock-analysis")
public class StockAnalysisController {

    private final StockAnalysisRepository stockAnalysisRepository;

    @Autowired
    public StockAnalysisController(StockAnalysisRepository stockAnalysisRepository) {
        this.stockAnalysisRepository = stockAnalysisRepository;
    }

    @GetMapping
    public List<StockAnalysis> getAllStockAnalyses() {
        return stockAnalysisRepository.findAll();
    }

    @GetMapping("/{symbol}")
    public StockAnalysis getBySymbol(@PathVariable String symbol) {
        return stockAnalysisRepository.findBySymbol(symbol).orElse(new StockAnalysis());
    }

    @PostMapping
    public StockAnalysis saveAnalysis(@RequestBody StockAnalysis analysis) {
        StockAnalysis existing = stockAnalysisRepository.findBySymbol(analysis.getSymbol()).orElse(null);
        if (existing != null) {
            existing.setBusinessNotes(analysis.getBusinessNotes());
            existing.setPatternsObserved(analysis.getPatternsObserved());
            return stockAnalysisRepository.save(existing);
        }
        return stockAnalysisRepository.save(analysis);
    }
}
