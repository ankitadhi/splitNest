# SplitNest - Database Schema Plan

## Database Setup

### Prerequisites
- MySQL 8.0+ installed and running
- `pymysql` Python driver (already in requirements.txt)

### Create Database & User

```sql
CREATE DATABASE expense_splitter CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'user'@'localhost' IDENTIFIED BY 'password';
GRANT ALL PRIVILEGES ON expense_splitter.* TO 'user'@'localhost';
FLUSH PRIVILEGES;
```

### Connection String

```
DATABASE_URL=mysql+pymysql://user:password@localhost:3306/expense_splitter
```

---

## Database Schema

### 1. `users`

| Column        | Type         | Constraints                    |
|---------------|--------------|--------------------------------|
| id            | VARCHAR(36)  | PRIMARY KEY                    |
| username      | VARCHAR(80)  | NOT NULL                       |
| email         | VARCHAR(255) | NOT NULL, UNIQUE, INDEXED      |
| password_hash | VARCHAR(255) | NOT NULL                       |
| avatar        | VARCHAR(500) | NULLABLE                       |
| created_at    | DATETIME     | DEFAULT CURRENT_TIMESTAMP      |
| updated_at    | DATETIME     | DEFAULT CURRENT_TIMESTAMP      |

---

### 2. `groups`

| Column      | Type         | Constraints                       |
|-------------|--------------|-----------------------------------|
| id          | VARCHAR(36)  | PRIMARY KEY                       |
| name        | VARCHAR(120) | NOT NULL                          |
| description | VARCHAR(500) | DEFAULT ''                        |
| created_by  | VARCHAR(36)  | NOT NULL, FK → users.id           |
| created_at  | DATETIME     | DEFAULT CURRENT_TIMESTAMP         |

---

### 3. `group_members`

| Column    | Type        | Constraints                          |
|-----------|-------------|--------------------------------------|
| id        | VARCHAR(36) | PRIMARY KEY                          |
| group_id  | VARCHAR(36) | NOT NULL, FK → groups.id             |
| user_id   | VARCHAR(36) | NOT NULL, FK → users.id              |
| role      | VARCHAR(40) | DEFAULT 'member'                     |
| status    | VARCHAR(20) | DEFAULT 'active' (active/pending/removed) |
| joined_at | DATETIME    | DEFAULT CURRENT_TIMESTAMP            |

**Indexes:**
- `ix_group_member_group_user` (group_id, user_id)
- `ix_group_member_user_status` (user_id, status)

---

### 4. `group_invites`

| Column             | Type         | Constraints                                  |
|--------------------|--------------|----------------------------------------------|
| id                 | VARCHAR(36)  | PRIMARY KEY                                  |
| group_id           | VARCHAR(36)  | NOT NULL, FK → groups.id                     |
| invited_email      | VARCHAR(255) | NOT NULL                                     |
| invited_user_id    | VARCHAR(36)  | NULLABLE, FK → users.id                      |
| invited_by_user_id | VARCHAR(36)  | NOT NULL, FK → users.id                      |
| status             | VARCHAR(20)  | DEFAULT 'pending' (pending/accepted/declined/expired) |
| token              | VARCHAR(36)  | NOT NULL, UNIQUE, INDEXED                    |
| created_at         | DATETIME     | DEFAULT CURRENT_TIMESTAMP                    |
| expires_at         | DATETIME     | NOT NULL                                     |

**Indexes:**
- `ix_group_invite_email_status` (invited_email, status)
- `ix_group_invite_token` (token)

---

### 5. `expenses`

| Column      | Type         | Constraints                       |
|-------------|--------------|-----------------------------------|
| id          | VARCHAR(36)  | PRIMARY KEY                       |
| group_id    | VARCHAR(36)  | NOT NULL, FK → groups.id, INDEXED |
| paid_by     | VARCHAR(36)  | NOT NULL, FK → users.id           |
| title       | VARCHAR(160) | NOT NULL                          |
| description | VARCHAR(500) | DEFAULT ''                        |
| amount      | FLOAT        | NOT NULL                          |
| date        | DATETIME     | DEFAULT CURRENT_TIMESTAMP         |
| category    | VARCHAR(60)  | DEFAULT 'Others'                  |
| created_at  | DATETIME     | DEFAULT CURRENT_TIMESTAMP         |

**Indexes:**
- `ix_expense_group_date` (group_id, created_at)

---

### 6. `expense_participants`

| Column       | Type        | Constraints                          |
|--------------|-------------|--------------------------------------|
| id           | VARCHAR(36) | PRIMARY KEY                          |
| expense_id   | VARCHAR(36) | NOT NULL, FK → expenses.id, INDEXED  |
| user_id      | VARCHAR(36) | NOT NULL, FK → users.id              |
| share_amount | FLOAT       | NOT NULL                             |

---

### 7. `balances`

