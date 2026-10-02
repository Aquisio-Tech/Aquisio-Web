<?php

namespace App\Enums;

enum ClienteSaasStatus: string
{
    case Ativo = 'ativo';
    case Inativo = 'inativo';
    case Suspenso = 'suspenso';
}
