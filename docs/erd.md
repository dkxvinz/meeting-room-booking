# ERD: ระบบจองห้องประชุม

```mermaid
erDiagram
     users ||--o{bookings : "booking (user_id)"
     rooms ||--o{bookings : "booked (room_id)"
     users |o--o{bookings : "cancel (cancelled_by)"

users{
     bigint id PK
     varchar(100) name "NOT NULL"
     varchar(255) email UK "NOT NULL"
     varchar(20) role "NOT NULL, CHECK employee|admin"
     timestamptz created_at "NOT NULL"
}

rooms{
     bigint id PK
     varchar(100) name UK "NOT NULL, UNIQUE(building,name)"
     varchar(100) building UK "NOT NULL"
     varchar(10) floor "NOT NULL"
     integer capacity "NOT NULL, CHECK > 0"
     varchar(20) status "NOT NULL,CHECK active|inactive"
     timestamptz created_at "NOT NULL"
     timestamptz updated_at "NOT NULL"
}

bookings{
     bigint id PK
     bigint room_id FK "NOT NULL"
     bigint user_id FK "NOT NULL"
     varchar(200) title "NOT NULL"
     integer attendees "NOT NULL, CHECK > 0"
     timestamptz start_time "NOT NULL"
     timestamptz end_time "NOT NULL, CHECK > start_time"
     varchar(20) status "NOT NULL,CHECK active|cancelled"
     timestamptz cancelled_at "NULL"
     bigint cancelled_by FK "NULL"
     timestamptz created_at "NOT NULL"
     timestamptz updated_at "NOT NULL"
}
```