| Column     | Type        | Constraints                          |
|------------|-------------|--------------------------------------|
| id         | VARCHAR(36) | PRIMARY KEY                          |
| group_id   | VARCHAR(36) | NOT NULL, FK → groups.id, INDEXED    |
| from_user  | VARCHAR(36) | NOT NULL, FK → users.id              |
| to_user    | VARCHAR(36) | NOT NULL, FK → users.id              |
| amount     | FLOAT       | NOT NULL                             |
| is_settled | BOOLEAN     | DEFAULT FALSE                        |
| updated_at | DATETIME    | DEFAULT CURRENT_TIMESTAMP            |

---

### 8. `settlements`

| Column   | Type        | Constraints                          |
|----------|-------------|--------------------------------------|
| id       | VARCHAR(36) | PRIMARY KEY                          |
| group_id | VARCHAR(36) | NOT NULL, FK → groups.id, INDEXED    |
| payer    | VARCHAR(36) | NOT NULL, FK → users.id              |
| receiver | VARCHAR(36) | NOT NULL, FK → users.id              |
| amount   | FLOAT       | NOT NULL                             |
| date     | DATETIME    | DEFAULT CURRENT_TIMESTAMP            |

---

## Raw SQL to Create All Tables

```sql
USE expense_splitter;

CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    username VARCHAR(80) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    avatar VARCHAR(500) NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    INDEX ix_users_email (email)
);

CREATE TABLE `groups` (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500) DEFAULT '',
    created_by VARCHAR(36) NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE group_members (
    id VARCHAR(36) PRIMARY KEY,
    group_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    role VARCHAR(40) DEFAULT 'member',
    status VARCHAR(20) DEFAULT 'active',
    joined_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES `groups`(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX ix_group_member_group_user (group_id, user_id),
    INDEX ix_group_member_user_status (user_id, status)
);

CREATE TABLE group_invites (
    id VARCHAR(36) PRIMARY KEY,
    group_id VARCHAR(36) NOT NULL,
    invited_email VARCHAR(255) NOT NULL,
    invited_user_id VARCHAR(36) NULL,
    invited_by_user_id VARCHAR(36) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending',
    token VARCHAR(36) NOT NULL UNIQUE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NOT NULL,
    FOREIGN KEY (group_id) REFERENCES `groups`(id),
    FOREIGN KEY (invited_user_id) REFERENCES users(id),
    FOREIGN KEY (invited_by_user_id) REFERENCES users(id),
    INDEX ix_group_invite_email_status (invited_email, status),
    INDEX ix_group_invite_token (token)
);

CREATE TABLE expenses (
    id VARCHAR(36) PRIMARY KEY,
    group_id VARCHAR(36) NOT NULL,
    paid_by VARCHAR(36) NOT NULL,
    title VARCHAR(160) NOT NULL,
    description VARCHAR(500) DEFAULT '',
    amount FLOAT NOT NULL,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    category VARCHAR(60) DEFAULT 'Others',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES `groups`(id),
    FOREIGN KEY (paid_by) REFERENCES users(id),
    INDEX ix_expense_group_date (group_id, created_at)
);

CREATE TABLE expense_participants (
    id VARCHAR(36) PRIMARY KEY,
    expense_id VARCHAR(36) NOT NULL,
    user_id VARCHAR(36) NOT NULL,
    share_amount FLOAT NOT NULL,
    FOREIGN KEY (expense_id) REFERENCES expenses(id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    INDEX ix_expense_participants_expense (expense_id)
);

CREATE TABLE balances (
    id VARCHAR(36) PRIMARY KEY,
    group_id VARCHAR(36) NOT NULL,
    from_user VARCHAR(36) NOT NULL,
    to_user VARCHAR(36) NOT NULL,
    amount FLOAT NOT NULL,
    is_settled BOOLEAN DEFAULT FALSE,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES `groups`(id),
    FOREIGN KEY (from_user) REFERENCES users(id),
    FOREIGN KEY (to_user) REFERENCES users(id),
    INDEX ix_balances_group (group_id)
);

CREATE TABLE settlements (
    id VARCHAR(36) PRIMARY KEY,
    group_id VARCHAR(36) NOT NULL,
    payer VARCHAR(36) NOT NULL,
    receiver VARCHAR(36) NOT NULL,
    amount FLOAT NOT NULL,
    date DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (group_id) REFERENCES `groups`(id),
    FOREIGN KEY (payer) REFERENCES users(id),
    FOREIGN KEY (receiver) REFERENCES users(id),
    INDEX ix_settlements_group (group_id)
);
```

---

## Entity Relationship Diagram

```
users 1──┬──* group_members *──1 groups
          │                        │
          ├──* expenses ───────────┘
          │       │
          │       └──* expense_participants
          │
          ├──* balances
          ├──* settlements
          └──* group_invites
```

---

## Notes

- All primary keys use UUID (VARCHAR(36)) generated at application level.
- Timestamps use DATETIME with application-level defaults via SQLAlchemy.
- `groups` is a reserved word in MySQL — always wrap in backticks when writing raw SQL.
- The app uses SQLAlchemy ORM; tables can be auto-created via `Base.metadata.create_all(engine)`.
