CREATE TABLE IF NOT EXISTS users (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(190) NOT NULL,
    password VARCHAR(255) NULL,
    department VARCHAR(20) NULL,
    whatsapp_number VARCHAR(30) NULL,
    is_email_verified BIT(1) NOT NULL DEFAULT b'0',
    is_college_verified BIT(1) NOT NULL DEFAULT b'0',
    otp_code VARCHAR(100) NULL,
    otp_expiry DATETIME(6) NULL,
    otp_attempts INT NULL DEFAULT 0,
    auth_provider VARCHAR(20) NOT NULL DEFAULT 'LOCAL',
    report_count INT NULL DEFAULT 0,
    is_flagged BIT(1) NULL DEFAULT b'0',
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY idx_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS items (
    id BIGINT NOT NULL AUTO_INCREMENT,
    title VARCHAR(120) NOT NULL,
    description TEXT NOT NULL,
    category VARCHAR(60) NOT NULL,
    listing_type VARCHAR(20) NOT NULL,
    price DOUBLE NOT NULL,
    department VARCHAR(60) NOT NULL,
    semester INT NOT NULL,
    image_url TEXT NULL,
    status VARCHAR(30) NOT NULL,
    is_urgent BIT(1) NULL DEFAULT b'0',
    owner_id BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_items_owner_id (owner_id),
    KEY idx_items_status (status),
    KEY idx_items_category (category),
    KEY idx_items_listing_type (listing_type),
    KEY idx_items_department (department),
    KEY idx_items_semester (semester),
    CONSTRAINT fk_items_owner FOREIGN KEY (owner_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS requests (
    id BIGINT NOT NULL AUTO_INCREMENT,
    item_id BIGINT NOT NULL,
    requester_id BIGINT NOT NULL,
    owner_id BIGINT NOT NULL,
    message TEXT NULL,
    meetup_spot VARCHAR(150) NULL,
    return_date DATE NULL,
    status VARCHAR(20) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_requests_item_id (item_id),
    KEY idx_requests_requester_id (requester_id),
    KEY idx_requests_owner_id (owner_id),
    KEY idx_requests_status (status),
    CONSTRAINT fk_requests_item FOREIGN KEY (item_id) REFERENCES items (id),
    CONSTRAINT fk_requests_requester FOREIGN KEY (requester_id) REFERENCES users (id),
    CONSTRAINT fk_requests_owner FOREIGN KEY (owner_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS trust_reports (
    id BIGINT NOT NULL AUTO_INCREMENT,
    reporter_id BIGINT NOT NULL,
    target_user_id BIGINT NOT NULL,
    request_id BIGINT NOT NULL,
    reason VARCHAR(100) NOT NULL,
    details VARCHAR(300) NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_trust_reports_reporter_request (reporter_id, request_id),
    KEY idx_trust_reports_target_user_id (target_user_id),
    KEY idx_trust_reports_request_id (request_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
