-- Cria o banco isolado para a suíte de testes automatizados do Laravel
CREATE DATABASE IF NOT EXISTS scopi_testing;

-- Concede acesso somente aos bancos da aplicação e da suíte de testes
GRANT ALL PRIVILEGES ON `scopi_local`.* TO 'scopi'@'%';
GRANT ALL PRIVILEGES ON `scopi_testing`.* TO 'scopi'@'%';

FLUSH PRIVILEGES;
