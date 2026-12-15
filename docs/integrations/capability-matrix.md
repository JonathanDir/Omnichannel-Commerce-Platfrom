# Provider capability matrix — initial audit

No live marketplace credentials, seller authorization, partner approval, API response evidence or verified capability scope is present in this workspace. The values below are intentionally conservative.

| Channel label | Orders/read | Inventory/write | Customer chat/read | Customer chat/reply | Connection |
|---|---|---|---|---|---|
| Shopee | MOCK_ONLY | MOCK_ONLY | MOCK_ONLY | MOCK_ONLY | MOCK_ONLY |
| Tokopedia | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED |
| TikTok Shop | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED |
| Blibli | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED | UNVERIFIED |

`MOCK_ONLY` and `UNVERIFIED` are not live integrations. Before implementing a real adapter, record for each capability: official documentation page and retrieval date, account/app access requirement, approved seller scope, API version, request/response fixtures with sensitive data removed, pagination or event behavior, rate/error behavior, PoC owner approval and rollback/disablement evidence. Never infer a chat API from a listing/order API.

This file contains no guessed URLs, signatures, permissions, quotas or response windows. Update it only from current official provider evidence or an explicitly approved official partner.
