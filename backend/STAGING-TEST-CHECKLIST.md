# Vastra Staging Test Checklist

Record PASS/FAIL and evidence for every item. Never use real customer data or real production payment credentials in staging.

## Authentication & RBAC
- [ ] Customer login
- [ ] Admin login
- [ ] Delivery partner login
- [ ] Customer -> admin UI blocked
- [ ] Customer -> admin API blocked (403)
- [ ] Delivery -> admin API blocked (403)
- [ ] Delivery -> another partner assignment blocked
- [ ] Admin privileged operations allowed

## Catalog & Inventory
- [ ] Product list
- [ ] Product detail
- [ ] Variant/size/color selection
- [ ] Inventory quantity correct
- [ ] Out-of-stock behavior
- [ ] Concurrent checkout cannot oversell

## Order & Payment
- [ ] Customer creates order
- [ ] Server recalculates total
- [ ] Razorpay test payment verification
- [ ] COD flow
- [ ] Duplicate payment callback is idempotent
- [ ] Customer sees only own order

## Delivery
- [ ] Admin creates/activates partner
- [ ] Admin assigns order
- [ ] Partner accepts
- [ ] Partner picks up
- [ ] Partner starts delivery
- [ ] Partner completes delivery
- [ ] Customer tracking updates
- [ ] Location permission/update behavior

## Returns & Refunds
- [ ] Eligible delivered order can request return
- [ ] Ineligible order is rejected
- [ ] Admin review
- [ ] Refund state transitions
- [ ] Customer notification

## Reliability
- [ ] `/health` returns 200
- [ ] Request ID is present
- [ ] Production startup rejects missing secrets
- [ ] Production Swagger is unavailable
- [ ] Logs contain no passwords, JWTs, payment secrets or sensitive document contents
