package com.trading_organiser.repository;

import com.trading_organiser.model.Trade;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface TradeRepository extends JpaRepository<Trade, Long> {

    List<LocalDateTime> findByEntryTimeBetween(LocalDateTime start, LocalDateTime end);

    @Query("SELECT t FROM Trade t WHERE t.entryTime >= :start AND t.entryTime <= :end AND t.status = 'CLOSED'")
    List<Trade> findClosedTradesInPeriod(@Param("start") LocalDateTime start, @Param("end") LocalDateTime end);
}
