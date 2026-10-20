-- Cria o banco isolado para a suíte de testes automatizados do Laravel
CREATE DATABASE IF NOT EXISTS scopi_testing;

-- O usuário já é criado pelo MYSQL_USER/MYSQL_PASSWORD do Compose. Não tente
-- recriá-lo aqui; apenas amplie o acesso do usuário criado pelo Compose.
SET @grant_user_exists = (
    SELECT COUNT(*)
    FROM mysql.user
    WHERE User = 'scopi' AND Host = '%'
);
SET @grant_sql = IF(
    @grant_user_exists > 0,
    "GRANT ALL PRIVILEGES ON `scopi_local`.* TO 'scopi'@'%';",
    'SELECT 1'
);
PREPARE grant_statement FROM @grant_sql;
EXECUTE grant_statement;
DEALLOCATE PREPARE grant_statement;

SET @grant_sql = IF(
    @grant_user_exists > 0,
    "GRANT ALL PRIVILEGES ON `scopi_testing`.* TO 'scopi'@'%';",
    'SELECT 1'
);
PREPARE grant_statement FROM @grant_sql;
EXECUTE grant_statement;
DEALLOCATE PREPARE grant_statement;

SET @grant_sql = IF(
    @grant_user_exists > 0,
    "GRANT TRIGGER ON *.* TO 'scopi'@'%';",
    'SELECT 1'
);
PREPARE grant_statement FROM @grant_sql;
EXECUTE grant_statement;
DEALLOCATE PREPARE grant_statement;

FLUSH PRIVILEGES;
