# ---- ขั้น 1: build (มี Go ครบ ใช้แค่ compile) ----
FROM golang:1.27-alpine AS build
WORKDIR /src

COPY go.mod go.sum ./
RUN go mod download

COPY . .
RUN CGO_ENABLED=0 go build -o /out/api ./cmd/api

# ---- ขั้น 2: run (เล็ก ไม่มี Go) ----
FROM alpine:3.21
WORKDIR /app
COPY --from=build /out/api ./api
CMD ["./api"]