package com.trading_organiser.service;

import com.trading_organiser.model.Trade;
import com.trading_organiser.repository.TradeRepository;
import com.trading_organiser.repository.RuleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
public class RuleEngineService {

    private final TradeRepository tradeRepository;
    private final RuleRepository ruleRepository;

    // Hardcoded for now, can be moved to settings/config
    private static final BigDecimal TOTAL_CAPITAL = new BigDecimal("1000000"); // 10 Lakhs
    private static final BigDecimal MAX_LOSS_PERCENT_PER_TRADE = new BigDecimal("0.01"); // 1%
    private static final BigDecimal DAILY_MAX_LOSS_PERCENT = new BigDecimal("0.01"); // 1%
    private static final BigDecimal WEEKLY_MAX_LOSS_PERCENT = new BigDecimal("0.03"); // 3%

    @Autowired
    public RuleEngineService(TradeRepository tradeRepository, RuleRepository ruleRepository) {
        this.tradeRepository = tradeRepository;
        this.ruleRepository = ruleRepository;
    }

    public ValidationResult validateTrade(Trade trade) {
        // RULE 1: All conditions must be met
        if (trade.getTradeIdea() == null || trade.getTradeIdea().isBlank()) {
            return ValidationResult.fail("Trade idea must be defined (1 line).");
        }
        if (trade.getEntryPrice() == null || trade.getStopLoss() == null) {
            return ValidationResult.fail("Entry and Stop-Loss prices must be defined.");
        }
        if (trade.getQuantity() == null || trade.getQuantity() <= 0) {
            return ValidationResult.fail("Position size (Quantity) must be defined.");
        }

        // RULE 3: First 30 minutes = Observation only (09:15 - 09:45)
        LocalTime nowTime = LocalDateTime.now().toLocalTime();
        if (nowTime.isAfter(LocalTime.of(9, 15)) && nowTime.isBefore(LocalTime.of(9, 45))) {
            return ValidationResult.fail("Observation only period (First 30 mins). No trading allowed until 09:45 AM.");
        }

        // RULE 4: Max loss per trade = 1% of capital
        BigDecimal riskPerShare = trade.getEntryPrice().subtract(trade.getStopLoss()).abs();
        BigDecimal totalRisk = riskPerShare.multiply(new BigDecimal(trade.getQuantity()));
        BigDecimal maxRiskPerTrade = TOTAL_CAPITAL.multiply(MAX_LOSS_PERCENT_PER_TRADE);

        if (totalRisk.compareTo(maxRiskPerTrade) > 0) {
            return ValidationResult
                    .fail(String.format("Risk per trade (₹%s) exceeds 1%% of capital (₹%s). Reduce position size.",
                            totalRisk.setScale(2, RoundingMode.HALF_UP), maxRiskPerTrade));
        }

        // RULE 5: Daily Circuit Breaker (1%)
        BigDecimal dailyLoss = calculateLossForPeriod(LocalDateTime.now().with(LocalTime.MIN), LocalDateTime.now());
        BigDecimal maxDailyLoss = TOTAL_CAPITAL.multiply(DAILY_MAX_LOSS_PERCENT);
        if (dailyLoss.compareTo(maxDailyLoss) >= 0) {
            return ValidationResult.fail("Daily circuit breaker hit (1% loss). Professional traders stop here.");
        }

        // RULE 5: Weekly Circuit Breaker (3%)
        // Simplistic weekly check (last 7 days)
        BigDecimal weeklyLoss = calculateLossForPeriod(LocalDateTime.now().minusDays(7), LocalDateTime.now());
        BigDecimal maxWeeklyLoss = TOTAL_CAPITAL.multiply(WEEKLY_MAX_LOSS_PERCENT);
        if (weeklyLoss.compareTo(maxWeeklyLoss) >= 0) {
            return ValidationResult.fail("Weekly circuit breaker hit (3% loss). Cooling off period required.");
        }

        // DYNAMIC RULES (Qualitative)
        // Ensure all active rules have been acknowledged in the checklistStatus
        List<com.trading_organiser.model.Rule> activeRules = ruleRepository.findByActiveTrue();
        String checklist = trade.getChecklistStatus();

        for (com.trading_organiser.model.Rule rule : activeRules) {
            // Very simple check: see if the rule name appears in the checklist status
            // string
            // In a real app, you'd use a JSON parser or a many-to-many relationship
            if (checklist == null || !checklist.contains(rule.getName())) {
                // We'll log it as a violation but maybe not reject unless it's a 'Hard' rule
                // For this demo, let's treat 'Mental Acceptance' as a hard rule
                if (rule.getName().contains("Mental Acceptance")) {
                    return ValidationResult.fail("Critical Rule Not Met: " + rule.getName());
                }
            }
        }

        return ValidationResult.success();
    }

    private BigDecimal calculateLossForPeriod(LocalDateTime start, LocalDateTime end) {
        List<Trade> trades = tradeRepository.findClosedTradesInPeriod(start, end);
        BigDecimal totalPnl = BigDecimal.ZERO;
        for (Trade t : trades) {
            if (t.getPnl() != null) {
                totalPnl = totalPnl.add(t.getPnl());
            }
        }
        // If totalPnl is negative, return the loss as positive for comparison
        return totalPnl.compareTo(BigDecimal.ZERO) < 0 ? totalPnl.abs() : BigDecimal.ZERO;
    }

    public static class ValidationResult {
        private final boolean valid;
        private final String message;

        private ValidationResult(boolean valid, String message) {
            this.valid = valid;
            this.message = message;
        }

        public static ValidationResult success() {
            return new ValidationResult(true, "Trade is valid.");
        }

        public static ValidationResult fail(String message) {
            return new ValidationResult(false, message);
        }

        public boolean isValid() {
            return valid;
        }

        public String getMessage() {
            return message;
        }
    }
}
