-- Cria o banco isolado para a suíte de testes automatizados do Laravel
CREATE DATABASE IF NOT EXISTS aquisio_testing;

-- Concede acesso aos bancos da aplicação e da suíte de testes
GRANT ALL PRIVILEGES ON `aquisio_local`.* TO 'aquisio'@'%';
GRANT ALL PRIVILEGES ON `aquisio_testing`.* TO 'aquisio'@'%';
GRANT TRIGGER ON *.* TO 'aquisio'@'%';

FLUSH PRIVILEGES;
