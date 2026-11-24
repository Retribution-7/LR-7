-- Мгновенная инвалидация access-токенов: passwordChangedAt -> tokenVersion.
-- Версия включается в JWT (claim tv) и увеличивается при смене/сбросе пароля.
ALTER TABLE "users" DROP COLUMN "passwordChangedAt",
ADD COLUMN "tokenVersion" INTEGER NOT NULL DEFAULT 0;
