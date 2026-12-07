# auth

Cookie/Bearer access JWT, refresh rotation та server-side logout. AuthSession і RefreshCredential зберігають фіксований строк сесії, відкликання та hash одноразового refresh-токена. Паролі — salted scrypt; password change/deactivation інвалідовують старі сесії через authVersion. Глобальні guards перевіряють IP limits, Origin/CSRF, JWT/session та roles.

Контракти, cookie-конфігурація, replay/concurrency та frontend-приклади: [README](../../../README.md).
