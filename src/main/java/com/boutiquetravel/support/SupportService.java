package com.boutiquetravel.support;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.order.CustomerOrder;
import com.boutiquetravel.order.OrderRepository;
import com.boutiquetravel.user.AppUser;
import com.boutiquetravel.user.AppUserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;

@Service
public class SupportService {
    private final SupportTicketRepository tickets;
    private final SupportMessageRepository messages;
    private final AppUserRepository users;
    private final OrderRepository orders;

    public SupportService(SupportTicketRepository tickets, SupportMessageRepository messages,
                          AppUserRepository users, OrderRepository orders) {
        this.tickets = tickets;
        this.messages = messages;
        this.users = users;
        this.orders = orders;
    }

    @Transactional
    public SupportDtos.TicketDetail create(Long userId, SupportDtos.CreateTicketRequest req) {
        AppUser user = users.findById(userId).orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
        SupportTicket t = new SupportTicket();
        t.setUser(user);
        if (req.orderId() != null) {
            CustomerOrder order = orders.findById(req.orderId())
                    .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Order not found"));
            if (!order.getUser().getId().equals(userId)) {
                throw ApiException.forbidden("You do not have access to this order");
            }
            t.setOrder(order);
        }
        t.setSubject(req.subject().trim());
        t.setCategory(req.category());
        t.setStatus(SupportStatus.OPEN);
        SupportMessage m = new SupportMessage();
        m.setAuthor(user);
        m.setAuthorRole(user.getRole().name());
        m.setBody(req.message().trim());
        t.addMessage(m);
        SupportTicket saved = tickets.save(t);
        return toDetail(saved);
    }

    @Transactional(readOnly = true)
    public List<SupportDtos.TicketSummary> listMine(Long userId) {
        return tickets.findByUserIdOrderByCreatedAtDesc(userId).stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public List<SupportDtos.TicketSummary> listAll(SupportStatus status) {
        List<SupportTicket> list = status == null ? tickets.findAllByOrderByCreatedAtDesc() : tickets.findByStatusOrderByCreatedAtDesc(status);
        return list.stream().map(this::toSummary).toList();
    }

    @Transactional(readOnly = true)
    public SupportDtos.TicketDetail get(Long userId, boolean admin, Long ticketId) {
        SupportTicket t = tickets.findDetailedById(ticketId)
                .orElseThrow(() -> ApiException.notFound("TICKET_NOT_FOUND", "Support ticket not found"));
        if (!admin && !t.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("You do not have access to this ticket");
        }
        return toDetail(t);
    }

    @Transactional
    public SupportDtos.TicketDetail addMessage(Long userId, boolean admin, Long ticketId, SupportDtos.MessageRequest req) {
        SupportTicket t = tickets.findDetailedById(ticketId)
                .orElseThrow(() -> ApiException.notFound("TICKET_NOT_FOUND", "Support ticket not found"));
        if (!admin && !t.getUser().getId().equals(userId)) {
            throw ApiException.forbidden("You do not have access to this ticket");
        }
        if (t.getStatus() == SupportStatus.CLOSED) {
            throw ApiException.conflict("TICKET_CLOSED", "Ticket is closed");
        }
        AppUser author = users.findById(userId).orElseThrow(() -> ApiException.unauthorized("Account no longer exists"));
        SupportMessage m = new SupportMessage();
        m.setAuthor(author);
        m.setAuthorRole(author.getRole().name());
        m.setBody(req.body().trim());
        t.addMessage(m);
        if (admin && t.getStatus() == SupportStatus.OPEN) t.setStatus(SupportStatus.IN_PROGRESS);
        return toDetail(tickets.save(t));
    }

    @Transactional
    public SupportDtos.TicketDetail updateStatus(Long ticketId, SupportStatus status) {
        SupportTicket t = tickets.findDetailedById(ticketId)
                .orElseThrow(() -> ApiException.notFound("TICKET_NOT_FOUND", "Support ticket not found"));
        t.setStatus(status);
        if (status == SupportStatus.CLOSED || status == SupportStatus.RESOLVED) t.setClosedAt(Instant.now());
        else t.setClosedAt(null);
        return toDetail(tickets.save(t));
    }

    @Transactional
    public SupportDtos.TicketDetail closeMine(Long userId, Long ticketId) {
        SupportTicket t = tickets.findDetailedById(ticketId)
                .orElseThrow(() -> ApiException.notFound("TICKET_NOT_FOUND", "Support ticket not found"));
        if (!t.getUser().getId().equals(userId)) throw ApiException.forbidden("You do not have access to this ticket");
        t.setStatus(SupportStatus.CLOSED);
        t.setClosedAt(Instant.now());
        return toDetail(tickets.save(t));
    }

    private SupportDtos.TicketSummary toSummary(SupportTicket t) {
        return new SupportDtos.TicketSummary(t.getId(), t.getSubject(), t.getCategory(), t.getStatus(),
                t.getOrder() == null ? null : t.getOrder().getId(), t.getCreatedAt(), t.getUpdatedAt());
    }

    private SupportDtos.TicketDetail toDetail(SupportTicket t) {
        return new SupportDtos.TicketDetail(t.getId(), t.getSubject(), t.getCategory(), t.getStatus(),
                t.getOrder() == null ? null : t.getOrder().getId(), t.getCreatedAt(), t.getUpdatedAt(), t.getClosedAt(),
                t.getMessages().stream().map(m -> new SupportDtos.MessageResponse(m.getId(),
                        m.getAuthor().getId(), m.getAuthorRole(), m.getBody(), m.getCreatedAt())).toList());
    }
}
