-- Support tickets (Stage 2).
CREATE TABLE support_ticket (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT      NOT NULL REFERENCES app_user (id),
    order_id        BIGINT      REFERENCES customer_order (id),
    subject         VARCHAR(160) NOT NULL,
    category        VARCHAR(30)  NOT NULL,
    status          VARCHAR(30)  NOT NULL DEFAULT 'OPEN',
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    closed_at       TIMESTAMPTZ,
    version         BIGINT       NOT NULL DEFAULT 0,
    CONSTRAINT ck_support_ticket_category CHECK (category IN ('BOOKING','PAYMENT','REFUND','INVOICE','OTHER')),
    CONSTRAINT ck_support_ticket_status CHECK (status IN ('OPEN','IN_PROGRESS','RESOLVED','CLOSED'))
);

CREATE INDEX idx_support_ticket_user ON support_ticket (user_id, created_at DESC);
CREATE INDEX idx_support_ticket_status ON support_ticket (status, created_at DESC);

CREATE TABLE support_message (
    id          BIGSERIAL PRIMARY KEY,
    ticket_id   BIGINT      NOT NULL REFERENCES support_ticket (id) ON DELETE CASCADE,
    author_id   BIGINT      NOT NULL REFERENCES app_user (id),
    author_role VARCHAR(20) NOT NULL,
    body        TEXT        NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_support_message_ticket ON support_message (ticket_id, created_at);
