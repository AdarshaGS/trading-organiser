package com.trading_organiser.repository;

import com.trading_organiser.model.StockAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.Optional;

@Repository
public interface StockAnalysisRepository extends JpaRepository<StockAnalysis, Long> {
    Optional<StockAnalysis> findBySymbol(String symbol);
}
