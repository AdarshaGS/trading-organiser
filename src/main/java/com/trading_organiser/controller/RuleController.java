package com.trading_organiser.controller;

import com.trading_organiser.model.Rule;
import com.trading_organiser.repository.RuleRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/rules")
public class RuleController {

    private final RuleRepository ruleRepository;

    @Autowired
    public RuleController(RuleRepository ruleRepository) {
        this.ruleRepository = ruleRepository;
    }

    @GetMapping
    public List<Rule> getAllRules() {
        return ruleRepository.findAll();
    }

    @PostMapping
    public Rule createRule(@RequestBody Rule rule) {
        return ruleRepository.save(rule);
    }

    @PutMapping("/{id}")
    public Rule updateRule(@PathVariable Long id, @RequestBody Rule ruleDetails) {
        Rule rule = ruleRepository.findById(id).orElseThrow();
        rule.setName(ruleDetails.getName());
        rule.setCategory(ruleDetails.getCategory());
        rule.setDescription(ruleDetails.getDescription());
        rule.setActive(ruleDetails.isActive());
        return ruleRepository.save(rule);
    }

    @DeleteMapping("/{id}")
    public void deleteRule(@PathVariable Long id) {
        ruleRepository.deleteById(id);
    }
}
