package com.boutiquetravel.support;

import com.boutiquetravel.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Tag(name = "Support")
@RestController
@RequestMapping({"/api/v1", "/api"})
public class SupportController {
    private final SupportService supportService;
    private final CurrentUser currentUser;

    public SupportController(SupportService supportService, CurrentUser currentUser) {
        this.supportService = supportService;
        this.currentUser = currentUser;
    }

    @Operation(summary = "Create a support ticket")
    @PostMapping("/support/tickets")
    @ResponseStatus(HttpStatus.CREATED)
    public SupportDtos.TicketDetail create(@Valid @RequestBody SupportDtos.CreateTicketRequest request) {
        return supportService.create(currentUser.id(), request);
    }

    @Operation(summary = "List my support tickets")
    @GetMapping("/support/tickets")
    public List<SupportDtos.TicketSummary> mine() {
        return supportService.listMine(currentUser.id());
    }

    @Operation(summary = "Get my support ticket")
    @GetMapping("/support/tickets/{id}")
    public SupportDtos.TicketDetail get(@PathVariable Long id) {
        return supportService.get(currentUser.id(), currentUser.isAdmin(), id);
    }

    @Operation(summary = "Reply to a support ticket")
    @PostMapping("/support/tickets/{id}/messages")
    public SupportDtos.TicketDetail reply(@PathVariable Long id, @Valid @RequestBody SupportDtos.MessageRequest request) {
        return supportService.addMessage(currentUser.id(), currentUser.isAdmin(), id, request);
    }

    @Operation(summary = "Close my support ticket")
    @PostMapping("/support/tickets/{id}/close")
    public SupportDtos.TicketDetail close(@PathVariable Long id) {
        return supportService.closeMine(currentUser.id(), id);
    }

    @Operation(summary = "Admin: list support tickets")
    @GetMapping("/admin/support/tickets")
    public List<SupportDtos.TicketSummary> adminList(@RequestParam(required = false) SupportStatus status) {
        return supportService.listAll(status);
    }

    @Operation(summary = "Admin: reply to a support ticket")
    @PostMapping("/admin/support/tickets/{id}/reply")
    public SupportDtos.TicketDetail adminReply(@PathVariable Long id, @Valid @RequestBody SupportDtos.MessageRequest request) {
        return supportService.addMessage(currentUser.id(), true, id, request);
    }

    @Operation(summary = "Admin: change support ticket status")
    @PatchMapping("/admin/support/tickets/{id}/status")
    public SupportDtos.TicketDetail adminStatus(@PathVariable Long id, @Valid @RequestBody SupportDtos.StatusRequest request) {
        return supportService.updateStatus(id, request.status());
    }
}
