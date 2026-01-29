package com.trading_organiser;

import com.trading_organiser.model.Rule;
import com.trading_organiser.model.StockAnalysis;
import com.trading_organiser.repository.RuleRepository;
import com.trading_organiser.repository.StockAnalysisRepository;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

import java.util.Arrays;

@Component
public class DataLoader implements ApplicationRunner {

    private final RuleRepository ruleRepository;
    private final StockAnalysisRepository stockAnalysisRepository;

    public DataLoader(RuleRepository ruleRepository, StockAnalysisRepository stockAnalysisRepository) {
        this.ruleRepository = ruleRepository;
        this.stockAnalysisRepository = stockAnalysisRepository;
    }

    @Override
    public void run(ApplicationArguments args) {
        if (ruleRepository.count() == 0) {
            Rule r1 = new Rule();
            r1.setCategory("RISK");
            r1.setName("1% Max Loss");
            r1.setDescription("Never risk more than 1% of total capital on a single trade.");

            Rule r2 = new Rule();
            r2.setCategory("PSYCHOLOGY");
            r2.setName("Mental Acceptance");
            r2.setDescription("Accept the potential loss mentally before clicking the buy button.");

            Rule r3 = new Rule();
            r3.setCategory("TECHNIQUE");
            r3.setName("Trend Alignment");
            r3.setDescription("Only take trades in the direction of the higher timeframe trend.");

            Rule r4 = new Rule();
            r4.setCategory("RISK");
            r4.setName("Daily stop loss");
            r4.setDescription("If daily loss exceeds 1%, stop for the day.");

            ruleRepository.saveAll(Arrays.asList(r1, r2, r3, r4));
        }

        if (stockAnalysisRepository.count() == 0) {
            StockAnalysis s1 = new StockAnalysis();
            s1.setSymbol("RELIANCE");
            s1.setBusinessNotes("Energy-to-telecom conglomerate. Major player in Indian market.");
            s1.setPatternsObserved(
                    "Respects 200 EMA on daily chart. Strong breakouts often have high volume confirmation.");

            StockAnalysis s2 = new StockAnalysis();
            s2.setSymbol("TCS");
            s2.setBusinessNotes("IT Services giant. Defensive stock during market volatility.");
            s2.setPatternsObserved("Range bound most of the time. Good for mean reversion trades.");

            stockAnalysisRepository.saveAll(Arrays.asList(s1, s2));
        }
    }
}
